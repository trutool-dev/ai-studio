import type { TrackSystem } from '../data/types.ts';
import { U } from './constants.ts';
import type { TrackType } from './types.ts';

// Convierte las piezas de un sistema en tipos con geometría, usando los radios R
export function buildTypes(sys: TrackSystem, R: number[]): TrackType[] {
  return sys.pieces.map(p => {
    // Mismo orden de campos que la referencia (afecta a la serialización JSON)
    const t = { id: p.id, name: p.name, code: p.code, k: p.k } as TrackType;
    if (t.k === 'S' || t.k === 'X') t.len = p.len;
    if (t.k === 'C') { t.ri = p.ri; t.r = R[p.ri as number]; t.u = p.u; }
    // La referencia lee la nota de p[6], que solo existe en curvas (C);
    // las notas de rectas y cruces (p[5]) no se copian. Se replica tal cual.
    if (t.k === 'C' && p.note) t.note = p.note;
    t.chord = t.k === 'C' ? 2 * (t.r as number) * Math.sin((t.u as number) * U / 2) : (t.len || 0);
    t.arc = t.k === 'C' ? (t.r as number) * (t.u as number) * U : (t.len || 0);
    return t;
  });
}
