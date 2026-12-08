import { CLR, TW } from './constants.ts';
import { angDiff, place } from './geometry.ts';
import type { Box, CrossEvent, Dir, Pose, SamplePoint, TrackType, WalkConfig, WalkResult } from './types.ts';

// Búsqueda en profundidad de un tramo desde c.start hasta c.end
// Port 1:1 de walk() de reference/engine.js: mismo orden de llamadas a R()
export function walk(T: TrackType[], cnt: number[], c: WalkConfig, R: () => number): WalkResult | null {
  const seq: [number, Dir][] = [], pts: SamplePoint[] = [], ev: CrossEvent[] = [];
  let nodes = 0, res: WalkResult | null = null;
  const E = c.end, eh = ((E.h % 16) + 16) % 16;
  const idx = T.map((_t, i) => i).filter(i => T[i].k === 'S' || T[i].k === 'C');
  const byChord = idx.slice().sort((a, b) => T[b].chord - T[a].chord);
  const byU = idx.filter(i => T[i].k === 'C').sort((a, b) => (T[b].u as number) - (T[a].u as number));
  // Alcance máximo con k piezas (las de mayor cuerda primero)
  const reach = (k: number): number => {
    let s = 0;
    for (const i of byChord) { const m = Math.min(cnt[i], k); s += m * T[i].chord; k -= m; if (!k) break; }
    return s;
  };
  // Giro máximo con k piezas (las de mayor ángulo primero)
  const turn = (k: number): number => {
    let s = 0;
    for (const i of byU) { const m = Math.min(cnt[i], k); s += m * (T[i].u as number); k -= m; if (!k) break; }
    return s;
  };
  const turnOK = (nT: number, k: number): boolean => {
    const tk = turn(k);
    return c.turns.some(g => c.allowRight ? Math.abs(g - nT) <= tk : (g >= nT && g - nT <= tk));
  };
  const maxDim = Math.max(c.maxW, c.maxH);

  // Comprueba choques con obstáculos y con el propio trazado; devuelve los cruces a distinto nivel añadidos
  function check(np: Pose & { pts: SamplePoint[] }, S: number, closing: boolean, total: number): CrossEvent[] | null {
    const added: CrossEvent[] = [];
    for (const q of np.pts) {
      const s1 = S + q[2], dEnd = Math.hypot(q[0] - E.x, q[1] - E.y), dSt = s1;
      if (c.obs) {
        for (const o of c.obs) {
          const dx = o[0] - q[0], dy = o[1] - q[1];
          if (dx * dx + dy * dy < CLR * CLR) { if (dSt < 240 || dEnd < 240) continue; return null; }
        }
      }
      for (const p of pts) {
        const dx = p[0] - q[0], dy = p[1] - q[1];
        if (dx * dx + dy * dy >= CLR * CLR) continue;
        const lin = s1 - p[2];
        if (lin < 320) continue;
        if (c.loop) { const cyc = closing ? Math.min(lin, total - lin) : p[2] + dEnd; if (cyc < 320) continue; }
        if (!c.bridges) return null;
        const all = ev.concat(added);
        if (all.some(e => Math.abs(p[2] - e.a) < 520 && Math.abs(s1 - e.b) < 520)) continue;
        if (all.length >= c.bridges || angDiff(p[3], q[3]) < Math.PI / 4) return null;
        added.push({ a: p[2], b: s1 });
      }
    }
    return added;
  }

  function rec(p: Pose, T0: number, S: number, box: Box): void {
    if (res || ++nodes > c.budget) return;
    const k = c.N - seq.length;
    if (k <= 0) return;
    const opts: [number, Dir][] = [];
    for (const i of idx) {
      if (cnt[i] > 0) {
        if (seq.length === 0 && c.firstS !== undefined && c.firstS >= 0 && (T[i].k !== 'S' || (c.firstS >= 0 && cnt[c.firstS] > 0 && i !== c.firstS))) continue;
        if (T[i].k === 'S') opts.push([i, 0]);
        else { opts.push([i, 1]); if (c.allowRight) opts.push([i, -1]); }
      }
    }
    // Barajado Fisher-Yates
    for (let a = opts.length - 1; a > 0; a--) { const b = Math.floor(R() * (a + 1)); [opts[a], opts[b]] = [opts[b], opts[a]]; }
    // Preferencia por repetir la pieza anterior
    if (seq.length && R() < 0.6) {
      const l = seq[seq.length - 1], j = opts.findIndex(x => x[0] === l[0] && x[1] === l[1]);
      if (j > 0) opts.unshift(opts.splice(j, 1)[0]);
    }
    // Lejos del final: ordenar por cercanía al objetivo
    if (seq.length > 1) {
      const ratio = Math.hypot(p.x - E.x, p.y - E.y) / (reach(k) + 1);
      if (ratio > 0.35) {
        const sc = opts.map(([i, d]) => {
          const e = place(p, T[i], d), tt = T0 + (T[i].k === 'C' ? (T[i].u as number) * d : 0);
          const g = c.turns.reduce((m, v) => Math.min(m, Math.abs(v - tt)), 99);
          return Math.hypot(e.x - E.x, e.y - E.y) + g * 40 * ratio + R() * 500 * (1 - ratio);
        });
        const o2 = opts.map((_, j) => j).sort((a, b) => sc[a] - sc[b]).map(j => opts[j]);
        opts.length = 0;
        opts.push(...o2);
      }
    }
    for (const [i, d] of opts) {
      const t = T[i], np = place(p, t, d), nT = T0 + (t.k === 'C' ? (t.u as number) * d : 0);
      if (nT > (c.tmax ?? Math.max(0, ...c.turns) + 4) || nT < (c.tmin ?? Math.min(0, ...c.turns) - 6)) continue;
      cnt[i]--;
      const k2 = k - 1, dist = Math.hypot(np.x - E.x, np.y - E.y);
      let ok = dist <= reach(k2) + c.tol && turnOK(nT, k2), nb = box;
      if (ok) {
        nb = box.slice() as Box;
        for (const q of np.pts) {
          if (q[0] < nb[0]) nb[0] = q[0];
          if (q[0] > nb[1]) nb[1] = q[0];
          if (q[1] < nb[2]) nb[2] = q[1];
          if (q[1] > nb[3]) nb[3] = q[1];
        }
        if (nb[1] - nb[0] + TW > maxDim || nb[3] - nb[2] + TW > maxDim) ok = false;
      }
      let closes = ok && np.h === eh && dist <= c.tol && c.turns.includes(nT) && seq.length + 1 >= c.minN;
      let added: CrossEvent[] | null = null;
      if (ok) { added = check(np, S, closes, S + t.arc); if (!added) ok = false; }
      if (ok && added) {
        if (closes && c.loop && c.bridges) {
          const nev = ev.length + added.length;
          if ((nT === 0) !== (nev % 2 === 1)) closes = false;
        }
        seq.push([i, d]);
        ev.push(...added);
        const own = np.pts.map((q): SamplePoint => [q[0], q[1], S + q[2], q[3]]);
        if (closes) {
          const w = nb[1] - nb[0] + TW, h = nb[3] - nb[2] + TW;
          if ((w <= c.maxW && h <= c.maxH) || (w <= c.maxH && h <= c.maxW)) {
            const allPts = pts.concat(own), total = S + t.arc;
            const v = c.validate ? c.validate(seq, allPts, total, ev) : {};
            if (v) res = Object.assign({ seq: seq.slice(), len: total, w, h, pts: allPts, box: nb }, v);
          }
        } else {
          pts.push(...own);
          rec(np, nT, S + t.arc, nb);
          pts.length -= own.length;
        }
        if (!res) { seq.pop(); ev.length -= added.length; }
      }
      cnt[i]++;
      if (res || nodes > c.budget) return;
    }
  }

  rec(c.start, 0, 0, c.box0 || [c.start.x, c.start.x, c.start.y - 0.001, c.start.y + 0.001]);
  return res;
}
