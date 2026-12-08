# DESIGN — Scalextric (generador de circuitos de slot)

Sistema de diseño del proyecto. Entregables de las tareas DS-1 a DS-4 de `tasks.md`.
Identidad propia del mundo del slot (ADR-005), **no** el sistema estándar verde del estudio.

| Archivo | Qué es | Quién lo usa |
|---------|--------|--------------|
| `tokens.css` | Custom properties, tema claro/oscuro con `light-dark()` | `frontend/src/main.tsx`: `import '@design/tokens.css'` |
| `tokens.ts` | Mismos valores para JS/SVG + namespaces `plan`, `look`, `pieceIcon` | `import { tokens, plan, look, vars } from '@design/tokens'` |
| `scripts/check-tokens.ts` | Verifica CSS = TS y calcula los contrastes de la tabla de abajo | `node design/scripts/check-tokens.ts --md` (Node ≥ 22.18) |
| `wireframes/*.svg` | Layout de móvil 390 (Piezas, Circuitos, Montar) y escritorio 1280 | Referencia para FE-8 / FE-9 |
| `icons/icon.svg`, `icons/icon-maskable.svg` | Icono de la app (512) | `pwa-assets.config.ts` (FE-11) |

## 1. Idea visual

La hoja de trazados que viene en la caja del set, pero dibujada con tus piezas. Tres materiales y nada más:

- **Asfalto** `#26282c` — la vía, la barra superior, los botones inversos.
- **Madera de tablero** `#e8d3aa` — solo en el plano (y en el icono). No se usa como fondo de la interfaz:
  la interfaz es blanca (o casi negra en oscuro) y la madera queda para «la mesa».
- **Rojo carreras** `#d7191f` — pianos, la acción principal, la selección. Una sola acción roja por pantalla.
- **Blanco** — fondos, salida a cuadros, flecha, topes de la pieza actual.

Tipografía: **Titillium Web** (600/700) para títulos y cifras grandes; **Barlow** (400/500/600) para todo lo demás.
Cifras con `font-variant-numeric: tabular-nums` en datos, contadores y tablas.

Lo que **no** se hace (evita el aspecto de plantilla genérica):
- Nada de «eyebrows» en mayúsculas con tracking ni etiquetas en monoespaciada: los grupos («Rectas», «Curvas») van en
  minúscula normal, 14/600, `--mut`.
- El inventario no son tarjetas: son filas con separador de 1 px. Tarjetas solo en la galería de circuitos.
- Los radios no son todos iguales: cada uno tiene su uso (§2.3). Sin degradados, sin sombras salvo en lo que flota.
- Nada de crema + terracota: el único tono cálido es la madera del tablero, y solo dentro del plano.

## 2. Tokens (DS-1)

### 2.1 Cómo importarlos

```ts
// main.tsx — una vez, antes de cualquier estilo propio
import '@design/tokens.css';
// en componentes / SVG
import { tokens, vars, plan, planPalette, look, pieceIcon, motion, size, breakpoint } from '@design/tokens';
<path stroke={plan.color.asphalt} strokeWidth={plan.trackWidth} />   // 'var(--asph)'
```

- En el DOM usa siempre `var(--x)` (o `vars.x` / `plan.color.x`, que son esas mismas cadenas): el cambio de tema no
  re-renderiza nada. Los valores crudos (`theme.light|dark`, `planPalette`) solo para exportar imagen o tests.
- Tema: sigue al sistema. Para forzarlo, `document.documentElement.dataset.theme = 'light' | 'dark'` y actualizar el
  `<meta name="theme-color">` (§4).
- `light-dark()` necesita Safari 17.5+ / Chrome 123+, dentro del objetivo «dos últimos años». No hay fallback.
- Las media queries no admiten `var()`: el corte de escritorio es `@media (min-width: 1000px)` (= `breakpoint.wide`).

### 2.2 Color

Marca (fija): `--asphalt`, `--wood`, `--race-red`, `--white` (`brand.*` en TS).

Semánticos (`theme.light|dark` en TS; en CSS `light-dark(claro, oscuro)`):

