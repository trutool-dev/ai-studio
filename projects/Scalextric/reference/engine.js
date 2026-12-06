// ---- Motor de generación de circuitos (multi-sistema, cruces y puentes) ----
const U = Math.PI / 8, TW = 156, CLR = 148;

function buildTypes(sys, R) {
  return sys.pieces.map(p => {
    const t = {id: p[0], name: p[1], code: p[2], k: p[3]};
    if (t.k === 'S' || t.k === 'X') t.len = p[4];
    if (t.k === 'C') { t.ri = p[4]; t.r = R[p[4]]; t.u = p[5]; }
    if (p[6]) t.note = p[6];
    t.chord = t.k === 'C' ? 2 * t.r * Math.sin(t.u * U / 2) : (t.len || 0);
    t.arc = t.k === 'C' ? t.r * t.u * U : (t.len || 0);
    return t;
  });
}

function place(p, t, d) {
  const th = p.h * U, pts = [];
  if (t.k !== 'C') {
    const c = Math.cos(th), s = Math.sin(th), n = Math.max(1, Math.round(t.len / 45));
    for (let i = 1; i <= n; i++) pts.push([p.x + c * t.len * i / n, p.y + s * t.len * i / n, t.len * i / n, th]);
    return {x: p.x + c * t.len, y: p.y + s * t.len, h: p.h, pts};
  }
  const cx = p.x - t.r * Math.sin(th) * d, cy = p.y + t.r * Math.cos(th) * d, a = t.u * U * d;
  const n = Math.max(2, Math.round(t.arc / 45));
  for (let i = 1; i <= n; i++) { const b = th + a * i / n; pts.push([cx + t.r * Math.sin(b) * d, cy - t.r * Math.cos(b) * d, t.arc * i / n, b]); }
  const e = pts[pts.length - 1];
  return {x: e[0], y: e[1], h: ((p.h + t.u * d) % 16 + 16) % 16, pts};
}

function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
const angDiff = (a, b) => { let d = Math.abs(((a - b) % Math.PI + Math.PI) % Math.PI); return Math.min(d, Math.PI - d); };

