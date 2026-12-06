/**
 * Verificación de los tokens de diseño.
 *  1. tokens.css y tokens.ts tienen los mismos valores (evita deriva, ADR-005).
 *  2. Contraste WCAG 2.x de cada par texto/fondo y gráfico/fondo, en claro y oscuro.
 * Uso: node design/scripts/check-tokens.ts [--md]   (Node ≥ 22.18, quita los tipos sin flags)
 * Sale con código 1 si algo falla. Con --md imprime la tabla para DESIGN.md.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { brand, theme, space, radius, fontSize, size, motion, look, plan } from '../tokens.ts';

type Theme = 'light' | 'dark';
const errors: string[] = [];

// ---------- 1. Coherencia CSS ↔ TS ----------
const css = readFileSync(fileURLToPath(new URL('../tokens.css', import.meta.url)), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '');
const rootBlock = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')));
const decl = new Map<string, string>();
for (const m of rootBlock.matchAll(/--([\w-]+):\s*([^;]+);/g)) decl.set(m[1], m[2].trim());

const norm = (v: string) => v.replace(/\s+/g, ' ').trim().toLowerCase();
const expect = (name: string, value: string) => {
  const got = decl.get(name);
  if (got === undefined) errors.push(`tokens.css: falta --${name}`);
  else if (norm(got) !== norm(value)) errors.push(`--${name}: CSS «${got}» ≠ TS «${value}»`);
};

for (const key of Object.keys(theme.light) as (keyof typeof theme.light)[]) {
  expect(key, `light-dark(${theme.light[key]}, ${theme.dark[key]})`);
}
expect('asphalt', brand.asphalt);
expect('wood', brand.wood);
expect('race-red', brand.raceRed);
expect('white', brand.white);
for (const [k, v] of Object.entries(space)) expect(`space-${k}`, `${v}px`);
for (const [k, v] of Object.entries(radius)) expect(`radius-${k}`, `${v}px`);
for (const [k, v] of Object.entries(fontSize)) expect(`fs-${k}`, `${v}px`);
expect('touch-min', `${size.touchMin}px`);
expect('input-font', `${size.inputFont}px`);
expect('topbar-h', `${size.topbar}px`);
expect('tabbar-h', `${size.tabbar}px`);
expect('build-btn-h', `${size.buildButton}px`);
expect('primary-btn-h', `${size.primaryButton}px`);
expect('sidebar-w', `${size.sidebar}px`);
for (const k of ['instant', 'fast', 'base', 'slow'] as const) expect(`dur-${k}`, `${motion[k]}ms`);
expect('ease-out', motion.easeOut);
expect('ease-in-out', motion.easeInOut);
if (!/prefers-reduced-motion:\s*reduce/.test(css)) errors.push('tokens.css: falta el bloque prefers-reduced-motion');
for (const side of ['top', 'right', 'bottom', 'left']) {
  if (!decl.get(`safe-${side}`)?.includes(`env(safe-area-inset-${side}`)) errors.push(`--safe-${side} sin env()`);
}
if (size.touchMin < 44) errors.push('touchMin < 44');
if (size.buildButton < 56) errors.push('buildButton < 56');
if (size.inputFont < 16) errors.push('inputFont < 16');

// ---------- 2. Contraste ----------
const hexToLum = (hex: string) => {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [x, y] = [hexToLum(a), hexToLum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

// Un color es: clave de tema, '#hex' literal o 'brand:<clave>'
const resolve = (ref: string, t: Theme): string => {
  if (ref.startsWith('#')) return ref;
  if (ref.startsWith('brand:')) return brand[ref.slice(6) as keyof typeof brand];
  const v = (theme[t] as Record<string, string>)[ref];
  if (!v) throw new Error(`color desconocido: ${ref}`);
  return v;
};

interface Pair { label: string; fg: string; bg: string; min: 4.5 | 3; only?: Theme }
const pairs: Pair[] = [
  // Texto (4.5:1)
  { label: 'Texto principal / fondo', fg: 'ink', bg: 'bg', min: 4.5 },
  { label: 'Texto principal / panel', fg: 'ink', bg: 'panel', min: 4.5 },
  { label: 'Texto secundario / fondo', fg: 'mut', bg: 'bg', min: 4.5 },
  { label: 'Texto secundario / panel (pestaña inactiva)', fg: 'mut', bg: 'panel', min: 4.5 },
  { label: 'Texto rojo (notas, nº de paso) / fondo', fg: 'red-ink', bg: 'bg', min: 4.5 },
  { label: 'Texto rojo / panel', fg: 'red-ink', bg: 'panel', min: 4.5 },
  { label: 'Botón principal, etiqueta «Con puente», nº de sección', fg: 'brand:white', bg: 'brand:raceRed', min: 4.5 },
  { label: 'Etiqueta «En 8»', fg: 'tag-eight-ink', bg: 'tag-eight-bg', min: 4.5 },
  { label: 'Inverso (Detener, chip activo, aviso)', fg: 'inverse-ink', bg: 'inverse-bg', min: 4.5 },
  { label: 'Barra superior: nombre', fg: 'bar-ink', bg: 'bar-bg', min: 4.5 },
  { label: 'Barra superior: sistema activo', fg: 'bar-mut', bg: 'bar-bg', min: 4.5 },
  { label: 'Etiquetas sobre el tablero', fg: 'ink', bg: 'plan-board', min: 4.5 },
  // Gráficos y componentes (3:1)
  { label: 'Borde de input / contador / botón secundario sobre fondo', fg: 'line-strong', bg: 'bg', min: 3 },
  { label: 'Borde de control sobre panel', fg: 'line-strong', bg: 'panel', min: 3 },
  { label: 'Foco, selección, indicador de pestaña / fondo', fg: 'accent', bg: 'bg', min: 3 },
  { label: 'Foco, selección / panel', fg: 'accent', bg: 'panel', min: 3 },
  { label: 'Botón principal (rojo) / fondo', fg: 'brand:raceRed', bg: 'bg', min: 3 },
  { label: 'Asfalto / tablero', fg: 'asph', bg: 'plan-board', min: 3, only: 'light' },
  { label: 'Tramo elevado / tablero', fg: 'asph2', bg: 'plan-board', min: 3, only: 'light' },
  { label: 'Línea de borde de pista / tablero', fg: 'plan-edge', bg: 'plan-board', min: 3, only: 'dark' },
  { label: 'Marco de cruce / tablero', fg: 'plan-mark', bg: 'plan-board', min: 3 },
  { label: 'Pieza actual / asfalto vecino', fg: 'plan-highlight', bg: 'asph', min: 3 },
  { label: 'Pieza actual / tablero', fg: 'plan-highlight', bg: 'plan-board', min: 3 },
  { label: 'Topes de la pieza actual / tramo elevado vecino', fg: plan.build.capColor, bg: 'asph2', min: 3 },
  { label: 'Carril / asfalto', fg: plan.color.rail, bg: 'asph', min: 3 },
  { label: 'Carril / tramo elevado', fg: plan.color.rail, bg: 'asph2', min: 3 },
  { label: 'Flecha y salida blancas / asfalto', fg: 'brand:white', bg: 'asph', min: 3 },
  { label: 'Piano rojo / piano blanco', fg: 'brand:raceRed', bg: 'brand:white', min: 3 },
  { label: 'Soporte / tramo elevado', fg: 'plan-support', bg: 'asph2', min: 3 },
  { label: 'Miniatura: pista / fondo', fg: 'thumb-track', bg: 'bg', min: 3 },
  { label: 'Miniatura: tramo elevado (rojo) / fondo', fg: 'brand:raceRed', bg: 'bg', min: 3 },
  { label: 'Icono de soporte / panel', fg: 'piece-support', bg: 'panel', min: 3 },
];
// Dibujos de pieza: en claro cuenta el cuerpo; en oscuro, el contorno
for (const [id, l] of Object.entries(look)) {
  pairs.push({ label: `Pieza ${id}: cuerpo / panel`, fg: l.body, bg: 'panel', min: 3, only: 'light' });
  pairs.push({ label: `Pieza ${id}: cuerpo / fondo`, fg: l.body, bg: 'bg', min: 3, only: 'light' });
}
pairs.push({ label: 'Pieza (todas): contorno / panel', fg: 'piece-outline', bg: 'panel', min: 3, only: 'dark' });
pairs.push({ label: 'Pieza (todas): contorno / fondo', fg: 'piece-outline', bg: 'bg', min: 3, only: 'dark' });

const rows: string[] = [];
for (const p of pairs) {
  const cell = (t: Theme) => {
    if (p.only && p.only !== t) return '—';
    const fg = resolve(p.fg, t), bg = resolve(p.bg, t);
    const r = ratio(fg, bg);
    if (r < p.min) errors.push(`Contraste ${p.label} (${t}): ${r.toFixed(2)} < ${p.min} (${fg} / ${bg})`);
    return `${r.toFixed(2)} ${r >= p.min ? '✓' : '✗'}`;
  };
  rows.push(`| ${p.label} | ${p.min}:1 | ${cell('light')} | ${cell('dark')} |`);
}

if (process.argv.includes('--md')) {
  console.log('| Par | Mínimo | Claro | Oscuro |\n|-----|-------:|------:|-------:|');
  console.log(rows.join('\n'));
}
if (errors.length) {
  console.error(`\n${errors.length} problema(s):\n- ` + errors.join('\n- '));
  process.exit(1);
}
console.error(`OK: tokens.css = tokens.ts y ${pairs.length} pares de contraste cumplen AA.`);