| Token | Claro | Oscuro | Uso |
|-------|-------|--------|-----|
| `--bg` | #ffffff | #121416 | Fondo de pantalla, tarjetas, inputs |
| `--panel` | #f5f4f1 | #1a1d20 | Columna Piezas en escritorio, marco del plano, barra de pestañas |
| `--ink` | #17191c | #ecebe7 | Texto principal, raya de los datos |
| `--mut` | #5d6168 | #a3a7ad | Texto secundario, pestaña inactiva |
| `--line` | #dedbd4 | #2c3035 | Separadores **decorativos** (no delimitan controles) |
| `--line-strong` | #80848b | #6b7078 | Borde de inputs, contador, chips, botón secundario (≥ 3:1) |
| `--red-ink` | #b8121a | #ff5a5f | Texto rojo: notas de pieza, nº de paso, enlaces de despliegue |
| `--accent` | #d7191f | #ff5a5f | Anillo de foco, borde de selección, indicador de pestaña, `accent-color` |
| `--inverse-bg` / `--inverse-ink` | #26282c / #fff | #ecebe7 / #17191c | Detener búsqueda, chip de orden activo, aviso |
| `--bar-bg` / `--bar-ink` / `--bar-mut` | #26282c / #fff / #b9bcc0 | #1e2024 / #ecebe7 / #b9bcc0 | Barra superior |
| `--tag-eight-bg` / `--tag-eight-ink` | #ffe1e2 / #8c0d13 | #3d1517 / #ffb4b6 | Etiqueta «En 8» y avisos (soporte, 1.ª/2.ª pasada) |
| `--shadow-color` | negro 18 % | negro 60 % | Solo en `--shadow-float` |
| `--wood2` | #dcc293 | #33291d | Borde del tablero |
| `--asph` | #26282c | #3a3e45 | Asfalto a nivel del suelo |
| `--asph2` | #4a4e56 | #545860 | Tramo elevado (más claro) |
| `--plan-board` | #e8d3aa | #3b3022 | Tablero de madera |
| `--plan-edge` | transparente | #9a9383 | Línea de borde de pista (solo oscuro, ver §5) |
| `--plan-mark` | #d7191f | #ff5a5f | Marco del cruce plano |
| `--plan-highlight` | #e3242a | #ff5a5f | Pieza actual en Montar |
| `--plan-support` | #dcc293 | #c9ae7e | Marcas de soporte |
| `--thumb-track` | #26282c | #9aa0a8 | Pista en las miniaturas de la galería |
| `--piece-outline` | transparente | #9096a0 | Contorno de los dibujos de pieza (§5.4) |
| `--piece-support` / `--piece-support-cap` | #8a8d93 / #5d6168 | #9ea2a8 / #c3c6cb | Icono de soporte |

Colores constantes del plano (no cambian con el tema, están en `plan.color`): pianos `#fff` + `--race-red`,
carril `#a9adb3`, ranura `#0d0e10`, juntas `#fff` al 45 %, sombras `#000`, salida `#111`/`#fff`, flecha `#fff`.

### 2.3 Espacio, radios, tipografía, tamaños

| Grupo | Tokens CSS | TS |
|-------|-----------|----|
| Espacio | `--space-xs` 4 · `-sm` 8 · `-md` 16 · `-lg` 24 · `-xl` 32 · `-2xl` 48 | `space` |
| Radios | `--radius-xs` 6 (etiquetas) · `-sm` 10 (inputs, contador, botones pequeños) · `-md` 12 (botón principal, opción de sistema, tarjeta de galería) · `-lg` 14 (marco del plano) · `-pill` (chips) | `radius` |
| Fuentes | `--font-title` Titillium Web → Barlow → system-ui · `--font-body` Barlow → system-ui | `font` |
| Pesos | `--fw-regular` 400 · `-medium` 500 · `-semibold` 600 · `-bold` 700 (Titillium solo 600/700) | `fontWeight` |
| Cuerpos | `--fs-xs` 13 · `-sm` 14 · `-md` 16 · `-lg` 18 · `-xl` 20 · `-2xl` 24 · `-3xl` 32 | `fontSize` |
| Interlineado | `--lh-tight` 1.1 (títulos) · `-snug` 1.25 (filas) · `-body` 1.5 | `lineHeight` |
| Táctil | `--touch-min` 44 · `--input-font` 16 · `--build-btn-h` 56 · `--primary-btn-h` 52 | `size` |
| Estructura | `--topbar-h` 48 · `--tabbar-h` 56 · `--sidebar-w` 400 · `--topbar-total` / `--tabbar-total` (incluyen safe area) | `size` |
| Safe areas | `--safe-top|right|bottom|left` = `env(safe-area-inset-*, 0px)` | — |
| Movimiento | `--dur-instant` 80 · `-fast` 140 · `-base` 220 · `-slow` 360 ms; `--ease-out`, `--ease-in-out` | `motion` |
| Capas | `--z-plan-controls` 10 · `--z-topbar` 20 · `--z-tabbar` 20 · `--z-toast` 40 | `z` |
| Otros | `--focus-ring` 3px · `--focus-offset` 2px · `--opacity-disabled` .55 · `--shadow-float` | `size`, `opacity` |