// Búsqueda en profundidad de un tramo desde c.start hasta c.end
function walk(T, cnt, c, R) {
  const seq = [], pts = [], ev = [];
  let nodes = 0, res = null;
  const E = c.end, eh = ((E.h % 16) + 16) % 16;
  const idx = T.map((t, i) => i).filter(i => T[i].k === 'S' || T[i].k === 'C');
  const byChord = idx.slice().sort((a, b) => T[b].chord - T[a].chord);
  const byU = idx.filter(i => T[i].k === 'C').sort((a, b) => T[b].u - T[a].u);
  const reach = k => { let s = 0; for (const i of byChord) { const m = Math.min(cnt[i], k); s += m * T[i].chord; k -= m; if (!k) break; } return s; };
  const turn = k => { let s = 0; for (const i of byU) { const m = Math.min(cnt[i], k); s += m * T[i].u; k -= m; if (!k) break; } return s; };
  const turnOK = (nT, k) => { const tk = turn(k); return c.turns.some(g => c.allowRight ? Math.abs(g - nT) <= tk : (g >= nT && g - nT <= tk)); };
  const maxDim = Math.max(c.maxW, c.maxH);

  function check(np, S, closing, total) {
    const added = [];
    for (const q of np.pts) {
      const s1 = S + q[2], dEnd = Math.hypot(q[0] - E.x, q[1] - E.y), dSt = s1;
      if (c.obs) for (const o of c.obs) { const dx = o[0] - q[0], dy = o[1] - q[1]; if (dx * dx + dy * dy < CLR * CLR) { if (dSt < 240 || dEnd < 240) continue; return null; } }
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
        added.push({a: p[2], b: s1});
      }
    }
    return added;
  }

  function rec(p, T0, S, box) {
    if (res || ++nodes > c.budget) return;
    const k = c.N - seq.length;
    if (k <= 0) return;
    const opts = [];
    for (const i of idx) if (cnt[i] > 0) {
      if (seq.length === 0 && c.firstS !== undefined && c.firstS >= 0 && (T[i].k !== 'S' || (c.firstS >= 0 && cnt[c.firstS] > 0 && i !== c.firstS))) continue;
      if (T[i].k === 'S') opts.push([i, 0]);
      else { opts.push([i, 1]); if (c.allowRight) opts.push([i, -1]); }
    }
    for (let a = opts.length - 1; a > 0; a--) { const b = Math.floor(R() * (a + 1)); [opts[a], opts[b]] = [opts[b], opts[a]]; }
    if (seq.length && R() < 0.6) { const l = seq[seq.length - 1], j = opts.findIndex(x => x[0] === l[0] && x[1] === l[1]); if (j > 0) opts.unshift(opts.splice(j, 1)[0]); }
    if (seq.length > 1) {
      const ratio = Math.hypot(p.x - E.x, p.y - E.y) / (reach(k) + 1);
      if (ratio > 0.35) {
        const sc = opts.map(([i, d]) => { const e = place(p, T[i], d), tt = T0 + (T[i].k === 'C' ? T[i].u * d : 0); const g = c.turns.reduce((m, v) => Math.min(m, Math.abs(v - tt)), 99); return Math.hypot(e.x - E.x, e.y - E.y) + g * 40 * ratio + R() * 500 * (1 - ratio); });
        const o2 = opts.map((_, j) => j).sort((a, b) => sc[a] - sc[b]).map(j => opts[j]); opts.length = 0; opts.push(...o2);
      }
    }
    for (const [i, d] of opts) {
      const t = T[i], np = place(p, t, d), nT = T0 + (t.k === 'C' ? t.u * d : 0);
      if (nT > (c.tmax ?? Math.max(0, ...c.turns) + 4) || nT < (c.tmin ?? Math.min(0, ...c.turns) - 6)) continue;
      cnt[i]--;
      const k2 = k - 1, dist = Math.hypot(np.x - E.x, np.y - E.y);
      let ok = dist <= reach(k2) + c.tol && turnOK(nT, k2), nb = box;
      if (ok) {
        nb = box.slice();
        for (const q of np.pts) { if (q[0] < nb[0]) nb[0] = q[0]; if (q[0] > nb[1]) nb[1] = q[0]; if (q[1] < nb[2]) nb[2] = q[1]; if (q[1] > nb[3]) nb[3] = q[1]; }
        if (nb[1] - nb[0] + TW > maxDim || nb[3] - nb[2] + TW > maxDim) ok = false;
      }
      let closes = ok && np.h === eh && dist <= c.tol && c.turns.includes(nT) && seq.length + 1 >= c.minN;
      let added = null;
      if (ok) { added = check(np, S, closes, S + t.arc); if (!added) ok = false; }
      if (ok && closes && c.loop && c.bridges) { const nev = ev.length + added.length; if ((nT === 0) !== (nev % 2 === 1)) closes = false; }
      if (ok) {
        seq.push([i, d]); ev.push(...added);
        const own = np.pts.map(q => [q[0], q[1], S + q[2], q[3]]);
        if (closes) {
          const w = nb[1] - nb[0] + TW, h = nb[3] - nb[2] + TW;
          if ((w <= c.maxW && h <= c.maxH) || (w <= c.maxH && h <= c.maxW)) {
            const allPts = pts.concat(own), total = S + t.arc;
            const v = c.validate ? c.validate(seq, allPts, total, ev) : {};
            if (v) res = Object.assign({seq: seq.slice(), len: total, w, h, pts: allPts, box: nb}, v);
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

// Comprueba puentes: rampa a cada lado, el paso inferior fuera de cualquier zona elevada y soportes suficientes
function bridgeCheck(T, seq, pts, total, nev, o) {
  if (!nev) return {zones: [], supports: 0};
  const cl = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const p = pts[i], q = pts[j], dx = p[0] - q[0], dy = p[1] - q[1];
    if (dx * dx + dy * dy >= CLR * CLR) continue;
    const lin = q[2] - p[2]; if (Math.min(lin, total - lin) < 320) continue;
    let e = cl.find(e => Math.abs(e.a / e.n - p[2]) < 520 && Math.abs(e.b / e.n - q[2]) < 520);
    if (!e) { e = {a: 0, b: 0, n: 0}; cl.push(e); }
    e.a += p[2]; e.b += q[2]; e.n++;
  }
  if (cl.length !== nev || cl.length > 2) return null;
  const ev = cl.map(e => [e.a / e.n, e.b / e.n]);
  const cd = (a, b) => { const d = Math.abs(a - b) % total; return Math.min(d, total - d); };
  const H = o.ramp, joints = []; let s = 0; for (const [i] of seq) { joints.push(s); s += T[i].arc; }
  let best = null;
  for (let m = 0; m < (1 << ev.length); m++) {
    const up = ev.map((e, i) => e[(m >> i) & 1]), low = ev.map((e, i) => e[1 - ((m >> i) & 1)]);
    if (low.some(l => up.some(u => cd(l, u) < H + 80))) continue;
    const need = joints.filter(j => up.some(u => cd(j, u) < H - 20)).length;
    if (need <= o.supports && (!best || need < best.supports)) best = {zones: up.map(u => [u - H, u + H]), supports: need, total};
  }
  return best;
}

function shapeKey(T, seq) {
  const runs = [];
  for (const [i, d] of seq) {
    const t = T[i], key = t.k === 'C' ? (d > 0 ? 'L' : 'R') + t.r : t.k;
    const amt = t.k === 'C' ? t.u : t.len;
    if (t.k !== 'X' && runs.length && runs[runs.length - 1][0] === key) runs[runs.length - 1][1] += amt; else runs.push([key, amt]);
  }
  if (runs.length > 1 && runs[0][0] === runs[runs.length - 1][0] && runs[0][0] !== 'X') runs[0][1] += runs.pop()[1];
  const toks = runs.map(r => r[0] + ':' + Math.round(r[1]));
  let best = null;
  for (const arr of [toks, toks.slice().reverse()]) for (let i = 0; i < arr.length; i++) { const k = arr.slice(i).concat(arr.slice(0, i)).join(','); if (best === null || k < best) best = k; }
  return best;
}

// Un intento: mode 'loop' (simple o con puentes) u 'eight' (en 8 con cruce plano)
function attempt(T, inv, o, seed, budget, mode) {
  const R = rng(seed), cnt = inv.slice();
  const tot = T.reduce((a, t, i) => a + (t.k === 'S' || t.k === 'C' ? cnt[i] : 0), 0);
  const maxN = Math.min(o.maxN, tot), minN = Math.min(o.minN, maxN);
  if (maxN < 4) return null;
  const N = minN + Math.floor(R() * (maxN - minN + 1));
  const base = {tol: mode === 'eight' ? o.tol * 0.8 : o.tol, allowRight: o.allowRight, maxW: o.maxW, maxH: o.maxH, budget};
  if (mode === 'eight') {
    const xi = T.findIndex(t => t.k === 'X'); if (xi < 0 || !cnt[xi]) return null;
    const L = T[xi].len, h = L / 2, xs = [];
    for (let v = -h; v <= h; v += 40) { xs.push([v, 0]); xs.push([0, v]); }
    const NA = Math.max(3, Math.round(N * (0.3 + R() * 0.4)));
    const A = walk(T, cnt, Object.assign({}, base, {start: {x: h, y: 0, h: 0}, end: {x: 0, y: -h, h: 4}, turns: [-12], N: NA, minN: 1, obs: xs, box0: [-h, h, -h, h], budget: budget * 0.5}), R);
    if (!A) return null;
    A.seq.forEach(([i]) => cnt[i]--);
    const obs = xs.concat(A.pts.map(q => [q[0], q[1]]));
    const B = walk(T, cnt, Object.assign({}, base, {start: {x: 0, y: h, h: 4}, end: {x: -h, y: 0, h: 0}, turns: [12], N: Math.max(3, N - NA), minN: Math.max(1, minN - 2 - A.seq.length), obs, box0: A.box}), R);
    if (!B) return null;
    const w = Math.max(A.box[1], B.box[1]) - Math.min(A.box[0], B.box[0]) + TW, hh = Math.max(A.box[3], B.box[3]) - Math.min(A.box[2], B.box[2]) + TW;
    if (!((w <= o.maxW && hh <= o.maxH) || (w <= o.maxH && hh <= o.maxW))) return null;
    return {mode, start: {x: -h, y: 0, h: 0}, seq: [[xi, 0]].concat(A.seq, [[xi, 0]], B.seq), len: 2 * L + A.len + B.len, w, h: hh, zones: [], supports: 0};
  }
  const si = T.findIndex((t, i) => t.k === 'S' && cnt[i] > 0), pi = T.findIndex(t => t.k === 'P');
  const sup = pi >= 0 ? cnt[pi] : 0, br = mode === 'bridge' ? 1 : 0;
  if (br && sup < 4) return null;
  const r = walk(T, cnt, Object.assign({}, base, {
    start: {x: 0, y: 0, h: 0}, end: {x: 0, y: 0, h: 0}, turns: br ? [0] : [16], tmin: br ? -15 : undefined, tmax: br ? 15 : undefined, N, minN: Math.max(minN, N - 3), loop: true, firstS: si, bridges: br,
    validate: (seq, pts, total, ev) => br ? (ev.length ? bridgeCheck(T, seq, pts, total, ev.length, {ramp: o.ramp, supports: sup}) : null) : {zones: [], supports: 0}
  }), R);
  if (!r) return null;
  return {mode, start: {x: 0, y: 0, h: 0}, seq: r.seq, len: r.len, w: r.w, h: r.h, zones: r.zones, supports: r.supports};
}

function trace(T, seq, start) {
  let p = start, s = 0; const out = [];
  for (const [i, d] of seq) { const t = T[i], e = place(p, t, d); out.push({t, d, p0: p, p1: e, s0: s, s1: s + t.arc}); s += t.arc; p = e; }
  return out;
}
if (typeof module !== 'undefined') module.exports = {buildTypes, attempt, shapeKey, trace};
