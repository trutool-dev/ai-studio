# ADR-0005: Design identity and token import

- **Status:** Accepted
- **Date:** 2026-12-06
- **Source:** `tasks.md` §3 (orchestrator)

## Context
The studio has a standard (green) design system, but this app needs a slot-racing identity. Copying tokens into
the app would let them drift from the design source.

## Decision
- Own slot identity, NOT the studio's standard design system: asphalt `#26282c`, wood `#e8d3aa`,
  race red `#d7191f`, white; fonts Titillium Web + Barlow.
- The design agent delivers `tokens.css` and `tokens.ts`; frontend **imports** them via `@design` (never copies).
- PNG icons are generated at frontend build time from the SVGs in `design/icons/` with `@vite-pwa/assets-generator`.

## Consequences
- Single source of truth for tokens and icons; no drift.
- Frontend build depends on the `design/` folder being present.