Uso de la tipografía:

| Elemento | Estilo |
|----------|--------|
| Nombre de la app (barra) | Titillium 700, 18 |
| Título de sección («Tus piezas») | Titillium 700, 20 |
| Título del circuito | Titillium 700, 22 móvil / 30 escritorio, `text-wrap: balance` |
| «Pieza 7 de 31» | Titillium 700, 24 |
| Valor de dato | Titillium 700, 22 móvil / 26 escritorio, tabular |
| Cuerpo, nombre de pieza | Barlow 600, 16 |
| Metadatos (referencia, medida, etiqueta de dato) | Barlow 400, 13, `--mut` |
| Botón principal | Titillium 700, 18 (Siguiente: 20) |

### 2.4 Movimiento

- Respuesta al toque: `transform: scale(.98)` durante `--dur-instant`. Cambios de estado: `--dur-fast`.
  Centrado del plano en Montar y «Encuadrar»: `--dur-slow` con `--ease-in-out`.
- Con `prefers-reduced-motion: reduce` todas las duraciones valen `0ms`. No depender de `transitionend` (no se emite
  con 0 ms). En JS (zoom del plano) consultar `matchMedia(motion.reducedQuery)` y saltar sin animar.
- Los gestos del plano (pellizco, arrastre) van 1:1 con el dedo, sin animación ni inercia.

### 2.5 Componentes

| Componente | Especificación |
|------------|----------------|
| Botón principal | Fondo `--race-red`, texto blanco, Titillium 700 18, alto 52, `--radius-md`. Una sola por pantalla (Generar, Siguiente) |
| Botón secundario | Fondo `--bg`, borde 1 px `--line-strong`, `--ink` 600 16, alto ≥ 44 |
| Botón inverso | `--inverse-bg` / `--inverse-ink` (Detener búsqueda; en el mismo sitio que Generar mientras busca) |
| Chip (presets, orden) | Alto 44, `--radius-pill`, borde `--line-strong`, 14/500. Activo (`aria-pressed=true`): inverso. Filas de chips con scroll horizontal, nunca desbordan |
| Contador − / input / + | 132 × 44: tres celdas de 44, separadores `--line`, borde exterior `--line-strong`, `--radius-sm`. Input `inputmode="numeric"`, 16 px, 600, centrado |
| Campo numérico (condiciones) | Alto 44, ancho 110, `--radius-sm`, borde `--line-strong`, 16 px alineado a la derecha |
| Casilla (tipos a buscar) | 22 px, `accent-color: var(--accent)`, dentro de una etiqueta de ≥ 44 de alto |
| Tipo desactivado | Casilla y título a `--opacity-disabled`; **el motivo** («Necesitas una pieza de cruce») queda a opacidad 1 en `--mut` |
| Opción de sistema | Radio en tarjeta `--bg`, borde 1 px `--line`, `--radius-md`; elegida: borde 2 px `--accent` y despliega «cómo reconocerlo» |
| Nº de sección | Círculo 26 px `--race-red`, cifra blanca 15 (mismo par que el botón principal) |
| Etiqueta de tipo | `--radius-xs`, 12/600. Simple: `--panel`/`--ink`; En 8: `--tag-eight-*`; Con puente: `--race-red`/blanco |
| Tarjeta de galería | `--bg`, borde 1 px `--line`, `--radius-md`; actual: 2 px `--accent`; ★ arriba a la derecha si está guardada; miniatura 92 px de alto |
| Dato | Raya superior 3 px `--ink`, etiqueta 13 `--mut`, valor Titillium 700 |
| Barra de progreso (Montar) | 6 px, pista `--line`, relleno `--race-red`, `role="progressbar"` |
| Aviso (Copiada, Nueva versión) | Inverso, `--radius-md`, `--shadow-float`, 8 px por encima de la barra de pestañas, `--z-toast`; acción subrayada 600 |
| Foco | `outline: var(--focus-ring) solid var(--accent); outline-offset: var(--focus-offset)` en `:focus-visible` |
| Nota de pieza | 13 px `--red-ink` (p. ej. «Comprueba que cada brazo mide lo que una recta estándar») |

