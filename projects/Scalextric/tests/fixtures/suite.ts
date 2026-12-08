// Suite de propiedades por sistema: TE-3 (cierre), TE-4 (no cruce) y, si se pide, TE-2 (diferencial
// de attempt/shapeKey/trace contra la referencia) sobre el MISMO corpus para no generar dos veces.
import { beforeAll, describe, expect, it } from 'vitest';
import { shapeKey, trace } from '@engine';
import { BUDGET, MODES, optsFor } from './common.ts';
import { buildCorpus, type Corpus } from './corpus.ts';
import { bridgeReport, closure, eightViolations, loopViolations } from './props.ts';
import { refEngine, refSystems } from './reference.ts';
import { KNOWN_BUGS } from './known-bugs.ts';

export const PROP_SEEDS = 500;
export const DIFF_SEEDS = 200;

export function propertySuite(systemId: string, opts: { diff: boolean }) {
  let K: Corpus;
  beforeAll(async () => { K = await buildCorpus(systemId, PROP_SEEDS); }, 120_000);

  const found = (mode: string) => K.runs.filter(r => r.mode === mode && r.c);

  it('el corpus no es vacío: hay circuitos de los 3 modos', () => {
    for (const mode of MODES) expect(found(mode).length, mode).toBeGreaterThan(0);
  });

  if (opts.diff) {
    describe(`TE-2 · diferencial contra reference/engine.js (${DIFF_SEEDS} semillas × 3 modos)`, () => {
      it.each(MODES)('%s: attempt, shapeKey y trace idénticos', mode => {
        const ref = refSystems.find(s => s.id === systemId);
        const RT = refEngine.buildTypes(ref, ref.R), o = optsFor(K.sys);
        const runs = K.runs.filter(r => r.mode === mode).slice(0, DIFF_SEEDS);
        expect(runs.length).toBe(DIFF_SEEDS);
        for (const { seed, c } of runs) {
          const b = refEngine.attempt(RT, K.inv, o, seed, BUDGET, mode);
          expect(c, `seed ${seed}`).toStrictEqual(b);
          if (c) {
            expect(shapeKey(K.T, c.seq)).toBe(refEngine.shapeKey(RT, b.seq));
            expect(trace(K.T, c.seq, c.start)).toStrictEqual(refEngine.trace(RT, b.seq, b.start));
          }
        }
      });
    });
  }

  describe(`TE-3 · cierre (criterio 2), ${PROP_SEEDS} semillas × 3 modos`, () => {
    it.each(MODES)('%s: final = inicio con error ≤ 2 × tol y mismo rumbo', mode => {
      const tol = optsFor(K.sys).tol;
      for (const { seed, c } of found(mode)) {
        const { dist, sameHeading } = closure(K.T, c!);
        expect(dist, `seed ${seed}`).toBeLessThanOrEqual(2 * tol);
        expect(sameHeading, `seed ${seed}`).toBe(true);
      }
    });
  });

  describe('regla de la primera pieza (firstS)', () => {
    it.each(['loop', 'bridge'])('%s: el circuito empieza por una recta (kind S) — el inventario tiene rectas', mode => {
      expect(K.T.some((t, i) => t.k === 'S' && K.inv[i] > 0)).toBe(true);
      for (const { seed, c } of found(mode)) expect(K.T[c!.seq[0][0]].k, `seed ${seed}`).toBe('S');
    });
  });

  describe('TE-4 · no cruce (criterio 3, parte H1)', () => {
    it('loop: ningún par de tramos no contiguos a menos de CLR', () => {
      for (const { seed, c } of found('loop')) expect(loopViolations(K.T, c!), `seed ${seed}`).toEqual([]);
    });
    it('eight: los tramos solo se acercan sobre la pieza de cruce X', () => {
      for (const { seed, c } of found('eight')) expect(eightViolations(K.T, c!), `seed ${seed}`).toEqual([]);
    });
    it('bridge: cruce con un paso elevado y otro a nivel, rampa = ramp, soportes = uniones elevadas', () => {
      for (const { seed, c } of found('bridge')) {
        expect(bridgeReport(K.T, c!, K.sys.ramp, K.inv[K.T.findIndex(t => t.k === 'P')]).errors, `seed ${seed}`).toEqual([]);
      }
    });
    it('bridge (estricto, por punto): ningún punto del paso inferior dentro de la zona elevada — salvo BUG-001', () => {
      for (const { seed, c } of found('bridge')) {
        if (KNOWN_BUGS['BUG-001'].cases.some(k => k.system === systemId && k.seed === seed)) continue;
        const { minLowPoint } = bridgeReport(K.T, c!, K.sys.ramp, 99);
        expect(minLowPoint, `seed ${seed}`).toBeGreaterThanOrEqual(K.sys.ramp);
      }
    });
  });
}
