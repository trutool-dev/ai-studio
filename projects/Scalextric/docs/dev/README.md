# SlotCircuit — developer README

SlotCircuit is an installable, fully static PWA that generates closed slot-car circuits from the track pieces the
user owns, draws them to scale and guides the build piece by piece. No backend, no database, no accounts, no AI.
Scalextric track systems are supported as compatible systems; the app name is SlotCircuit (`tasks.md` §9.1).

Status: Milestone 1 (PWA base, `v0.1.0`) is implemented in `frontend/` but **not released or deployed**.
GitHub is not connected yet, no `scalextric-*.yml` workflow exists in `.github/workflows/` and nothing has run in CI.
See [CHANGELOG](../project/CHANGELOG.md) and [ROADMAP](../project/ROADMAP.md).

## Repository layout

```
projects/Scalextric/
├── requirements.md · tasks.md · PROJECT_STATUS.md   orchestrator (scope, plan, status)
├── reference/     read-only oracle: engine.js, systems.js, app-v3.html, engine.smoke-test.js
├── design/        tokens.css / tokens.ts, DESIGN.md, wireframes, source icons (SVG)
├── frontend/      the Vite + React + TypeScript app
├── tests/         Vitest unit suite (separate npm package)
└── docs/          dev/ (this file, ARCHITECTURE, ADR/) · user/ · project/ · data/ (catalog research, Milestone 2)
```

Each agent writes only in its own folder; cross-folder reads go through aliases (ADR-0001).
More detail in [ARCHITECTURE.md](ARCHITECTURE.md) and [ADR/](ADR/).

## Requirements

- Node 22 (`frontend/.nvmrc`, `engines: ">=22"`), npm.
- `design/scripts/check-tokens.ts` needs Node ≥ 22.18 (native TypeScript stripping).

## Run the app

```bash
cd projects/Scalextric/frontend
npm ci
npm run dev          # Vite dev server at http://localhost:5173
```

The service worker is disabled in dev (`devOptions.enabled: false`). To test install and offline behaviour, use a
production build:

```bash
npm run build        # icons → tsc -b → vite build (output in dist/)
npm run preview      # serves dist/ with the service worker
```

Other scripts: `npm run typecheck`, `npm run lint`, `npm run icons`.

- `npm run icons` (also the first step of `build`) generates the PWA PNGs into `public/icons/` from
  `design/icons/*.svg` with `@vite-pwa/assets-generator`. `public/icons/` is git-ignored.
- `VITE_BASE` sets Vite's `base`. Default `/`; the planned GitHub Pages build uses `/ai-studio/scalextric/`
  (ADR-0007). Manifest `start_url`/`scope` and icon paths are relative, so they follow `base`.

## Run the tests

```bash
cd projects/Scalextric/tests
npm ci
npm test             # vitest run (unit/)
npm run test:coverage
```

The tests import the code under test through aliases (`@engine`, `@data`, `@frontend`, `@design`, `@reference`) —
see `tests/vitest.config.ts`. The suite covers the differential test TS engine vs `reference/engine.js`, closure and
non-crossing properties, acceptance criterion 1 in Node, data, plan geometry and the store. Coverage threshold: 80 %.
Known issues are tracked in `tests/BUGS.md`.

The `test:e2e` / `test:e2e:py` scripts are declared but there are no e2e specs or Playwright config yet
(TE-7..TE-9 pending).

## Deployment

Not live. Planned: GitHub Pages via GitHub Actions at `https://trutool-dev.github.io/ai-studio/scalextric/`
(ADR-0006, ADR-0007). Blocked on connecting GitHub (M-1) and enabling Pages (M-2); workflows and
`devops/DEPLOY.md` are pending (DO-1..DO-4).

## Conventions

- Code in English, comments in Spanish, UI in Spanish.
- Conventional commits, one PR per task, merge to `main` through PR (root `CLAUDE.md`).
- `reference/` is never modified. Engine changes must keep the differential test green (ADR-0002).
