# SlotCircuit (Scalextric) — CI y despliegue

> **Estado: los workflows NO se han ejecutado todavía en GitHub.** Se han validado en local
> (sintaxis YAML, `actionlint` + `shellcheck`, simulación de los comandos de build y tests en una copia
> limpia, publicación contra un repo bare local, smoke + Lighthouse contra `vite preview`). La primera
> ejecución real será tras el merge a `main` con los pasos manuales de abajo hechos.

URL final: **https://trutool-dev.github.io/ai-studio/scalextric/**

## 1. Archivos

| Archivo | Qué hace |
|---------|----------|
| `.github/workflows/scalextric-ci.yml` | CI de PR (DO-1). Copia canónica en la raíz (ADR-006), no se duplica aquí. |
| `.github/workflows/scalextric-pages.yml` | Despliegue a Pages + verificación (DO-2, DO-4). Copia canónica en la raíz (ADR-006). |
| `devops/scripts/publish-gh-pages.sh` | Publica un directorio en **una subcarpeta** de la rama `gh-pages` sin tocar las demás. |
| `devops/scripts/smoke.sh` | Espera a que Pages sirva el SHA desplegado y lanza `check-pwa.mjs`. |
| `devops/scripts/check-pwa.mjs` | Instalabilidad: manifest (campos, iconos 192/512, `start_url`/`scope` bajo la subruta), `sw.js`, recursos del index. |
| `devops/lighthouserc.json` | Lighthouse CI móvil: Accesibilidad ≥ 0.9 **bloquea**; rendimiento, buenas prácticas, SEO, FCP ≤ 2 s y LCP ≤ 2,5 s **solo avisan**. |
| `devops/scripts/lighthouse-local.sh` | Ensayo local de DO-4: build con la base de Pages + `vite preview` + smoke + Lighthouse. |

Además se añadió un filtro `paths:` al `ci.yml` de healthy (autorizado por Antonio, §9.4). Sus jobs y pasos no cambian.

## 2. Patrón de CI del estudio: un workflow por proyecto

GitHub solo lee `.github/workflows/` en la raíz, así que todos los proyectos comparten carpeta. Para que el
PR de un proyecto no lance la CI de otro:

- Cada proyecto tiene **su propio workflow** con prefijo de proyecto: `{proyecto}-ci.yml` (y `{proyecto}-pages.yml`
  si publica web).
- Cada workflow filtra por ruta:

  ```yaml
  on:
    pull_request:
      branches: [main, develop]
      paths:
        - "projects/{Proyecto}/**"            # ¡distingue mayúsculas! (projects/Scalextric, projects/healthy)
        - ".github/workflows/{proyecto}-*.yml" # el propio workflow
  ```

- Si un proyecto depende de archivos de la raíz (un `package.json` raíz, `.nvmrc`, etc.), se añaden a sus `paths`.
  Hoy healthy no depende de ninguno: `ci.yml` filtra `projects/healthy/**` y `.github/workflows/ci.yml`.
- `concurrency` con nombre de proyecto (`{proyecto}-ci-${{ github.ref }}`) para no cancelar CI de otros.
- Proyecto nuevo = copiar `scalextric-ci.yml`, cambiar rutas y comandos. No se edita el workflow de otro proyecto.

Pendientes de healthy (no tocados; fuera de la autorización): `security-audit.yml` sigue corriendo en todos los
PRs a `main` y en todos los push a `develop`/`main` sin filtro de ruta; `tests.yml`, `deploy.yml` y
`deploy-landing.yml` ya filtran por ruta.

### Jobs de `scalextric-ci.yml`

| Job | Pasos |
|-----|-------|
| `frontend` | `npm ci` → `typecheck` → `lint` → `build` con `VITE_BASE=/ai-studio/scalextric/` → comprueba `index.html`, `manifest.webmanifest`, `sw.js` y el enlace al manifest con la base → sube `dist` como artefacto. |
| `unit-tests` | `npm ci` en `frontend` **y** `tests` (los alias de Vitest leen `frontend/src`, que importa dependencias de frontend) → `typecheck` de tests → `test:coverage` (umbral 80 % de `vitest.config.ts`) → sube cobertura. |
| `e2e` | Solo si existe `tests/playwright.config.ts`; si no, termina en verde con un aviso. `npx playwright install --with-deps chromium` → `test:e2e` → sube `test-results/` y `playwright-report/`. La config de Playwright (agente tests) debe arrancar su propio servidor (`webServer`). |

