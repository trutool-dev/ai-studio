import type { Dir, TrackType } from './types.ts';

// Clave canónica de forma: invariante a rotación del punto de inicio y a sentido de recorrido
export function shapeKey(T: TrackType[], seq: [number, Dir][]): string {
  const runs: [string, number][] = [];
  for (const [i, d] of seq) {
    const t = T[i], key = t.k === 'C' ? (d > 0 ? 'L' : 'R') + t.r : t.k;
    const amt = (t.k === 'C' ? t.u : t.len) as number;
    if (t.k !== 'X' && runs.length && runs[runs.length - 1][0] === key) runs[runs.length - 1][1] += amt;
    else runs.push([key, amt]);
  }
  if (runs.length > 1 && runs[0][0] === runs[runs.length - 1][0] && runs[0][0] !== 'X') runs[0][1] += (runs.pop() as [string, number])[1];
  const toks = runs.map(r => r[0] + ':' + Math.round(r[1]));
  let best: string | null = null;
  for (const arr of [toks, toks.slice().reverse()]) {
    for (let i = 0; i < arr.length; i++) {
      const k = arr.slice(i).concat(arr.slice(0, i)).join(',');
      if (best === null || k < best) best = k;
    }
  }
  return best as string;
}
