const E = require('./engine.js'), {SYSTEMS} = require('./systems.js');
const sys = SYSTEMS[0], T = E.buildTypes(sys, sys.R);
const want = {s1: 8, s2: 4, s4: 2, r1: 4, r2: 10, r2s: 4, r3: 4, x: 1, sup: 16};
const inv = T.map(t => want[t.id] || 0);
const o = {minN: 10, maxN: 40, tol: 5, allowRight: true, maxW: 3600, maxH: 2400, ramp: sys.ramp};
for (const mode of ['loop', 'eight', 'bridge']) {
  const t0 = Date.now(), f = new Map(); let n = 0;
  while (Date.now() - t0 < 4000) { const r = E.attempt(T, inv, o, ++n * 7919, 2500, mode); if (r) { const k = E.shapeKey(T, r.seq); if (!f.has(k)) f.set(k, r); } }
  console.log(mode, 'tries', n, 'unique', f.size, [...f.values()].slice(0, 6).map(r => r.seq.length + 'p/' + Math.round(r.len) + (r.supports ? '/sup' + r.supports : '')).join(' '));
  // verificación de cierre geométrico
  for (const r of f.values()) { const tr = E.trace(T, r.seq, r.start), e = tr[tr.length - 1].p1; const d = Math.hypot(e.x - r.start.x, e.y - r.start.y); if (d > 8.1 || e.h !== r.start.h) console.log('NO CIERRA', mode, d, e.h); }
}
