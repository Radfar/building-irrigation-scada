require('dotenv').config({ override: true });
/*
console.log(
    '[CONFIG] Zone 04 stale timeout:',
    process.env.ZONE4_STALE_SECONDS,
    'seconds'
);*/
const { startOpcua, stopOpcua, sendCommand, zone3, live } = require("./opcua");
const zone02 = require('./drivers/micro800/zone02');
const zone05 = require('./drivers/bacnet/zone05');
const zone01 = require('./drivers/modbus/zone01');
const zone01Device = require('./simulators/modbus/zone01-device');
const waterTank = require('./drivers/modbus/water-tank');
const express = require("express");
const cors = require("cors");
const {
    pool,
    testDatabaseConnection
} = require("./database");
const {
    startMqtt,
    stopMqtt,
    getZone4Live,
    publishZone4Mode
} = require("./mqtt");
const zone04 = require("./zone04");
const { startBrokerDiscovery, stopBrokerDiscovery } = require("./mqtt-discovery");

const app = express();
const PORT = 3000;
//const staleSeconds = Number(process.env.ZONE4_STALE_SECONDS) || 300;

zone01Device.start().then(() => zone01.start()).catch(error => console.error('[zone01-modbus-device] start failed:', error.message));
waterTank.start();
zone02.start();
zone05.start();


/*
 * Middleware
 */

app.use(cors());
app.get("/api/zone3", (req, res) => res.json(zone3));
app.get("/api/live", (req, res) => res.json(live));
app.use(express.json());
app.post("/api/zone3/command", async (req, res) => {
    try {
        await sendCommand(req.body.command);
        res.json({ ok: true, command: req.body.command });
    }
    catch (err) {
        res.status(err.status || 500).json({ ok: false, error: err.message });
    }
});

app.get('/api/zone02', (req, res) => res.json(zone02.getObservations()));

// Zone 01 — independent irrigation-zone simulator
app.get('/api/zone01', (req, res) => res.json(zone01.getSnapshot()));

// Water Tank — independent Python process simulator over Modbus TCP
app.get('/api/water-tank', (req, res) => res.json(waterTank.getSnapshot()));
app.post('/api/water-tank/command', async (req, res) => {
  try { const result = await waterTank.command(req.body.command); res.json({ ok: true, ...result }); }
  catch (error) { res.status(error.status || 500).json({ ok: false, error: error.status ? error.message : 'Internal error' }); }
});

app.post('/api/zone01/command', async (req, res) => {
  try {
    const result = await zone01.command(req.body.command);
    res.json({ ok: true, ...result });
  } catch (error) {
    res.status(error.status || 500).json({
      ok: false,
      error: error.status ? error.message : 'Internal error'
    });
  }
});



// Zone 05 — BACnet/IP device observations and operator commands
app.get('/api/zone05', (req, res) => res.json(zone05.getObservations()));

app.post('/api/zone05/command', async (req, res) => {
  try {
    const result = await zone05.command(req.body.command);
    res.json({ ok: true, ...result });
  } catch (error) {
    res.status(error.status || 500).json({
      ok: false,
      error: error.status ? error.message : 'Internal error'
    });
  }
});


app.post('/api/zone02/command', async (req, res) => {
  try {
    await zone02.command(req.body.tag, req.body.value);
    res.json({ ok: true });
  } catch (e) {
    res.status(e.status || 500).json({ ok: false, error: e.status ? e.message : 'Internal error' });
  }
});


// Zone 04 — supervisory process state (real moisture + simulated process)
app.get("/api/zone4/state", (req, res) => {
    res.json(zone04.getState(getZone4Live()));
});

app.post("/api/zone4/command", async (req, res) => {
    try {
        const command = String(req.body.command || "").toLowerCase();
        const mqttLive = getZone4Live();

        // Mode changes are sent to the ESP8266 and are accepted only
        // after its command_result acknowledgement returns over MQTT.
        if (command === "auto" || command === "manual") {
            const requestedMode = command === "auto" ? "AUTO" : "MANUAL";
            const acknowledgement = await publishZone4Mode(requestedMode);

            if (acknowledgement.accepted !== true) {
                const error = new Error(
                    acknowledgement.message || "ESP8266 rejected the mode command"
                );
                error.status = 409;
                throw error;
            }

            const state = zone04.command(command, {
                ...getZone4Live(),
                deviceMode: acknowledgement.mode
            });

            return res.json({
                ok: true,
                acknowledged: true,
                commandId: acknowledgement.command_id,
                deviceMode: acknowledgement.mode,
                state
            });
        }

        // START/STOP/RESET remain local process simulation commands.
        const result = zone04.command(command, mqttLive);
        return res.json({ ok: true, simulated: true, state: result });
    } catch (err) {
        res.status(err.status || 500).json({
            ok: false,
            error: err.status ? err.message : "Internal error"
        });
    }
});

