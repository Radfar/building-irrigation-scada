# Six-Zone Architecture and Implementation Status

| Field | Value |
|---|---|
| Project | Industrial Water Management |
| Document type | Project architecture/status register |
| Baseline commit | `5bcd1c7bb3d6dea3c72f5e691535602e43fc36f7` |
| Status | Working architecture baseline; runtime acceptance status must be refreshed when new evidence is recorded |

## 1. Purpose

This register defines the six-zone target, identifies the current implementation boundaries, and distinguishes source-code presence from verified runtime behavior. It is not proof that every zone is commissioned or operational.

## 2. Common platform

The common platform consists of:

- Browser HMI implemented with HTML, CSS and vanilla JavaScript.
- Node.js and Express backend.
- Protocol-specific drivers and adapters.
- PostgreSQL equipment/tag configuration and historian storage.
- Normalized observations and supervisory command interfaces.

The browser HMI communicates with the backend API. Industrial protocols are handled by server-side drivers; the browser is not a PLC protocol client.

## 3. Six-zone target and repository status

| Zone | Intended role | Technology / interface | Current repository evidence | Status |
|---|---|---|---|---|
| Zone01 | Common irrigation-zone process, independently simulated | JavaScript process simulator / Modbus TCP device server and Node.js Modbus TCP client | `server/simulators/modbus/zone01-process.js`; `server/simulators/modbus/zone01-device.js`; `server/drivers/modbus/zone01.js`; `js/zone01.js`; `/api/zone01` | Implemented. Process unit tests and isolated Modbus device/driver smoke tests are recorded as passing. Local full-stack API/HMI and PostgreSQL historian acceptance remains to be evidenced. |
| Zone02 | PLC-based irrigation zone | Rockwell Micro850 / EtherNet/IP | `server/drivers/micro800/zone02.js`; CCW-related test assets | Driver code present; runtime verification is environment-dependent. |
| Zone03 | SoftPLC irrigation zone | CODESYS / OPC UA | `server/opcua.js`; `PLC/Codesys/Zone03/` reference sources | Integration code and reference sources present; committed ST is not proof of a verified native CODESYS project. |
| Zone04 | Edge/IoT irrigation telemetry | ESP8266 / MQTT | `server/mqtt.js`, `server/zone04.js`, broker discovery note | Integration code present; physical sensor/actuator scope must be described accurately. |
| Zone05 | Building automation protocol zone | BACnet/IP | `server/drivers/bacnet/zone05.js`; `simulators/bacnet-zone05/` | Driver and simulator code present. |
| Zone06 | CompactLogix-based irrigation zone | CompactLogix 5380 / FTDS and Logix Echo | No Zone06 implementation path is present in this repository baseline | Planned; implementation not present. |

"Code present" is not equivalent to a successful live connection, complete process implementation or verified acceptance test. Refer to the relevant test records and runtime evidence.

## 4. Zone01 and Water Tank are separate systems

### Zone01 — common irrigation-zone process

Zone01 is the moisture-based irrigation implementation used in the six-zone comparison.

- Process model: `server/simulators/modbus/zone01-process.js`.
- Modbus TCP device server: `server/simulators/modbus/zone01-device.js`.
- Default endpoint: `127.0.0.1:1503`, Unit ID `1`.
- SCADA client/driver: `server/drivers/modbus/zone01.js`.
- HMI/API integration: `js/zone01.js` and `/api/zone01`.
- Expected Modbus reads in the SCADA driver: FC01 (offset 0, quantity 5), FC02 (offset 0, quantity 14), FC03 (offset 0, quantity 3), and FC04 (offset 0, quantity 5). Writes use FC05 for command coils.
- Zone01 has its own process state, device endpoint, driver configuration and historian mapping.

The JavaScript simulator is the Zone01 field-device endpoint. It is not the Python tank simulator.

### Water Tank — separate Python Modbus demonstration

The Python/PyModbus Water Tank simulator models a pump transferring water through a valve into a storage tank. It is not a six-zone irrigation controller and is not the Zone01 process model.

- Legacy repository path: `simulators/python-modbus-zone01/`. The directory name is misleading and retained for path compatibility; its contents are the Water Tank simulator and learning workbench.
- Python Modbus TCP server default endpoint: `127.0.0.1:1502`, Unit ID `1`.
- Water Tank SCADA driver: `server/drivers/modbus/water-tank.js`.
- Water Tank HMI/API: `js/water-tank.js` and `/api/water-tank`.
- Water Tank configuration uses `WATER_TANK_MODBUS_*` variables. Zone01 uses `ZONE01_MODBUS_*` variables.

Do not connect a Zone01 client to port 1502 or interpret the Python Water Tank register map as the Zone01 interface. Do not make either simulator depend on the other's process state, registers or commands.

### Separation acceptance

A failure or restart of either simulator should not stop the other. Confirm this in the local environment by running each server independently, checking its endpoint and source identity, and observing that the other endpoint remains available. Do not claim this failure-isolation test has passed until it is executed and recorded.

## 5. Common irrigation-zone behavior

Zone01 implements the moisture-based common irrigation process using low/high moisture hysteresis, a maintained operator STOP latch, manual demand, permissives and simulated flow/valve/moisture response.

The common FDS and ICD remain drafts. Revision 0.2 records the project decision that STOP is a latched operator inhibit in AUTO and MANUAL, cleared only by START. Remaining review items include low-flow diagnostic versus trip policy, canonical flow units, the distinction among Commanded/Running/Run Feedback, and cross-zone reconciliation of mode transitions, fault reset and communication-loss behavior.

The Python Water Tank process uses tank-level hysteresis and pump/valve process behavior. That behavior is specific to the Water Tank demonstration and must not be presented as the Zone01 moisture-control logic.

## 6. Standard Zone01 operator card

The standard Zone01 overview card exposes only:

- **AUTO** — select automatic mode;
- **START** — request start;
- **STOP** — request stop.

Engineering simulation parameters, fault injection, diagnostic reset and detailed tuning controls belong in a separate engineering/diagnostic view with clear access and simulation labeling.

The card must distinguish command request from controller/simulator state and process feedback. It must show unavailable or stale data as such rather than presenting it as valid zero.

## 7. Project sequence

1. Complete and verify the six-zone integration baseline.
2. Mature the Web SCADA/HMI and common data model.
3. Establish the MES/ERP integration foundation.
4. Implement analytics, diagnostics and AI-assisted operational insight as a mandatory phase.
5. Proceed to Ignition integration.
6. Consider WinCC OA after the Ignition stage.

The analytics/diagnostics/AI phase is a required stage before Ignition.

## 8. Change control

Update this register whenever a zone's technology assignment, implementation status, simulator boundary or acceptance status changes. Record evidence links for completed tests. Do not mark a zone complete based solely on a source file, screenshot or successful protocol connection.
