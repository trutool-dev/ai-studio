# PROJECT STATUS — Scalextric (SlotCircuit, generador de circuitos de slot)

> Archivo de estado del proyecto. El agente orquestador lo lee al iniciar cada sesión
> y lo actualiza al finalizar. Es la fuente de verdad del proyecto. El plan está en `tasks.md`.
>
> Última actualización: 2026-12-06 | Sesión: cierre del Hito 1 en local — DS-1..4, FE-1..13, TE-1..8, DO-1..4 y DC-1..4 hechos y verificados por el coordinador; correcciones del motor (`firstS`, BUG-002); catálogo H2 investigado; nada subido a GitHub.

---

## Estado general

| Campo | Valor |
|-------|-------|
| Fase actual | **Hito 1 implementado y verificado en local.** Falta lo que exige ADR-010 para cerrarlo: push, PR, CI y despliegue reales en GitHub y tag `v0.1.0`. |
| Rama activa | `feat/scalextric-requirements` (solo en disco, árbol limpio, último commit `67025c8`; **sin push**) |
| Hito en curso | H1 — PWA base (`v0.1.0`): código completo; cierre bloqueado por M-1 |
| Motor | ✅ Port TS ≡ referencia: test diferencial con **0 discrepancias** tras corregir `firstS` (la primera pieza es recta; `firstS = 0` era falsy) y BUG-002 (sin rectas en stock → sin circuitos), en referencia y port |
| Tests unitarios | ✅ 137 pasan + 1 fallo esperado (BUG-001 fijado con `it.fails`). Cobertura: líneas 97 %, ramas 92 %, funciones 93 % (umbral 80 %) |
| Tests e2e | ⚠️ 12 tests (iphone-390 + desktop-1280, con el Chrome del sistema): en verde en 2 de 3 ejecuciones completas. El de Montar «tocar pieza → salta de paso» en desktop-1280 falló una vez con CPU cargada y pasa al repetir → **inestable**, TE-10 |
| Lighthouse (local, móvil) | ✅ Accesibilidad 100 · Buenas prácticas 100 · SEO 100 · Rendimiento 98–100 (FCP ≈ LCP ≈ 0,76 s) — servidor local, falta el dato real de Pages |
| App desplegada | ❌ No. Destino: `https://trutool-dev.github.io/ai-studio/scalextric/` |
| CI/CD | 🟡 Workflows escritos y validados en local (actionlint, shellcheck, simulación en copia limpia); **nunca ejecutados en GitHub** |
| Catálogo H2 | 🟡 Datos entregados por el coordinador (`docs/data/catalog/`, 6 sistemas, 125 piezas con fuentes y estado); **no conectado a la app** (alias `@catalog` sin configurar) |
| Siguiente acción inmediata | **Antonio: M-1 (conectar GitHub en claude.ai).** Después: push de la rama, PR, M-2..M-6 y DO-5 → tag `v0.1.0`. En paralelo se puede empezar H2 (FE-20 ajustado a los datos) y TE-10. |

---

## Infraestructura

| Componente | Solución | Estado |
|------------|----------|--------|
| Hosting | GitHub Pages, rama `gh-pages` compartida con una subcarpeta por proyecto (`scalextric/`), publicada con `devops/scripts/publish-gh-pages.sh`. Fuente: «Deploy from a branch» → `gh-pages` / (root). **No** `actions/deploy-pages` (ADR-0007 actualizado) | 🟡 Listo en local (publicación probada contra repo bare); pendiente M-3..M-5 |
| CI de PR | `.github/workflows/scalextric-ci.yml` (frontend, unit-tests con cobertura, e2e), filtro `paths: projects/Scalextric/**` | 🟡 Escrito, sin ejecutar en GitHub |
| Despliegue | `.github/workflows/scalextric-pages.yml`: unit-tests → build (`VITE_BASE=/ai-studio/scalextric/`, `build-info.json`) → deploy (`contents: write` solo aquí, entorno `scalextric-pages`) → verify (smoke + `check-pwa.mjs` + Lighthouse CI) | 🟡 Escrito, sin ejecutar en GitHub |
| CI de healthy | `ci.yml` con filtro `paths: projects/healthy/**` (aprobado por Antonio; jobs sin cambios) | 🟡 Cambiado en la rama, sin subir |
| Backend / BD / IA | No aplica (app 100 % estática) | — |