### 2.6 Contraste (WCAG 2.x AA)

Generado con `node design/scripts/check-tokens.ts --md`. Texto ≥ 4.5:1; componentes, gráficos e iconos ≥ 3:1.
«—» = el par no aplica en ese tema (p. ej. el borde de pista solo se dibuja en oscuro).

| Par | Mínimo | Claro | Oscuro |
|-----|-------:|------:|-------:|
| Texto principal / fondo | 4.5:1 | 17.61 ✓ | 15.48 ✓ |
| Texto principal / panel | 4.5:1 | 16.01 ✓ | 14.19 ✓ |
| Texto secundario / fondo | 4.5:1 | 6.22 ✓ | 7.64 ✓ |
| Texto secundario / panel (pestaña inactiva) | 4.5:1 | 5.66 ✓ | 7.00 ✓ |
| Texto rojo (notas, nº de paso) / fondo | 4.5:1 | 6.69 ✓ | 6.05 ✓ |
| Texto rojo / panel | 4.5:1 | 6.08 ✓ | 5.55 ✓ |
| Botón principal, etiqueta «Con puente», nº de sección | 4.5:1 | 5.19 ✓ | 5.19 ✓ |
| Etiqueta «En 8» | 4.5:1 | 7.85 ✓ | 9.45 ✓ |
| Inverso (Detener, chip activo, aviso) | 4.5:1 | 14.76 ✓ | 14.77 ✓ |
| Barra superior: nombre | 4.5:1 | 14.76 ✓ | 13.68 ✓ |
| Barra superior: sistema activo | 4.5:1 | 7.75 ✓ | 8.56 ✓ |
| Etiquetas sobre el tablero | 4.5:1 | 12.02 ✓ | 10.79 ✓ |
| Borde de input / contador / botón secundario sobre fondo | 3:1 | 3.76 ✓ | 3.71 ✓ |
| Borde de control sobre panel | 3:1 | 3.41 ✓ | 3.40 ✓ |
| Foco, selección, indicador de pestaña / fondo | 3:1 | 5.19 ✓ | 6.05 ✓ |
| Foco, selección / panel | 3:1 | 4.72 ✓ | 5.55 ✓ |
| Botón principal (rojo) / fondo | 3:1 | 5.19 ✓ | 3.56 ✓ |
| Asfalto / tablero | 3:1 | 10.07 ✓ | — |
| Tramo elevado / tablero | 3:1 | 5.70 ✓ | — |
| Línea de borde de pista / tablero | 3:1 | — | 4.21 ✓ |
| Marco de cruce / tablero | 3:1 | 3.54 ✓ | 4.22 ✓ |
| Pieza actual / asfalto vecino | 3:1 | 3.20 ✓ | 3.52 ✓ |
| Pieza actual / tablero | 3:1 | 3.15 ✓ | 4.22 ✓ |
| Topes de la pieza actual / tramo elevado vecino | 3:1 | 8.35 ✓ | 7.14 ✓ |
| Carril / asfalto | 3:1 | 6.55 ✓ | 4.77 ✓ |
| Carril / tramo elevado | 3:1 | 3.70 ✓ | 3.17 ✓ |
| Flecha y salida blancas / asfalto | 3:1 | 14.76 ✓ | 10.74 ✓ |
| Piano rojo / piano blanco | 3:1 | 5.19 ✓ | 5.19 ✓ |
| Soporte / tramo elevado | 3:1 | 4.84 ✓ | 3.34 ✓ |
| Miniatura: pista / fondo | 3:1 | 14.76 ✓ | 7.01 ✓ |
| Miniatura: tramo elevado (rojo) / fondo | 3:1 | 5.19 ✓ | 3.56 ✓ |
| Icono de soporte / panel | 3:1 | 3.02 ✓ | 6.60 ✓ |
| Pieza sport: cuerpo / panel | 3:1 | 14.11 ✓ | — |
| Pieza sport: cuerpo / fondo | 3:1 | 15.52 ✓ | — |
| Pieza classic: cuerpo / panel | 3:1 | 16.75 ✓ | — |
| Pieza classic: cuerpo / fondo | 3:1 | 18.42 ✓ | — |
| Pieza exin: cuerpo / panel | 3:1 | 15.66 ✓ | — |
| Pieza exin: cuerpo / fondo | 3:1 | 17.22 ✓ | — |
| Pieza scx: cuerpo / panel | 3:1 | 4.51 ✓ | — |
| Pieza scx: cuerpo / fondo | 3:1 | 4.97 ✓ | — |
| Pieza (todas): contorno / panel | 3:1 | — | 5.69 ✓ |
| Pieza (todas): contorno / fondo | 3:1 | — | 6.20 ✓ |

