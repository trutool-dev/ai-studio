/**
 * Tokens de diseño — Scalextric (generador de circuitos de slot).
 *
 * Fuente única de valores para JS/SVG. `tokens.css` declara los mismos valores como
 * custom properties; `scripts/check-tokens.ts` comprueba que ambos coinciden y calcula
 * los contrastes WCAG que se publican en DESIGN.md.
 *
 * Reglas de uso:
 * - En el DOM (estilos y SVG dentro de la página) usar `vars.*` / `plan.color.*`
 *   (cadenas `var(--x)`): así el cambio claro/oscuro no obliga a volver a renderizar.
 * - Los valores crudos (`theme.light|dark`, `plan.palette`) solo para contextos sin CSS
 *   (exportar una imagen, canvas, tests).
 * - Unidades del plano en milímetros de pista (ADR-003); todo lo demás en px CSS.
 */

// Colores de marca del requisito: no cambian con el tema
export const brand = {
  asphalt: '#26282c',
  wood: '#e8d3aa',
  raceRed: '#d7191f',
  white: '#ffffff',
} as const;

// Colores semánticos de la interfaz, por tema (claves = nombre de la custom property sin `--`)
export const theme = {
  light: {
    bg: '#ffffff',
    panel: '#f5f4f1',
    ink: '#17191c',
    mut: '#5d6168',
    line: '#dedbd4',
    'line-strong': '#80848b',
    'red-ink': '#b8121a',
    accent: '#d7191f',
    'inverse-bg': '#26282c',
    'inverse-ink': '#ffffff',
    'bar-bg': '#26282c',
    'bar-ink': '#ffffff',
    'bar-mut': '#b9bcc0',
    'tag-eight-bg': '#ffe1e2',
    'tag-eight-ink': '#8c0d13',
    'shadow-color': 'rgb(23 25 28 / 0.18)',
    // Plano y dibujos (derivados de reference/app-v3.html)
    wood2: '#dcc293',
    asph: '#26282c',
    asph2: '#4a4e56',
    'plan-board': '#e8d3aa',
    'plan-edge': 'transparent',
    'plan-mark': '#d7191f',
    'plan-highlight': '#e3242a',
    'plan-support': '#dcc293',
    'thumb-track': '#26282c',
    'piece-outline': 'transparent',
    'piece-support': '#8a8d93',
    'piece-support-cap': '#5d6168',
  },
  dark: {
    bg: '#121416',
    panel: '#1a1d20',
    ink: '#ecebe7',
    mut: '#a3a7ad',
    line: '#2c3035',
    'line-strong': '#6b7078',
    'red-ink': '#ff5a5f',
    accent: '#ff5a5f',
    'inverse-bg': '#ecebe7',
    'inverse-ink': '#17191c',
    'bar-bg': '#1e2024',
    'bar-ink': '#ecebe7',
    'bar-mut': '#b9bcc0',
    'tag-eight-bg': '#3d1517',
    'tag-eight-ink': '#ffb4b6',
    'shadow-color': 'rgb(0 0 0 / 0.6)',
    wood2: '#33291d',
    asph: '#3a3e45',
    asph2: '#545860',
    'plan-board': '#3b3022',
    'plan-edge': '#9a9383',
    'plan-mark': '#ff5a5f',
    'plan-highlight': '#ff5a5f',
    'plan-support': '#c9ae7e',
    'thumb-track': '#9aa0a8',
    'piece-outline': '#9096a0',
    'piece-support': '#9ea2a8',
    'piece-support-cap': '#c3c6cb',
  },
} as const;

export type ThemeName = keyof typeof theme;
export type ThemeKey = keyof (typeof theme)['light'];

// Referencias CSS a los colores con tema: `vars.bg === 'var(--bg)'`
export const vars = Object.fromEntries(
  Object.keys(theme.light).map((k) => [k, `var(--${k})`]),
) as { readonly [K in ThemeKey]: `var(--${K})` };

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, '2xl': 48 } as const;