Node 22 (`.nvmrc` de frontend), caché npm de `actions/setup-node` por `package-lock.json`.

## 3. Estrategia de GitHub Pages (decisión)

**Problema.** Pages sirve **un único sitio por repositorio**. Con la fuente «GitHub Actions», cada
`actions/deploy-pages` **sustituye el sitio entero**: si el próximo proyecto desplegase así su subruta,
borraría `/ai-studio/scalextric/`.

**Opciones.**

- (a) Un único workflow de Pages que construye **todos** los proyectos en un artefacto y lo despliega con `deploy-pages`.
- (b) Rama `gh-pages` compartida; cada proyecto publica **solo su subcarpeta** y conserva las demás.

**Decisión: (b) rama `gh-pages` con una subcarpeta por proyecto.**

Motivos:

1. **Independencia.** Cada proyecto despliega desde su propio workflow, con su filtro `paths`, en su momento.
   Con (a), un build roto de un proyecto bloquea el despliegue de todos, y cualquier cambio en cualquier
   proyecto reconstruye todos.
2. **Encaja con ADR-006 y el patrón de §2.** (a) exige un workflow común que todos los proyectos editan y que
   no es `scalextric-*.yml`; (b) solo necesita `scalextric-pages.yml`.
3. **Reversión trivial.** Cada despliegue es un commit en `gh-pages` (`deploy(scalextric): <sha>`).
4. **Sin acciones de terceros.** La publicación es un script propio (`git` puro, ~100 líneas, probado), en vez
   de `peaceiris/actions-gh-pages`. Así no hay que fijar ni auditar una acción externa con permiso de escritura.
   Nota: con `peaceiris` + `destination_dir`, la acción solo limpia esa subcarpeta y `keep_files` no es lo que
   protege a los proyectos hermanos (no se verificó contra su README en esta sesión, sin acceso a GitHub).
   El script propio evita la duda.

Cómo funciona `publish-gh-pages.sh <dir> scalextric`:

- Clona `gh-pages` (o la crea huérfana en el primer despliegue).
- Sustituye **solo** `scalextric/`: los archivos que ya no están en el build desaparecen, como los `workbox-*.js`
  antiguos.
- En la raíz solo escribe `.nojekyll` y regenera `index.html`, un índice con enlaces a cada subcarpeta que
  tenga `index.html`. El resultado es el mismo lo ejecute el proyecto que lo ejecute, así que nadie «posee» la raíz.
- El destino se valida (`[a-z0-9._-]`, nunca la raíz ni rutas con `/` o `..`).
- Si otro proyecto empuja a la vez y el push se rechaza, repite el proceso entero sobre la punta nueva
  (hasta 5 intentos con espera creciente).
- Token por cabecera HTTP en el entorno (no queda en `.git/config` ni en la URL). Permiso `contents: write`
  solo en el job `deploy`.

`concurrency: pages-scalextric` (sin cancelar el despliegue en curso). **No** se usa un grupo común a todos los
proyectos: GitHub deja solo un run pendiente por grupo y descartaría el despliegue pendiente de otro proyecto.
Las carreras entre proyectos las resuelven los reintentos del script.

Costes aceptados:

- La fuente de Pages es **«Deploy from a branch»**, no «GitHub Actions». GitHub ejecuta su propio workflow
  `pages-build-deployment` tras cada push a `gh-pages` (≈ 1 min).
- `gh-pages` acumula un commit por despliegue. Si pesa demasiado algún día, se puede reescribir con un único
  commit (`git checkout --orphan`), conservando las carpetas.

### Proyecto nuevo con web