Problemas encontrados al pasar la referencia (`reference/app-v3.html`) por la tabla, y cómo se resuelven:

| Problema en la referencia | Medida | Solución en estos tokens |
|---------------------------|--------|--------------------------|
| Bordes de inputs, contador y chips con `--line` | 1.38:1 | Nuevo `--line-strong` para todo borde que delimita un control; `--line` queda para separadores |
| Anillo de foco y selección `#d7191f` sobre fondo oscuro | 3.56:1 (justo) | `--accent` = `#ff5a5f` en oscuro (6.05:1) |
| Vía negra de los dibujos de pieza sobre el panel oscuro | 1.09:1 | `--piece-outline` (contorno gris solo en oscuro, 5.69:1) |
| Asfalto sobre tablero en oscuro | 1.20:1 | `--plan-edge`: línea de borde de pista a ±76 solo en oscuro (4.21:1) |
| Miniaturas: asfalto `--asph` sobre fondo oscuro | 1.72:1 | `--thumb-track` gris claro en oscuro (7.01:1) |
| Pieza actual en rojo `#d7191f` sobre asfalto | 2.85:1 | `--plan-highlight` `#e3242a` (3.20 contra asfalto y 3.15 contra tablero) + topes blancos en sus dos extremos, que la separan de un tramo elevado vecino (8.35:1) |
| Carril sobre tramo elevado en oscuro (`#5a5f68`) | 2.85:1 | `--asph2` oscuro = `#545860` (3.17:1) |
| Tipo de circuito desactivado: todo el bloque al 55 % | motivo ilegible | Solo casilla y título al 55 %; el motivo se queda a opacidad 1 |
| Botones de 40 px (contador, chips, Copiar lista) | < 44 px | Todo control ≥ `--touch-min` |

## 3. Layout (DS-2)

Wireframes: `wireframes/mobile-390-pieces.svg`, `mobile-390-circuits.svg`, `mobile-390-build.svg` (teléfono de
390 × 844 a la izquierda, anotaciones fuera de pantalla a la derecha) y `desktop-1280.svg`.

### 3.1 Estructura común

- `index.html` con `viewport-fit=cover`. `body { overflow-x: clip }` y `min-width: 0` en hijos de grid/flex.
- **Barra superior** (`--topbar-h` 48 + `--safe-top`): fondo `--bar-bg`, se extiende bajo el notch.
  Izquierda: «nombre de la app» (Titillium 700 18) y debajo el sistema activo (13, `--bar-mut`, con ▾: toca y lleva a
  Piezas con el selector abierto). Derecha: ☆/★ guardar y compartir, 44 × 44 cada uno. Abajo, raya de 4 px
  `--race-red` (la línea de salida). Relleno lateral `max(16px, var(--safe-left|right))`.
