# Water Tank — Modbus TCP Web Learning Workbench

**Purpose:** Learn Modbus TCP by observing and initiating real request/response exchanges with the Python/PyModbus Water Tank simulator.

## System boundary

The Python simulator owns the water-process model, control logic, and Modbus server. The Node.js web application is a separate Modbus TCP client. Browser JavaScript does not open the Modbus TCP socket: it calls the Node.js backend over HTTP or receives telemetry over WebSocket.

## Native TCP socket

The Node.js client imports the built-in `net` module and creates a `net.Socket`. This is a general-purpose TCP byte-stream API, not a Modbus library. The application is responsible for Modbus framing, request encoding, response parsing, and data interpretation.

The current learning implementation opens one TCP connection for each request. It writes one Modbus TCP ADU and closes the socket after receiving the matching response. This is intentionally straightforward for inspecting the request lifecycle. TCP itself does not preserve application message boundaries: a response may arrive in multiple `data` events, so the client accumulates chunks until the MBAP Length field identifies a complete frame.

## Modbus TCP ADU

The request consists of a 7-byte MBAP header followed by a function-specific PDU.

| Field | Bytes | Description |
|---|---:|---|
| Transaction Identifier | 2 | Correlates a response with its request |
| Protocol Identifier | 2 | 0 for Modbus |
| Length | 2 | Number of following bytes (Unit ID + PDU) |
| Unit Identifier | 1 | Target unit/device identifier |
| Function Code | 1 | Requested Modbus operation |
| Function Data | Variable | Address, quantity, or value |

The client validates transaction ID, protocol ID, Unit ID, function code, and response length before interpreting values.

## Function codes in this workbench

| Function | Operation | Data area |
|---|---|---|
| FC01 | Read Coils | Coils (0xxxx) |
| FC02 | Read Discrete Inputs | Discrete Inputs (1xxxx) |
| FC03 | Read Holding Registers | Holding Registers (4xxxx) |
| FC04 | Read Input Registers | Input Registers (3xxxx) |
| FC05 | Write Single Coil | Coils (0xxxx) |
| FC06 | Write Single Register | Holding Registers (4xxxx) |

Software requests use zero-based PDU offsets. Conventional reference notation (00001, 10001, 30001, 40001) is a separate display convention and is not the raw address field sent in the PDU.

## Raw register values and engineering units

The simulator stores analog values as unsigned 16-bit integers. Its default scale factor is 10. For example, a tank level of 75.0% is encoded as 750. The client decodes it by dividing the raw register value by 10. Modbus does not transmit the engineering unit or tag description; those belong to the application data model.

## Safe learning sequence

1. Read a small range of coils and identify the AUTO, START, and STOP command bits for the Water Tank process.
2. Read discrete inputs and compare controller status with the process overview.
3. Read input registers and decode the scaled process measurements.
4. Read holding registers and inspect setpoint values.
5. Write a harmless setpoint value, then read it back.
6. Use FC05 only with awareness that START and STOP alter the simulated process.
7. Inspect transaction IDs, MBAP header fields, function codes, raw bytes, response time, and exception responses.

This is a Water Tank simulator and learning tool, not a safety-rated control system. Do not expose its write-capable web interface to untrusted networks.
