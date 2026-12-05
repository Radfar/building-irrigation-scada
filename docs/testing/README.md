# Test Specifications and Evidence

This directory contains test procedures and execution records. A test record must identify the tested zone, software/runtime versions where relevant, simulator or physical source, test inputs, expected result, observed result, date and evidence location.

## Current records

- [Zone01 process-model and Modbus driver unit/smoke tests](zone01-process-unit-tests.md) cover the JavaScript irrigation simulator at port 1503. They do not test the separate Python Water Tank simulator.

- [Zone01 process-model unit tests](zone01-process-unit-tests.md) — six automated tests passed in an isolated review harness; does not verify Modbus TCP, API, HMI or historian integration.
- [Zone02 moisture-control validation](zone02-moisture-control-validation.md) — evidence for the documented Micro850/simulator setup only.

## Test status rules

- **Not Run:** no execution evidence is recorded.
- **Pass:** the stated acceptance criteria were executed and supported by reproducible evidence.
- **Fail:** observed behavior did not meet the stated acceptance criteria.
- **Blocked:** execution could not be completed; record the blocking condition.
- **Not Applicable:** explain why the test does not apply to the implementation.

Do not infer a test pass from code inspection, successful connection, a screenshot without test context, or a test of another zone.

For simulated inputs, label them as injected or generated. Do not describe them as physical sensor measurements. Simulator validation does not establish physical commissioning, sensor calibration, field wiring validation or safety certification.

## Planned common irrigation-zone test coverage

The common test set should cover Auto hysteresis, Manual Start/Stop, Stop-in-Auto semantics, mode transitions, permissive loss, sensor/actuator faults, communication loss, fault reset, low-flow response, process feedback and runtime accumulation. Expected results must be agreed in the FDS before these tests can be used as common acceptance criteria.
