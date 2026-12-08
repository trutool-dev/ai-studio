import { U } from '../engine/constants.ts';
import { trace } from '../engine/trace.ts';
import type { Circuit, Dir, Pose, TraceSeg, TrackType } from '../engine/types.ts';
import { plan } from '@design/tokens.ts';

// Geometría de dibujo del plano (port de off, seg, geom y label de la referencia). Puro: sin React ni DOM.

/** Tramo de la traza con marcas de elevación */
export interface PlanSeg extends TraceSeg {
  /** Pieza elevada (dentro de una zona de puente) */
  up: boolean;
  /** Lleva soporte en su unión inicial */
  sup: boolean;
}

/** Caja en coordenadas SVG: [x, y, ancho, alto] */
export type SvgBox = [number, number, number, number];

export interface PlanGeom {
  tr: PlanSeg[];
  box: SvgBox;
}

const f = (v: number) => v.toFixed(1);

/** Punto desplazado o mm a la izquierda del eje, con y invertida para SVG */
export function off(p: Pose, o: number): [number, number] {
  const th = p.h * U;
  return [p.x - o * Math.sin(th), -(p.y + o * Math.cos(th))];
}

/** Trazado SVG de una pieza desplazada o mm del eje */
export function seg(s: TraceSeg, o: number): string {
  const a = off(s.p0, o), b = off(s.p1, o);
  const d = `M${f(a[0])} ${f(a[1])}`;
  if (s.t.k !== 'C') return d + `L${f(b[0])} ${f(b[1])}`;
  const r = (s.t.r as number) - o * s.d;
  return d + `A${f(r)} ${f(r)} 0 0 ${s.d > 0 ? 0 : 1} ${f(b[0])} ${f(b[1])}`;
}

export function geom(T: TrackType[], c: Pick<Circuit, 'seq' | 'start' | 'len' | 'zones'>): PlanGeom {
  const tr0 = trace(T, c.seq, c.start);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const s of tr0) {
    for (const q of (s.p1.pts ?? []).map(p => [p[0], p[1]]).concat([[s.p0.x, s.p0.y]])) {
      x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, -q[1]); y1 = Math.max(y1, -q[1]);
    }
  }
  const tot = c.len;
  const cd = (a: number, b: number) => { const d = Math.abs(a - b) % tot; return Math.min(d, tot - d); };
  const Z = (c.zones || []).map(z => ({ m: (z[0] + z[1]) / 2, H: (z[1] - z[0]) / 2 }));
  const tr = tr0.map(s => ({
    ...s,
    up: Z.some(z => cd((s.s0 + s.s1) / 2, z.m) < z.H),
    sup: Z.some(z => cd(s.s0, z.m) < z.H - 20),
  }));
  const m = plan.bboxMargin;
  return { tr, box: [x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m] };
}

/** Caja SVG de una pieza (para centrar el plano en ella) */
export function segBox(s: TraceSeg): SvgBox {
  const pts = (s.p1.pts ?? []).map(p => [p[0], -p[1]]).concat([[s.p0.x, -s.p0.y]]);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  return [x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0];
}

/** Texto de una pieza en la lista de montaje (port de label()) */
export function label(t: TrackType, d: Dir, s: { up?: boolean } | null, i: number, tr: TraceSeg[]): string {
  let l = t.name + (t.k === 'C' ? (d > 0 ? ' · izq.' : ' · der.') : '');
  if (t.k === 'X') l += tr.findIndex(q => q.t.k === 'X') === i ? ' (1.ª pasada)' : ' (2.ª pasada por la misma pieza)';
  if (s && s.up) l += ' · elevada';
  return l;
}
