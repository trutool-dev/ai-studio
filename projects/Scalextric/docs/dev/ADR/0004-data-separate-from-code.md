# ADR-0004: Data separate from code

- **Status:** Accepted
- **Date:** 2026-12-06
- **Source:** `tasks.md` §3 (orchestrator)

## Context
The requirements ask for a per-system track catalog in data files, extendable without touching the engine, and
mention a `data/` folder. Catalog research is owned by the docs agent.

## Decision
- Milestone 1: `frontend/src/data/systems.ts`, a direct port of `reference/systems.js`.
- Milestone 2: the full catalog is written by the docs agent in `docs/data/catalog/{systemId}.json`, with source
  and status (verified / estimated) per piece, validated against a JSON Schema owned by frontend
  (`frontend/src/data/catalog.schema.json`).
- The catalog lives in `docs/data/` (not `data/`) to respect folder ownership (ADR-0001).
- Frontend imports it via the `@catalog` alias; the JSON is bundled, so it works offline.

## Consequences
- Catalog growth does not require engine changes.
- Schema validation becomes the contract between docs (data) and frontend (consumer).
- Deviation from the literal `data/` path in the requirements (open question §9.10 in `tasks.md`).