- **Pestañas inferiores** (solo < 1000 px): `role="tablist"`, Piezas · Circuitos · Montar a partes iguales; alto
  `--tabbar-h` 56 + `padding-bottom: var(--safe-bottom)`; fondo `--panel`, borde superior `--line`. Icono 24 + texto
  13. Activa: texto `--ink` 700 y barra de 3 px `--accent` en el borde superior; inactiva: `--mut` 500.
- La zona central es la única que hace scroll (`overflow-y: auto; overscroll-behavior: contain`). Alto total
  `100dvh` con grid `auto 1fr auto`.
- Montar sin circuito elegido: estado vacío con un botón secundario «Ver circuitos».

### 3.2 Móvil (< 1000 px)

**Piezas** (`mobile-390-pieces.svg`)
1. «Tu sistema de vía»: la opción elegida desplegada (borde 2 px `--accent`, «cómo reconocerlo»); las otras plegadas
   tras «Otros 3 sistemas ▾».
2. «Tus piezas»: chips de presets (fila con scroll horizontal), grupos Rectas / Curvas / Cruces y puentes, filas de
   inventario de 72 px: dibujo 78 × 58 · nombre (16/600) y referencia + medida (13, `--mut`), nota en `--red-ink` si la
   hay · contador 132 × 44 alineado a la derecha. El texto se parte en dos líneas antes de empujar al contador.
3. «Qué circuitos buscar» y «Condiciones» (campos de 44 px) y «Ajustar medidas» plegable.
4. Pie fijo dentro de la pantalla (`position: sticky; bottom: 0`, fondo `--bg`, borde superior `--line`): resumen
   «26 rectas y curvas · 720° de curva» y botón «Generar circuitos» a todo el ancho. Al pulsarlo se cambia a Circuitos.

**Circuitos** (`mobile-390-circuits.svg`)
1. Plano: marco `--panel`, `--radius-lg`, alto `clamp(280px, calc(100dvh - var(--topbar-total) - var(--tabbar-total) - 230px), 560px)`,
   para que el título y la primera fila de datos asomen sin scroll. Controles flotantes + / − / Encuadrar (44 px,
   `--shadow-float`) abajo a la derecha, en la zona del pulgar. `touch-action: none` solo en el plano.
2. Título del circuito y subtítulo; datos en rejilla 2 × 2.
3. Línea de progreso (`aria-live="polite"`) con «Detener» (inverso) mientras busca.
4. Chips de orden (scroll horizontal) y galería `repeat(auto-fill, minmax(150px, 1fr))` → 2 columnas a 390.
5. Sin resultados: el plano muestra el estado vacío con los consejos de la referencia.

**Montar** (`mobile-390-build.svg`)
1. Barra de progreso de 6 px justo bajo la barra superior.
2. Plano con `flex: 1` (ocupa todo el alto libre, mínimo 240 px). Interruptor flotante «Seguir pieza» arriba a la
   izquierda (44 de alto) y controles de zoom abajo a la derecha.
3. Tarjeta del paso: dibujo de la pieza, «Pieza 7 de 31», nombre con sentido «· izq./der.» en curvas, referencia;
   etiqueta de aviso («Elevada · soporte en esta unión», «1.ª pasada por el cruce») con `--tag-eight-*`;
   «Lista completa y piezas que usa ▾» (despliega lista de pasos y tabla usa/tienes/sobran debajo).
4. Botones fijos (`position: sticky; bottom: 0`) de 56 px: «‹ Anterior» secundario (1/3, izquierda) y «Siguiente ›»
   principal (2/3, derecha, donde cae el pulgar de la mano derecha). En el último paso, «Siguiente» pasa a «Terminar».

### 3.3 Escritorio (≥ 1000 px, `desktop-1280.svg`)

- Grid `var(--sidebar-w) minmax(0, 1fr)`. Sin barra de pestañas inferior.
- Izquierda: la pantalla Piezas completa en `--panel`, con scroll propio (`height: calc(100dvh - var(--topbar-total))`)
  y el pie de «Generar» fijo abajo.
- Derecha: pestañas superiores «Circuitos · Montar» (`role="tablist"`, 44 de alto, raya de 3 px `--accent` bajo la
  activa). Plano de `min(62vh, 640px)` de alto, datos en 4 columnas, galería `minmax(156px, 1fr)`.
- En Montar, la tarjeta del paso y los botones Anterior/Siguiente quedan a la derecha del plano si hay ≥ 1280 px;
  si no, debajo.

