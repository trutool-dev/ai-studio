import type { Circuit, TrackType } from './types.ts';

// Métricas de un circuito (port de metrics() de reference/app-v3.html)
export interface Metrics {
  /** Tramos de curva (cambios de radio o de sentido) */
  runs: number;
  /** Recta más larga (mm) */
  maxS: number;
  /** Piezas giradas a la derecha */
  right: number;
  /** Puntuación de «Recomendados» */
  score: number;
}

export function metrics(T: TrackType[], c: Pick<Circuit, 'seq' | 'len' | 'mode'>): Metrics {
  let runs = 0, prev = '', maxS = 0, curS = 0;
  for (const [i, d] of c.seq) {
    const t = T[i], k = t.k === 'C' ? (d > 0 ? 'L' : 'R') + t.r : 'S';
    if (k !== prev && k !== 'S') runs++;
    prev = k;
    if (t.k !== 'C') { curS += t.len as number; maxS = Math.max(maxS, curS); } else curS = 0;
  }
  const right = c.seq.filter(x => x[1] < 0).length;
  const score = c.len / 350 + maxS / 175 + Math.min(runs, 8) - Math.max(0, runs - 8) * 1.2
    - Math.max(0, right - 4) + (c.mode !== 'loop' ? 6 : 0);
  return { runs, maxS, right, score };
}
