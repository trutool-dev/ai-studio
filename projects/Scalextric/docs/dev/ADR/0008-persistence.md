# ADR-0008: Persistence

- **Status:** Accepted
- **Date:** 2026-12-06
- **Source:** `tasks.md` §3 (orchestrator)

## Context
The app is fully static with no backend or accounts; all user state lives on the device. Saved circuits must
redraw without re-running the search.

## Decision
A single Zustand store persisted to `localStorage` under key `scalextric:v1`, with a `version` for migrations.
It holds: active system, inventory per system, radii per system, conditions, selected circuit types, saved
circuits and build step per circuit. Saved circuits are stored **in full** (`systemId`, radii used, `seq`,
`start`, `mode`, `len`, `w`, `h`, `zones`, `supports`).

## Consequences
- Saved circuits render instantly and offline (acceptance criterion 9).
- Schema changes need a store `version` bump and a migration.
- Data from the reference app is not migrated (different origin).
- State is per-device; no sync.
