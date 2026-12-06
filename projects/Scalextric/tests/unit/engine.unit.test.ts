// TE-6 — Unitarios de soporte del motor (geometría, PRNG, claves) y peculiaridades fijadas.
// plan/geom, textos y store están en plan.test.ts y store.test.ts.
import { describe, expect, it } from 'vitest';
import * as E from '@engine';
import { PRESETS, SYSTEMS } from '@data';
import { BUDGET, invFor, optsFor, seeds } from '@fixtures/common.ts';
import { refMetrics } from '@fixtures/reference.ts';

const sport = SYSTEMS[0];
const T = E.buildTypes(sport, sport.R);
const id = (k: string) => T.findIndex(t => t.id === k);

describe('rng', () => {
  it('determinista, en [0, 1) y semilla 0 ≡ semilla 1', () => {
    const a = E.rng(7), b = E.rng(7), z = E.rng(0), one = E.rng(1);
    for (let i = 0; i < 1000; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      expect(z()).toBe(one());
    }
  });
});

describe('buildTypes', () => {
  it('cuerda y arco de curvas y rectas', () => {
    const r1h = T[id('r1h')], s1 = T[id('s1')];
    expect(r1h.r).toBe(136);
    expect(r1h.arc).toBeCloseTo(136 * Math.PI / 2, 9);
    expect(r1h.chord).toBeCloseTo(136 * Math.SQRT2, 9);
    expect([s1.chord, s1.arc]).toStrictEqual([350, 350]);
    expect(T[id('sup')].arc).toBe(0);
  });
  it('usa los radios pasados (ajuste de radios)', () => {
    expect(E.buildTypes(sport, [100, 200, 300, 400])[id('r2')].r).toBe(200);
  });
});

describe('place y angDiff', () => {
  it('recta: avanza len en la dirección del rumbo', () => {
    const e = E.place({ x: 0, y: 0, h: 4 }, T[id('s1')], 0);
    expect(e.x).toBeCloseTo(0, 9); expect(e.y).toBeCloseTo(350, 9); expect(e.h).toBe(4);
    expect(e.pts!.at(-1)![2]).toBeCloseTo(350, 9);
  });
  it('curva de 90° a la izquierda: termina en (r, r) con rumbo +4; a la derecha, en (r, −r) con rumbo 12', () => {
    const t = T[id('r1h')];
    const l = E.place({ x: 0, y: 0, h: 0 }, t, 1), r = E.place({ x: 0, y: 0, h: 0 }, t, -1);
    expect([l.x, l.y].map(v => +v.toFixed(9))).toStrictEqual([136, 136]); expect(l.h).toBe(4);
    expect([r.x, r.y].map(v => +v.toFixed(9))).toStrictEqual([136, -136]); expect(r.h).toBe(12);
  });
  it('cuatro horquillas cierran un círculo', () => {
    let p: E.Pose = { x: 0, y: 0, h: 0 };
    for (let i = 0; i < 4; i++) p = E.place(p, T[id('r1h')], 1);
    expect(Math.hypot(p.x, p.y)).toBeLessThan(1e-9); expect(p.h).toBe(0);
  });
  it('angDiff ignora el sentido y está en [0, π/2]', () => {
    expect(E.angDiff(0, Math.PI)).toBeCloseTo(0, 12);
    expect(E.angDiff(0, Math.PI / 2)).toBeCloseTo(Math.PI / 2, 12);
    expect(E.angDiff(0.1, -0.1)).toBeCloseTo(0.2, 12);
  });
});

describe('trace', () => {
  it('s0/s1 acumulan el arco y cada pieza empieza donde acaba la anterior', () => {
    const seq: [number, E.Dir][] = [[id('s1'), 0], [id('r2'), 1], [id('r2'), -1], [id('s2'), 0]];
    const tr = E.trace(T, seq, { x: 0, y: 0, h: 0 });
    let s = 0;
    tr.forEach((g, k) => {
      expect(g.s0).toBe(s); s += g.t.arc; expect(g.s1).toBe(s);
      if (k) expect(g.p0).toBe(tr[k - 1].p1);
    });
  });
});

