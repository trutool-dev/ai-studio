# ADR-0006: GitHub Actions workflows — accepted exception

- **Status:** Accepted
- **Date:** 2026-12-06
- **Source:** `tasks.md` §3 (orchestrator)

## Context
GitHub only reads workflows from `.github/workflows/` at the repository root, which is outside
`projects/Scalextric/` and conflicts with folder ownership (ADR-0001). The repo also hosts healthy's workflows.

## Decision
The devops agent may write **only** `.github/workflows/scalextric-ci.yml` and
`.github/workflows/scalextric-pages.yml` (`scalextric-` prefix, healthy workflows untouched). That copy is
canonical and is not duplicated in `devops/`; `devops/DEPLOY.md` documents it.

## Consequences
- CI/CD works with no copy drift.
- Any other change outside `projects/Scalextric/` requires Antonio's approval.
- Healthy's `ci.yml` still runs on Scalextric PRs (no path filter); fixing that is outside this exception
  (open question §9.4 in `tasks.md`).
