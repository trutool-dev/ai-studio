# SlotCircuit — architecture

Scope: what exists in `frontend/src` at Milestone 1 (`v0.1.0`, unreleased). Decisions are recorded in [ADR/](ADR/).

## Overview

```
 UI (React)                                   pure TypeScript (no React, no DOM)
 ┌───────────────────────────────┐            ┌──────────────────────────────┐
 │ screens/  Pieces · Circuits · │            │ data/    SYSTEMS, PRESETS    │
 │           Build               │──reads────►│ engine/  buildTypes, walk,   │
 │ components/ PlanView, TopBar… │            │          attempt, trace,     │
 │ hooks/   useSearch, usePanZoom│            │          metrics, runSearch  │
 │ state/   store (persisted),   │            │ plan/    geom, labels,       │
 │          ui (session)         │            │          format, share       │
 └──────────────┬────────────────┘            └──────────────▲───────────────┘
                │ postMessage(SearchRequest)                 │
                ▼                                            │
        worker/search.worker.ts ── runSearch ────────────────┘
```

| Folder | Role |
|--------|------|
| `data/` | `systems.ts`: 4 track systems ported 1:1 from `reference/systems.js` (Sport/Digital/ARC, Classic, Exin, SCX). `presets.ts`: example inventory, basic set, zero. |
| `engine/` | 1:1 port of `reference/engine.js` (ADR-0002) plus `metrics.ts` and `search.ts`. Public API in `engine/index.ts`. |
| `worker/` | Module Web Worker that runs `runSearch` and posts its events. |
| `plan/` | Pure drawing geometry (`geom`, `segBox`, `label`), Spanish number/label formatting, build-list text and share. |
| `state/` | Zustand stores: `store.ts` (persisted), `ui.ts` (session), `entries.ts` (circuit view-model + sorts), `modes.ts` (circuit types and their requirements). |
| `hooks/` | `useSearch` (worker lifecycle), `usePanZoom` (gestures), `useWakeLock`, `useCurrent`, `useMediaQuery`. |
| `components/`, `screens/` | UI. `App.tsx` is the shell. |

Units (ADR-0003): millimetres; heading `h` and curve angle `u` in units of 22.5° (`U = π/8`). The UI converts to
cm/m/degrees in `plan/format.ts`.

## Engine

Ported function by function with the same constants (`U`, `TW = 156` mm track width, `CLR = 148` mm clearance),
xorshift PRNG, random-number consumption order and short field names. Equivalence with the reference is enforced by
the differential tests in `tests/unit/engine.*.test.ts`.

- `buildTypes(system, R)` turns a system's pieces into `TrackType[]` (kind `S` straight, `C` curve, `X` crossing,
  `P` support), applying the per-system radii `R[0..3]` (radius to track centre).
- `attempt(T, inv, options, seed, budget, mode)` tries to build one circuit with `walk`:
  - `loop`: one closed lap, no self-crossing.
  - `eight`: figure of eight through the crossing piece (two half-walks around it).
  - `bridge`: figure of eight with one over-pass; `bridgeCheck` places the elevated zone and counts supports
    (requires ≥ 4 supports; ramp length per system, `ramp` in `systems.ts`).
- `shapeKey` deduplicates circuits; `trace` produces the drawable segments; `metrics` computes curve runs, longest
  straight, right-hand pieces and the «Recomendados» score.

A `Circuit` is `{ mode, start, seq: [typeIndex, dir][], len, w, h, zones, supports }`.

Known engine issue inherited on purpose from the reference: BUG-001 in `tests/BUGS.md`.

## Search (ADR-0009)

`engine/search.ts#runSearch` is the reference's inline worker loop extracted as a pure function: 15 000 ms max,
150 unique circuits max, node budget 2500 per attempt, seed `seed + n * 104729`, modes in rotation, dedup by
`shapeKey`. Events: `found`, `prog` (every 25 attempts), `done`.

