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
| Zone01 | Common irrigation-zone process, independently simulated | Independent simulator and dedicated adapter | Existing `js/zone01.js` and `server/drivers/modbus/zone01.js` implement the legacy tank process integration | Refactor required; target irrigation simulator not yet implemented |
| Zone02 | PLC-based irrigation zone | Rockwell Micro850 / EtherNet/IP | `server/drivers/micro800/zone02.js`; CCW-related test assets | Driver code present; runtime verification is environment-dependent |
| Zone03 | SoftPLC irrigation zone | CODESYS / OPC UA | `server/opcua.js`; `PLC/Codesys/Zone03/` reference sources | Integration code and reference sources present; committed ST is not proof of a verified native CODESYS project |
| Zone04 | Edge/IoT irrigation telemetry | ESP8266 / MQTT | `server/mqtt.js`, `server/zone04.js`, broker discovery note | Integration code present; physical sensor/actuator scope must be described accurately |
| Zone05 | Building automation protocol zone | BACnet/IP | `server/drivers/bacnet/zone05.js`; `simulators/bacnet-zone05/` | Driver and simulator code present |
| Zone06 | CompactLogix-based irrigation zone | CompactLogix 5380 / FTDS and Logix Echo | No Zone06 implementation path is present in this repository baseline | Planned; implementation not present |

"Code present" is not equivalent to a successful live connection, complete process implementation or verified acceptance test. Refer to the relevant test records and runtime evidence.

## 4. Water Tank simulator boundary

The Water Tank process simulator is a separate demonstration. It models tank level, pump, valve and flow behavior and must remain independent of the common irrigation-zone process model.

At the baseline commit, the separation is incomplete:

- The old Zone01 backend driver is `server/drivers/modbus/zone01.js`.
- The old Zone01 browser module is `js/zone01.js`.
- That browser module updates both `z1-*` Zone01 elements and `wt-*` Water Tank elements from the same `/api/zone01` snapshot.
- Its command function sends both Zone01 and Water Tank UI commands to `/api/zone01/command`.
- The root README and historian migration still describe the tank process as Zone01.

Therefore, the required separation work must introduce an independent Zone01 irrigation simulator/driver/API path and preserve the Water Tank page through a separate Water Tank path. Do not couple the new Zone01 process to the tank simulator's Modbus registers, state or commands.

The intended end state is:
- Zone01 has its own process model, simulator, driver, normalized tags and historian mapping.
- Water Tank retains its existing detailed HMI and simulator behavior as a standalone demonstration.
- A failure or restart of either simulator does not affect the other.

## 5. Common irrigation-zone behavior

Zone01 is intended to implement the same vendor-neutral irrigation-zone process behavior used for comparison with Zones02 and 03, but through its own simulator and adapter.

The current common FDS and ICD are drafts. They describe a CODESYS-derived reference model and explicitly list unresolved issues. In particular, do not silently decide or claim project-wide agreement on:

- Stop behavior while Auto remains selected and automatic demand is active;
- Auto/Manual transition behavior;
- low-flow diagnostic versus trip behavior;
- canonical flow unit and conversion policy;
- exact distinction among Commanded, Running and Run Feedback;
- fault reset behavior and communication-loss response.

The Zone01 implementation must be based on a reconciled process contract, not copied from the old tank simulator.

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
