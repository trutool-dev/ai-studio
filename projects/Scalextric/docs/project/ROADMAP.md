# Roadmap — SlotCircuit

Each milestone ships working and deployed, with a PR to `main` and a version tag (ADR-0010).
Detailed tasks in `tasks.md` §5; acceptance criteria in `requirements.md`.

| Milestone | Version | Status |
|-----------|---------|--------|
| 1 · PWA base | 0.1.0 | Implemented locally, not deployed |
| 2 · Full catalog | 0.2.0 | Catalog research in progress (`docs/data/catalog/`) |
| 3 · Bridges and levels | 0.3.0 | Planned |
| 4 · Spectacular circuits | 0.4.0 | Planned |
| 5 · Real circuits | 1.0.0 | Planned |

Before 0.1.0 can be released: connect GitHub, enable GitHub Pages, add the CI and Pages workflows, e2e tests on a
390 px mobile viewport and offline (TE-7, TE-8), and post-deploy checks (DO-1..DO-4).

## Milestone 2 — Full catalog (0.2.0)
- Catalog for all systems with data (Sport, Classic, Exin, SCX, Compact 1:43, Micro 1:64), one JSON file per
  system, every piece with source and status (verified / estimated); unsupported systems listed with the reason.
- Four piece groups: geometry track, special track, elevation, borders and decoration.
- Compatibility warnings (e.g. Classic ↔ Sport only with C8222; no mixing of scales).
- Inventory search by name or reference, «Ver catálogo completo», commercial set presets.
- «Añadir pieza personalizada» (length, or radius + angle, or height) used by the engine.
- Build mode step for borders and decoration.
- Acceptance criterion 5.

## Milestone 3 — Bridges and levels (0.3.0)
- Several bridges and up to 3 levels, including stacked bridges; each crossing solved as flat (crossing piece) or
  grade-separated.
- Height per joint with minimum clearance per system and configurable maximum ramp slope.
- Support count per height, checked against the inventory.
- Plan with height shading and labels in cm; build mode tells the support height per joint; optional side profile.
- New conditions: available clearance height and maximum slope.
- Acceptance criteria 3 (complete) and 4.

## Milestone 4 — Spectacular circuits (0.4.0)
- Special pieces placed by the engine: loops, jumps, banked curves, Side Swipe, chicanes, pit lane, lane changers,
  start straight / powerbase.
- Explainable «spectacle» score with a one-line reason
  (e.g. «2 puentes, peralte en la curva 3, recta de 2,1 m antes de la horquilla»); «Espectaculares» type and sort.
- Acceptance criterion 7.

## Milestone 5 — Real circuits (1.0.0)
- Library of simplified real F1 layouts drawn by the team: Monza, Spa-Francorchamps, Silverstone, Monaco,
  Barcelona-Catalunya, Suzuka, Interlagos, Red Bull Ring, Hungaroring, Zandvoort, Imola, Jarama. Names only, no logos
  or official images.
- Shape-guided search scaled to the table, similarity shown as %, real silhouette overlaid on the plan;
  «Circuitos reales» type and «Más parecidos al real» sort.
- Full regression of the 9 acceptance criteria; acceptance criterion 6.

## Out of scope
Backend, database, accounts, AI, push notifications, driving/lap-time simulation, mixing scales in one circuit.
Publishing to Google Play / App Store is a possible later phase (TWA or Capacitor).
