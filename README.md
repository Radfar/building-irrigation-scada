# Industrial Water Management — Web SCADA

A multi-vendor industrial and building automation testbed built around a custom browser-based SCADA/HMI. The platform is designed to integrate PLCs, edge devices and protocol simulators through a common Node.js backend and PostgreSQL historian.

> **Project status:** This repository is an engineering testbed, not a production-ready or safety-certified control system. The six-zone architecture below is the project target; not all six zones are implemented yet.

## Architecture

The browser HMI communicates with the Node.js/Express API. Protocol-specific drivers acquire data from controllers and simulators; the backend normalizes observations and persists selected values in PostgreSQL.

```mermaid
flowchart TB
  subgraph ZONES["Six-zone integration target"]
    Z1["Zone 01 — JavaScript irrigation simulator / Modbus TCP"]
    Z2["Zone 02 — Rockwell Micro850"]
    Z3["Zone 03 — CODESYS SoftPLC"]
    Z4["Zone 04 — ESP8266 / IoT Edge"]
    Z5["Zone 05 — BACnet/IP"]
    Z6["Zone 06 — CompactLogix 5380"]
  end
  subgraph PLATFORM["Common platform"]
    DRV["Protocol drivers and normalization"]
    API["Node.js / Express API"]
    HMI["Browser HMI — HTML, CSS, vanilla JS"]
    DB[("PostgreSQL historian")]
  end
  Z1 --> DRV
  Z2 --> DRV
  Z3 --> DRV
  Z4 --> DRV
  Z5 --> DRV
  Z6 --> DRV
  DRV --> API
  API <--> HMI
  API <--> DB
```

The Python/PyModbus Water Tank simulator is a separate process demonstration and is **not Zone01**. Zone01 is implemented by the JavaScript irrigation process and Modbus TCP device simulator under `server/simulators/modbus/`. The Python simulator and its detailed engineering GUI remain a separate Water Tank demonstration.

## Six-zone architecture and implementation status

| Zone | Target technology / interface | Status at this branch baseline |
|---|---|---|
| 01 | JavaScript irrigation process simulator with Modbus TCP interface and common zone behavior | **Implemented on `main`; process-model and isolated Modbus driver smoke tests recorded as passing; local end-to-end API/HMI/PostgreSQL validation remains a separate acceptance step.** |
| 02 | Rockwell Micro850 / EtherNet/IP | Driver and integration code exist. |
| 03 | CODESYS SoftPLC / OPC UA | Driver and PLC reference material exist. The committed ST files are reference material, not proof of a currently verified native project. |
| 04 | ESP8266 IoT Edge / MQTT | MQTT integration and broker discovery code exist. |
| 05 | BACnet/IP device simulator | BACnet client and simulator code exist. |
| 06 | CompactLogix 5380 / FTDS and Logix Echo | **Planned.** No Zone06 implementation is present in this repository baseline. |

See [the zone architecture and status register](docs/01-project/zone-architecture-and-status.md) for boundaries, code references and the distinction between current implementation and target design.

## Water Tank simulator — separate demonstration

The Python Water Tank process simulator models a tank, pump, valve and flow process over Modbus TCP. It is not part of the six-zone irrigation comparison. Its current repository path, `simulators/python-modbus-zone01/`, is a legacy/misleading directory name; the contents are the Water Tank simulator and its learning workbench, not the Zone01 field device. Do not infer Zone01 identity from that folder name.

The Water Tank page uses its own `js/water-tank.js`, `/api/water-tank` route and Modbus driver. Its Python Modbus server listens on `127.0.0.1:1502` (Unit ID 1). Zone01 uses the JavaScript Modbus TCP device simulator at `server/simulators/modbus/zone01-device.js` on `127.0.0.1:1503` (Unit ID 1), its own Node.js client/driver, `js/zone01.js`, `/api/zone01`, and its own historian observations. These are separate processes, register maps and configuration namespaces.

## Technology stack

| Layer | Technology |
|---|---|
| HMI frontend | HTML5, CSS3, vanilla JavaScript |
| Backend | Node.js, Express |
| Historian / configuration | PostgreSQL |
| Industrial and building protocols | Modbus TCP, EtherNet/IP, OPC UA, MQTT, BACnet/IP |
| PLC / simulation environments | Rockwell CCW / Micro800, CODESYS, Python simulators |
| Edge device | ESP8266 |

## Documentation

Start with the [engineering documentation index](docs/README.md).

- [Six-zone architecture and implementation status](docs/01-project/zone-architecture-and-status.md)
- [Common irrigation-zone FDS — Draft for Review](docs/03-process-model/FDS-common-irrigation-zone.md)
- [Common irrigation-zone ICD — Draft for Review](docs/04-interfaces/ICD-common-irrigation-zone.md)
- [Current implementation review](docs/current-implementation.md) — source-based review; check its scope and date before relying on it
- [Historian documentation](docs/HISTORIAN.md)
- [Testing and evidence](docs/testing/README.md) — includes the Zone01 process-model unit-test record
- [Document control rules](docs/standards/document-control.md)

The FDS and ICD remain drafts. They must be reconciled with the active implementations and the unresolved process decisions before being approved as the common contract.

## Getting started

### Prerequisites

- Node.js and npm
- PostgreSQL
- Python 3 for the standalone Python simulator(s)
- The relevant PLC runtimes, protocol endpoints or device simulators for the zones being tested
- Mosquitto for the MQTT integration

### Install and run

```bash
npm install
npm start
```

Configure the database and protocol endpoints using the environment variables read by the server. Refer to the relevant driver, simulator and integration documentation for zone-specific configuration. Do not apply database migrations blindly: inspect the target schema, back up the database, and verify migration state first.

The API health endpoint is available at `http://localhost:3000/api`. Serve `index.html` through a local web server (for example, VS Code Live Server) to open the HMI.

## Engineering principles

- Keep controller-side control logic, permissives and protective behavior authoritative.
- Treat HMI commands as requests; distinguish write success from controller acceptance and process feedback.
- Keep process semantics independent of protocol mappings.
- Label simulated, physical, stale and unavailable data distinctly.
- Preserve the Water Tank simulator as a separate demonstration.
- Do not claim a zone or test is verified without reproducible evidence.
- Keep secrets, credentials and private OT network details out of source control.

## Roadmap

1. Finalize and verify the six-zone integration baseline.
2. Mature the Web SCADA/HMI and common data model.
3. Build the MES/ERP integration foundation.
4. Implement analytics, diagnostics and AI-assisted operational insight as a required phase.
5. Integrate Ignition, followed by WinCC OA.

AI analytics and diagnostics are a required stage before the Ignition phase; they are not an optional add-on.
