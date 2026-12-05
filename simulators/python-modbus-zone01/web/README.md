# Water Tank Modbus TCP Learning Workbench

> This workbench is part of the separate Python/PyModbus Water Tank demonstration in the legacy `simulators/python-modbus-zone01/` directory. It is **not the Zone01 irrigation HMI**. Zone01 is implemented separately in JavaScript and uses Modbus TCP port 1503; this Water Tank simulator uses port 1502.

The browser GUI is an engineering and learning client for the Python/PyModbus Water Tank simulator. The Python process model remains authoritative; this Node.js application communicates with it as an independent Modbus TCP client.

## Architecture

```text
Browser UI (HTML / CSS / browser JavaScript)
        | HTTP REST + WebSocket
        v
Node.js / Express
        | Node.js net.Socket (TCP)
        | Modbus TCP frames: MBAP + PDU
        v
Python / PyModbus simulator
127.0.0.1:1502 · Unit ID 1
```

## Run

Start the Python simulator from the repository root in Terminal 1:

```powershell
python -m src.main
```

In Terminal 2:

```powershell
cd web
npm install
$env:WEB_PORT = "3001"
npm start
```

Open `http://127.0.0.1:3001`.

## Learning workbench

- Process Overview: process visualization, measurements, controller status, commands and setpoints.
- Modbus Engineering: manual FC01/FC02/FC03/FC04 reads, FC05/FC06 single writes, data-area reference table and recent request/response byte trace.
- The engineering monitor uses zero-based PDU offsets.
- Analog process values in this simulator use a scale factor of 10.
- Manual writes affect the live simulator. Use caution when writing command coils.

## Native TCP implementation

The Modbus client uses Node.js' built-in `net` module; it does not use a third-party Modbus client package. It creates a TCP socket, constructs the MBAP header and Modbus PDU, writes the frame, buffers incoming TCP chunks until a complete Modbus TCP frame is available, validates the response identifiers, and decodes the PDU.

The current educational client uses one TCP connection per Modbus transaction. This keeps the request/response lifecycle easy to inspect. A persistent connection with a transaction queue and multi-frame parser is a possible later exercise.

## Endpoints

- `GET /api/health`
- `GET /api/zone01 (legacy route name in this standalone workbench; it returns the Water Tank snapshot)`
- `POST /api/zone01/command (legacy route name in this standalone workbench; it commands the Water Tank process)`
- `POST /api/modbus/read` — `{ "functionCode": 3, "address": 0, "quantity": 5 }`
- `POST /api/modbus/write` — `{ "functionCode": 6, "address": 0, "value": 450 }`
- `GET /api/modbus/trace`

The web server defaults to port 3000. Use `WEB_PORT=3001` when the main Web SCADA is also running. Keep this engineering interface on a trusted development network; it is not a safety-rated operator station.
