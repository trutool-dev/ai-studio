// TE-2 — Test diferencial (piezas sueltas y variantes de opciones).
// El diferencial principal de attempt/shapeKey/trace (200 semillas × 3 modos, sport y scx, opciones
// del smoke test) vive en engine.sport.test.ts / engine.scx.test.ts, sobre el mismo corpus que TE-3/TE-4.
//: motor TS (frontend/src/engine) vs reference/engine.js.
// ADR-002: para la misma semilla ambos motores deben devolver EXACTAMENTE lo mismo.
// Se usa igualdad estricta (toStrictEqual, bit a bit en flotantes), más exigente que la
// tolerancia 1e-9 de tasks.md: el port es una traducción literal y no debe divergir en nada.
//
// Peculiaridades de la referencia que el port copia a propósito y que este test fija:
//  - buildTypes lee la nota de p[6] (solo existe en curvas): las notas de rectas y cruces se pierden.
import { describe, expect, it } from 'vitest';
import * as E from '@engine';
import { SYSTEMS } from '@data';
import { refEngine, refInternals, refSystems } from '@fixtures/reference.ts';
import { BUDGET, MODES, invFor, optsFor, seeds } from '@fixtures/common.ts';


describe('constantes', () => {
  it('U, TW y CLR son las de la referencia', () => {
    expect([E.U, E.TW, E.CLR]).toStrictEqual([refInternals.U, refInternals.TW, refInternals.CLR]);
  });
  it('generate es alias de attempt', () => {
    expect(E.generate).toBe(E.attempt);
  });
});

describe.each(['sport', 'classic', 'exin', 'scx'])('buildTypes · %s', id => {
  const sys = SYSTEMS.find(s => s.id === id)!, ref = refSystems.find(s => s.id === id);
  it('mismos tipos con los radios de referencia', () => {
    expect(E.buildTypes(sys, sys.R)).toStrictEqual(refEngine.buildTypes(ref, ref.R));
  });
  it('mismos tipos con radios ajustados', () => {
    const R = [120, 300, 470, 650];
    expect(E.buildTypes(sys, R)).toStrictEqual(refEngine.buildTypes(ref, R));
  });
  it('peculiaridad fijada: las notas de rectas y cruces NO pasan a los tipos', () => {
    const T = E.buildTypes(sys, sys.R);
    expect(T.some(t => 'note' in t)).toBe(false);
  });
});

describe('rng, angDiff y place', () => {
  it('rng produce la misma secuencia (incluidas semillas 0, negativas y > 2^32)', () => {
    for (const s of [0, 1, -1, 7919, 104729, 2 ** 32 + 5, 0xffffffff, 123456789]) {
      const a = E.rng(s), b = refInternals.rng(s);
      for (let i = 0; i < 200; i++) expect(a()).toBe(b());
    }
  });
  it('angDiff coincide en 2000 pares aleatorios', () => {
    const R = E.rng(42);
    for (let i = 0; i < 2000; i++) {
      const a = (R() - 0.5) * 20, b = (R() - 0.5) * 20;
      expect(E.angDiff(a, b)).toBe(refInternals.angDiff(a, b));
    }
  });
  it('place coincide para cada pieza, rumbo 0..15 y sentido', () => {
    for (const id of ['sport', 'scx']) {
      const sys = SYSTEMS.find(s => s.id === id)!, ref = refSystems.find(s => s.id === id);
      const T = E.buildTypes(sys, sys.R), RT = refEngine.buildTypes(ref, ref.R);
      T.forEach((t, i) => {
        if (t.k === 'P') return;
        for (let h = 0; h < 16; h++) for (const d of t.k === 'C' ? [1, -1] as const : [0] as const) {
          const p = { x: 123.4, y: -56.7, h };
          expect(E.place(p, t, d)).toStrictEqual(refInternals.place(p, RT[i], d));
        }
      });
    }
  });
});

describe.each(['sport', 'scx'])('attempt / shapeKey / trace · %s', id => {
  const sys = SYSTEMS.find(s => s.id === id)!, ref = refSystems.find(s => s.id === id);
  const T = E.buildTypes(sys, sys.R), RT = refEngine.buildTypes(ref, ref.R);
  const inv = invFor(T), o = optsFor(sys);

  it('variante: sin curvas a la derecha, mesa 240 × 160, holgura 8 (30 semillas × 3 modos)', () => {
    const o2 = { ...o, allowRight: false, maxW: 2400, maxH: 1600, tol: 8 };
    for (const mode of MODES) for (const seed of seeds(30, 104729)) {
      expect(E.attempt(T, inv, o2, seed, BUDGET, mode), `${mode} seed ${seed}`)
        .toStrictEqual(refEngine.attempt(RT, inv, o2, seed, BUDGET, mode));
    }
  });

  it('variante: inventario «set» (sin cruce ni soportes) y pocas piezas', () => {
    for (const want of [{ s1: 6, r2: 8 }, { r2: 8 }, { s1: 2, r2: 2 }] as Record<string, number>[]) {
      const inv2 = invFor(T, want);
      for (const mode of MODES) for (const seed of seeds(20)) {
        expect(E.attempt(T, inv2, o, seed, BUDGET, mode)).toStrictEqual(refEngine.attempt(RT, inv2, o, seed, BUDGET, mode));
      }
    }
  });

  it('shapeKey coincide en 300 secuencias aleatorias (incluye cruces y derechas)', () => {
    const R = E.rng(9001), idx = T.map((t, i) => i).filter(i => T[i].k !== 'P');
    for (let n = 0; n < 300; n++) {
      const len = 1 + Math.floor(R() * 30);
      const seq = Array.from({ length: len }, (): [number, E.Dir] => {
        const i = idx[Math.floor(R() * idx.length)];
        return [i, T[i].k === 'C' ? (R() < 0.5 ? 1 : -1) : 0];
      });
      expect(E.shapeKey(T, seq)).toBe(refEngine.shapeKey(RT, seq));
      expect(E.trace(T, seq, { x: 0, y: 0, h: 3 })).toStrictEqual(refEngine.trace(RT, seq, { x: 0, y: 0, h: 3 }));
    }
  });
});

describe('bridgeCheck directo (sport, circuitos con puente)', () => {
  it('mismo resultado con 0..16 soportes y rampas 600/1100/1500', () => {
    const sys = SYSTEMS[0], ref = refSystems[0];
    const T = E.buildTypes(sys, sys.R), RT = refEngine.buildTypes(ref, ref.R);
    const inv = invFor(T), o = optsFor(sys);
    let checked = 0;
    // Semillas que dan circuito con puente en sport (se comprueba que no son null)
    for (const seed of [332598, 467221, 475140]) {
      const c = E.attempt(T, inv, o, seed, BUDGET, 'bridge');
      expect(c, `seed ${seed}`).not.toBeNull();
      if (!c) continue;
      const pts = E.trace(T, c.seq, c.start).flatMap(s => s.p1.pts!.map((q): E.SamplePoint => [q[0], q[1], s.s0 + q[2], q[3]]));
      for (const ramp of [600, 1100, 1500]) for (let sup = 0; sup <= 16; sup += 2) for (const nev of [0, 1, 2]) {
        const a = E.bridgeCheck(T, c.seq, pts, c.len, nev, { ramp, supports: sup });
        const b = refInternals.bridgeCheck(RT, c.seq, pts, c.len, nev, { ramp, supports: sup });
        expect(a).toStrictEqual(b);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});
