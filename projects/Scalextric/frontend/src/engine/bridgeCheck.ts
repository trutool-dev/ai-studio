import { CLR } from './constants.ts';
import type { BridgeResult, Dir, SamplePoint, TrackType } from './types.ts';

// Comprueba puentes: rampa a cada lado, el paso inferior fuera de cualquier zona elevada y soportes suficientes
export function bridgeCheck(
  T: TrackType[],
  seq: [number, Dir][],
  pts: SamplePoint[],
  total: number,
  nev: number,
  o: { ramp: number; supports: number },
): BridgeResult | null {
  if (!nev) return { zones: [], supports: 0 };
  // Agrupa los pares de puntos cercanos en cruces
  const cl: { a: number; b: number; n: number }[] = [];
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const p = pts[i], q = pts[j], dx = p[0] - q[0], dy = p[1] - q[1];
      if (dx * dx + dy * dy >= CLR * CLR) continue;
      const lin = q[2] - p[2];
      if (Math.min(lin, total - lin) < 320) continue;
      let e = cl.find(e => Math.abs(e.a / e.n - p[2]) < 520 && Math.abs(e.b / e.n - q[2]) < 520);
      if (!e) { e = { a: 0, b: 0, n: 0 }; cl.push(e); }
      e.a += p[2]; e.b += q[2]; e.n++;
    }
  }
  if (cl.length !== nev || cl.length > 2) return null;
  const ev = cl.map((e): [number, number] => [e.a / e.n, e.b / e.n]);
  // Distancia circular a lo largo de la vuelta
  const cd = (a: number, b: number): number => { const d = Math.abs(a - b) % total; return Math.min(d, total - d); };
  const H = o.ramp, joints: number[] = [];
  let s = 0;
  for (const [i] of seq) { joints.push(s); s += T[i].arc; }
  let best: BridgeResult | null = null;
  // Prueba qué paso de cada cruce va arriba
  for (let m = 0; m < (1 << ev.length); m++) {
    const up = ev.map((e, i) => e[(m >> i) & 1]), low = ev.map((e, i) => e[1 - ((m >> i) & 1)]);
    if (low.some(l => up.some(u => cd(l, u) < H + 80))) continue;
    const need = joints.filter(j => up.some(u => cd(j, u) < H - 20)).length;
    if (need <= o.supports && (!best || need < best.supports)) best = { zones: up.map((u): [number, number] => [u - H, u + H]), supports: need, total };
  }
  return best;
}
