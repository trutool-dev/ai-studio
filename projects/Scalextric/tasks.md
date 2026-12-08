# Tasks — Scalextric (generador de circuitos de slot)

> Generado por el agente orquestador el 2026-12-06 a partir de `requirements.md` (aprobado por Antonio).
> Actualizado 2026-12-06 (cierre de sesión): Hito 1 implementado y verificado en local (33 tareas marcadas);
> pendiente de push, PR, primera ejecución real en GitHub y tag `v0.1.0`. Tareas nuevas en §5 «Seguimiento H1».
> Fuente de verdad del estado: `PROJECT_STATUS.md`. Este archivo define QUÉ hay que hacer, QUIÉN y EN QUÉ ORDEN.
> Código en inglés, comentarios en español, commits en conventional commits, todo cambio por Pull Request.

---

## 1. Resumen del proyecto

PWA 100 % estática y sin conexión que genera circuitos de slot cerrados con las piezas que tiene el usuario,
los dibuja a escala y guía el montaje pieza a pieza. Sin backend, sin base de datos, sin cuentas, sin IA.

Punto de partida: `reference/` contiene una versión funcional validada en un solo HTML:

| Archivo | Qué es | Cómo se usa en el proyecto |
|---------|--------|----------------------------|
| `reference/engine.js` | Motor validado (`buildTypes`, `place`, `walk`, `bridgeCheck`, `shapeKey`, `attempt`, `trace`) | **Se porta 1:1 a TypeScript**. Es el oráculo de los tests diferenciales. No se modifica (salvo correcciones de bug aplicadas a la vez en referencia y port; ver §7). |
| `reference/systems.js` | Datos de 4 sistemas (Sport, Classic, Exin, SCX) | Se porta a `frontend/src/data/systems.ts` con los mismos valores |
| `reference/app-v3.html` | App de referencia (UI escritorio, worker inline, dibujo SVG, métricas) | Referencia de comportamiento para plano, métricas, orden de montaje y búsqueda |
| `reference/engine.smoke-test.js` | Smoke test en Node | Base del test diferencial y de cierre |

Línea base medida hoy (`node reference/engine.smoke-test.js`, 4 s por modo, Sport, inventario de ejemplo, mesa 360 × 240):
loop 20 circuitos únicos, eight 6, bridge 4; ninguno «NO CIERRA». (Medida **antes** de las correcciones de
`firstS` y BUG-002; no se ha vuelto a medir. La verificación vigente es la suite de tests, ver PROJECT_STATUS.)

`reference/` es de **solo lectura** para los agentes especializados. Excepción registrada (2026-12-06): el
orquestador/coordinador corrigió `firstS` (primera pieza recta) y BUG-002 en referencia y port a la vez; el test
diferencial sigue en 0 discrepancias.

---

## 2. Stack tecnológico

| Capa | Tecnología | Notas |
|------|-----------|-------|
| App | Vite + React 18 + TypeScript (strict) | Stack web del agente frontend (no Expo) |
| Estado | Zustand + middleware `persist` (localStorage) | Ya en el stack del agente frontend |
| PWA | `vite-plugin-pwa` (Workbox, `registerType: 'prompt'`) + `@vite-pwa/assets-generator` | Manifest, SW, iconos, aviso de actualización |
| Fuentes | `@fontsource/titillium-web` (600, 700) y `@fontsource/barlow` (400, 500, 600) | Empaquetadas y precacheadas: cero peticiones a Google Fonts |
| Motor y datos | Módulos TypeScript puros (`src/engine/`, `src/data/`), sin React ni DOM | Importables desde Node (tests) y desde el Web Worker |
| Búsqueda | Web Worker de módulo (`new Worker(new URL(...), {type: 'module'})`) + fallback troceado en hilo principal | 15 s máx., detenible, resultados en vivo |
| Plano | SVG generado por React; gestos con Pointer Events propios (sin librería) | Pinch, arrastre, doble toque, botones + / − |
| Tests unitarios | Vitest (TS nativo, mismo pipeline que Vite) | Se elige Vitest sobre Jest por compartir transformación con Vite |
| Tests e2e | `@playwright/test`, viewport móvil 390 × 844 con `hasTouch` | En local se usa el Chrome del sistema (`CHROME_PATH`); en CI, `playwright install chromium` |
| CI/CD | GitHub Actions | Workflows `scalextric-*.yml` |
| Hosting | GitHub Pages: rama `gh-pages` compartida, **una subcarpeta por proyecto** (`scalextric/`), publicada con `devops/scripts/publish-gh-pages.sh` (no `actions/deploy-pages`) | HTTPS, estático, gratis. Fuente de Pages: «Deploy from a branch» → `gh-pages` / (root) |
| Node | 22 (LTS) | `.nvmrc` / `engines` en cada `package.json` |

---

## 3. Decisiones de arquitectura (ADR)

Cada ADR se copiará como archivo en `docs/dev/ADR/` (tarea DC-2).

- **ADR-001 — Disposición de carpetas: cada agente escribe solo en la suya; leer de carpetas hermanas está permitido mediante alias declarados.**
  La regla del estudio («cada agente trabaja SOLO en su carpeta») se interpreta como *escritura*. Las importaciones
  de solo lectura entre carpetas se hacen con alias explícitos (Vite `resolve.alias` + `tsconfig paths`), nunca con
  rutas relativas sueltas:
  - `@design` → `projects/Scalextric/design/` (frontend importa tokens e iconos fuente)
  - `@engine` / `@data` → `projects/Scalextric/frontend/src/engine|data` (tests importa el código a probar)
  - `@catalog` → `projects/Scalextric/docs/data/` (frontend importa catálogo y circuitos reales, desde el Hito 2)
  - `@reference` → `projects/Scalextric/reference/` (tests importa el motor de referencia como oráculo)

  Disposición concreta:
  ```
  projects/Scalextric/
  ├── requirements.md · tasks.md · PROJECT_STATUS.md        ← orquestador
  ├── reference/                                            ← solo lectura (oráculo)
  ├── design/                                               ← agente design
  │   ├── tokens.css          (custom properties, claro/oscuro)
  │   ├── tokens.ts           (mismos valores para SVG/JS, incluye namespace `plan`)
  │   ├── DESIGN.md           (guía, contrastes AA, layout móvil/escritorio)
  │   ├── wireframes/*.svg
  │   └── icons/icon.svg · icon-maskable.svg
  ├── frontend/                                             ← agente frontend (la app Vite)
  │   ├── package.json · vite.config.ts · tsconfig.json · index.html · .gitignore
  │   ├── pwa-assets.config.ts
  │   └── src/
  │       ├── engine/   (motor puro portado)
  │       ├── data/     (sistemas, presets, tipos de datos)
  │       ├── plan/     (geometría de dibujo pura)
  │       ├── worker/   (search.worker.ts)
  │       ├── state/    (store Zustand)
  │       ├── hooks/ · components/ · screens/ · styles/
  │       └── main.tsx · App.tsx
  ├── tests/                                                ← agente tests
  │   ├── package.json (vitest, @playwright/test) · vitest.config.ts · playwright.config.ts
  │   ├── unit/ · e2e/ · e2e-py/ · fixtures/
  │   └── BUGS.md
  ├── devops/                                               ← agente devops
  │   ├── DEPLOY.md · lighthouserc.json · scripts/
  └── docs/                                                 ← agente docs
      ├── dev/ (README, ARCHITECTURE, ADR/) · user/ (USER_GUIDE, FAQ) · project/ (CHANGELOG, ROADMAP)
      └── data/ (Hito 2+: catalog/*.json, real-circuits/*.json, SOURCES.md)
  ```