### 3.4 Reglas de anchura (criterio 8)

Nada mide más de 390 px a 390: las filas de chips hacen scroll dentro de su contenedor, la tabla usa/tienes/sobran
tiene 4 columnas estrechas (nombre con `overflow-wrap: anywhere`), el título del circuito usa `text-wrap: balance` y
el plano es un SVG con `viewBox` que se adapta. Probar también a 320 px: la fila de inventario debe seguir sin
desbordar (el nombre baja a dos líneas).

## 4. Iconos y theme-color (DS-3)

- `icons/icon.svg`: 512 × 512, horquilla de pista (asfalto, dos carriles, pianos rojo/blanco, juntas, salida a cuadros y
  flecha) sobre tablero de madera con esquinas redondeadas. Motivo propio, sin logotipos ni marcas.
- `icons/icon-maskable.svg`: fondo de madera a sangre y el mismo motivo escalado al 80 %; el punto más lejano (con la
  sombra) queda a ~202 px del centro, dentro del círculo seguro de 204,8 px.
- Generación (FE-11): iconos `any` (64, 192, 512) desde `icon.svg`; 512 maskable y **`apple-touch-icon` 180 desde
  `icon-maskable.svg`** (iOS aplica su propia máscara y rellena de negro la transparencia de las esquinas redondeadas).

| Uso | Valor |
|-----|-------|
| `<meta name="theme-color" media="(prefers-color-scheme: light)">` | `#26282c` (= `--bar-bg` claro) |
| `<meta name="theme-color" media="(prefers-color-scheme: dark)">` | `#1e2024` (= `--bar-bg` oscuro) |
| Manifest `theme_color` | `#26282c` |
| Manifest `background_color` (pantalla de arranque) | `#26282c` |
| Tema forzado con `data-theme` | Reescribir ambas `meta` con el valor del tema elegido (`meta.themeColorLight|Dark` en TS) |

## 5. Plano (DS-4)

Parte de `drawBig` / `layer` / `thumb` / `pieceImg` de la referencia. Coordenadas en mm de pista; `y` se invierte al
dibujar (como `off()` de la referencia). Todos los números están en `plan.*` y los colores en `plan.color.*`.

### 5.1 Encuadre

- Caja del circuito: extremos de la traza ± `plan.bboxMargin` (78). `viewBox` = caja ± `plan.viewPad` (160).
- El SVG ocupa el 100 % del marco (`preserveAspectRatio` por defecto, centrado). Zoom entre `plan.zoom.min` y
  `plan.zoom.max` veces el encuadre completo; cada botón multiplica/divide por `plan.zoom.step`.
- `role="img"` con `aria-label` que resume el circuito («Circuito simple de 6,30 m con 22 piezas»).

### 5.2 Capas, de abajo arriba

| # | Capa | Detalle |
|---|------|---------|
| 1 | Tablero | `rect` = caja ± `board.margin` (60), `rx` 40, relleno `color.board`, borde `color.boardEdge` 8 |
| 2 | Sombra de suelo | Eje de cada pieza a nivel, trazo `#000` al 16 %, ancho 170, desplazado (10, 12) |
| 3 | Asfalto (suelo) | Eje, trazo `color.asphalt`, ancho `trackWidth` 156 |
| 4 | Borde de pista | Paralelas a ±`edgeOffset` (76), `color.edge`, ancho 4. Transparente en claro: no dibujarla si se quiere ahorrar nodos, pero no cambia el aspecto |
| 5 | Pianos | **Solo en curvas**, a ±`kerbOffset` (74): primero blanco ancho 8, encima `--race-red` ancho 8 con `stroke-dasharray` 22 22 |
| 6 | Carriles | A ±`laneOffset` (39): banda `color.rail` ancho 7 y encima ranura `color.slot` ancho 3 |
| 7 | Juntas | En el inicio de cada pieza, línea de +78 a −78, blanca al 45 %, ancho 3 |
| 8 | Tramo elevado | Si hay piezas elevadas: su sombra (`#000` al 22 %, ancho 170, desplazada (26, 30)) y después capas 3–7 para esas piezas con `color.asphaltUp`. La sombra más larga es lo que «levanta» el tramo |
| 9 | Soportes | En el inicio de cada pieza con `sup`, a ±`support.offset` (62): cuadrado de 28, `rx` 4, relleno `color.support`, borde `#000` al 50 % ancho 3 |
| 10 | Cruce plano | Cuadrado de 184 centrado en el punto medio del primer `X`, sin relleno, borde `color.mark` 8, `dasharray` 20 14 |
| 11 | Salida a cuadros | En la primera pieza recta (si la traza empieza en el cruce, la primera `S`): 8 × 2 casillas de 19,5 empezando a 40 mm del inicio, alternando `#111` / `#fff`, giradas con el rumbo |
| 12 | Flecha de sentido | A 190 mm del inicio: polilínea (−26, 22) → (14, 0) → (−26, −22), blanca, ancho 9, extremos redondeados |
| 13 | Topes de la pieza actual | Solo en Montar: líneas blancas de +78 a −78 en el inicio y el final de la pieza actual, ancho `build.capWidth` (6) |
| 14 | Interacción | Por pieza `<g data-i>` con el eje en trazo transparente de ancho 156 y `<title>` «n · nombre · izq./der. · elevada». Con puntero fino, al pasar: `--race-red` al 55 % |

