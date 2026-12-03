# Zone01 process-model unit-test record

| Field | Value |
|---|---|
| Test ID | Z01-UT-001 |
| Date executed | 2026-12-03 |
| Result | **PASS — 6 unit tests plus Modbus TCP device/driver smoke tests passed** |
| Runtime | Node.js v22.16.0 |
| Source | `server/simulators/modbus/zone01-process.js` and `tests/zone01/zone01.test.js` from the feature branch |
| Execution scope | Isolated Node.js review harness using exact branch source files; historian persistence was stubbed for the driver smoke test |

## Executed cases

| Test | Result |
|---|---|
| AUTO demand low/high moisture hysteresis | PASS |
| STOP remains latched while AUTO demand remains active | PASS |
| START clears STOP latch and AUTO resumes when demand exists | PASS |
| MANUAL START establishes demand; STOP clears it | PASS |
| Fault inhibits running; reset is rejected while cause remains active | PASS |
| AUTO/MANUAL mode change does not clear STOP latch | PASS |

## Additional Modbus TCP smoke test

The simulator and Zone01 driver were started together in an isolated Node.js harness on a local test port. The smoke test passed connection establishment, polling, `GOOD` data quality, STOP/START command handling, STOP-latch feedback, and historian observation mapping. A direct Modbus client also exercised FC01, FC02, FC03, FC04, FC05 and FC06. The historian persistence function was stubbed; no PostgreSQL database was used.

## Limitations

These checks verify the process model and local Modbus simulator/driver path only. They do **not** verify:

- Node.js/Express API startup and command routes;
- browser HMI behavior;
- PostgreSQL migration execution or historian persistence;
- Water Tank runtime behavior;
- physical PLC, field-device or commissioning behavior.

Complete the local integration checklist before marking Zone01 runtime and historian validation as verified.