- **ADR-002 — El motor se porta, no se reinventa.** `frontend/src/engine/` es una traducción 1:1 de
  `reference/engine.js` a TypeScript: mismas constantes (`U = π/8`, `TW = 156`, `CLR = 148`), mismo PRNG xorshift,
  mismo orden de consumo de números aleatorios y mismos nombres cortos de campos (`k`, `len`, `ri`, `r`, `u`, `chord`,
  `arc`) para minimizar el riesgo. La equivalencia se demuestra con un **test diferencial**: para la misma
  semilla el motor TS devuelve exactamente lo mismo que el JS de referencia (TE-2). Mejoras y refactors solo
  después de que el test diferencial pase, y solo si siguen pasándolo (en H3–H5 el diferencial queda fijo para
  los modos `loop` y `eight`).

- **ADR-003 — Unidades internas.** Milímetros para distancias; rumbo `h` en unidades de 22,5° (0..15);
  ángulo de curva `u` en las mismas unidades (1 = 22,5°, 2 = 45°, 4 = 90°). La UI convierte a cm/m y grados.

- **ADR-004 — Datos separados del código.** Hito 1: `frontend/src/data/systems.ts` (port directo de
  `systems.js`). Hito 2: el catálogo completo lo investiga y escribe el agente docs en `docs/data/catalog/{systemId}.json`
  con fuente y estado por pieza, validado contra un JSON Schema que define frontend (`frontend/src/data/catalog.schema.json`).
  El requisito habla de `data/`; se ubica en `docs/data/` para respetar la propiedad de carpetas. Frontend lo
  importa con el alias `@catalog` (los JSON entran en el bundle, así funcionan sin conexión).

- **ADR-005 — Diseño.** Identidad propia del slot (NO el sistema de diseño estándar verde del estudio):
  asfalto `#26282c`, madera `#e8d3aa`, rojo carreras `#d7191f`, blanco; Titillium Web + Barlow. El agente design
  entrega `tokens.css` y `tokens.ts`; frontend los **importa** vía `@design` (no los copia) para evitar deriva.
  Los iconos PNG se generan en el build de frontend desde los SVG de `design/icons/` con `@vite-pwa/assets-generator`.

- **ADR-006 — Workflows de GitHub Actions: excepción aceptada.** GitHub solo lee workflows de
  `.github/workflows/` en la raíz del repo. Decisión: el agente devops queda autorizado a escribir **únicamente**
  `.github/workflows/scalextric-ci.yml` y `.github/workflows/scalextric-pages.yml` (prefijo `scalextric-`, sin tocar
  los workflows de healthy). Esa es la copia canónica (no se duplica en `devops/` para evitar deriva);
  `devops/DEPLOY.md` la documenta. Cualquier otro cambio fuera de `projects/Scalextric/` requiere OK de Antonio.
  Aplicado con OK de Antonio (2026-12-06): `ci.yml` de healthy recibió un filtro `paths: projects/healthy/**`
  (sin cambiar sus jobs). Patrón «un workflow por proyecto con filtro de ruta» documentado en `devops/DEPLOY.md` §2.

- **ADR-007 — Hosting y rutas.** GitHub Pages sirve un único sitio por repositorio. La app se publica en el
  subdirectorio `https://trutool-dev.github.io/ai-studio/scalextric/` para dejar sitio a otros proyectos.
  Vite usa `base` desde `VITE_BASE` (por defecto `/` en local; `/ai-studio/scalextric/` en el workflow). El
  manifest (`start_url`, `scope`) y el service worker usan rutas relativas a `base`.
  **Estrategia de publicación (actualizada 2026-12-06, ver `docs/dev/ADR/0007`):** rama `gh-pages` compartida con una
  subcarpeta por proyecto. Cada `{proyecto}-pages.yml` publica solo su subcarpeta con `publish-gh-pages.sh` (git puro,
  conserva las carpetas hermanas, regenera el `index.html` raíz, reintenta si el push se rechaza). No se usa
  `actions/deploy-pages` porque cada ejecución sustituye el sitio entero y borraría otros proyectos.

- **ADR-008 — Persistencia.** Un único store Zustand persistido en `localStorage` con clave `scalextric:v1`
  y `version` para migraciones: sistema activo, inventario por sistema, radios por sistema, condiciones,
  tipos marcados, circuitos guardados y paso de montaje por circuito. Los **guardados se almacenan completos**
  (`systemId`, radios usados, `seq`, `start`, `mode`, `len`, `w`, `h`, `zones`, `supports`) para que se dibujen sin
  volver a buscar (criterio 9). No se migran datos de la referencia (origen distinto).

- **ADR-009 — Búsqueda.** El bucle de búsqueda de la referencia (worker inline en `app-v3.html`) se extrae a una
  función pura `runSearch` en `src/engine/search.ts`, reutilizada por el worker y por el fallback del hilo principal.
  Parámetros idénticos a la referencia: 15 000 ms, máximo 150 circuitos únicos, `budget` 2500, semilla
  `seed + n * 104729`, modos en rotación, deduplicación por `shapeKey`.

- **ADR-010 — Versionado y entregas.** Cada hito se cierra con PR a `main`, despliegue en Pages y tag:
  H1 `v0.1.0`, H2 `v0.2.0`, H3 `v0.3.0`, H4 `v0.4.0`, H5 `v1.0.0`.

---

## 4. Agentes

### Necesarios
| Agente | Carpeta | Papel en este proyecto |
|--------|---------|------------------------|
| orchestrator | `tasks.md`, `PROJECT_STATUS.md` | Planifica, distribuye, revisa coherencia, actualiza estado |
| design | `design/` | Tokens slot, layout móvil, iconos, especificación visual del plano |
| frontend | `frontend/` | App Vite/React, port del motor y datos, worker, PWA |
| tests | `tests/` | Diferencial motor TS vs referencia, propiedades (cierre, cruces), e2e móvil y sin conexión |
| devops | `devops/` + 2 workflows (ADR-006) | CI, despliegue Pages, Lighthouse |
| docs | `docs/` | Documentación técnica (inglés) y de usuario (español); **investigación de datos** del catálogo (H2) y de circuitos reales (H5) con fuentes |

### No necesarios
backend, database, ai, security, telegram, jailbreak (según requirements: sin servidor, sin BD, sin IA, sin datos personales).

### Solo referencia
apple-design: sus principios (respuesta inmediata, gestos 1:1, safe areas, reduced motion) se usan como checklist
de auditoría en DS-6 / FE-13; sus skills (Expo/Reanimated) **no** se usan.

---

## 5. Tareas por hito

Formato: **ID — Tarea** · Agente · Depende de · Entregable / criterio de aceptación de la tarea.

### HITO 1 — PWA base (v0.1.0)

Objetivo: la app de `reference/` portada a la nueva arquitectura, instalable y sin conexión, con interfaz móvil
(pestañas, zoom, modo Montar, guardados). Debe ejecutarse YA con este nivel de detalle.

#### Design (H1)

- [x] **DS-1 — Tokens de diseño** · design · —
  - `design/tokens.css`: custom properties en `:root` con `color-scheme: light dark` y `light-dark()`, más
    `:root[data-theme=light|dark]` para forzar tema. Colores base del requisito (`--asphalt #26282c`,
    `--wood #e8d3aa`, `--race-red #d7191f`, `--white #ffffff`) y derivados tomados de `reference/app-v3.html`
    (`--bg`, `--ink`, `--mut`, `--line`, `--panel`, `--wood2`, `--asph2` para tramo elevado, `--red-ink` para texto rojo AA).
    Espaciado (4/8/16/24/32/48), radios, tipografía (`--font-title: "Titillium Web"`, `--font-body: Barlow`,
    con fallback `system-ui`), `--touch-min: 44px`, `--input-font: 16px`, duraciones de movimiento que pasan a 0
    con `prefers-reduced-motion`, variables de safe area (`env(safe-area-inset-*)`).
  - `design/tokens.ts`: mismos valores como `export const tokens = {...} as const` y namespace `plan`
    (anchos de vía 156, carriles ±39, pianos ±74, colores de asfalto/carril/piano/juntas/sombra/soporte/resaltado).
  - Aceptación: tabla de contraste en `DESIGN.md` con todos los pares texto/fondo ≥ 4.5:1 (≥ 3:1 en texto grande e
    iconos) en claro y oscuro.