En H3 (DS-30) el tono del tramo elevado pasará a depender de la altura y se añadirá la etiqueta en cm sobre el
tablero (texto `--ink`, 12,02:1 sobre la madera). En H1 hay un solo nivel elevado.

### 5.3 Estados del plano en Montar

- **Hechas** (índice < actual): como en Circuitos.
- **Actual**: su asfalto (capa 3 u 8) se pinta con `color.highlight` en lugar del asfalto; pianos, carriles y juntas
  siguen encima, y se añaden los topes blancos (capa 13). Rojo + topes blancos: se distingue del asfalto, de un tramo
  elevado y del tablero en los dos temas (ver tabla §2.6), y además el paso se dice en texto.
- **Pendientes** (índice > actual): todos sus elementos (asfalto, pianos, carriles, juntas, soportes) con
  `opacity` = `build.pendingOpacity` (0,35). La salida, la flecha y el marco de cruce no se atenúan.
- **Seguir pieza** (activado por defecto): al cambiar de paso, `centerOn()` encuadra la pieza con
  `build.centerPadding` (600 mm) de margen, en `--dur-slow`, o al instante con reduced motion.
- Tocar una pieza salta a su paso.

### 5.4 Miniaturas y dibujos de pieza

- **Miniatura** (galería): sin tablero. `viewBox` = caja ± `thumb.pad` (100). Piezas a nivel: trazo
  `color.thumbTrack` ancho 156. Elevadas: primero `color.thumbGap` (`--bg`) ancho 200, para abrir un hueco, y encima
  `color.thumbUp` (`--race-red`) ancho 156.
- **Dibujo de pieza** (`PieceIcon`, port de `pieceImg`): caja `pieceIcon.width × height` (78 × 58), todas las piezas de
  un sistema a la misma escala (`pieceIcon.scale` 0,16 px/mm; rectas largas recortadas a 70). Colores y enganche
  según `look[system.look]`:

| Sistema | Cuerpo | Borde | Carriles | Enganche |
|---------|--------|-------|----------|----------|
| `sport` | #232427 | #e9e9e9 (también en curvas) | #b9bcc0 | `tab`: pestaña trapezoidal del color del cuerpo |
| `classic` | #141414 | = cuerpo | #c9c2b4 | `ring`: dos anillas #c8c8c8, sin relleno |
| `exin` | #1b1b1b | = cuerpo | #d1c7ae | `ring` |
| `scx` | #6d7076 | = cuerpo | #d9dade | `square`: tetón cuadrado #3a3c40 |

  Añadido a la referencia: el cuerpo (rectángulo de la recta, sector de la curva) lleva trazo
  `pieceIcon.outline` (`--piece-outline`) de 1,2; en claro es transparente y en oscuro hace visible la vía negra.
  Soporte: columna `--piece-support`, tapas `--piece-support-cap`. Cruce: dos tiras cruzadas a 90°.
  Los dibujos son decorativos (`aria-hidden`): el nombre de la pieza va siempre en texto al lado.
