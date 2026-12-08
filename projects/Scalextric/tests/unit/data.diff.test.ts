// TE-2 (datos) — SYSTEMS y PRESETS del port ≡ reference/systems.js y PRE de app-v3.html
import { describe, expect, it } from 'vitest';
import { PRESETS, SYSTEMS } from '@data';
import type { PieceDef } from '@data';
import { refPRE, refSystems } from '@fixtures/reference.ts';

// Convierte una pieza en formato array de la referencia al PieceDef equivalente.
// S/X: [id, name, code, k, len, note?]  ·  C: [id, name, code, k, ri, u, note?]  ·  P: [id, name, code, k]
function fromRef(p: unknown[]): PieceDef {
  const [id, name, code, k] = p as [string, string, string, PieceDef['k']];
  const out: PieceDef = { id, name, code, k };
  if (k === 'S' || k === 'X') { out.len = p[4] as number; if (p[5] !== undefined) out.note = p[5] as string; }
  else if (k === 'C') { out.ri = p[4] as number; out.u = p[5] as number; if (p[6] !== undefined) out.note = p[6] as string; }
  else if (p.length > 4) throw new Error(`pieza P con campos extra: ${id}`);
  return out;
}

describe('SYSTEMS ≡ reference/systems.js', () => {
  it('mismos sistemas en el mismo orden', () => {
    expect(SYSTEMS.map(s => s.id)).toStrictEqual(refSystems.map(s => s.id));
  });
  describe.each(refSystems.map(s => [s.id, s] as const))('%s', (id, ref) => {
    const sys = SYSTEMS.find(s => s.id === id)!;
    it('metadatos, radios y rampa idénticos', () => {
      const { pieces: _a, ...meta } = sys;
      const { pieces: _b, ...refMeta } = ref;
      expect(meta).toStrictEqual(refMeta);
    });
    it('piezas idénticas campo a campo (incluidas notas y referencias)', () => {
      expect(sys.pieces).toStrictEqual(ref.pieces.map(fromRef));
    });
  });
});

describe('PRESETS ≡ PRE de app-v3.html', () => {
  it('ej, set y zero idénticos', () => {
    expect(JSON.parse(JSON.stringify(PRESETS))).toStrictEqual(refPRE);
  });
  it('todas las piezas de los presets existen en Sport', () => {
    const ids = new Set(SYSTEMS[0].pieces.map(p => p.id));
    for (const p of Object.values(PRESETS)) for (const k of Object.keys(p)) expect(ids.has(k)).toBe(true);
  });
});