- [x] **DS-2 — Layout móvil y escritorio** · design · DS-1
  - `design/DESIGN.md` (sección Layout) + `design/wireframes/mobile-390-{pieces,circuits,build}.svg` y `desktop-1280.svg`.
  - Barra superior fina (nombre, sistema activo, guardar ★, compartir); pestañas inferiores Piezas · Circuitos · Montar
    con `padding-bottom: env(safe-area-inset-bottom)`; ≥ 1000 px: Piezas fija a la izquierda, Circuitos/Montar a la
    derecha (pestañas solo para la parte derecha). Modo Montar: botones Anterior/Siguiente grandes (≥ 56 px) en la
    zona del pulgar. Fila de inventario: dibujo, nombre, referencia, medida, − / input / + (todo ≥ 44 px).
  - Aceptación: nada supera 390 px de ancho; se documenta el comportamiento del plano (ocupa el alto disponible).
- [x] **DS-3 — Iconos de la app** · design · DS-1
  - `design/icons/icon.svg` (cuadrado, 512 de viewBox) y `design/icons/icon-maskable.svg` (motivo dentro de la zona
    segura del 80 %). Motivo propio (tramo de vía/bandera a cuadros), sin logotipos ni marcas registradas.
  - `theme-color` claro y oscuro documentados en `DESIGN.md`.
- [x] **DS-4 — Especificación visual del plano y de las piezas** · design · DS-1
  - Sección «Plano» en `DESIGN.md`: capas en orden (tablero de madera, sombra, asfalto, pianos en curvas, carriles,
    juntas, salida a cuadros, flecha de sentido, marco de cruce, tramo elevado con sombra y soportes, resaltado rojo
    de la pieza actual, atenuado del resto en Montar). Partir de `drawBig`/`layer` de la referencia.
  - Paleta `look` por sistema para los dibujos de pieza (port de `LOOK` de la referencia) en `tokens.ts`.

#### Frontend (H1)

- [x] **FE-1 — Scaffold de la app** · frontend · — (el alias `@design` se declara aunque DS-1 aún no exista)
  - `frontend/` con Vite + React + TS strict, ESLint, `vite-plugin-pwa`, `zustand`, `@fontsource/titillium-web`,
    `@fontsource/barlow`, `@vite-pwa/assets-generator`. `engines.node >= 22`.
  - `vite.config.ts`: `base: process.env.VITE_BASE ?? '/'`; alias `@design` → `../design`; `worker.format: 'es'`.
  - `tsconfig.json` con `paths` equivalentes. `frontend/.gitignore`: `node_modules`, `dist`, `dev-dist`, `public/icons` generados.
  - `index.html`: `lang="es"`, `viewport` con `viewport-fit=cover`, `theme-color` (claro/oscuro), `apple-touch-icon`.
  - Scripts: `dev`, `build` (`tsc -b && vite build`), `preview`, `typecheck`, `lint`, `icons` (assets-generator).
  - Aceptación: `npm ci && npm run build` sin errores; `npm run typecheck` limpio.
- [x] **FE-2 — Port de datos** · frontend · FE-1
  - `src/data/types.ts`:
    ```ts
    export type PieceKind = 'S' | 'C' | 'X' | 'P';   // recta, curva, cruce, soporte
    export interface PieceDef { id: string; name: string; code: string; k: PieceKind;
      len?: number;   // S, X: mm
      ri?: number;    // C: índice de radio 0..3
      u?: number;     // C: ángulo en unidades de 22,5°
      note?: string; }
    export interface TrackSystem { id: string; name: string; era: string; look: string; how: string;
      R: number[]; ramp: number; pieces: PieceDef[]; }
    ```
  - `src/data/systems.ts`: `export const SYSTEMS: TrackSystem[]` con los 4 sistemas y **los mismos valores** que
    `reference/systems.js` (incluidas notas y referencias).
  - `src/data/presets.ts`: `ej`, `set`, `zero` exactamente como `PRE` en `app-v3.html`.
  - Aceptación: TE-2 comprueba campo a campo que `SYSTEMS` equivale a `reference/systems.js`.
- [x] **FE-3 — Port del motor** · frontend · FE-2
  - Archivos en `src/engine/` (sin imports de React/DOM):
    `constants.ts` (`U`, `TW`, `CLR`), `rng.ts` (`rng`), `geometry.ts` (`place`, `angDiff`), `types.ts`,
    `buildTypes.ts`, `walk.ts`, `bridgeCheck.ts`, `shapeKey.ts`, `attempt.ts`, `trace.ts`, `index.ts`.
  - Interfaces públicas (`src/engine/types.ts`):
    ```ts
    export type Mode = 'loop' | 'eight' | 'bridge';
    export type Dir = 1 | 0 | -1;                       // izq. / recta / der.
    export interface TrackType { id: string; name: string; code: string; k: PieceKind;
      len?: number; ri?: number; r?: number; u?: number; note?: string; chord: number; arc: number; }
    export interface Pose { x: number; y: number; h: number; pts?: [number, number, number, number][]; }
    export interface GenOptions { minN: number; maxN: number; tol: number; allowRight: boolean;
      maxW: number; maxH: number; ramp: number; }   // mm
    export interface Circuit { mode: Mode; start: Pose; seq: [number, Dir][]; len: number; w: number; h: number;
      zones: [number, number][]; supports: number; }
    export interface TraceSeg { t: TrackType; d: Dir; p0: Pose; p1: Pose; s0: number; s1: number; }
    ```
  - Funciones exportadas desde `src/engine/index.ts` con la firma de la referencia:
    ```ts
    buildTypes(sys: TrackSystem, R: number[]): TrackType[]
    attempt(T: TrackType[], inv: number[], o: GenOptions, seed: number, budget: number, mode: Mode): Circuit | null
    export const generate = attempt;   // alias semántico; misma firma (types, inventory, options, seed, budget, mode)
    shapeKey(T: TrackType[], seq: [number, Dir][]): string
    trace(T: TrackType[], seq: [number, Dir][], start: Pose): TraceSeg[]
    ```
    `inv` es un array alineado con `T` (cantidad por índice), como en la referencia.
  - Aceptación: TE-2 (diferencial) en verde; `npm run typecheck` sin `any` implícitos.