export const radius = { xs: 6, sm: 10, md: 12, lg: 14, pill: 999 } as const;

export const font = {
  title: '"Titillium Web", Barlow, system-ui, sans-serif',
  body: 'Barlow, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
} as const;

// Pesos que se empaquetan con @fontsource (no pedir otros: caerían en síntesis del navegador)
export const fontWeight = { regular: 400, medium: 500, semibold: 600, bold: 700 } as const;

export const fontSize = { xs: 13, sm: 14, md: 16, lg: 18, xl: 20, '2xl': 24, '3xl': 32 } as const;

export const lineHeight = { tight: 1.1, snug: 1.25, body: 1.5 } as const;

export const size = {
  touchMin: 44, // objetivo táctil mínimo
  inputFont: 16, // evita el zoom automático de iOS al enfocar
  topbar: 48,
  tabbar: 56,
  buildButton: 56, // Anterior / Siguiente en Montar
  primaryButton: 52,
  sidebar: 400, // columna Piezas en escritorio
  pieceIconW: 78,
  pieceIconH: 58,
  focusRing: 3,
  focusOffset: 2,
} as const;

// Ancho a partir del cual Piezas queda fija a la izquierda (CSS: @media (min-width: 1000px))
export const breakpoint = { wide: 1000 } as const;

export const motion = {
  // ms; con prefers-reduced-motion todos pasan a 0
  instant: 80,
  fast: 140,
  base: 220,
  slow: 360,
  easeOut: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
  reducedQuery: '(prefers-reduced-motion: reduce)',
} as const;

export const z = { planControls: 10, topbar: 20, tabbar: 20, toast: 40 } as const;

export const opacity = { disabled: 0.55 } as const;

/**
 * Aspecto de cada sistema de vía en los dibujos de pieza (port de LOOK de la referencia).
 * connector: forma del enganche en el extremo de la pieza.
 *  - tab:    pestaña trapezoidal del color del cuerpo (Sport)
 *  - ring:   dos anillas sin relleno (Classic, Exin)
 *  - square: tetón cuadrado (SCX)
 * curveEdges: si las curvas dibujan los bordes blancos (solo Sport; las rectas siempre usan `edge`).
 */
export const look = {
  sport: { body: '#232427', edge: '#e9e9e9', rail: '#b9bcc0', connector: 'tab', connectorColor: '#232427', curveEdges: true },
  classic: { body: '#141414', edge: '#141414', rail: '#c9c2b4', connector: 'ring', connectorColor: '#c8c8c8', curveEdges: false },
  exin: { body: '#1b1b1b', edge: '#1b1b1b', rail: '#d1c7ae', connector: 'ring', connectorColor: '#c8c8c8', curveEdges: false },
  scx: { body: '#6d7076', edge: '#6d7076', rail: '#d9dade', connector: 'square', connectorColor: '#3a3c40', curveEdges: false },
} as const;

export type LookId = keyof typeof look;

export const pieceIcon = {
  width: 78,
  height: 58,
  scale: 0.16, // px de icono por mm de pista, común a todo el sistema
  maxStraight: 70,
  edgeWidth: 1.2,
  railWidth: 1.6,
  ringRadius: 1.9,
  ringWidth: 1,
  // Contorno del cuerpo: invisible en claro, gris en oscuro (la vía negra desaparecería sobre el panel)
  outline: vars['piece-outline'],
  outlineWidth: 1.2,
  support: { column: vars['piece-support'], cap: vars['piece-support-cap'] },
} as const;

/**
 * Plano del circuito. Geometría en mm de pista (mismo sistema de coordenadas que el motor).
 * Orden de capas y reglas en DESIGN.md §Plano.
 */