---

## Tareas pendientes — MANUALES (Antonio)

Por orden. Los pasos M-2..M-7 son los de `devops/DEPLOY.md` §5. Su paso 0 (commitear `tests/`) ya está hecho
(`67025c8`), aunque DEPLOY.md aún diga lo contrario (DO-6).

| ID | Tarea | Prioridad | Estado |
|----|-------|-----------|--------|
| M-1 | **Conectar GitHub en claude.ai** (Ajustes → Conectores) para poder hacer push de `feat/scalextric-requirements` y abrir el PR | CRÍTICO | Pendiente |
| M-2 | Confirmar que el repo admite Pages (público = gratis; privado = plan de pago) — DEPLOY.md §5.1 | IMPORTANTE | Pendiente |
| M-3 | Settings → Actions → General → Workflow permissions: permitir que los workflows pidan escritura (`contents: write` en el job `deploy`) — §5.2 | IMPORTANTE | Pendiente |
| M-4 | Revisar y mergear el PR a `main` (via `develop` si se sigue ese flujo). El primer run de «Scalextric — Deploy Pages» crea `gh-pages`; su `verify` fallará (esperado) — §5.3 | IMPORTANTE | Pendiente (tras M-1) |
| M-5 | Settings → Pages → Source: **«Deploy from a branch» → `gh-pages` / (root)** → Save. **No** elegir «GitHub Actions» (borraría las subcarpetas de otros proyectos). Luego Actions → «Scalextric — Deploy Pages» → Run workflow en `main` — §5.4–5.5 | IMPORTANTE | Pendiente (tras M-4) |
| M-6 | Protección de ramas: si los checks de healthy son obligatorios, los PR solo de Scalextric quedan pendientes para siempre (el workflow filtrado no corre). Quitar esos checks de obligatorios o usar solo checks que siempre corran; permitir push de `github-actions[bot]` a `gh-pages` si un ruleset la cubre — §5.6 | IMPORTANTE (antes de M-4) | Pendiente |
| M-7 | (Opcional) Entorno `scalextric-pages`: aprobación manual de despliegues; staging desde `develop` — §5.7–5.8 | BAJA | Pendiente |
| M-8 | Medir piezas reales si las tienes: radios de curvas SCX (las fuentes no coinciden) y Compact (no publicados), y confirmar Micro (≈ 223 mm). Basta radio interior y exterior de cada carril o la longitud de carril de una curva → DC-12 | BAJA | Pendiente |
| M-9 | Decidir la regla del `.gitignore` para `*_STATUS.md` (hoy versionado con `git add -f`) y si `security-audit.yml` de healthy debe tener filtro de ruta (`tasks.md` §9.4–9.5) | BAJA | Pendiente |

Resueltas: nombre de la app «SlotCircuit» (§9.1), CI por proyecto con filtro en `ci.yml` de healthy (§9.4),
investigación de datos por el coordinador (§9.10).

---

## Tareas automáticas — Hito 1 (PWA base, v0.1.0)

| ID | Tarea | Agente | Estado |
|----|-------|--------|--------|
| DS-1..DS-4 | Tokens, layout/wireframes, iconos, especificación del plano | design | ✅ Completada |
| FE-1..FE-3 | Scaffold, port de datos y port 1:1 del motor | frontend | ✅ Completada |
| FE-4..FE-13 | Búsqueda/worker, store, plano, zoom, pantallas, Montar, guardar/compartir, PWA, a11y, auditoría apple-design | frontend | ✅ Completada (+ fixes: toasts en la barra superior, ★ con `--bar-ink`, la búsqueda no sustituye el circuito abierto o en montaje) |
| TE-1..TE-8 | Setup, diferencial, cierre, no cruce, criterio 1, unitarios, e2e móvil, e2e sin conexión | tests | ✅ Completada |
| TE-9 | Fallback Playwright Python | tests | ➖ No necesaria (Chrome del sistema vía `CHROME_PATH`) |
| DO-1..DO-4 | CI de PR, despliegue Pages (`gh-pages`), DEPLOY.md, verificación post-despliegue | devops | ✅ Completada en local (sin ejecutar en GitHub → DO-5) |
| DC-1..DC-4 | README/ARCHITECTURE, ADR 0001–0010, guía de usuario y FAQ, CHANGELOG y ROADMAP | docs | ✅ Completada |
| Motor | Regla «primera pieza recta» (`firstS`) y BUG-002, en referencia y port | orquestador | ✅ Completada (diferencial 0) |

