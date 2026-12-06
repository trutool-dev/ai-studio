// Demostración permanente de que los comprobadores de TE-3/TE-4 PUEDEN fallar:
// se les pasan circuitos reales rotos a propósito y deben detectar la rotura.
import { describe, expect, it } from 'vitest';
import { attempt, buildTypes } from '@engine';
import type { Circuit } from '@engine';
import { SYSTEMS } from '@data';
import { BUDGET, invFor, optsFor } from '@fixtures/common.ts';
import { bridgeReport, closure, eightViolations, loopViolations } from '@fixtures/props.ts';

const sys = SYSTEMS[0], T = buildTypes(sys, sys.R), inv = invFor(T), o = optsFor(sys);
const gen = (mode: Circuit['mode'], seed: number) => {
  const c = attempt(T, inv, o, seed, BUDGET, mode);
  if (!c) throw new Error(`semilla ${seed} (${mode}) ya no genera circuito: actualizar la semilla`);
  return c;
};
const loop = gen('loop', 197975), eight = gen('eight', 1639233), bridge = gen('bridge', 332598);
const supOwned = 16;

describe('los circuitos de muestra cumplen (control positivo)', () => {
  it('cierre', () => {
    for (const c of [loop, eight, bridge]) {
      const r = closure(T, c);
      expect(r.dist).toBeLessThanOrEqual(2 * o.tol); expect(r.sameHeading).toBe(true);
    }
  });
  it('no cruce', () => {
    expect(loopViolations(T, loop)).toEqual([]);
    expect(eightViolations(T, eight)).toEqual([]);
    expect(bridgeReport(T, bridge, sys.ramp, supOwned).errors).toEqual([]);
  });
});

describe('los comprobadores detectan circuitos rotos (control negativo)', () => {
  it('cierre: quitar la última pieza deja un hueco > 2 × tol', () => {
    expect(closure(T, { ...loop, seq: loop.seq.slice(0, -1) }).dist).toBeGreaterThan(2 * o.tol);
  });
  it('cierre: invertir el sentido de una curva cambia el rumbo final', () => {
    const k = loop.seq.findIndex(([i]) => T[i].k === 'C');
    const seq = loop.seq.map(([i, d], j) => [i, j === k ? -d : d] as [number, typeof d]);
    expect(closure(T, { ...loop, seq }).sameHeading).toBe(false);
  });
  it('loop: un circuito en 8 evaluado como simple tiene tramos que se cruzan', () => {
    expect(loopViolations(T, eight).length).toBeGreaterThan(0);
  });
  it('loop: un circuito con puente evaluado como simple tiene tramos que se cruzan', () => {
    expect(loopViolations(T, bridge).length).toBeGreaterThan(0);
  });
  it('eight: un cruce lejos de la pieza X se detecta (circuito con puente como si fuera en 8)', () => {
    expect(eightViolations(T, bridge).length).toBeGreaterThan(0);
  });
  it('bridge: zona elevada desplazada, rampa más corta, soportes mal contados o insuficientes', () => {
    const [z0, z1] = bridge.zones[0], L = bridge.len;
    const shifted = { ...bridge, zones: [[z0 + L / 2, z1 + L / 2]] as [number, number][] };
    expect(bridgeReport(T, shifted, sys.ramp, supOwned).errors.length).toBeGreaterThan(0);
    const short = { ...bridge, zones: [[z0 + 100, z1 - 100]] as [number, number][] };
    expect(bridgeReport(T, short, sys.ramp, supOwned).errors.join()).toMatch(/ancho de zona/);
    expect(bridgeReport(T, { ...bridge, supports: bridge.supports + 1 }, sys.ramp, supOwned).errors.join()).toMatch(/soportes/);
    expect(bridgeReport(T, bridge, sys.ramp, bridge.supports - 1).errors.join()).toMatch(/disponibles/);
  });
  it('bridge: un circuito simple (sin cruce) no pasa como puente', () => {
    expect(bridgeReport(T, { ...loop, zones: [[0, 2 * sys.ramp]] }, sys.ramp, supOwned).errors.join()).toMatch(/sin ningún cruce/);
  });
});