Copiar `scalextric-pages.yml` como `{proyecto}-pages.yml` y cambiar `paths`, `VITE_BASE` (o equivalente),
`PAGES_DEST` y `concurrency`. Usar el mismo `publish-gh-pages.sh`: hoy vive en `projects/Scalextric/devops/scripts/`;
si un segundo proyecto lo necesita, conviene moverlo a una ubicación común, con el OK de Antonio. El proyecto debe
construirse con rutas relativas a su subruta (`base` de Vite, `start_url`/`scope` relativos), como en ADR-007.

## 4. `scalextric-pages.yml` paso a paso

Disparo: `push` a `main` con los mismos `paths` que la CI, o `workflow_dispatch` (manual).

1. `unit-tests`: `npm ci` (frontend + tests) → `test:unit`. Es requisito previo; si falla, no se despliega.
2. `build`: `npm ci` → `npm run build` con `VITE_BASE=/ai-studio/scalextric/`. Después escribe
   `dist/build-info.json` (`sha`, `ref`, `builtAt`), que no entra en la precarga del SW.
3. `deploy`: `publish-gh-pages.sh site scalextric` con `contents: write`. El entorno `scalextric-pages` muestra la URL.
4. `verify` (DO-4):
   - `smoke.sh "$SITE_URL" "$GITHUB_SHA"` espera hasta 5 min a que Pages sirva ese SHA y lanza `check-pwa.mjs`.
   - Lighthouse CI (`@lhci/cli@0.16.1`, perfil móvil por defecto, 3 ejecuciones). Accesibilidad < 0.9 pone el
     run en rojo; el resto solo avisa.
   - Los informes HTML/JSON se suben como artefacto `scalextric-lighthouse`; no se publican en almacenamiento público.

Lighthouse ≥ 12 ya no tiene categoría PWA (ni auditoría de instalabilidad). La instalabilidad se comprueba con
`check-pwa.mjs` (manifest + iconos + SW servido). La activación del SW y el modo sin conexión son TE-8 (agente tests).

## 5. Pasos manuales de Antonio

Por orden:

0. **Requisito previo (agentes/coordinador): commitear `projects/Scalextric/tests/`.** A 2026-12-06 la carpeta está
   sin versionar. Sin ella, los jobs `unit-tests` de ambos workflows fallan (no existe
   `tests/package-lock.json`), y como son requisito del despliegue, tampoco se publica.
1. **Confirmar que el repo puede tener Pages** (§9.2). Repo público: gratis. Repo privado: Pages exige plan
   de pago (Pro/Team/Enterprise), y en Enterprise el sitio puede ser privado.
2. **Settings → Actions → General → Workflow permissions**: confirmar que los workflows pueden pedir escritura.
   El workflow pide `contents: write` solo en el job `deploy`. Si la organización fija «Read repository contents»
   y bloquea la elevación, hay que permitirla.
3. **Mergear a `main`** el PR con los workflows. El primer run de `Scalextric — Deploy Pages` crea la rama `gh-pages`.
   El job `verify` de ese primer run **fallará** (Pages aún no está activado); es esperado.
4. **Settings → Pages → Build and deployment → Source: «Deploy from a branch»**, rama `gh-pages`, carpeta
   `/ (root)` → Save. Solo se puede elegir cuando la rama ya existe (paso 3).
   No elegir «GitHub Actions»: esa fuente sustituye el sitio entero en cada despliegue.
5. **Relanzar**: Actions → «Scalextric — Deploy Pages» → Run workflow (rama `main`). Ahora `verify` debe quedar en verde.
6. **Protección de ramas (importante)**: Settings → Branches / Rulesets. Si los jobs de healthy
   (`Backend — lint + test`, `Docker — build backend`, `AI — lint + test`) son **checks obligatorios**, los PRs
   que solo tocan Scalextric quedarán **pendientes para siempre**: el workflow filtrado no llega a ejecutarse
   y el check nunca informa. Lo mismo al revés si se hacen obligatorios los de Scalextric. Opciones:
   - Quitar esos checks de obligatorios.
   - O hacer obligatorios solo checks que siempre corren.
   - Si `gh-pages` cae bajo alguna regla (p. ej. un ruleset sobre todas las ramas), permitir el push de `github-actions[bot]`.