- [x] **FE-4 — Métricas y servicio de búsqueda** · frontend · FE-3
  - `src/engine/metrics.ts`: port de `metrics()` de la referencia → `{runs, maxS, right, score}` (puro).
  - `src/engine/search.ts`:
    ```ts
    export interface SearchRequest { systemId: string; R: number[]; inv: number[]; o: GenOptions;
      modes: Mode[]; seed: number; ms: number; maxResults?: number /*150*/; budget?: number /*2500*/; }
    export type SearchEvent = { type: 'found'; r: Circuit } | { type: 'prog'; n: number; t: number }
                            | { type: 'done'; n: number };
    export function runSearch(req: SearchRequest, emit: (e: SearchEvent) => void,
      opts?: { now?: () => number; shouldStop?: () => boolean; sliceMs?: number }): void | Promise<void>;
    ```
    Misma lógica que el `WCODE` de la referencia (progreso cada 25 intentos, dedupe por `shapeKey`).
  - `src/worker/search.worker.ts` (recibe `SearchRequest`, reconstruye `T` con `buildTypes`, llama a `runSearch`).
  - `src/hooks/useSearch.ts`: crea/termina el worker, `start()`, `stop()`, progreso, resultados en vivo con
    agrupación cada 250 ms; si el worker falla, fallback troceado (rebanadas de 60 ms con `setTimeout`).
  - Aceptación: con el inventario de ejemplo de Sport y mesa 360 × 240 aparecen circuitos de los 3 tipos en < 15 s
    (lo verifica TE-5); el botón «Detener búsqueda» corta en < 300 ms.
- [x] **FE-5 — Store y persistencia** · frontend · FE-2
  - `src/state/store.ts` (Zustand + `persist`, clave `scalextric:v1`, `version: 1`): `systemId`, `inventory[systemId]`
    (`Record<pieceId, number>`, por defecto preset `ej`), `radii[systemId]`, `conditions` (`tableW`, `tableH` en cm,
    `minPieces`, `tol` mm, `allowRight`), `modes`, `saved: SavedCircuit[]`, `buildStep: Record<circuitKey, number>`.
  - `SavedCircuit` = `Circuit` + `systemId`, `R`, `key` (= `shapeKey`), `savedAt`.
  - Acciones: `setSystem`, `setCount` (0..99), `applyPreset`, `setRadius`, `resetRadii`, `setCondition`,
    `toggleMode`, `toggleSaved`, `setBuildStep`.
  - Aceptación: recargar conserva todo; `localStorage` corrupto no rompe la app (estado por defecto).
- [x] **FE-6 — Geometría y dibujo del plano** · frontend · FE-3, DS-4
  - `src/plan/geom.ts` (puro): port de `off`, `seg`, `geom` (marcado `up`/`sup` por zonas) y `label`.
  - `src/components/PlanSvg.tsx`: plano completo según DS-4 (tablero, asfalto, carriles, pianos, juntas, salida,
    flecha, cruce marcado, elevados con sombra y soportes); cada pieza es un `<g data-i>` pulsable.
  - `src/components/CircuitThumb.tsx` (miniatura de galería) y `src/components/PieceIcon.tsx` (port de `pieceImg`).
  - Aceptación: mismo aspecto que la referencia para el mismo circuito (comparación visual manual + captura e2e).
- [x] **FE-7 — Zoom y arrastre del plano** · frontend · FE-6
  - `src/hooks/usePanZoom.ts` con Pointer Events: pellizco con dos dedos, arrastre con uno, doble toque para
    encuadrar, rueda en escritorio, botones + / − y «Encuadrar». `touch-action: none` solo en el plano.
    Animaciones desactivadas con `prefers-reduced-motion`. API `centerOn(bbox)` para el modo Montar.
  - Aceptación: en 390 px el gesto no provoca zoom de página ni scroll horizontal (TE-7).
- [x] **FE-8 — Shell y pantallas** · frontend · FE-5, FE-6, DS-2
  - `src/App.tsx`: barra superior (nombre, sistema activo, ★ guardar, compartir), pestañas inferiores
    Piezas · Circuitos · Montar con safe areas; layout de dos columnas ≥ 1000 px.
  - `src/screens/PiecesScreen.tsx`: selector de sistema con «cómo reconocerlo», presets (ejemplo, set, a cero),
    inventario agrupado (Rectas, Curvas, Cruces y puentes) con −/+, total de piezas y grados, tipos a buscar con motivo
    si están desactivados (port de `MODES`), condiciones, «Ajustar medidas» (radios + volver a referencia),
    botón «Generar circuitos» que lanza la búsqueda y **cambia a la pestaña Circuitos**.
  - `src/screens/CircuitsScreen.tsx`: plano grande, título y datos (longitud, ocupación, recta más larga,
    tramos de curva o soportes), progreso en vivo, detener, estado vacío con consejos, galería con orden
    Recomendados · Más largos · Más técnicos · Más compactos · Guardados.
  - Inputs con `font-size ≥ 16px`; todos los objetivos ≥ 44 px.
- [x] **FE-9 — Modo Montar** · frontend · FE-7, FE-8
  - `src/screens/BuildScreen.tsx`: «Pieza 7 de 31», dibujo de la pieza, nombre, izq./der., «elevada · soporte en
    esta unión» cuando aplique, «1.ª / 2.ª pasada» en el cruce; botones grandes Anterior / Siguiente en la zona del
    pulgar; barra de progreso; tocar una pieza del plano salta a ese paso; el paso se recuerda por circuito.
  - Plano: pieza actual en rojo, resto atenuado, centrado automático en la pieza (interruptor para desactivarlo).
  - `src/hooks/useWakeLock.ts`: Screen Wake Lock mientras Montar está visible (re-adquirir en `visibilitychange`;
    sin soporte → no hace nada).
  - Lista completa plegable y tabla de piezas usa / tienes / sobran (port de `select()` de la referencia).
  - El paso final de bordes y decoración queda para H2 (DS/FE del catálogo).
- [x] **FE-10 — Guardar y compartir** · frontend · FE-5, FE-8
  - ★ en tarjeta y barra superior; filtro «Guardados»; los guardados se muestran aunque no se haya buscado (y sin red).
  - Compartir: texto de la lista de montaje (formato del botón «Copiar lista» de la referencia) con
    `navigator.share`; si no existe, `navigator.clipboard.writeText` con aviso «Copiada».
- [x] **FE-11 — PWA** · frontend · FE-1, DS-3
  - `pwa-assets.config.ts` genera desde `@design/icons/*.svg`: 64, 192, 512, 512 maskable y `apple-touch-icon` 180.
  - Manifest: `name`, `short_name`, `lang: 'es'`, `display: 'standalone'`, `orientation: 'any'`, `theme_color`,
    `background_color`, `start_url` y `scope` relativos a `base`, iconos.
  - Workbox: precache de todo el build (JS, CSS, worker, fuentes woff2, iconos, JSON); `navigateFallback: 'index.html'`.
  - `registerType: 'prompt'` + `src/components/UpdateToast.tsx` «Nueva versión disponible · Actualizar».
  - Aceptación: con `npm run build && npm run preview`, en modo avión la app abre, genera y muestra guardados (TE-8).
- [x] **FE-12 — Accesibilidad y rendimiento** · frontend · FE-8..FE-11
  - Etiquetas ARIA (pestañas `role=tablist`, plano `role=img` con descripción, progreso `aria-live`), foco visible,
    modo oscuro, reduced motion, contraste según DS-1. Code-splitting razonable; bundle inicial objetivo < 200 kB gzip.
  - Aceptación: Lighthouse Accesibilidad ≥ 90 en móvil (DO-4); primera carga < 2 s en perfil 4G simulado.
- [x] **FE-13 — Auditoría con principios apple-design** · frontend · FE-12
  - Checklist: respuesta inmediata al toque, gestos 1:1 en el plano, safe areas, reduced motion. Hallazgos y fixes en el PR.

#### Tests (H1)

- [x] **TE-1 — Setup del paquete de tests** · tests · FE-1
  - `tests/package.json` (Vitest, `@playwright/test`, `typescript`), `tests/tsconfig.json` y `vitest.config.ts` con
    alias `@engine` → `../frontend/src/engine`, `@data` → `../frontend/src/data`, `@reference` → `../reference`.
  - Scripts: `test:unit`, `test:e2e`, `test:e2e:py`.
