# ADR-0001: Folder layout — write only in your own folder, read siblings via declared aliases

- **Status:** Accepted
- **Date:** 2026-12-06
- **Source:** `tasks.md` §3 (orchestrator)

## Context
The studio rule says each agent works ONLY in its assigned folder. Several agents still need read access to
sibling folders: frontend needs design tokens, tests needs the engine and the reference oracle, and from
Milestone 2 frontend needs the catalog produced by docs.

## Decision
The rule is interpreted as a **write** restriction. Read-only cross-folder imports use explicit aliases
(Vite `resolve.alias` + `tsconfig` `paths`), never loose relative paths:

| Alias | Target | Consumer |
|-------|--------|----------|
| `@design` | `projects/Scalextric/design/` | frontend (tokens, source icons) |
| `@engine` / `@data` | `projects/Scalextric/frontend/src/engine` \| `data` | tests |
| `@catalog` | `projects/Scalextric/docs/data/` | frontend (Milestone 2+) |
| `@reference` | `projects/Scalextric/reference/` | tests (oracle) |

Folder ownership: orchestrator (`requirements.md`, `tasks.md`, `PROJECT_STATUS.md`), `reference/` (read-only for
everyone), `design/`, `frontend/`, `tests/`, `devops/`, `docs/` — each owned by the agent of the same name.

## Consequences
- Ownership stays clear; every cross-folder dependency is visible in one place (the alias config).
- An agent that needs a change in another agent's folder records it as a new task; the orchestrator assigns it.
- The only write exception is the GitHub Actions workflows (see ADR-0006).
