import { TW } from './constants.ts';
import { bridgeCheck } from './bridgeCheck.ts';
import { rng } from './rng.ts';
import type { Circuit, Dir, GenOptions, Mode, TrackType, WalkConfig } from './types.ts';
import { walk } from './walk.ts';

// Un intento: mode 'loop' (simple), 'bridge' (con puente) u 'eight' (en 8 con cruce plano)
export function attempt(T: TrackType[], inv: number[], o: GenOptions, seed: number, budget: number, mode: Mode): Circuit | null {
  const R = rng(seed), cnt = inv.slice();
  const tot = T.reduce((a, t, i) => a + (t.k === 'S' || t.k === 'C' ? cnt[i] : 0), 0);
  const maxN = Math.min(o.maxN, tot), minN = Math.min(o.minN, maxN);
  if (maxN < 4) return null;
  const N = minN + Math.floor(R() * (maxN - minN + 1));
  const base = { tol: mode === 'eight' ? o.tol * 0.8 : o.tol, allowRight: o.allowRight, maxW: o.maxW, maxH: o.maxH, budget };
  if (mode === 'eight') {
    const xi = T.findIndex(t => t.k === 'X');
    if (xi < 0 || !cnt[xi]) return null;
    const L = T[xi].len as number, h = L / 2, xs: [number, number][] = [];
    for (let v = -h; v <= h; v += 40) { xs.push([v, 0]); xs.push([0, v]); }
    const NA = Math.max(3, Math.round(N * (0.3 + R() * 0.4)));
    const A = walk(T, cnt, Object.assign({}, base, {
      start: { x: h, y: 0, h: 0 }, end: { x: 0, y: -h, h: 4 }, turns: [-12], N: NA, minN: 1, obs: xs,
      box0: [-h, h, -h, h], budget: budget * 0.5,
    }) as WalkConfig, R);
    if (!A) return null;
    A.seq.forEach(([i]) => cnt[i]--);
    const obs = xs.concat(A.pts.map((q): [number, number] => [q[0], q[1]]));
    const B = walk(T, cnt, Object.assign({}, base, {
      start: { x: 0, y: h, h: 4 }, end: { x: -h, y: 0, h: 0 }, turns: [12], N: Math.max(3, N - NA),
      minN: Math.max(1, minN - 2 - A.seq.length), obs, box0: A.box,
    }) as WalkConfig, R);
    if (!B) return null;
    const w = Math.max(A.box[1], B.box[1]) - Math.min(A.box[0], B.box[0]) + TW, hh = Math.max(A.box[3], B.box[3]) - Math.min(A.box[2], B.box[2]) + TW;
    if (!((w <= o.maxW && hh <= o.maxH) || (w <= o.maxH && hh <= o.maxW))) return null;
    const cross: [number, Dir] = [xi, 0];
    return { mode, start: { x: -h, y: 0, h: 0 }, seq: [cross].concat(A.seq, [[xi, 0]], B.seq), len: 2 * L + A.len + B.len, w, h: hh, zones: [], supports: 0 };
  }
  const si = T.findIndex((t, i) => t.k === 'S' && cnt[i] > 0), pi = T.findIndex(t => t.k === 'P');
  const sup = pi >= 0 ? cnt[pi] : 0, br = mode === 'bridge' ? 1 : 0;
  if (br && sup < 4) return null;
  const r = walk(T, cnt, Object.assign({}, base, {
    start: { x: 0, y: 0, h: 0 }, end: { x: 0, y: 0, h: 0 }, turns: br ? [0] : [16], tmin: br ? -15 : undefined, tmax: br ? 15 : undefined,
    N, minN: Math.max(minN, N - 3), loop: true, firstS: si, bridges: br,
    validate: ((seq, pts, total, ev) => br ? (ev.length ? bridgeCheck(T, seq, pts, total, ev.length, { ramp: o.ramp, supports: sup }) : null) : { zones: [], supports: 0 }) as WalkConfig['validate'],
  }) as WalkConfig, R);
  if (!r) return null;
  return { mode, start: { x: 0, y: 0, h: 0 }, seq: r.seq, len: r.len, w: r.w, h: r.h, zones: r.zones as [number, number][], supports: r.supports as number };
}
