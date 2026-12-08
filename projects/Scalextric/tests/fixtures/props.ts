// Comprobadores de propiedades (TE-3, TE-4). Son puros y se validan a sí mismos en
// unit/props.selftest.test.ts con circuitos rotos a propósito (demostración de que pueden fallar).
import { CLR, trace } from '@engine';
import type { Circuit, SamplePoint, TrackType } from '@engine';
import { cyc } from './common.ts';

/** Separación mínima a lo largo de la vuelta para considerar dos puntos «no contiguos» (la del motor) */
export const NEAR_ARC = 320;

/** Puntos muestreados del trazado con distancia acumulada absoluta */
export function samplePoints(T: TrackType[], c: Pick<Circuit, 'seq' | 'start'>): SamplePoint[] {
  return trace(T, c.seq, c.start).flatMap(s => s.p1.pts!.map((q): SamplePoint => [q[0], q[1], s.s0 + q[2], q[3]]));
}

/** Error de cierre: distancia entre el final del trazado y el inicio, y si el rumbo coincide */
export function closure(T: TrackType[], c: Pick<Circuit, 'seq' | 'start'>): { dist: number; sameHeading: boolean } {
  const tr = trace(T, c.seq, c.start), e = tr[tr.length - 1].p1;
  return { dist: Math.hypot(e.x - c.start.x, e.y - c.start.y), sameHeading: e.h === c.start.h };
}

/** Pares de puntos de tramos no contiguos (≥ NEAR_ARC a lo largo de la vuelta) a menos de CLR */
export function closePairs(pts: SamplePoint[], total: number): [SamplePoint, SamplePoint][] {
  const out: [SamplePoint, SamplePoint][] = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const p = pts[i], q = pts[j], dx = p[0] - q[0], dy = p[1] - q[1];
    if (dx * dx + dy * dy >= CLR * CLR) continue;
    if (cyc(p[2], q[2], total) < NEAR_ARC) continue;
    out.push([p, q]);
  }
  return out;
}

/** Violaciones de «loop»: cualquier par cercano no contiguo */
export const loopViolations = (T: TrackType[], c: Circuit) => closePairs(samplePoints(T, c), c.len);

/** Violaciones de «eight»: pares cercanos con algún punto fuera de la huella de la pieza X (centrada en el origen) */
export function eightViolations(T: TrackType[], c: Circuit) {
  const x = T.find(t => t.k === 'X');
  if (!x) return [['sin pieza X']];
  const half = x.len! / 2;
  return closePairs(samplePoints(T, c), c.len).filter(([p, q]) => Math.hypot(p[0], p[1]) > half || Math.hypot(q[0], q[1]) > half);
}

export interface BridgeReport {
  /** Mensajes de error; vacío si cumple */
  errors: string[];
  /** Menor distancia (a lo largo de la vuelta) de un punto del paso inferior al centro de la zona elevada */
  minLowPoint: number;
}

/**
 * Propiedades de «bridge» (H1: un solo puente):
 *  - una zona elevada [u − ramp, u + ramp] → cada rampa mide exactamente `ramp` (pendiente implícita ≤ máxima)
 *  - todo par cercano no contiguo es el cruce: un paso dentro de la zona (arriba) y el otro fuera
 *    (se evalúa con el centro del paso inferior, como hace bridgeCheck, con margen ≥ ramp)
 *  - soportes = uniones dentro de la zona elevada (excluido el pie de rampa: margen de 20 mm, regla del motor)
 */
export function bridgeReport(T: TrackType[], c: Circuit, ramp: number, supportsOwned: number): BridgeReport {
  const errors: string[] = [], total = c.len;
  if (c.zones.length !== 1) return { errors: [`zonas = ${c.zones.length}, se esperaba 1`], minLowPoint: NaN };
  const [z0, z1] = c.zones[0], u = (z0 + z1) / 2;
  if (Math.abs(z1 - z0 - 2 * ramp) > 1e-6) errors.push(`ancho de zona ${z1 - z0} ≠ 2 × rampa ${2 * ramp}`);
  const pairs = closePairs(samplePoints(T, c), total);
  if (!pairs.length) errors.push('modo bridge sin ningún cruce');
  let lowSum = 0, minLow = Infinity;
  for (const [p, q] of pairs) {
    const dp = cyc(p[2], u, total), dq = cyc(q[2], u, total);
    const hi = Math.min(dp, dq), lo = Math.max(dp, dq);
    if (hi >= ramp) errors.push(`par cercano en s=${p[2].toFixed(0)}/${q[2].toFixed(0)} sin paso elevado`);
    lowSum += lo; minLow = Math.min(minLow, lo);
  }
  if (pairs.length && lowSum / pairs.length < ramp) errors.push(`paso inferior (centro) a ${(lowSum / pairs.length).toFixed(1)} mm de u, dentro de la zona`);
  let s = 0, joints = 0;
  for (const [i] of c.seq) { if (cyc(s, u, total) < ramp - 20) joints++; s += T[i].arc; }
  if (c.supports !== joints) errors.push(`soportes ${c.supports} ≠ uniones en zona elevada ${joints}`);
  if (c.supports > supportsOwned) errors.push(`soportes ${c.supports} > disponibles ${supportsOwned}`);
  return { errors, minLowPoint: minLow };
}
