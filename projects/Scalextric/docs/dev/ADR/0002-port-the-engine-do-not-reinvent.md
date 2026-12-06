# ADR-0002: The engine is ported, not reinvented

- **Status:** Accepted
- **Date:** 2026-12-06
- **Source:** `tasks.md` §3 (orchestrator)

## Context
`reference/engine.js` is a validated circuit generator. Rewriting it risks subtle geometry and closure bugs.

## Decision
`frontend/src/engine/` is a 1:1 TypeScript translation of `reference/engine.js`: same constants
(`U = π/8`, `TW = 156`, `CLR = 148`), same xorshift PRNG, same order of random-number consumption and the same
short field names (`k`, `len`, `ri`, `r`, `u`, `chord`, `arc`). Equivalence is proven by a **differential test**
(TE-2): for the same seed, the TS engine returns exactly what the JS reference returns.

## Consequences
- The reference engine is the oracle and is never modified.
- Refactors and improvements are allowed only after the differential test passes, and only while it keeps passing.
- From Milestones 3–5 the differential test stays frozen for the `loop` and `eight` modes.
- Short, terse field names are kept on purpose, trading readability for porting fidelity.
