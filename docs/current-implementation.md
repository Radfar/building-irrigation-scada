# Current Implementation Review

> **Review note:** This is a source-based review, not a normative specification. The notes below describe repository structure at commit `5bcd1c7bb3d6dea3c72f5e691535602e43fc36f7`. Recheck the active source and runtime before treating any item as verified.

## Zone01 — JavaScript irrigation simulator

- Process model: `server/simulators/modbus/zone01-process.js`.
- Modbus TCP device server: `server/simulators/modbus/zone01-device.js`.
- Default endpoint: `127.0.0.1:1503`, Unit ID 1.
- SCADA Modbus client: `server/drivers/modbus/zone01.js`.
- API/HMI: `/api/zone01` and `js/zone01.js`.
- The driver polls FC01, FC02, FC03 and FC04 and issues command writes using FC05.
- Process behavior is moisture-based irrigation with hysteresis, manual demand, permissives and latched STOP.
- Automated process tests and isolated Modbus device/driver smoke tests are recorded as passing in `docs/testing/zone01-process-unit-tests.md`.
- Full local API/HMI/PostgreSQL historian acceptance must be recorded separately; do not infer it from isolated tests.

## Water Tank — Python/PyModbus demonstration

- Legacy directory: `simulators/python-modbus-zone01/`. The directory name is misleading; its contents are the Water Tank simulator and its Modbus learning workbench.
- Default Python Modbus endpoint: `127.0.0.1:1502`, Unit ID 1.
- Process: pump, valve, flow and storage-tank level; automatic control uses tank-level thresholds.
- Dedicated Web SCADA integration: `server/drivers/modbus/water-tank.js`, `js/water-tank.js`, and `/api/water-tank`.
- This simulator is independent from Zone01. Its register map and legacy `Z01_` signal prefixes must not be interpreted as the Zone01 interface.

## Acceptance boundary

A source file or unit test is not evidence of full-stack acceptance. Verify each endpoint independently, inspect the correct source identity, exercise API/HMI behavior, and confirm historian persistence. Failure isolation between Zone01 and Water Tank should also be tested and recorded.
