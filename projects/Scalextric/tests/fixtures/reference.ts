// Carga del motor y los datos de reference/ como oráculo (solo lectura).
// engine.js y systems.js son CommonJS: se cargan con createRequire.
// engine.js solo exporta buildTypes/attempt/shapeKey/trace; para comparar también
// las funciones internas (place, rng, angDiff, walk, bridgeCheck) se evalúa el mismo
// archivo dentro de un Function del mismo realm, sin modificarlo.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const refDir = fileURLToPath(new URL('../../reference/', import.meta.url));
const require = createRequire(refDir);

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fn = (...a: any[]) => any;

export const refEngine = require('./engine.js') as {
  buildTypes: Fn; attempt: Fn; shapeKey: Fn; trace: Fn;
};
export const refSystems = (require('./systems.js') as { SYSTEMS: any[] }).SYSTEMS;

const engineSrc = readFileSync(refDir + 'engine.js', 'utf8');
export const refInternals = new Function(
  'module',
  engineSrc + '\nreturn {U, TW, CLR, buildTypes, place, rng, angDiff, walk, bridgeCheck, shapeKey, attempt, trace};',
)(undefined) as {
  U: number; TW: number; CLR: number;
  buildTypes: Fn; place: Fn; rng: Fn; angDiff: Fn; walk: Fn; bridgeCheck: Fn; shapeKey: Fn; attempt: Fn; trace: Fn;
};

// PRE de app-v3.html (presets de inventario de la referencia)
const html = readFileSync(refDir + 'app-v3.html', 'utf8');
const m = html.match(/const PRE = (\{[\s\S]*?\n\});/);
if (!m) throw new Error('No se encontró PRE en reference/app-v3.html');
export const refPRE = new Function('return ' + m[1])() as Record<string, Record<string, number>>;

// metrics() de app-v3.html, extraída tal cual para ser oráculo cuando exista el port (FE-4)
const mm = html.match(/function metrics\(c\)\{[\s\S]*?\n\}/);
if (!mm) throw new Error('No se encontró metrics() en reference/app-v3.html');
export const refMetrics = new Function(mm[0] + '\nreturn metrics;')() as (c: any) => void;

// Dibujo del plano y textos de app-v3.html (f, off, seg, geom, label, m, cm, MNAME, sorted) como oráculo de TE-6
const grab = (re: RegExp, what: string) => { const r = html.match(re); if (!r) throw new Error('No se encontró ' + what); return r[0]; };
const planSrc = [
  grab(/const f = v => v\.toFixed\(1\);/, 'f'),
  grab(/function off\(p, o\)\{.*\}/, 'off'),
  grab(/function seg\(s, o\)\{[\s\S]*?\n\}/, 'seg'),
  grab(/function geom\(c\)\{[\s\S]*?\n\}/, 'geom'),
  grab(/function label\(t, d, s, i, tr\)\{[\s\S]*?\n\}/, 'label'),
  grab(/const m = v => .*;/, 'm'),
  grab(/const cm = v => .*;/, 'cm'),
  grab(/const MNAME = .*;/, 'MNAME'),
].join('\n');
export const refPlan = new Function('U', 'trace', planSrc + '\nreturn {off, seg, geom, label, m, cm, MNAME};')(refInternals.U, refEngine.trace) as {
  off: Fn; seg: Fn; geom: Fn; label: Fn; m: (v: number) => string; cm: (v: number) => number; MNAME: Record<string, string>;
};

/** Texto de «Copiar lista» de la referencia (cuerpo del handler de #copy) */
export function refCopyText(sysName: string, sel: any): string {
  const g = refPlan.geom(sel), { label, m, cm, MNAME } = refPlan;
  return `${sysName} · ${MNAME[sel.mode]} de ${m(sel.len)} m (${cm(sel.w)} × ${cm(sel.h)} cm)\n` + g.tr.map((p: any, k: number) => `${k + 1}. ${label(p.t, p.d, p, k, g.tr)}${p.sup ? ' · soporte en el inicio' : ''}`).join('\n');
}

/** Comparadores de sorted() de la referencia */
export const refSortFns: Record<string, (x: any, y: any) => number> = new Function(
  'return ' + grab(/\{rec: \(x, y\) => [\s\S]*?\}(?=\[sortBy\])/, 'sorted fns'),
)();
