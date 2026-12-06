import { place } from './geometry.ts';
import type { Dir, Pose, TraceSeg, TrackType } from './types.ts';

// Recorre la secuencia desde start y devuelve cada pieza con sus poses y distancias
export function trace(T: TrackType[], seq: [number, Dir][], start: Pose): TraceSeg[] {
  let p = start, s = 0;
  const out: TraceSeg[] = [];
  for (const [i, d] of seq) {
    const t = T[i], e = place(p, t, d);
    out.push({ t, d, p0: p, p1: e, s0: s, s1: s + t.arc });
    s += t.arc;
    p = e;
  }
  return out;
}