- [x] **TE-2 — Test diferencial motor TS vs referencia** · tests · FE-3, TE-1
  - `tests/unit/engine.diff.test.ts`: cargar `reference/engine.js` y `reference/systems.js` con `createRequire`.
    Para los sistemas `sport` y `scx`, modos `loop`, `eight`, `bridge`, ≥ 200 semillas por combinación, el inventario
    de ejemplo y las opciones del smoke test (`minN 10, maxN 40, tol 5, allowRight true, maxW 3600, maxH 2400`):
    `attempt` TS y JS devuelven resultados **idénticos** (`null` o mismos `seq`, `len`, `w`, `h`, `zones`, `supports`,
    con tolerancia 1e-9 en flotantes). Igual para `shapeKey` y `trace`.
  - `tests/unit/data.diff.test.ts`: `SYSTEMS` TS ≡ `reference/systems.js`.
- [x] **TE-3 — Propiedad de cierre (criterio 2)** · tests · FE-3, TE-1
  - `tests/unit/engine.closure.test.ts`: ≥ 500 semillas × 3 modos × 4 sistemas; para cada circuito no nulo, el final
    de `trace` coincide con el inicio con error ≤ 2 × `tol` y mismo rumbo `h`.
- [x] **TE-4 — Propiedad de no cruce (criterio 3, parte H1)** · tests · FE-3, TE-1
  - `loop`: ningún par de puntos de tramos no contiguos a < `CLR`. `eight`: solo cerca de la pieza `X`.
    `bridge`: los cruces caen dentro de una zona elevada y el tramo inferior fuera de ella; cada rampa mide ≥ `ramp`
    del sistema (pendiente implícita ≤ máxima). Soportes calculados = uniones dentro de zona elevada.
- [x] **TE-5 — Criterio 1 en Node** · tests · FE-4, TE-1
  - `tests/unit/search.ac1.test.ts`: `runSearch` con Sport, inventario `ej`, mesa 360 × 240, `ms: 15000`,
    modos `loop`, `eight`, `bridge` → al menos 1 circuito de cada modo. Timeout del test 20 s.
- [x] **TE-6 — Unitarios de soporte** · tests · FE-4, FE-5, FE-6
  - `metrics`, ordenaciones, `plan/geom` (bbox, `up`/`sup`), store (persistencia, preset, JSON corrupto),
    texto de compartir. Cobertura ≥ 80 % de `src/engine`, `src/plan`, `src/state`.
- [x] **TE-7 — E2E móvil (criterio 8)** · tests · FE-9, FE-10
  - `tests/playwright.config.ts`: `webServer` = build + `vite preview` de `../frontend`; proyecto `iphone-390`
    (390 × 844, `hasTouch`, `isMobile`, DPR 3) y `desktop-1280`.
  - `tests/e2e/flow.spec.ts`: elegir sistema → ajustar piezas → Generar → pasa a Circuitos → aparecen circuitos →
    pellizco con dos dedos (eventos táctiles vía CDP `Input.dispatchTouchEvent`) cambia el `viewBox`/transform →
    Montar: Siguiente / Anterior, tocar pieza del plano salta de paso → en cada pantalla
    `document.documentElement.scrollWidth <= 390`. Capturas en `tests/e2e/__screenshots__/`.
- [x] **TE-8 — E2E sin conexión (criterio 9)** · tests · FE-11, TE-7
  - `tests/e2e/offline.spec.ts`: cargar, esperar `navigator.serviceWorker.controller`, guardar un circuito,
    `context.setOffline(true)`, recargar → la app abre, el guardado se ve, «Generar» produce circuitos.
- [ ] **TE-9 — Fallback e2e con Playwright de Python** · tests · TE-7 (solo si `npx playwright install chromium` falla)
  - **No necesaria (2026-12-06):** los e2e de `@playwright/test` se ejecutan con el Chrome del sistema
    (`CHROME_PATH` → `launchOptions.executablePath` en `playwright.config.ts`). Se deja sin marcar a propósito.
  - `tests/e2e-py/smoke.py`: mismo flujo mínimo (abrir preview, generar, captura 390 px, comprobar sin scroll
    horizontal) con `python3 -m playwright` ya instalado. Documentar en `tests/README.md` cuál se usó.

#### DevOps (H1)

- [x] **DO-1 — CI de PR** · devops · FE-1, TE-1
  - `.github/workflows/scalextric-ci.yml` (ADR-006): `pull_request` a `main`/`develop` con
    `paths: ['projects/Scalextric/**', '.github/workflows/scalextric-*.yml']`; Node 22 con caché npm;
    `npm ci` en `frontend` y `tests`; `typecheck`, `lint`, `test:unit`, `build`; job e2e con
    `npx playwright install --with-deps chromium` y subida de capturas como artefacto.
- [x] **DO-2 — Despliegue a GitHub Pages** · devops · DO-1, FE-11
  - `.github/workflows/scalextric-pages.yml`: `push` a `main` con los mismos `paths` + `workflow_dispatch`;
    `concurrency: pages-scalextric` (sin cancelar el despliegue en curso). Jobs: `unit-tests` (requisito previo) →
    `build` con `VITE_BASE=/ai-studio/scalextric/` + `dist/build-info.json` (SHA) → `deploy` con
    `permissions: contents: write` **solo en ese job**, que ejecuta `devops/scripts/publish-gh-pages.sh site scalextric`
    (sustituye solo `gh-pages:/scalextric/`, conserva las carpetas hermanas, regenera el `index.html` raíz) → `verify` (DO-4).
    Entorno `scalextric-pages` con la URL. No usa `actions/upload-pages-artifact` ni `actions/deploy-pages` (ADR-007).
- [x] **DO-3 — Guía de despliegue** · devops · DO-2
  - `devops/DEPLOY.md`: patrón de CI por proyecto, estrategia `gh-pages`, pasos manuales de Antonio (§5: permisos de
    workflows, merge a `main`, Settings → Pages → Source: **«Deploy from a branch» → `gh-pages` / (root)**, relanzar,
    protección de ramas; entorno `scalextric-pages` opcionalmente con aprobación), URL final, redeploy y rollback.
- [x] **DO-4 — Verificación post-despliegue** · devops · DO-2
  - `devops/lighthouserc.json` + `devops/scripts/smoke.sh`: `manifest.webmanifest` y `sw.js` responden 200 bajo
    `/ai-studio/scalextric/`; Lighthouse CI (`@lhci/cli`, preset móvil) con aserciones Accesibilidad ≥ 0.9 y
    rendimiento informativo. Nota: Lighthouse ≥ 12 ya no tiene categoría PWA; la instalabilidad se comprueba
    con el manifest (campos requeridos e iconos 192/512) y SW activo (TE-8) — ver ambigüedades.
  - Hecho como job `verify` de `scalextric-pages.yml` + `smoke.sh`/`check-pwa.mjs` + `lighthouse-local.sh`.
    Ensayo local 2026-12-06 (Lighthouse 13.6, móvil, 3 runs): Accesibilidad 100, Buenas prácticas 100, SEO 100,
    Rendimiento 98–100. Falta el dato real contra la CDN de Pages (DO-5).

#### Docs (H1)

- [x] **DC-1 — README y arquitectura** · docs · FE-3, FE-4
  - `docs/dev/README.md` (cómo arrancar: `cd frontend && npm ci && npm run dev`; tests; build) y
    `docs/dev/ARCHITECTURE.md` (motor, worker, store, plano, PWA, diagrama de carpetas). En inglés.
- [x] **DC-2 — ADRs** · docs · —
  - `docs/dev/ADR/0001..0010-*.md` a partir de la §3 de este archivo.
