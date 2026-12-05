# Python Modbus TCP Water Tank Simulator

> **Important naming note:** This directory is retained at the legacy path `simulators/python-modbus-zone01/` for repository compatibility. Its contents implement the **separate Water Tank demonstration**, not six-zone Zone01. Zone01 is the JavaScript moisture-based irrigation simulator at `server/simulators/modbus/zone01-device.js` and `zone01-process.js`, default Modbus TCP endpoint `127.0.0.1:1503`, Unit ID 1.

> **Canonical source:** [Radfar/industrial-water-modbus-simulator](https://github.com/Radfar/industrial-water-modbus-simulator). This directory is an integration copy of that standalone Python/PyModbus Water Tank project. Develop the Water Tank implementation in its canonical repository first, then synchronize this copy deliberately. Do not edit both copies independently.

## Purpose and process

The Python application simulates a pump transferring water through a control valve into a storage tank. It exposes commands, setpoints, controller status and process measurements over Modbus TCP to independent clients, including the dedicated Water Tank SCADA driver and the optional learning workbench.

It is not the moisture-based irrigation process used by Zone01, and its tank-level setpoints, process state, commands and register map must not be used as Zone01 data.

## System boundary

```mermaid
flowchart TD
    A["Python Water Tank process model and command processor"] --> B["PyModbus TCP server"]
    B -->|"Modbus TCP :1502 / Unit ID 1"| C["Water Tank SCADA Modbus client"]
    B -->|"Modbus TCP :1502 / Unit ID 1"| D["PySide6 desktop GUI"]
    C --> E["Node.js / Express Water Tank API"]
    E --> F["Water Tank HMI page"]
    G["Zone01 JavaScript irrigation simulator :1503"] --- H["Separate Zone01 Modbus SCADA driver"]
```

The Python server and its clients are independent from the Zone01 JavaScript server and client. Do not start both simulators on the same TCP port.

## Current implementation

- Python process model, command processor, Modbus register map and PyModbus server.
- PySide6 desktop GUI for process operation and Modbus monitoring.
- Node.js web learning workbench under `web/`, using the built-in `net` module to construct and inspect Modbus TCP requests.
- Default Python server endpoint: `127.0.0.1:1502`, Unit ID `1`.
- Default web workbench endpoint: `127.0.0.1:3000` (change with `WEB_PORT` if the main SCADA is already using that port).

The Python simulator's register names retain the historical `Z01_` prefix in this copy. That naming is a legacy artifact and does **not** make this process Zone01 or align its register map with the Zone01 irrigation map.

## Requirements

- Python 3.15.2 (initial development environment; use the version validated by the canonical project if it differs).
- PyModbus 3.16.1.
- PySide6 for the desktop GUI.

## Setup

From this directory:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

## Run the Python Water Tank server

From this directory, with the virtual environment active:

```powershell
python -m src.main
```

The server listens on `127.0.0.1:1502`, Unit ID `1`. The runtime executes a nominal 500 ms scan. Press Ctrl+C to stop.

## Run the desktop GUI

From this directory, with the virtual environment active:

```powershell
python -m gui.main
```

Use **Start Simulator** to launch the Python server as a child process. The GUI connects to `127.0.0.1:1502`, Unit ID 1, as a Modbus TCP client. It does not access or duplicate the process model directly.

## Run the Node.js Modbus learning workbench

Start the Python server in Terminal 1. In Terminal 2:

```powershell
cd web
npm install
$env:WEB_PORT = "3001"
npm start
```

Open `http://127.0.0.1:3001`. The workbench connects to the Python server at `127.0.0.1:1502`, Unit ID 1, by default. See [the web workbench guide](web/README.md) and [Modbus TCP learning guide](docs/modbus-web-learning-guide.md).

## Verify communication and tests

With the Python server running, the standalone Modbus client check can be executed from this directory:

```powershell
python -m src.client_check
```

Run the unit tests:

```powershell
python -m unittest discover -s tests -v
```

The test suite covers register-map definitions and scaling, device configuration and access permissions, water-process calculations, manual/automatic command processing, interlocks, fault handling and runtime integration. Unit tests do not require a live Modbus server.

## Process model and limitations

- The process models a pump, valve, flow measurement and storage-tank level.
- The pump/flow model is a simplified linear approximation, not a hydraulic pump/system curve.
- No tank outflow, source-low protection, VFD ramp or independent physical run feedback is modelled.
- RUNNING is a controller decision. RUN_FEEDBACK is derived from simulated pump frequency and is not independent physical feedback.
- Analog values use unsigned 16-bit registers with a default scale factor of 10.
- Modbus addresses are zero-based PDU offsets.
- The server binds to loopback by default. Do not expose this development simulator or its write-capable GUI to an untrusted network.

## Project boundary

| System | Process | Implementation | Default endpoint |
|---|---|---|---|
| Zone01 | Moisture-based irrigation zone | JavaScript process + Modbus device server | `127.0.0.1:1503`, Unit ID 1 |
| Water Tank | Pump / valve / storage tank | Python process + PyModbus server | `127.0.0.1:1502`, Unit ID 1 |

The two rows are separate demonstrations. A test of this Python Water Tank simulator does not verify Zone01.
