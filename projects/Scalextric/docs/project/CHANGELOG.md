# Changelog

All notable changes to SlotCircuit are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - Unreleased

Milestone 1 — PWA base. Implemented locally; not yet tagged or deployed (GitHub not connected, CI and Pages
workflows not created or run).
Known issue: BUG-001 — in some Classic / Exin bridge circuits a point of the lower pass falls a few millimetres
inside the bridge ramp (inherited from the reference engine; see `tests/BUGS.md`).

### Added
- Installable PWA «SlotCircuit» (Vite + React + TypeScript), Spanish UI, mobile first, light/dark theme following
  the system.
- Track systems: Scalextric Sport / Digital / ARC, Classic, Exin and SCX, with recognition hints.
- Inventory per system with piece drawings, − / + counters and presets (example inventory, basic oval set, zero).
- Per-system radius adjustment with reset to reference values.
- Circuit generation in a Web Worker (main-thread fallback): simple loops, figure of eight with flat crossing,
  figure of eight with one bridge; up to 15 s, stoppable, live results; conditions for table size, minimum pieces,
  fit tolerance and right-hand curves; circuit types disabled with reason when the inventory cannot build them.
- Generation engine ported 1:1 from the reference app, covered by differential tests against the reference.
- Gallery sorted by recommended, longest, most technical, most compact or saved.
- Scale SVG plan with pinch zoom, one-finger pan, double tap to fit, + / − / fit buttons and mouse wheel; circuit
  stats (lap length, footprint, longest straight, curve runs or supports needed).
- Build mode: step by step with current piece highlighted, «Seguir pieza» auto-centring, left/right and support
  hints, crossing 1st/2nd pass, tap a piece to jump, progress bar, remembered step, screen wake lock, full step
  list and uses / have / spare table.
- Saved circuits (★) stored in full and drawable offline; share the build list via Web Share API with clipboard
  fallback.
- Offline support: precached app and bundled fonts, «Lista para usar sin conexión» notice and
  «Nueva versión disponible · Actualizar» update prompt.
- Desktop layout from 1000 px: pieces on the left, circuits / build on the right.
- Local persistence in `localStorage` (`scalextric:v1`) with validation of stored data.
