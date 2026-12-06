# ADR-0007: Hosting and routes

- **Status:** Accepted (provisional — pending confirmation of open question §9.2 in `tasks.md`)
- **Date:** 2026-12-06
- **Source:** `tasks.md` §3 (orchestrator)

## Context
GitHub Pages serves a single site per repository, and the repo will host more than one project.

## Decision
- Publish the app under `https://trutool-dev.github.io/ai-studio/scalextric/`.
- Vite reads `base` from `VITE_BASE` (`/` locally; `/ai-studio/scalextric/` in the Pages workflow).
- The manifest (`start_url`, `scope`) and the service worker use paths relative to `base`.

## Consequences
- Room for other projects on the same Pages site.
- Every asset/route must be base-relative; hard-coded absolute paths break the deployed build.
- Requires the repo (or plan) to allow Pages; still to be confirmed.
