# PROJECT STATUS — Scalextric (generador de circuitos de slot)

> Archivo de estado del proyecto. El agente orquestador lo lee al iniciar cada sesión
> y lo actualiza al finalizar. Es la fuente de verdad del proyecto. El plan está en `tasks.md`.
>
> Última actualización: 2026-12-06 | Sesión: planificación inicial — leído `requirements.md` (aprobado) y `reference/`, generado `tasks.md` con stack, ADRs, tareas por hito y orden de ejecución.

---

## Estado general

| Campo | Valor |
|-------|-------|
| Fase actual | Planificación terminada. Hito 1 (PWA base) listo para empezar. Sin código todavía. |
| Rama activa | `feat/scalextric-requirements` (solo en disco; sin push) |
| Hito en curso | H1 — PWA base (`v0.1.0`) |
| Motor de referencia | ✅ Validado — `node reference/engine.smoke-test.js` (2026-12-06): loop 20, eight 6, bridge 4 circuitos únicos en 4 s/modo; ninguno «NO CIERRA» |
| App desplegada | ❌ No — GitHub Pages sin configurar (destino previsto `https://trutool-dev.github.io/ai-studio/scalextric/`) |
| CI/CD | ❌ No — workflows `scalextric-ci.yml` / `scalextric-pages.yml` pendientes (DO-1, DO-2) |
| Tests | ❌ No existen todavía |
| Siguiente acción inmediata | Lanzar en paralelo **design (DS-1)**, **frontend (FE-1 → FE-2 → FE-3)** y **docs (DC-2)**; después **tests (TE-1, TE-2)** |

---

## Infraestructura

| Componente | Solución | Estado |
|------------|----------|--------|
| Hosting | GitHub Pages (Actions → `deploy-pages`) | ❌ Pendiente (M-2, DO-2) |
| CI | GitHub Actions `scalextric-ci.yml` | ❌ Pendiente (DO-1) |
| Backend / BD / IA | No aplica (app 100 % estática) | — |

---

## Tareas pendientes — MANUALES (Antonio)

| ID | Tarea | Prioridad | Estado |
|----|-------|-----------|--------|
| M-1 | Conectar GitHub en claude.ai (Ajustes → Conectores) para poder hacer push y abrir PRs | CRÍTICO | Pendiente |
| M-2 | Activar GitHub Pages: Settings → Pages → Source: GitHub Actions; confirmar visibilidad/plan del repo | IMPORTANTE (antes de DO-2) | Pendiente |
| M-3 | Resolver ambigüedades de `tasks.md` §9 (nombre de la app, rama de despliegue, filtro `paths` en `ci.yml` de healthy, `.gitignore` de `*_STATUS.md`, alcance del puente en H1, ángulos de pieza personalizada) | IMPORTANTE | Pendiente |

---

## Tareas automáticas — Hito 1 (PWA base, v0.1.0)

| ID | Tarea | Agente | Depende de | Estado |
|----|-------|--------|-----------|--------|
| DS-1 | Tokens de diseño (`tokens.css`, `tokens.ts`) | design | — | Pendiente |
| DS-2 | Layout móvil/escritorio y wireframes | design | DS-1 | Pendiente |
| DS-3 | Iconos de la app (SVG normal y maskable) | design | DS-1 | Pendiente |
| DS-4 | Especificación visual del plano y piezas | design | DS-1 | Pendiente |
| FE-1 | Scaffold Vite + React + TS + PWA | frontend | — | Pendiente |
| FE-2 | Port de datos (`systems.ts`, `presets.ts`) | frontend | FE-1 | Pendiente |
| FE-3 | Port 1:1 del motor a `src/engine/` | frontend | FE-2 | Pendiente |
| FE-4 | Métricas, `runSearch`, worker, `useSearch` | frontend | FE-3, TE-2 | Pendiente |
| FE-5 | Store Zustand persistido | frontend | FE-2 | Pendiente |
| FE-6 | Geometría y dibujo del plano | frontend | FE-3, DS-4 | Pendiente |
| FE-7 | Zoom y arrastre del plano | frontend | FE-6 | Pendiente |
| FE-8 | Shell, pestañas y pantallas Piezas/Circuitos | frontend | FE-5, FE-6, DS-2 | Pendiente |
| FE-9 | Modo Montar (+ Wake Lock) | frontend | FE-7, FE-8 | Pendiente |
| FE-10 | Guardar y compartir | frontend | FE-5, FE-8 | Pendiente |
| FE-11 | PWA: manifest, iconos, SW, aviso de actualización | frontend | FE-1, DS-3 | Pendiente |
| FE-12 | Accesibilidad y rendimiento | frontend | FE-8..FE-11 | Pendiente |
| FE-13 | Auditoría con principios apple-design | frontend | FE-12 | Pendiente |
| TE-1 | Setup del paquete de tests | tests | FE-1 | Pendiente |
| TE-2 | Test diferencial motor TS vs referencia | tests | FE-3, TE-1 | Pendiente |
| TE-3 | Propiedad de cierre (criterio 2) | tests | FE-3, TE-1 | Pendiente |
| TE-4 | Propiedad de no cruce (criterio 3, parte H1) | tests | FE-3, TE-1 | Pendiente |
| TE-5 | Criterio 1 en Node | tests | FE-4 | Pendiente |
| TE-6 | Unitarios de soporte (cobertura ≥ 80 %) | tests | FE-4..FE-6 | Pendiente |
| TE-7 | E2E móvil 390 px (criterio 8) | tests | FE-9, FE-10 | Pendiente |
| TE-8 | E2E sin conexión (criterio 9) | tests | FE-11, TE-7 | Pendiente |
| TE-9 | Fallback e2e con Playwright de Python | tests | TE-7 (si hace falta) | Pendiente |
| DO-1 | Workflow de CI de PR | devops | FE-1, TE-1 | Pendiente |
| DO-2 | Workflow de despliegue a Pages | devops | DO-1, FE-11, M-2 | Pendiente |
| DO-3 | `devops/DEPLOY.md` | devops | DO-2 | Pendiente |
| DO-4 | Verificación post-despliegue (smoke + Lighthouse) | devops | DO-2 | Pendiente |
| DC-1 | README y ARCHITECTURE | docs | FE-3, FE-4 | Pendiente |
| DC-2 | ADRs 0001–0010 | docs | — | Pendiente |
| DC-3 | Guía de usuario y FAQ | docs | FE-9, FE-11 | Pendiente |
| DC-4 | CHANGELOG 0.1.0 y ROADMAP | docs | DO-2 | Pendiente |