export const plan = {
  trackWidth: 156,
  laneOffset: 39, // carriles a ±39 del eje
  kerbOffset: 74, // pianos a ±74, solo en curvas
  kerbWidth: 8,
  kerbDash: [22, 22],
  railWidth: 7, // banda metálica del carril
  slotWidth: 3, // ranura oscura encima
  edgeOffset: 76, // línea de borde (solo visible en oscuro)
  edgeWidth: 4,
  joint: { halfLength: 78, width: 3, opacity: 0.45 },
  bboxMargin: 78,
  viewPad: 160,
  board: { margin: 60, radius: 40, strokeWidth: 8 },
  groundShadow: { width: 170, dx: 10, dy: 12, opacity: 0.16 },
  upShadow: { width: 170, dx: 26, dy: 30, opacity: 0.22 },
  support: { offset: 62, size: 28, radius: 4, strokeWidth: 3, strokeOpacity: 0.5 },
  crossing: { size: 184, strokeWidth: 8, dash: [20, 14] },
  start: { cell: 19.5, rows: 8, cols: 2, along: 40 },
  arrow: { along: 190, points: [[-26, 22], [14, 0], [-26, -22]], strokeWidth: 9 },
  hit: { width: 156 }, // zona pulsable de cada pieza (stroke transparente)
  hover: { opacity: 0.55 }, // resaltado al pasar el ratón (solo puntero fino)
  build: {
    pendingOpacity: 0.35, // piezas aún por montar
    // Topes blancos en los dos extremos de la pieza actual: la separan del vecino
    // aunque sea un tramo elevado (el rojo solo no llega a 3:1 contra --asph2)
    capWidth: 6,
    capColor: '#ffffff',
    centerPadding: 600, // margen en mm alrededor de la pieza actual al centrar
  },
  zoom: { min: 0.5, max: 8, step: 1.4 }, // relativo al encuadre completo
  thumb: { pad: 100, upGap: 200 },
  // Referencias CSS (usar en el SVG de la página)
  color: {
    board: vars['plan-board'],
    boardEdge: vars.wood2,
    asphalt: vars.asph,
    asphaltUp: vars.asph2,
    edge: vars['plan-edge'],
    kerbA: '#ffffff',
    kerbB: 'var(--race-red)',
    rail: '#a9adb3',
    slot: '#0d0e10',
    joint: '#ffffff',
    shadow: '#000000',
    support: vars['plan-support'],
    supportEdge: '#000000',
    mark: vars['plan-mark'], // marco de cruce plano
    highlight: vars['plan-highlight'], // pieza actual en Montar
    hover: 'var(--race-red)',
    startA: '#111111',
    startB: '#ffffff',
    arrow: '#ffffff',
    thumbTrack: vars['thumb-track'],
    thumbUp: 'var(--race-red)',
    thumbGap: vars.bg,
  },
} as const;

// Valores crudos del plano por tema (exportar PNG, canvas, tests visuales)
export const planPalette = {
  light: {
    board: theme.light['plan-board'], boardEdge: theme.light.wood2, asphalt: theme.light.asph,
    asphaltUp: theme.light.asph2, edge: theme.light['plan-edge'], support: theme.light['plan-support'],
    mark: theme.light['plan-mark'], highlight: theme.light['plan-highlight'], thumbTrack: theme.light['thumb-track'],
  },
  dark: {
    board: theme.dark['plan-board'], boardEdge: theme.dark.wood2, asphalt: theme.dark.asph,
    asphaltUp: theme.dark.asph2, edge: theme.dark['plan-edge'], support: theme.dark['plan-support'],
    mark: theme.dark['plan-mark'], highlight: theme.dark['plan-highlight'], thumbTrack: theme.dark['thumb-track'],
  },
} as const;

// theme-color del navegador y del manifest (ver DESIGN.md §Iconos)
export const meta = {
  themeColorLight: theme.light['bar-bg'],
  themeColorDark: theme.dark['bar-bg'],
  manifestThemeColor: brand.asphalt,
  manifestBackground: brand.asphalt,
} as const;

export const tokens = {
  brand, theme, vars, space, radius, font, fontWeight, fontSize, lineHeight, size, breakpoint,
  motion, z, opacity, look, pieceIcon, plan, planPalette, meta,
} as const;

export default tokens;
