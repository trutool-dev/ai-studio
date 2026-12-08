# ADR-0009: Search

- **Status:** Accepted
- **Date:** 2026-12-06
- **Source:** `tasks.md` §3 (orchestrator)

## Context
In the reference app the search loop lives in an inline worker inside `app-v3.html`. The new app needs it in a
module Web Worker and in a main-thread fallback, and tests need to run it in Node.

## Decision
Extract the loop into a pure function `runSearch` in `src/engine/search.ts`, shared by the worker and the
main-thread fallback. Parameters identical to the reference: 15 000 ms limit, max 150 unique circuits,
`budget` 2500, seed `seed + n * 104729`, rotating modes, deduplication by `shapeKey`.

## Consequences
- One implementation, testable without DOM or workers.
- Results stay comparable with the reference baseline.
- Changing any of these parameters is a behavioural change against the reference baseline.