describe('shapeKey', () => {
  // Circuitos reales del motor (semillas fijas)
  const inv = invFor(T), o = optsFor(sport);
  const loops = [197975, 372193].map(s => E.attempt(T, inv, o, s, BUDGET, 'loop')).filter((c): c is E.Circuit => !!c);
  it('hay circuitos de muestra', () => expect(loops.length).toBe(2));
  it('invariante al punto de inicio (rotación cíclica de la secuencia)', () => {
    for (const c of loops) {
      const k = E.shapeKey(T, c.seq);
      for (let r = 1; r < c.seq.length; r++) expect(E.shapeKey(T, c.seq.slice(r).concat(c.seq.slice(0, r)))).toBe(k);
    }
  });
  it('distingue formas distintas', () => {
    const a: [number, E.Dir][] = [[id('r1h'), 1], [id('r1h'), 1], [id('s1'), 0], [id('r1h'), 1], [id('r1h'), 1], [id('s1'), 0]];
    const b: [number, E.Dir][] = [[id('r1h'), 1], [id('r1h'), 1], [id('s2'), 0], [id('r1h'), 1], [id('r1h'), 1], [id('s1'), 0]];
    expect(E.shapeKey(T, a)).not.toBe(E.shapeKey(T, b));
  });
});

describe('regla «la primera pieza es una recta» (firstS, corregida en referencia y port)', () => {
  const cnt = invFor(T, PRESETS.ej);
  const base: E.WalkConfig = { start: { x: 0, y: 0, h: 0 }, end: { x: 0, y: 0, h: 0 }, turns: [16], N: 16, minN: 13,
    tol: 5, allowRight: true, maxW: 3600, maxH: 2400, budget: 2500, loop: true, bridges: 0 };
  it('walk con firstS = 0 (la recta es la pieza 0) empieza por esa recta', () => {
    expect(T[0].k).toBe('S');
    let n = 0;
    for (const seed of seeds(10)) {
      const r = E.walk(T, cnt.slice(), { ...base, firstS: 0 }, E.rng(seed));
      if (r) { n++; expect(r.seq[0][0], `seed ${seed}`).toBe(0); }
    }
    expect(n).toBeGreaterThan(0);
  });
});

describe('casos límite', () => {
  it('bridgeCheck sin cruces devuelve zonas vacías y 0 soportes', () => {
    expect(E.bridgeCheck(T, [], [], 1000, 0, { ramp: 1100, supports: 16 })).toStrictEqual({ zones: [], supports: 0 });
  });
  it('attempt devuelve null con menos de 4 piezas, sin cruce (eight) o con < 4 soportes (bridge)', () => {
    const o = optsFor(sport);
    expect(E.attempt(T, invFor(T, { r1h: 3 }), o, 1, BUDGET, 'loop')).toBeNull();
    expect(E.attempt(T, invFor(T, { s1: 8, r2: 8 }), o, 1, BUDGET, 'eight')).toBeNull();
    expect(E.attempt(T, invFor(T, { s1: 8, r2: 8, sup: 3 }), o, 1, BUDGET, 'bridge')).toBeNull();
  });
});

describe('metrics (FE-4) ≡ metrics() de app-v3.html', () => {
  it('runs, maxS, right y score idénticos en circuitos reales', () => {
    const inv = invFor(T), o = optsFor(sport);
    const cases: [E.Mode, number][] = [['loop', 197975], ['loop', 372193], ['eight', 1639233], ['eight', 1678828], ['bridge', 332598], ['bridge', 467221]];
    for (const [mode, seed] of cases) {
      const c = E.attempt(T, inv, o, seed, BUDGET, mode);
      expect(c, `${mode} ${seed}`).not.toBeNull();
      const ref: Record<string, unknown> = { ...c!, T }; refMetrics(ref);
      expect(E.metrics(T, c!)).toStrictEqual({ runs: ref.runs, maxS: ref.maxS, right: ref.right, score: ref.score });
    }
  });
});