### Seguimiento H1 (nuevas, ver `tasks.md` §5)

| ID | Tarea | Agente | Depende de | Prioridad | Estado |
|----|-------|--------|-----------|-----------|--------|
| DO-5 | Primera ejecución real de CI y Pages, `verify` en verde, Lighthouse real, tag `v0.1.0` | devops | M-1..M-6 | ALTA | Bloqueada (M-1) |
| TE-10 | Endurecer el e2e de Montar «tocar pieza» en desktop-1280 (punto sin solape; 10 repeticiones en verde) | tests | — | MEDIA | Pendiente |
| DO-6 | Refrescar `DEPLOY.md` §5.0 y §7 (`tests/` ya está versionado) | devops | — | BAJA | Pendiente |
| DS-5 | (Opcional) token rojo para la ★ activa en la barra con contraste ≥ 3:1 sobre `--bar-bg` | design | — | BAJA | Pendiente |

## Hitos siguientes (detalle en `tasks.md` §5)

| Hito | Tareas | Criterios | Estado |
|------|--------|-----------|--------|
| H2 Catálogo completo (v0.2.0) | FE-20 (ajustado a los datos entregados), DC-10 (mayormente entregado), DS-10, FE-21 (incluye configurar `@catalog`), FE-22, FE-23, TE-20, DO-10, DC-11, DC-12 (radios SCX/Compact/Micro) | 5 | 🟡 Datos listos; app sin empezar |
| H3 Puentes y niveles (v0.3.0) | FE-30, FE-31, DS-30, FE-32, **FE-33 + TE-31 (BUG-001)**, TE-30, DO-30, DC-30 | 3, 4 | Pendiente |
| H4 Espectaculares (v0.4.0) | FE-40, FE-41, DS-40, TE-40, DO-40, DC-40 | 7 | Pendiente |
| H5 Circuitos reales (v1.0.0) | DC-50, FE-50, FE-51, DS-50, TE-50, TE-51, DO-50, DC-51 | 6 + regresión | Pendiente |

---

## Checklist de aceptación (requirements.md)

| # | Criterio | Hito | Estado |
|---|----------|------|--------|
| 1 | Sport + inventario de ejemplo + mesa 360 × 240: simples, con cruce y con puente en 15 s | H1 | ✅ (TE-5, en Node) |
| 2 | Todo circuito cierra (≤ 2 × holgura, mismo rumbo) | H1 | ✅ (TE-3) |
| 3 | Sin cruces salvo pieza de cruce o altura libre; rampas ≤ pendiente máxima | H1 parcial / H3 | 🟡 Parcial: H1 cubierto (TE-4) salvo BUG-001 (paso inferior ~57 mm dentro de la rampa en ~1/27 circuitos con puente; baja, se corrige en H3) |
| 4 | ≥ 2 puentes y 2 niveles; soportes por altura cuadran | H3 | Pendiente |
| 5 | Fuente y estado por pieza; pieza personalizada en circuitos | H2 | 🟡 Datos con fuente y estado entregados; falta app y pieza personalizada |
| 6 | Monza y Suzuka ≥ 70 % con silueta | H5 | Pendiente |
| 7 | Espectaculares con puntuación y motivo | H4 | Pendiente |
| 8 | iPhone 390 px: flujo completo sin scroll horizontal | H1 | ✅ (TE-7, iphone-390; el test inestable es de desktop-1280) |
| 9 | Modo avión: abre, genera y muestra guardados | H1 | ✅ (TE-8, en local) |

