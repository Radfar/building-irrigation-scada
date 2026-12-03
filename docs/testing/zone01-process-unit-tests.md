# Zone01 process-model unit-test record

| Field | Value |
|---|---|
| Test ID | Z01-UT-001 |
| Date executed | 2026-12-03 |
| Result | **PASS — 6 tests passed** |
| Runtime | Node.js v22.16.0 |
| Source | `server/simulators/modbus/zone01-process.js` and `tests/zone01/zone01.test.js` from the feature branch |
| Execution scope | Isolated review harness using the exact branch source files; not a full repository or application runtime test |

## Executed cases

| Test | Result |
|---|---|
| AUTO demand low/high moisture hysteresis | PASS |
| STOP remains latched while AUTO demand remains active | PASS |
| START clears STOP latch and AUTO resumes when demand exists | PASS |
| MANUAL START establishes demand; STOP clears it | PASS |
| Fault inhibits running; reset is rejected while cause remains active | PASS |
| AUTO/MANUAL mode change does not clear STOP latch | PASS |

## Limitations

This record verifies the Zone01 process-model unit tests only. It does **not** verify:

- Modbus TCP device/client interoperability or all six function codes;
- Node.js/Express API startup and command routes;
- browser HMI behavior;
- PostgreSQL migration execution or historian persistence;
- Water Tank runtime behavior;
- physical PLC, field-device or commissioning behavior.

Complete the local integration checklist before marking Zone01 runtime and historian validation as verified.