- [x] **DC-3 — Guía de usuario** · docs · FE-9, FE-11
  - `docs/user/USER_GUIDE.md` y `docs/user/FAQ.md` en español: instalar en Android (Chrome) e iOS (Safari →
    «Añadir a pantalla de inicio»), elegir sistema, contar piezas, generar, zoom, montar, guardar y compartir,
    uso sin conexión, medir radios.
- [x] **DC-4 — Changelog y roadmap** · docs · DO-2
  - `docs/project/CHANGELOG.md` (Keep a Changelog, `0.1.0`) y `docs/project/ROADMAP.md` (hitos 2–5).

#### Seguimiento H1 (tareas descubiertas el 2026-12-06)

Fixes ya aplicados en la sesión (dentro de FE-8..FE-10 y FE-3): avisos (toasts) en la barra superior sin tapar
controles; ★ con `--bar-ink`; los resultados de búsqueda nunca sustituyen el circuito que el usuario abrió o está
montando; regla «la primera pieza es recta» aplicada (`firstS = 0` era falsy) y BUG-002 (sin rectas en el
inventario → sin circuitos) corregido, en referencia y port, diferencial 0 discrepancias.

- [ ] **TE-10 — Endurecer e2e inestable de Montar (desktop-1280)** · tests · TE-7 · prioridad media
  - El test «tocar una pieza del plano salta a ese paso» en `desktop-1280` falló 1 de 3 ejecuciones completas con
    CPU cargada y pasa al repetir. Causa probable: el punto tocado cae donde se solapan piezas (cruce/puente).
  - Elegir el punto de toque de una pieza sin solape (p. ej. centro del `<g data-i>` cuyo bbox no intersecta otros) y
    esperar a que el plano esté estable antes de tocar. Aceptación: 10 ejecuciones seguidas en verde con
    `--repeat-each` en ambos proyectos.
- [ ] **DO-5 — Primera ejecución real en GitHub y cierre de H1** · devops · M-1..M-6 (PROJECT_STATUS)
  - Comprobar `scalextric-ci.yml` en el PR y `scalextric-pages.yml` tras el merge (crea `gh-pages`; el primer
    `verify` falla hasta activar Pages, es esperado); relanzar y dejar `verify` en verde; anotar Lighthouse real.
    Después: tag `v0.1.0` (ADR-010).
- [ ] **DO-6 — Refrescar `DEPLOY.md`** · devops · — · prioridad baja
  - §5 paso 0 y §7 dicen que `tests/` está sin versionar: ya se commiteó (`67025c8`). Actualizar el texto.
- [ ] **DS-5 — Token rojo para la ★ activa en la barra (opcional)** · design · — · prioridad baja
  - Hoy la ★ usa `--bar-ink` (blanco). Si se quiere rojo en la barra oscura, definir un token con contraste ≥ 3:1
    sobre `--bar-bg` en claro y oscuro (p. ej. `--bar-accent`) y documentarlo en `DESIGN.md`; frontend lo aplica después.

---

### HITO 2 — Catálogo completo (v0.2.0)

> **Cambio de orden (2026-12-06):** los datos llegaron antes que el esquema. El coordinador entregó en
> `docs/data/catalog/` 6 sistemas (`sport`, `classic`, `exin`, `scx`, `micro`, `compact`) con 125 piezas, fuentes y
> estado (ver su `README.md`). Su vocabulario difiere de la propuesta original de FE-20: `group` = `track` | `special`
> | `elevation` | `border`; `kind` añade `B` (borde); `status` = `verified` | `estimated` | `conflict` (+ `missing` a
> nivel de sistema en `radii_status`); fuentes en `sources[]` (URLs) por pieza y `radii_sources` por sistema;
> `engine: true|false` indica si el motor ya sabe colocarla. **FE-20 se ajusta a los datos entregados**, no al revés.
> Aún no está conectado a la app: el alias `@catalog` no está configurado (FE-21).

- [ ] **FE-20 — Esquema del catálogo** · frontend · H1, datos de `docs/data/catalog/` (entregados)
  - **Ajuste 2026-12-06:** el esquema formaliza el formato ya entregado (campos y valores de la nota anterior);
    los campos de la lista siguiente que no existan en los datos (`drawing`, `compat`, `clearance`, `maxSlope`,
    `sets[]`, `supported`…) se añaden como **opcionales** y se completan en DC-10.
  - `frontend/src/data/catalog.ts` (tipos) y `frontend/src/data/catalog.schema.json`: por pieza `id`, `name`,
    `refs[{code, era}]`, `group` (`geometry` | `special` | `elevation` | `decor`), `kind`, medidas (`len`, `radius`
    al centro, `angle`, `height`, `width`), `drawing` (parámetros para el dibujo vectorial a escala), `compat`,
    `source{url|cita, note}`, `status` (`verified` | `estimated`), `common` (visible por defecto). Por sistema: `id`,
    `scale`, `era`, `how` (reconocimiento), `compatWarnings`, `clearance` (altura libre mínima, mm),
    `maxSlope`, `sets[]` (presets de sets comerciales). Sistemas no soportados: `supported: false` + motivo.
  - Mantener compatibilidad: los 4 sistemas del H1 deben poder derivarse del nuevo formato.
- [ ] **DC-10 — Investigación del catálogo** · docs (investigación: coordinador) · FE-20 para validar
  - **Mayormente entregado (2026-12-06):** 6 sistemas, 125 piezas (sport 41, classic 28, exin 21, scx 19, compact 12,
    micro 4), con fuentes y estado. Pendiente: validar contra el esquema de FE-20, `docs/data/SOURCES.md` (hoy las
    fuentes están dentro de cada JSON), presets de sets comerciales, huecos del `README.md` (boxes C7014/C7015,
    salto C8211, cuentavueltas, chicanes, peraltadas; Super 124, rally y Micro anterior a 2019 sin incluir) y
    **radios por medir** (DC-12).
  - `docs/data/catalog/{sport,classic,exin,scx,compact,micro}.json` (+ `super124`, `rally` como no soportados si no hay
    medidas fiables) y `docs/data/SOURCES.md` con todas las fuentes. Cada pieza con fuente y estado.
    Las 4 familias de grupo (geometría, especial, elevación, bordes/decoración). Presets de sets conocidos.
  - Aceptación: valida contra el esquema (TE-20). Sin fuente → `estimated` y nota.
- [ ] **DS-10 — Dibujos de pieza y avisos** · design · FE-20
  - Especificación de dibujos vectoriales por grupo (vía especial, soportes, bordes, vallas…), iconografía de estado
    verificado/estimado, estilo de avisos de compatibilidad.
- [ ] **FE-21 — Conectar el catálogo a la app e inventario ampliado** · frontend · FE-20, DS-10
  - **Primer paso (hoy no existe):** declarar el alias `@catalog` → `../docs/data` en `vite.config.ts` y
    `tsconfig.json` de frontend y en `vitest.config.ts` de tests (pedir a tests); comprobar que los JSON entran en
    el bundle y en la precarga del SW (sin conexión). Radios con `radii_status` `conflict`/`missing` → la app pide o
    sugiere ajustarlos en «Ajustar medidas» y lo indica en el selector.
  - Selector con todos los sistemas (no soportados visibles con motivo);
    «cómo reconocerlo» y avisos de compatibilidad (p. ej. Classic ↔ Sport solo con C8222; escalas distintas no se
    mezclan); inventario agrupado por los 4 grupos, buscador por nombre/referencia, «Ver catálogo completo»,
    presets de sets comerciales, badge verificado/estimado.