`hooks/useSearch.ts` owns a single worker for the app:
- builds the `SearchRequest` from the store (system, radii, inventory, conditions, enabled and available modes);
- batches results every 250 ms into `ui.found` and auto-selects the best circuit while there are ≤ 6 results;
- `stopSearch()` terminates the worker; a token discards late messages;
- if the worker cannot be created or errors, it falls back to `runSearch` on the main thread in 60 ms slices.

## State (ADR-0008)

`state/store.ts` — one Zustand store persisted to `localStorage` under key `scalextric:v1` (version 1):

| Field | Content |
|-------|---------|
| `systemId` | active system |
| `inventory` | counts per system and piece id (falls back to the example preset) |
| `radii` | radius overrides per system (falls back to `SYSTEMS[].R`) |
| `conditions` | table width/depth (cm), min pieces, fit tolerance (mm), allow right-hand curves |
| `modes` | `loop` / `eight` / `bridge` enabled |
| `saved` | full saved circuits (`Circuit` + `systemId`, radii used, `key`, `savedAt`) — drawable without searching again |
| `buildStep` | build step per circuit id (`systemId:shapeKey`) |
| `current` | last opened circuit (resume build after reload) |
| `follow` | Build mode: centre the plan on the current piece |

Every read goes through `sanitize()` (invalid fields fall back to defaults) and a storage wrapper that never throws
(private mode, quota, corrupt JSON). No migrations yet.

`state/ui.ts` holds non-persisted session state: active tab, search results/progress/status, inventory at search
time (for the uses/have/spare table), sort, toasts.

## Plan

`PlanView` renders an SVG (`PlanLayers`: board, asphalt, lanes, kerbs, joints, start line, direction arrow,
crossing mark, elevated sections with supports; in Build mode the current piece is red with white end caps, placed pieces stay normal and pending ones are dimmed).
Visual spec: `design/DESIGN.md` §5.

`usePanZoom` implements gestures with Pointer Events and writes the `viewBox` directly to the DOM (no React
re-render): one-finger pan, two-finger pinch, double tap to fit, mouse wheel, `+` / `−` / fit buttons, zoom
limits 0.5×–8× of the full fit, and `centerOn(box)` used by «Seguir pieza» (animated unless reduced motion).
A tap on a piece (`data-i`) jumps to that build step.

## UI shell

- `< 1000 px`: top bar + one screen + bottom tabs (Piezas · Circuitos · Montar), safe areas respected.
- `≥ 1000 px`: Pieces fixed on the left; Circuits/Build on the right with top tabs.
- Top bar: app name, active system (opens the selector), save ★, share. Share uses the Web Share API with a
  clipboard fallback (`plan/share.ts`) and sends the text build list.
- Build mode keeps the screen on with the Screen Wake Lock API when available.
- Design tokens are imported from `@design` (`tokens.css`, `tokens.ts`); light/dark follows the system (ADR-0005).

## PWA

`vite-plugin-pwa` (Workbox), `registerType: 'prompt'`:
- Manifest: name/short_name `SlotCircuit`, `lang: es`, `display: standalone`, `orientation: any`, icons 64/192/512 +
  maskable 512; `apple-touch-icon` 180 in `index.html`. `start_url` and `scope` are relative to `base` (ADR-0007).
- Precache of the whole build (JS incl. worker, CSS, HTML, woff2 fonts, icons), `navigateFallback: index.html`.
- `components/Toast.tsx#UpdateToast` shows «Lista para usar sin conexión» once cached and
  «Nueva versión disponible · Actualizar» when a new SW is waiting.
- Fonts are bundled with `@fontsource` (Latin subset): no network requests to font CDNs.

## Aliases (ADR-0001)

| Alias | Target | Used by | Status |
|-------|--------|---------|--------|
| `@design` | `design/` | frontend | in use (`vite.config.ts`, `tsconfig.json`) |
| `@engine`, `@data`, `@frontend`, `@reference`, `@fixtures` | frontend/src, reference, tests/fixtures | tests | in use (`tests/vitest.config.ts`) |
| `@catalog` | `docs/data/` | frontend | planned for Milestone 2; not configured yet |

`docs/data/catalog/*.json` (6 systems, research for Milestone 2) is **not** consumed by the app yet.
