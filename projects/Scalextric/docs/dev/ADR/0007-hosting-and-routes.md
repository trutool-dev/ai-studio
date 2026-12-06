# ADR-0007: Hosting and routes

- **Status:** Accepted (subpath and branch strategy implemented by devops, DO-2; repo is public, so Pages is available)
- **Date:** 2026-12-06
- **Source:** `tasks.md` §3 (orchestrator)

## Context
GitHub Pages serves a single site per repository, and the repo will host more than one project.

## Decision
- Publish the app under `https://trutool-dev.github.io/ai-studio/scalextric/`.
- Vite reads `base` from `VITE_BASE` (`/` locally; `/ai-studio/scalextric/` in the Pages workflow).
- The manifest (`start_url`, `scope`) and the service worker use paths relative to `base`.

- Deployment uses a shared `gh-pages` branch with **one subfolder per project** (`scalextric/` for this app). GitHub Pages source is **"Deploy from a branch" → `gh-pages` / (root)**; `actions/deploy-pages` is **not** used, because each `deploy-pages` run replaces the whole site and would wipe other projects' subpaths.
- Each project's `{project}-pages.yml` publishes only its own subfolder with `projects/Scalextric/devops/scripts/publish-gh-pages.sh` (plain git, no third-party action). The script replaces that folder, leaves sibling folders untouched, writes `.nojekyll`, regenerates the root `index.html` from the existing subfolders and retries on non-fast-forward pushes. Only the deploy job gets `contents: write`.
- A `build-info.json` (commit SHA) is published next to the app; the post-deploy smoke test waits for it before checking manifest, icons and service worker.

## Consequences
- Room for other projects on the same Pages site.
- Every asset/route must be base-relative; hard-coded absolute paths break the deployed build.
- Requires the repo (or plan) to allow Pages; still to be confirmed.

- Projects deploy independently; a broken build in one project never blocks or erases another.
- Rollback: re-run the Pages workflow on a release tag, or `git revert` the `deploy(scalextric)` commit on `gh-pages`.
- `gh-pages` gains one commit per deploy (can be squashed later with an orphan commit if size matters).
- GitHub runs its own `pages-build-deployment` after each push to `gh-pages` (~1 min before the new version is served).
