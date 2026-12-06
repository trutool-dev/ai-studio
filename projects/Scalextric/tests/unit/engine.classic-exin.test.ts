// TE-3 + TE-4 para Classic y Exin. Ambos sistemas tienen EXACTAMENTE la misma geometría (radios, rampa,
// piezas S/C/X/P con las mismas medidas y en el mismo orden); solo cambian nombres y referencias. El motor
// solo mira la geometría, así que el corpus de Classic es también el de Exin: se demuestra aquí y se genera una vez.
import { describe, expect, it } from 'vitest';
import { buildTypes } from '@engine';
import { SYSTEMS } from '@data';
import { propertySuite } from '@fixtures/suite.ts';

const geo = (id: string) => {
  const s = SYSTEMS.find(x => x.id === id)!;
  return { R: s.R, ramp: s.ramp, T: buildTypes(s, s.R).map(({ id, k, len, ri, r, u, chord, arc }) => ({ id, k, len, ri, r, u, chord, arc })) };
};

describe('motor · classic (≡ exin)', () => {
  it('exin tiene la misma geometría que classic (mismo corpus para el motor)', () => {
    expect(geo('exin')).toStrictEqual(geo('classic'));
  });
  propertySuite('classic', { diff: false });
});
