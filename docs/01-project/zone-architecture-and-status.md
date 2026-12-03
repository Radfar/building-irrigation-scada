# Six-Zone Architecture and Implementation Status

| Field | Value |
|---|---|
| Project | Industrial Water Management |
| Document type | Project architecture/status register |
| Baseline commit | `56bbcb6445e591a7d17243371a95692650f556a3` |
| Status | Working architecture baseline; implementation status must be refreshed as code changes |

## 1. Purpose

This document records the intended six-zone structure and distinguishes it from what exists in the repository at the stated baseline. It is a project architecture register, not proof that all six zones are operational.

## 2. Common platform

The common platform consists of:

- Browser HMI implemented with HTML, CSS and vanilla JavaScript.
- Node.js and Express backend.
- Protocol-specific drivers and adapters.
- PostgreSQL equipment/tag configuration and historian storage.
- Normalized observations and supervisory command interfaces.

The browser HMI communicates with the backend API. Industrial protocols are handled by server-side drivers; the browser is not a PLC protocol client.

## 3. Six-zone target and baseline status

| Zone | Intended role | Target technology / interface | Repository evidence at baseline | Status |
|---|---|---|---|---|
| Zone01 | Common irrigation-zone process, independently simulated | Independent Modbus TCP device simulator / Node.js Modbus client | `server/simulators/modbus/zone01-device.js`; `server/drivers/modbus/zone01.js`; `js/zone01.js`; `/api/zone01`; common historian observations | Implemented on feature branch; process-model unit tests pass; Modbus/API/HMI runtime and historian validation pending |
| Zone02 | PLC-based irrigation zone | Rockwell Micro850 / EtherNet/IP | `server/drivers/micro800/zone02.js`; CCW-related test assets | Driver code present; runtime verification is environment-dependent |
| Zone03 | SoftPLC irrigation zone | CODESYS / OPC UA | `server/opcua.js`; `PLC/Codesys/Zone03/` reference sources | Integration code and reference sources present; committed ST is not proof of a verified native CODESYS project |
| Zone04 | Edge/IoT irrigation telemetry | ESP8266 / MQTT | `server/mqtt.js`, `server/zone04.js`, broker discovery note | Integration code present; physical sensor/actuator scope must be described accurately |
| Zone05 | Building automation protocol zone | BACnet/IP | `server/drivers/bacnet/zone05.js`; `simulators/bacnet-zone05/` | Driver and simulator code present |
| Zone06 | CompactLogix-based irrigation zone | CompactLogix 5380 / FTDS and Logix Echo | No Zone06 implementation path is present in this repository baseline | Planned; implementation not present |

"Code present" is not equivalent to a successful live connection, complete process implementation or verified acceptance test. Refer to the relevant test records and runtime evidence.

## 4. Water Tank simulator boundary

The Water Tank process simulator is a separate demonstration. It models tank level, pump, valve and flow behavior and must remain independent of the common irrigation-zone process model.

At the original baseline commit, the separation was incomplete. The feature branch now implements the separation:

- Zone01 now uses an independent Modbus TCP device simulator on port 1503 (`server/simulators/modbus/zone01-device.js`) and its own Modbus TCP client/driver (`server/drivers/modbus/zone01.js`), plus `js/zone01.js` and `/api/zone01`.
- The Water Tank uses `server/drivers/modbus/water-tank.js`, `js/water-tank.js` and `/api/water-tank`.
- Zone01 uses a separate Modbus TCP endpoint (default port 1503); the Water Tank retains its own endpoint (default port 1502). Zone01 does not read or write Water Tank registers or process state.
- Configuration is isolated: the Zone01 simulator binds with `ZONE01_MODBUS_BIND_HOST` (default `127.0.0.1`), while its SCADA client connects using `ZONE01_MODBUS_HOST`, `ZONE01_MODBUS_PORT`, `ZONE01_MODBUS_UNIT_ID` and `ZONE01_MODBUS_POLL_MS`. Water Tank uses the corresponding `WATER_TANK_MODBUS_*` variables, including `WATER_TANK_MODBUS_TIMEOUT_MS`. Move any existing Water Tank-specific `ZONE01_MODBUS_*` entries in a local `.env` file to the `WATER_TANK_MODBUS_*` names.
- The previous `server/drivers/modbus/zone01.js` path has been retired.
- The Water Tank Python simulator itself has not been modified. It still requires its own process to be running for live values.

The separation is implemented in the feature branch. Independence must still be confirmed in the local runtime test.

The intended end state is:
- Zone01 has its own process model, simulator, driver, normalized tags and historian mapping.
- Water Tank retains its existing detailed HMI and simulator behavior as a standalone demonstration.
- A failure or restart of either simulator does not affect the other.

## 5. Common irrigation-zone behavior

Zone01 is intended to implement the same vendor-neutral irrigation-zone process behavior used for comparison with Zones02 and 03, but through its own simulator and adapter.

The current common FDS and ICD are drafts. Revision 0.2 records the project decision that STOP is a latched operator inhibit in AUTO and MANUAL, cleared only by START. The other unresolved items remain:
- Auto/Manual transition behavior;
- low-flow diagnostic versus trip behavior;
- canonical flow unit and conversion policy;
- exact distinction among Commanded, Running and Run Feedback;
- fault reset behavior and communication-loss response.

The Zone01 implementation uses low/high moisture hysteresis, a maintained operator STOP latch, manual demand, permissives and simulated flow/valve/moisture response. It is not copied from the old tank simulator. The common FDS/ICD remain draft documents pending review and comparison with Zones02/03.

## 6. Standard operator card

The standard Zone01 overview card exposes only:

- **AUTO** — select automatic mode;
- **START** — request start;
- **STOP** — request stop.

Do not place engineering simulation parameters, fault injection, diagnostic reset or detailed tuning controls on the standard overview card. If needed, keep them in a separate engineering/diagnostic view with clear access and simulation labeling.

The card must distinguish command request from controller/simulator state and process feedback. It must also show unavailable or stale data as such rather than presenting it as valid zero.

## 7. Project sequence

The agreed high-level sequence is:

1. Complete and verify the six-zone integration baseline.
2. Mature the Web SCADA/HMI and common data model.
3. Establish the MES/ERP integration foundation.
4. Implement analytics, diagnostics and AI-assisted operational insight as a mandatory phase.
5. Proceed to Ignition integration.
6. Consider WinCC OA after the Ignition stage.

The analytics/diagnostics/AI phase is a required stage before Ignition.

## 8. Change control

Update this register whenever a zone's technology assignment, implementation status, simulator boundary or acceptance status changes. Record evidence links for completed tests. Do not mark a zone complete based solely on a source file, screenshot or successful protocol connection.
