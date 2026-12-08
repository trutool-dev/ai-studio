// Tests de regresión de los bugs de tests/BUGS.md. Se marcan con it.fails mientras el bug exista:
// cuando se corrija (en la referencia y en el port), el test pasará a fallar y habrá que quitar .fails
// y la excepción en fixtures/known-bugs.ts.
import { describe, expect, it } from 'vitest';
import { attempt, buildTypes } from '@engine';
import { SYSTEMS } from '@data';
import { BUDGET, invFor, optsFor } from '@fixtures/common.ts';
import { bridgeReport } from '@fixtures/props.ts';
import { KNOWN_BUGS } from '@fixtures/known-bugs.ts';
import { refEngine, refSystems } from '@fixtures/reference.ts';

describe('BUG-001 · paso inferior dentro de la rampa del puente', () => {
  for (const { system, seed } of KNOWN_BUGS['BUG-001'].cases) {
    const sys = SYSTEMS.find(s => s.id === system)!, T = buildTypes(sys, sys.R);
    const c = attempt(T, invFor(T), optsFor(sys), seed, BUDGET, 'bridge');
    it(`${system} seed ${seed}: se reproduce igual en reference/engine.js (el bug es de la referencia)`, () => {
      const ref = refSystems.find(s => s.id === system);
      expect(refEngine.attempt(refEngine.buildTypes(ref, ref.R), invFor(T), optsFor(sys), seed, BUDGET, 'bridge')).toStrictEqual(c);
    });
    it(`${system} seed ${seed}: el circuito existe y cumple la regla por centros de cruce`, () => {
      expect(c).not.toBeNull();
      expect(bridgeReport(T, c!, sys.ramp, 16).errors).toEqual([]);
    });
    it.fails(`${system} seed ${seed}: ningún punto del paso inferior a < ramp del centro del puente`, () => {
      expect(bridgeReport(T, c!, sys.ramp, 16).minLowPoint).toBeGreaterThanOrEqual(sys.ramp);
    });
  }
});

describe('BUG-002 (corregido) · sin rectas en el inventario sí salen circuitos simples', () => {
  // La regla «empieza por una recta» solo se aplica si el usuario tiene alguna recta (si = primera recta con cnt > 0).
  const sys = SYSTEMS[0], T = buildTypes(sys, sys.R), o = { ...optsFor(sys), minN: 4 };
  const ref = refSystems[0], RT = refEngine.buildTypes(ref, ref.R);
  for (const want of [{ r2: 8 }, { r2: 10, r1: 4 }] as Record<string, number>[]) {
    const inv = invFor(T, want);
    it(`${JSON.stringify(want)}: hay circuitos simples en 20 semillas, iguales a la referencia`, () => {
      let n = 0;
      for (let s = 1; s <= 20; s++) {
        const c = attempt(T, inv, o, s * 7919, BUDGET, 'loop');
        expect(c).toStrictEqual(refEngine.attempt(RT, inv, o, s * 7919, BUDGET, 'loop'));
        if (c) n++;
      }
      expect(n).toBeGreaterThan(0);
    });
  }
  it('con rectas disponibles pero s1 a cero, el circuito empieza por la recta que sí hay', () => {
    const inv = invFor(T, { s2: 4, r2: 10, r1: 4 });
    let n = 0;
    for (let s = 1; s <= 30; s++) {
      const c = attempt(T, inv, o, s * 7919, BUDGET, 'loop');
      if (c) { n++; expect(T[c.seq[0][0]].id).toBe('s2'); }
    }
    expect(n).toBeGreaterThan(0);
  });
});