// Zone 04 — latest reading received directly from MQTT
app.get("/api/zone4/live", (req, res) => {
    res.json(getZone4Live());
});
// Zone 04 — latest soil-moisture reading from PostgreSQL
app.get("/api/zone4", async (req, res) => {
    const moistureTagName =
        process.env.ZONE4_MOISTURE_TAG || "Z04_MOISTURE";
    const staleSeconds = Number(process.env.ZONE4_STALE_SECONDS) || 300;
    try {
        const result = await pool.query(
            `
            SELECT
                t.tag_name,
                t.description,
                t.data_type,
                t.unit,
                tv.value,
                tv.quality,
                tv.timestamp
            FROM tags AS t
            LEFT JOIN LATERAL (
                SELECT value, quality, timestamp
                FROM tag_values
                WHERE tag_id = t.id
                ORDER BY timestamp DESC
                LIMIT 1
            ) AS tv ON TRUE
            WHERE t.tag_name = $1
            LIMIT 1;
            `,
            [moistureTagName]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                zone: 4,
                nodeId: "soil01",
                connected: false,
                error: "Zone 04 moisture tag not found",
                expectedTag: moistureTagName
            });
        }

        const row = result.rows[0];

        const timestampMs = row.timestamp
            ? new Date(row.timestamp).getTime()
            : NaN;

        const ageSeconds = Number.isFinite(timestampMs)
            ? Math.max(
                0,
                Math.floor((Date.now() - timestampMs) / 1000)
            )
            : null;

        const valueIsValid =
            row.value !== null &&
            row.value !== undefined &&
            Number.isFinite(Number(row.value));
            
        // Treat readings older than the stale limit as stale.
        const isFresh =
            ageSeconds !== null && ageSeconds <= staleSeconds;
        
        return res.json({
            zone: 4,
            nodeId: "soil01",
            tagName: row.tag_name,
            moisture: valueIsValid ? Number(row.value) : null,
            unit: row.unit || "%",
            quality: row.quality ?? null,
            timestamp: row.timestamp ?? null,
            ageSeconds,
            connected: isFresh && valueIsValid
        });

    } catch (error) {
        console.error(
            "Failed to retrieve Zone 04 data:",
            error.message
        );

        return res.status(500).json({
            zone: 4,
            nodeId: "soil01",
            connected: false,
            error: "Failed to retrieve Zone 04 data"
        });
    }
});


/*
 * Basic API test
 */

app.get("/api", (req, res) => {

    res.json({

        application:
            "Building Irrigation SCADA",

        status:
            "online",

        message:
            "SCADA API is running"

    });

});


/*
 * Get all equipment
 */

app.get("/api/equipment", async (req, res) => {

    try {

        const result = await pool.query(`

            SELECT

                id,

                tag_name,

                description,

                equipment_type,

                location,

                created_at

            FROM equipment

            ORDER BY id;

        `);

        res.json(result.rows);

    }

    catch (error) {

        console.error(error);

        res.status(500).json({

            error:
                "Failed to retrieve equipment"

        });

    }

});

/*
 * Get all SCADA tags
 */

app.get("/api/tags", async (req, res) => {

    try {

        const result = await pool.query(`

            SELECT

                t.id,

                t.tag_name,

                t.description,

                t.data_type,

                t.unit,

                e.tag_name AS equipment_tag,

                e.description AS equipment_description,

                e.equipment_type,

                e.location

            FROM tags t

            LEFT JOIN equipment e
                ON t.equipment_id = e.id

            ORDER BY t.id;

        `);


        res.json(result.rows);

    }

    catch (error) {

        console.error(
            "Failed to retrieve tags:",
            error
        );

        res.status(500).json({

            error:
                "Failed to retrieve tags"

        });

    }

});
/*
 * Get the latest value of a specific SCADA tag
 */

app.get("/api/tags/:tagName/value", async (req, res) => {

    const { tagName } = req.params;

    try {

        const result = await pool.query(`

            SELECT

                t.tag_name,

                t.description,

                t.data_type,

                t.unit,

                tv.value,

                tv.quality,

                tv.timestamp

            FROM tags t

            LEFT JOIN LATERAL (

                SELECT

                    value,

                    quality,

                    timestamp

                FROM tag_values

                WHERE tag_id = t.id

                ORDER BY timestamp DESC

                LIMIT 1

            ) tv ON TRUE

            WHERE t.tag_name = $1;

        `, [tagName]);


        if (result.rows.length === 0) {

            return res.status(404).json({

                error: "Tag not found"

            });

        }


        res.json(result.rows[0]);

    }

    catch (error) {

        console.error(
            "Failed to retrieve tag value:",
            error
        );

        res.status(500).json({

            error:
                "Failed to retrieve tag value"

        });

    }

});
/*
 * Start server
 */
startOpcua().catch(err => console.error("OPC UA start failed:", err.message));
startMqtt();
startBrokerDiscovery();

app.listen(PORT, async () => {

    console.log(
        `SCADA API server running at http://localhost:${PORT}`
    );


    await testDatabaseConnection();

});

process.on("SIGINT", async () => {
    await Promise.all([
        stopOpcua(),
        stopMqtt(),
        stopBrokerDiscovery(),
        zone01.stop(),
        zone01Device.stop(),
        waterTank.stop(),
        zone02.stop(),
        zone05.stop()
    ]);

    process.exit(0);
});