7. (Opcional) **Environment `scalextric-pages`** (se crea solo en el primer run): se le pueden añadir reglas de
   aprobación manual si se quiere aprobar cada despliegue.
8. (Opcional, §9.3) Si se quiere staging desde `develop`, añadir `develop` al `push` con otro `PAGES_DEST`
   (p. ej. `scalextric-staging`) y otra `VITE_BASE`. Hoy solo `main`.

## 6. Operación

**Forzar un redeploy.** Actions → «Scalextric — Deploy Pages» → Run workflow → rama `main`. O con la CLI:
`gh workflow run scalextric-pages.yml --ref main`.

**Volver a una versión anterior.** Elige una de dos vías:

- **Por tag** (recomendado; ADR-010 crea `v0.1.0`, `v0.2.0`…): Run workflow con «Use workflow from» = el tag
  (`gh workflow run scalextric-pages.yml --ref v0.1.0`). Reconstruye y publica esa versión; deja de servirse
  cuando el próximo push a `main` despliegue de nuevo.
- **Por la rama `gh-pages`** (inmediato, sin rebuild):

  ```bash
  git fetch origin gh-pages && git checkout gh-pages
  git log --oneline -- scalextric/                      # localizar el deploy(scalextric) malo
  git revert <sha_del_commit_malo> && git push origin gh-pages
  ```

  Revertir un commit `deploy(scalextric)` solo afecta a `scalextric/` y al `index.html` raíz.

**Usuarios con la PWA instalada.** El SW usa `registerType: 'prompt'`: la app avisa de la versión nueva y el
usuario la acepta. Tras un rollback, el SW detecta que `sw.js` cambió y vuelve a avisar.

**Ver qué versión está publicada.**
`curl -s https://trutool-dev.github.io/ai-studio/scalextric/build-info.json`

## 7. Ensayo local de DO-4

```bash
# Requiere frontend/node_modules y Chrome (CHROME_PATH o google-chrome en el PATH)
projects/Scalextric/devops/scripts/lighthouse-local.sh            # build + preview + smoke + Lighthouse
SKIP_BUILD=1 projects/Scalextric/devops/scripts/lighthouse-local.sh  # reutiliza dist/
# Smoke contra producción:
projects/Scalextric/devops/scripts/smoke.sh https://trutool-dev.github.io/ai-studio/scalextric/
```

Los informes se escriben en `devops/.lighthouseci/` (ignorado por git).

### Resultado del ensayo (2026-12-06)

Contra `vite preview` en `http://localhost:4173/ai-studio/scalextric/`, en una copia limpia en `/tmp`:
los archivos versionados del commit `3090764` de la rama `feat/scalextric-requirements` más la carpeta `tests/`
(aún sin versionar) tal como estaba en disco, sin `node_modules`, con `npm ci` en ambos paquetes.

- **Comandos de CI:** `typecheck`, `lint` y `build` con `VITE_BASE` correctos. `typecheck` de tests correcto.
  `test:coverage`: 11 archivos; 137 tests pasan y 1 es fallo esperado. Cobertura: líneas 97 %, ramas 92 %,
  funciones 93 %; supera el umbral del 80 %.
- **Publicación:** `publish-gh-pages.sh` probado contra un repo bare por `file://` (clon superficial real):
  - primer despliegue (crea `gh-pages`);
  - despliegue de otro proyecto (`healthy/`), que se conserva intacto;
  - redeploy, que elimina los archivos viejos;
  - push rechazado una vez, que se reintenta con éxito;
  - destinos inválidos (`""`, `.`, `../x`), que se rechazan.
- **Smoke y PWA:** las 17 comprobaciones de `check-pwa.mjs` en verde.
- **Lighthouse 13.6.0, móvil, 3 ejecuciones:** Accesibilidad 100 / 100 / 100; Buenas prácticas 100; SEO 100;
  Rendimiento 98 / 100 / 99; FCP ≈ LCP ≈ 0,76 s. Sin aserciones fallidas.

Es un servidor local sin la latencia real de la CDN de Pages: el dato bueno será el del job `verify` en GitHub.