- [ ] **FE-22 — Pieza personalizada** · frontend · FE-21
  - Formulario «Añadir pieza personalizada» (longitud, o radio + ángulo, o altura); se guarda por sistema y entra en
    `buildTypes` como cualquier otra. Requiere generalizar `buildTypes` para radios arbitrarios (no solo índice 0..3)
    y ángulos no múltiplos de 22,5° → **decisión de motor**: limitar en H2 a ángulos múltiplos de 22,5° o ampliar
    la representación de rumbo (ver ambigüedades).
- [ ] **FE-23 — Paso de bordes y decoración en Montar** · frontend · FE-21
  - Cálculo de bordes interiores/exteriores, vallas, etc. necesarios para el circuito y cuántos sobran.
- [ ] **TE-20 — Validación de datos y pieza personalizada (criterio 5)** · tests · DC-10, FE-22
  - Todo JSON del catálogo valida el esquema; toda pieza tiene `source` y `status`. Una pieza personalizada
    añadida aparece en al menos un circuito generado (test de motor + e2e).
  - Regresión: TE-2/TE-3 siguen en verde.
- [ ] **DO-10 — Validación de catálogo en CI** · devops · TE-20
- [ ] **DC-11 — Documentación de catálogo** · docs · FE-21
  - Cómo ampliar el catálogo (sin tocar el motor), guía de identificación de piezas para usuarios, CHANGELOG 0.2.0.
- [ ] **DC-12 — Radios SCX y Compact con medidas reales** · docs (coordinador) · M-8 (medición física)
  - SCX: `radii_status: conflict` — los valores guardados (146/302/458/614 mm) y los derivados de slotdigital
    (≈ 134/296/452/624 mm) no coinciden. Compact: `radii_status: missing` (sin radios ni ancho publicados).
    Micro: radio ≈ 223 mm por confirmar.
  - Medir piezas reales (radio interior y exterior del carril o longitud de carril) y actualizar los JSON a
    `verified`. Hasta entonces, la app deja ajustar los radios. No bloquea FE-21.

### HITO 3 — Puentes y niveles (v0.3.0)

- [ ] **FE-30 — Motor de alturas** · frontend · H2
  - Nuevo modo (`levels`) que resuelve cada cruce como plano (si hay pieza de cruce) o a distinto nivel; varios puentes
    y hasta 3 niveles; altura por unión con altura libre mínima por sistema (`clearance`, ~100 mm en 1:32) y pendiente
    entre uniones ≤ máxima configurada; recuento de soportes por altura y comprobación contra inventario; puentes
    apilados; piezas de elevación (C8295 y equivalentes, rampas). `loop`/`eight` intactos (TE-2 sigue fijo).
- [ ] **FE-31 — Condiciones nuevas** · frontend · FE-30
  - Altura libre disponible (cm) y pendiente máxima de rampas en Condiciones; tipos desactivados con motivo.
- [ ] **DS-30 — Visual de alturas** · design · H2
  - Escala de tono progresivo por altura (AA en ambos temas), etiqueta en cm, marcas de soporte, vista lateral.
- [ ] **FE-32 — Plano y Montar con alturas** · frontend · FE-30, DS-30
  - Tono por altura, etiqueta en cm, marcas de soporte por altura; Montar indica la altura de soporte por unión;
    vista lateral opcional del perfil de alturas.
- [ ] **TE-30 — Criterios 3 y 4** · tests · FE-30
  - Propiedades sobre cientos de semillas: cruces solo en pieza de cruce o con altura libre ≥ mínima; ninguna
    pendiente > máxima; con soportes suficientes aparecen circuitos con ≥ 2 puentes y ≥ 1 punto a 2 niveles;
    soportes por altura = los del plano.
- [ ] **FE-33 — Corregir BUG-001 (paso inferior dentro de la rampa)** · frontend · FE-30 · prioridad baja
  - `bridgeCheck` compara con el **promedio** de los pares de puntos de cada cruce; en ~1 de 27 circuitos con puente
    un punto del paso inferior queda ~57 mm dentro de la rampa (ver `tests/BUGS.md`). Comprobar punto a punto o con
    un margen que cubra la extensión del cruce. Se hace en H3 porque cambia el resultado de `bridge` y el diferencial
    de ese modo deja de estar fijado (ADR-002); `loop`/`eight` siguen fijos.
- [ ] **TE-31 — Regresión de BUG-001** · tests · FE-33
  - Pasar `it.fails` de `unit/bugs.test.ts` a test normal y quitar la excepción de `fixtures/known-bugs.ts`.
- [ ] **DO-30 / DC-30** — CI y despliegue v0.3.0; docs de alturas y CHANGELOG.

### HITO 4 — Espectaculares (v0.4.0)

- [ ] **FE-40 — Geometría de piezas especiales en el motor** · frontend · H3
  - Loops (con espacio de entrada/salida), saltos, peraltes, Side Swipe, chicanes, entrada/salida de boxes, cambios de
    carril, recta de salida/powerbase (siempre en recta). Datos de DC-10.
- [ ] **FE-41 — Puntuación «espectáculo» explicable** · frontend · FE-40
  - Suma: puentes y niveles, piezas especiales, recta larga antes de curva cerrada, cambios de dirección enlazados,
    aprovechamiento de la mesa. Devuelve puntuación + motivo en una línea
    («2 puentes, peralte en la curva 3, recta de 2,1 m antes de la horquilla»). Tipo «Espectaculares» y orden
    «Más espectaculares».
- [ ] **DS-40** — Dibujo de piezas especiales en el plano y presentación de la puntuación.
- [ ] **TE-40 — Criterio 7** · tests · FE-41
  - Todo circuito espectacular tiene puntuación y motivo de una línea; la puntuación es determinista.
- [ ] **DO-40 / DC-40** — despliegue v0.4.0; docs y CHANGELOG.

### HITO 5 — Circuitos reales (v1.0.0)

- [ ] **DC-50 — Biblioteca de trazados reales** · docs · H4
  - `docs/data/real-circuits/{monza,spa,silverstone,monaco,barcelona,suzuka,interlagos,red-bull-ring,hungaroring,
    zandvoort,imola,jarama}.json`: línea central simplificada **dibujada por el equipo** y normalizada (polilínea
    cerrada en [0,1]², sentido de marcha, punto de salida, puente de Suzuka marcado), `name`, `country`, fuente de
    referencia de la forma. Sin logotipos, marcas ni imágenes oficiales.
- [ ] **FE-50 — Búsqueda guiada por forma** · frontend · DC-50, H4
  - Escalado del trazado a la mesa, puntos de paso que guían `walk`, distancia de forma normalizada → % de parecido;
    tipo «Circuitos reales» y orden «Más parecidos al real».
- [ ] **FE-51 — Silueta superpuesta** · frontend · FE-50, DS-50
- [ ] **DS-50** — Estilo de la silueta superpuesta y del selector de circuito real.
- [ ] **TE-50 — Criterio 6** · tests · FE-50
  - Monza y Suzuka con piezas suficientes → al menos un circuito con parecido ≥ 70 % y silueta visible (unit + e2e).
- [ ] **TE-51 — Regresión completa** · tests · todo
  - Los 9 criterios de aceptación en una sola ejecución (unit + e2e móvil + sin conexión).
- [ ] **DO-50 / DC-51** — despliegue v1.0.0; Lighthouse final; docs de usuario completas y CHANGELOG 1.0.0.

---

## 6. Orden de ejecución y dependencias

### Hito 1 (camino crítico en negrita)

