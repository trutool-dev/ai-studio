# ADR-0010: Versioning and releases

- **Status:** Accepted
- **Date:** 2026-12-06
- **Source:** `tasks.md` §3 (orchestrator)

## Context
The project is delivered in five milestones and must follow Semantic Versioning and studio PR rules.

## Decision
Each milestone closes with a PR to `main`, a GitHub Pages deployment and a git tag:

| Milestone | Tag |
|-----------|-----|
| H1 — PWA base | `v0.1.0` |
| H2 — Full catalog | `v0.2.0` |
| H3 — Bridges and levels | `v0.3.0` |
| H4 — Spectacular circuits | `v0.4.0` |
| H5 — Real circuits | `v1.0.0` |

## Consequences
- Each release maps to one milestone and one CHANGELOG entry (Keep a Changelog).
- Milestone tags are the release points the CHANGELOG and ROADMAP refer to.
