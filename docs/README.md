# Engineering Documentation

This index is the entry point for engineering documentation in the Industrial Water Management repository. It distinguishes project intent, draft requirements, implementation evidence and historical material. A document's presence in Git does not make it an approved specification.

## Start here

1. Read the [project architecture and six-zone status register](01-project/zone-architecture-and-status.md).
2. Review the [common irrigation-zone FDS](03-process-model/FDS-common-irrigation-zone.md) for intended process behavior.
3. Review the [common irrigation-zone ICD](04-interfaces/ICD-common-irrigation-zone.md) for logical signals and interface boundaries.
4. Check [current implementation findings](current-implementation.md) and [test evidence](testing/README.md) before assuming a requirement is implemented or verified.

## Document register

| Document | Purpose | Status / authority |
|---|---|---|
| [Zone architecture and status](01-project/zone-architecture-and-status.md) | Six-zone target, implementation state and Water Tank boundary | Project architecture register; status snapshot |
| [Common irrigation-zone FDS](03-process-model/FDS-common-irrigation-zone.md) | Vendor-neutral process behavior | Draft for Review; not approved |
| [Common irrigation-zone ICD](04-interfaces/ICD-common-irrigation-zone.md) | Logical signals, directions and interface rules | Draft for Review; not approved |
| [Historian](HISTORIAN.md) | PostgreSQL historian design and operating notes | Implementation documentation; verify against live schema |
| [Current implementation review](current-implementation.md) | Source-based observations and design findings | Review note; not a normative specification |
| [Learning journal](learning-journal.md) | Engineering learning notes and investigation history | Informational; not normative |
| [Zone04 MQTT broker discovery](zone04-mqtt-broker-discovery.md) | Zone04 discovery behavior and network requirements | Zone-specific implementation note |
| [Zone02 validation record](testing/zone02-moisture-control-validation.md) | Recorded Zone02 moisture-control test | Test evidence for the stated simulator setup only |
| [Document control](standards/document-control.md) | Status, revision and evidence conventions | Draft project documentation standard |
| [Media index](media/README.md) | Screenshots and demonstration evidence | Supporting media |

## Contract folder — historical and proposed documents

The `contract/` folder currently contains documents from earlier iterations. They are **not a parallel source of truth**:

- `common-foundation-contract-v0.2.md`: historical draft; useful for design history, but not approved and not the current implementation specification.
- `PLC_INTEGRATION_CONTRACT.md`: legacy reduced `ZX_*` contract; superseded by the common FDS/ICD drafting process.
- `common_contract.md`: archived generated-workspace note; not an engineering contract.
- `api-contract.md`: proposed API target; explicitly not a complete description of current endpoint behavior.

Do not generate or restore the legacy contract. `generate_contract.py` has been retired because it overwrote the legacy PLC contract with an incomplete tag list.

## Evidence and authority rules

- **Approved** requirements are the normative project baseline.
- **Draft / In Review** documents are proposals and must not be treated as approved requirements.
- **Implemented, not verified** means code exists but acceptance evidence is missing.
- **Verified** requires traceable source inspection, reproducible test evidence or observed runtime behavior.
- Simulator tests do not establish physical commissioning, sensor calibration or safety certification.
- Protocol-specific names and register/object mappings do not redefine the vendor-neutral process semantics.

## Intended document organization

```text
docs/
├── README.md
├── 01-project/
├── 02-architecture/
├── 03-process-model/
├── 04-interfaces/
├── 05-database/
├── 06-integrations/
├── 07-hmi-and-api/
├── 08-testing/
├── 09-operations/
├── 10-engineering-decisions/
├── standards/
└── media/
```

Only create a folder when there is real material to place in it. Avoid empty folders and duplicate specifications.


## Zone01 and Water Tank simulator documentation

- Zone01 is the JavaScript irrigation simulator at `server/simulators/modbus/` (default Modbus TCP `127.0.0.1:1503`, Unit ID 1). Its interface is documented in [`04-interfaces/zone01-modbus-map.md`](04-interfaces/zone01-modbus-map.md).
- The Python/PyModbus Water Tank simulator is a separate demonstration at the legacy path [`simulators/python-modbus-zone01/`](../simulators/python-modbus-zone01/). Despite the directory name, it is not Zone01. Its README and learning documents describe the tank/pump/valve process on `127.0.0.1:1502`, Unit ID 1.
- Never use the Water Tank register map as the Zone01 Modbus map.