```
DS-1 ──► DS-2, DS-3, DS-4
**FE-1 ──► FE-2 ──► FE-3 ──► FE-4** ──► FE-8 ──► FE-9 ──► FE-10 ──► FE-11 ──► FE-12 ──► FE-13
            └──► FE-5 ───────────────┘       ▲
                 FE-3 + DS-4 ──► FE-6 ──► FE-7┘
TE-1 (tras FE-1) ──► **TE-2 (tras FE-3)** ──► TE-3, TE-4 ──► TE-5 (tras FE-4) ──► TE-6 ──► TE-7 ──► TE-8 (TE-9 si hace falta)
DO-1 (tras FE-1 + TE-1) ──► DO-2 (tras FE-11) ──► DO-3, DO-4
DC-2 (en cualquier momento) · DC-1 (tras FE-4) · DC-3 (tras FE-11) · DC-4 (tras DO-2)
```

Paralelizable desde el inicio: **DS-1..DS-4**, **FE-1..FE-3**, **DC-2**. Regla: no se empieza FE-4 sin TE-2 en verde
(el port debe ser idéntico antes de construir encima).

### Entre hitos
```
H1 (v0.1.0: DO-5 + tag) ──► H2 (datos DC-10 ya entregados ──► FE-20 ajustado a ellos ──► FE-21 [@catalog] /22/23 ──► TE-20)
   ──► H3 (incluye FE-33 BUG-001) ──► H4 ──► H5 (DC-50 puede empezar en paralelo a H3/H4)
TE-10 (flaky e2e), DO-6, DS-5 y DC-12 no bloquean y pueden hacerse en cualquier momento.
```
Por agente en cada hito: Design → Frontend · Frontend (motor) → Tests · Docs (datos) → Frontend (consumo) ·
DevOps al final de cada hito (despliegue) · Docs (guías y CHANGELOG) cierra el hito.

### Criterios de aceptación por hito

| Hito | Criterios de `requirements.md` que satisface | Verificado por |
|------|----------------------------------------------|----------------|
| H1 PWA base | **1** (simples, con cruce y con puente en 15 s), **2** (cierre), **3** parcial (cruce plano y un puente; pendiente implícita de la rampa fija), **8** (iPhone 390 px), **9** (modo avión) | TE-2..TE-8, DO-4 |
| H2 Catálogo | **5** (fuente y estado por pieza; pieza personalizada en circuitos) | TE-20 |
| H3 Puentes y niveles | **3** completo (alturas libres y pendiente máxima configurable), **4** (≥ 2 puentes, 2 niveles, soportes por altura) | TE-30 |
| H4 Espectaculares | **7** (puntuación y motivo en una línea) | TE-40 |
| H5 Circuitos reales | **6** (Monza y Suzuka ≥ 70 % con silueta) + regresión de los 9 | TE-50, TE-51 |

Requisitos no funcionales (primera carga < 2 s en 4G, Accesibilidad ≥ 90, instalable, sin red tras instalar)
se verifican en cada despliegue con DO-4.

---

## 7. Coordinación y reglas para los agentes

- `reference/` no lo modifican los agentes especializados. Excepción: una corrección de bug decidida por el
  orquestador/coordinador se aplica **a la vez** en referencia y port, con test de regresión y el diferencial en
  0 discrepancias (así se hizo con `firstS` y BUG-002 el 2026-12-06).
- Cada agente escribe solo en su carpeta; las lecturas cruzadas usan los alias del ADR-001.
  Excepciones: devops escribe los dos workflows `scalextric-*.yml` (ADR-006) y, con OK de Antonio, añadió el filtro
  `paths` al `ci.yml` de healthy.
- Si un agente necesita un cambio en la carpeta de otro, lo anota como tarea nueva en su PR y el orquestador la asigna.
- Un PR por tarea (o grupo pequeño de tareas del mismo agente), conventional commits (`feat(scalextric-engine): ...`).
- Bugs en `tests/BUGS.md` con severidad y test de regresión.
- `PROJECT_STATUS.md` está cubierto por `*_STATUS.md` en `.gitignore` de la raíz: añadirlo con `git add -f`
  (como se hace en healthy) hasta que Antonio decida otra cosa.

---

## 8. Restricciones del entorno de ejecución

- Node 22 y npm disponibles. La red solo permite el **registro npm** (no web arbitraria): nada de CDNs ni
  Google Fonts (de ahí `@fontsource`), ni descargas fuera de npm durante el build.
- Playwright: en local los e2e usan el **Chrome del sistema** (`CHROME_PATH`), así que TE-9 (Python) no hizo falta.
  En CI se instala Chromium con `npx playwright install --with-deps chromium`.
- GitHub no está vinculado en claude.ai: no se puede hacer push ni abrir PRs desde esta sesión; el trabajo queda en
  disco en la rama `feat/scalextric-requirements` hasta que Antonio conecte GitHub (M-1).
- Investigación de datos (DC-10, DC-50): la hace el coordinador en una sesión con acceso web (§9.10). El catálogo
  de H2 ya se entregó así; los agentes especializados siguen sin acceso web.

---

## 9. Ambigüedades abiertas (no bloquean el Hito 1; decisión provisional entre paréntesis)

1. ~~Nombre visible de la app~~ **Resuelto por Antonio (2026-12-06): «SlotCircuit»** para `name` y `short_name`
   del manifest, título y cabecera. Los sistemas de vía se mencionan solo como compatibles.
2. **GitHub Pages**: ¿el repo es público o el plan permite Pages en privado? ¿URL en subruta `/ai-studio/scalextric/`
   aceptable? (Provisional: sí, ADR-007, implementado con `gh-pages` por subcarpeta. ADR-0007 da el repo por
   público, pero Antonio debe confirmarlo: M-2.)
3. **Rama de despliegue**: ¿solo `main` o también `develop` como staging? (Provisional: solo `main`.)
4. ~~CI de healthy~~ **Resuelto por Antonio (2026-12-06): autorizado.** DevOps (DO-1) reorganiza la CI para que sirva
   a cualquier proyecto: cada proyecto tiene su workflow con filtro `paths: projects/{p}/**`, y el `ci.yml` de healthy
   recibe `paths: projects/healthy/**` (más los archivos raíz que le afecten) sin cambiar sus jobs.
   Documentar el patrón en DEPLOY.md para futuros proyectos. **Hecho** (DO-1, `DEPLOY.md` §2). Queda fuera de la
   autorización: `security-audit.yml` de healthy sigue sin filtro de ruta y correrá en los PR de Scalextric.
5. **`.gitignore`** ignora `*_STATUS.md`: ¿`git add -f` o excepción `!projects/Scalextric/PROJECT_STATUS.md`?
   (Hoy `PROJECT_STATUS.md` ya está versionado con `git add -f`, así que los cambios se siguen; la regla sigue abierta.)
6. ~~Lighthouse PWA~~ **Aplicado:** instalabilidad con `check-pwa.mjs` (manifest + iconos + SW) en DO-4 y modo sin
   conexión en TE-8.
7. **Alcance del puente en H1**: el motor de referencia admite un solo puente (`bridge` = un cruce elevado, rampa
   fija de `ramp` mm). Varios puentes y pendiente configurable llegan en H3. ¿OK?
8. **Pieza personalizada (H2)**: ¿se admiten ángulos que no sean múltiplos de 22,5°? Exige cambiar la representación
   de rumbo del motor (más riesgo). (Provisional: solo múltiplos de 22,5° en H2.)
9. **Preset «set»** de la referencia (`s1:6, r2:8`) no dice de qué set comercial es; en H1 se etiqueta «Set básico (óvalo)».
10. **Investigación (H2 y H5)**: **resuelto por Antonio**: la hace el coordinador (sesión con acceso web) y la
    entrega con fuentes en `docs/data/`.
11. **Datos en `data/`**: el requisito dice `data/`; se ubica en `docs/data/` por propiedad de carpetas (ADR-004).
