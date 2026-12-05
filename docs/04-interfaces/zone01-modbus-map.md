# Zone01 Modbus TCP interface map

| Field | Value |
|---|---|
| Zone | 01 — common irrigation-zone process |
| Interface | Modbus TCP |
| Default endpoint | 127.0.0.1:1503 |
| Unit identifier | 1 |
| Simulator | `server/simulators/modbus/zone01-device.js` |
| SCADA client | `server/drivers/modbus/zone01.js` |
| Process model | `server/simulators/modbus/zone01-process.js` |
| Status | Draft implementation map; verify against the running simulator before external client use |

Addresses below are **zero-based protocol offsets**. When using software that displays 1-based reference numbers, add the relevant reference prefix (for example, coil offset 0 is displayed as 00001).

## System boundary

This map belongs only to the JavaScript moisture-based Zone01 device at `server/simulators/modbus/zone01-device.js` (`127.0.0.1:1503`, Unit ID 1). It does not describe the Python Water Tank simulator. The latter is stored under the legacy `simulators/python-modbus-zone01/` directory and uses a separate register map on port 1502.

## Coils — Function Code 01 read / 05 write

| Offset | Signal | Type | Read/write semantics |
|---:|---|---|---|
| 0 | AUTO mode | Boolean | Maintained: 1 = AUTO, 0 = MANUAL |
| 1 | START request | Boolean | Write 1 to issue a request; simulator clears the coil after processing |
| 2 | STOP request | Boolean | Write 1 to latch operator STOP; simulator clears the coil after processing |
| 3 | Fault Reset request | Boolean | Write 1 to request reset; simulator clears the coil after processing |
| 4 | Simulation Enable | Boolean | Maintained enable; 0 removes the operating permissive |

## Discrete inputs — Function Code 02

| Offset | Signal | Meaning |
|---:|---|---|
| 0 | RUN_FEEDBACK | Simulated run feedback |
| 1 | RUNNING | Effective running state |
| 2 | FAULT | Latched/process fault indication |
| 3 | PERMISSIVE | Operating permissive |
| 4 | MANUAL | Manual mode selected |
| 5 | AUTO_ACTIVE | AUTO mode selected |
| 6 | FLOW_OK | Flow status |
| 7 | LOW_FLOW | Low-flow diagnostic |
| 8 | PROCESS_OK | Overall process status |
| 9 | AUTO_DEMAND | Moisture hysteresis demand |
| 10 | OPERATOR_STOP_LATCHED | Maintained operator STOP inhibit |
| 11 | COMMANDED | Process demand after STOP inhibit, before permissive |
| 12 | COMM_OK | Simulator communication status |
| 13 | SIM_ACTIVE | Simulation enable status |

## Holding registers — Function Code 03 read / 06 write

All values are unsigned 16-bit integers scaled by 10.

| Offset | Signal | Engineering unit | Access |
|---:|---|---|---|
| 0 | MOISTURE_LOW_SP | % | Read/write |
| 1 | MOISTURE_HIGH_SP | % | Read/write |
| 2 | FLOW_TARGET | L/min | Read/write |

The low moisture setpoint must remain below the high setpoint. Invalid writes return a Modbus exception response.

## Input registers — Function Code 04

All process values are unsigned 16-bit integers unless noted.

| Offset | Signal | Engineering unit | Scaling |
|---:|---|---|---|
| 0 | MOISTURE | % | Raw / 10 |
| 1 | FLOW | L/min | Raw / 10 |
| 2 | VALVE | % | Raw / 10 |
| 3 | TOTAL_RUNTIME_SEC high word | s | High 16 bits of a 32-bit counter |
| 4 | TOTAL_RUNTIME_SEC low word | s | Low 16 bits of a 32-bit counter |

## Command semantics

- STOP sets the maintained `OPERATOR_STOP_LATCHED` status. It remains set while automatic demand is active.
- START clears the STOP latch. In MANUAL, it also establishes manual demand. In AUTO, the moisture demand determines whether the zone runs.
- Changing AUTO/MANUAL mode does not clear the STOP latch.
- Faults and a lost permissive override all operating demand.
- Fault Reset is accepted only after simulated sensor/actuator fault causes have cleared.

## Implemented function codes

- FC01 — Read Coils
- FC02 — Read Discrete Inputs
- FC03 — Read Holding Registers
- FC04 — Read Input Registers
- FC05 — Write Single Coil
- FC06 — Write Single Register

The simulator is a virtual Modbus TCP device for development and integration testing. It is not a physical Modicon M221 controller and does not establish hardware commissioning or safety validation.