## Hitos siguientes (detalle en `tasks.md` §5)

| Hito | Tareas | Criterios | Estado |
|------|--------|-----------|--------|
| H2 Catálogo completo (v0.2.0) | FE-20, DC-10, DS-10, FE-21, FE-22, FE-23, TE-20, DO-10, DC-11 | 5 | Pendiente |
| H3 Puentes y niveles (v0.3.0) | FE-30, FE-31, DS-30, FE-32, TE-30, DO-30, DC-30 | 3, 4 | Pendiente |
| H4 Espectaculares (v0.4.0) | FE-40, FE-41, DS-40, TE-40, DO-40, DC-40 | 7 | Pendiente |
| H5 Circuitos reales (v1.0.0) | DC-50, FE-50, FE-51, DS-50, TE-50, TE-51, DO-50, DC-51 | 6 + regresión | Pendiente |

---

## Checklist de aceptación (requirements.md)

| # | Criterio | Hito | Estado |
|---|----------|------|--------|
| 1 | Sport + inventario de ejemplo + mesa 360 × 240: simples, con cruce y con puente en 15 s | H1 | Pendiente |
| 2 | Todo circuito cierra (≤ 2 × holgura, mismo rumbo) | H1 | Pendiente |
| 3 | Sin cruces salvo pieza de cruce o altura libre; rampas ≤ pendiente máxima | H1 parcial / H3 | Pendiente |
| 4 | ≥ 2 puentes y 2 niveles; soportes por altura cuadran | H3 | Pendiente |
| 5 | Fuente y estado por pieza; pieza personalizada en circuitos | H2 | Pendiente |
| 6 | Monza y Suzuka ≥ 70 % con silueta | H5 | Pendiente |
| 7 | Espectaculares con puntuación y motivo | H4 | Pendiente |
| 8 | iPhone 390 px: flujo completo sin scroll horizontal | H1 | Pendiente |
| 9 | Modo avión: abre, genera y muestra guardados | H1 | Pendiente |

---

## Bloqueantes conocidos

- **GitHub no vinculado en claude.ai** → no se puede hacer push ni abrir PRs; todo el trabajo queda en disco en
  `feat/scalextric-requirements`. Antonio debe conectar GitHub (M-1).
- **GitHub Pages sin activar** (M-2) → bloquea DO-2 y el despliegue de cada hito.
- **Sin acceso web en el entorno de agentes** (solo registro npm) → la investigación de datos de H2 (DC-10) y H5
  (DC-50) necesita una sesión con red o fuentes aportadas por Antonio. No bloquea H1.

## Riesgos y deuda técnica

- `.gitignore` raíz ignora `*_STATUS.md`: este archivo hay que añadirlo con `git add -f` (M-3).
- `ci.yml` de healthy corre en todos los PR a `main`/`develop`: los PR de Scalextric dispararán jobs de healthy (M-3).
- Descarga de navegadores de Playwright puede estar bloqueada en el entorno local → fallback Python (TE-9).

## Cambios aplicados en esta sesión

- Creado `projects/Scalextric/tasks.md` (stack, ADR-001..010, agentes, tareas H1–H5, orden, criterios por hito).
- Creado `projects/Scalextric/PROJECT_STATUS.md` (este archivo).
