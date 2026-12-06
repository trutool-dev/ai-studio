# ADR-0003: Internal units

- **Status:** Accepted
- **Date:** 2026-12-06
- **Source:** `tasks.md` §3 (orchestrator)

## Context
The engine, data and drawing code must agree on units; the reference already uses a discrete heading model.

## Decision
- Distances in **millimetres**.
- Heading `h` in units of **22.5°** (0..15).
- Curve angle `u` in the same units (1 = 22.5°, 2 = 45°, 4 = 90°).
- The UI converts to cm/m and degrees for display only.

## Consequences
- Integer headings keep closure checks exact and match the reference engine.
- Angles that are not multiples of 22.5° cannot be represented without changing the heading model (relevant to
  custom pieces in Milestone 2; provisionally only multiples of 22.5° are allowed).