## Checklist go-live v0.1.0

| Paso | Estado |
|------|--------|
| Código H1 completo y tests en verde en local | ✅ |
| Lighthouse local (a11y ≥ 90) | ✅ 100 |
| GitHub conectado en claude.ai (M-1) | ❌ |
| Push de `feat/scalextric-requirements` y PR abierto | ❌ |
| `scalextric-ci.yml` en verde en GitHub | ❌ |
| Protección de ramas revisada (M-6) | ❌ |
| Merge a `main`; rama `gh-pages` creada | ❌ |
| Pages: «Deploy from a branch» → `gh-pages` / (root) (M-5) | ❌ |
| Job `verify` en verde (smoke + PWA + Lighthouse real) | ❌ |
| Tag `v0.1.0` | ❌ |
| Instalar la PWA en un móvil real (Android e iOS) y probar en modo avión | ❌ |

---

## Bloqueantes conocidos

- **GitHub no vinculado en claude.ai (M-1)** → no hay push ni PR; todo el trabajo está solo en disco en
  `feat/scalextric-requirements`. Bloquea DO-5, el despliegue y el tag `v0.1.0`.
- **Pages sin configurar (M-2..M-6)** → se hace tras el primer merge; el primer `verify` fallará hasta M-5.

## Riesgos y deuda técnica

- **e2e inestable** en desktop-1280 (Montar, tocar pieza): puede poner la CI en rojo de forma intermitente; en CI
  `retries: 1` lo mitiga, pero hay que corregirlo (TE-10).
- **BUG-001** (baja) abierto y fijado con `it.fails`; corrección prevista en H3 (FE-33/TE-31).
- **Workflows nunca ejecutados en GitHub**: puede haber sorpresas de permisos, rulesets o checks obligatorios (M-3, M-6).
- `security-audit.yml` de healthy no tiene filtro de ruta y correrá también en los PR de Scalextric (M-9).
- Radios SCX en conflicto y Compact sin publicar: circuitos de esos sistemas pueden no cerrar en la mesa real
  hasta medirlos (DC-12/M-8); la app permite ajustar radios.
- `publish-gh-pages.sh` vive en `projects/Scalextric/devops/scripts/`; si otro proyecto publica web, moverlo a una
  ubicación común (requiere OK de Antonio).
- `reference/` se modificó para corregir `firstS` y BUG-002 (excepción registrada en `tasks.md` §7). La línea base
  del smoke test (loop 20 / eight 6 / bridge 4) es anterior a esas correcciones.
- `devops/DEPLOY.md` §5.0/§7 desactualizado sobre `tests/` (DO-6).

## Cambios aplicados en esta sesión

- Hito 1 completo en la rama (17 commits desde `aaf4a90`, último `67025c8`): diseño (DS-1..4), app PWA (FE-1..13),
  tests (TE-1..8), CI/CD (DO-1..4), documentación y ADR (DC-1..4).
- Motor: regla «primera pieza recta» (`firstS = 0` era falsy) y BUG-002, corregidos en referencia y port.
- UI: toasts en la barra superior sin tapar controles; ★ con `--bar-ink`; los resultados de búsqueda nunca
  sustituyen el circuito que el usuario abrió o está montando.
- Pages: estrategia cambiada a rama `gh-pages` con subcarpeta por proyecto (ADR-0007 actualizado); filtro `paths`
  en `ci.yml` de healthy (aprobado por Antonio).
- Catálogo H2 investigado por el coordinador en `docs/data/catalog/` (6 sistemas, 125 piezas con fuentes y estado).
- `tasks.md`: 33 tareas H1 marcadas; textos de hosting, DO-2, DO-3 y DO-4 corregidos; tareas nuevas TE-10, DO-5,
  DO-6, DS-5, DC-12, FE-33, TE-31; H2 reordenado (datos antes que esquema; FE-21 configura `@catalog`).
