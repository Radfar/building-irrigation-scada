> **DOCUMENT STATUS: PROPOSED API TARGET — NOT A COMPLETE DESCRIPTION OF CURRENT ENDPOINTS**
>
> This document describes a target observation envelope and proposed API behavior. Verify each endpoint against the active Express routes and driver implementation before treating it as implemented.

# API Contract — Phase 1

## Normalized observation envelope

```json
{
  "tagName": "Z04_MOISTURE",
  "value": 38.2,
  "engineeringUnit": "%",
  "sourceSystemId": "node-red-zone04",
  "protocol": "MQTT",
  "sourceTimestamp": null,
  "receivedTimestamp": "2026-10-23T12:00:00.000Z",
  "quality": "GOOD",
  "qualityReason": null
}
```

This is a target contract, not a description of the current response from every endpoint.

## Proposed health endpoint

A future `GET /api/health` should report API, PostgreSQL, and each source independently. Do not use `GET /api` success as evidence of DB/PLC health. Until a source-specific check exists, report `UNKNOWN`, not `CONNECTED`.

## Current endpoints (verify before relying on this list)

`/api`, `/api/equipment`, `/api/tags`, `/api/tags/:tagName/value`, `/api/zone3`, `/api/live`, `POST /api/zone3/command`, `/api/zone4`.

Suggested errors: `400` invalid request; `404` unknown tag/resource; `409` interlock violation; `502` upstream rejection; `503` required integration unavailable; `500` unexpected internal failure. Never expose stack traces, credentials, or raw DB errors to the browser.

## Units

The earlier proposal specifies US customary units: flow gpm, volume gal, pressure psi, temperature °F, duration s, and % for moisture, level, valve position and pump speed. This proposal is not evidence that all current source adapters or database tags have been converted. Confirm the unit registry and mappings before implementation.
