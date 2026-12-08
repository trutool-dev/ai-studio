import type { Inventory } from '../data/types.ts';
import type { Mode, TrackType } from '../engine/types.ts';

// Tipos de circuito a buscar (port de MODES de la referencia). La condición se generaliza por tipo de pieza
// (k = 'X' cruce, k = 'P' soportes) en lugar de por id, para que valga en todos los sistemas.

export interface ModeDef {
  id: Mode;
  name: string;
  desc: string;
  need?: (T: TrackType[], inv: Inventory) => boolean;
  why?: string;
}

const countKind = (T: TrackType[], inv: Inventory, k: TrackType['k']) =>
  T.reduce((a, t) => a + (t.k === k ? inv[t.id] || 0 : 0), 0);

export const MODES: ModeDef[] = [
  { id: 'loop', name: 'Circuitos simples', desc: 'Óvalos y trazados de una sola vuelta, sin cruzarse.' },
  {
    id: 'eight', name: 'En forma de 8 con cruce plano', desc: 'Los dos carriles se cruzan a nivel en la pieza de cruce.',
    need: (T, inv) => countKind(T, inv, 'X') >= 1, why: 'Necesitas una pieza de cruce.',
  },
  {
    id: 'bridge', name: 'En forma de 8 con puente', desc: 'Un tramo pasa por encima del otro, con rampa a cada lado.',
    need: (T, inv) => countKind(T, inv, 'P') >= 4, why: 'Necesitas soportes o pilares de elevación (al menos 4).',
  },
];

export const modeAvailable = (m: ModeDef, T: TrackType[], inv: Inventory) => !m.need || m.need(T, inv);

/** Rectas y curvas, y grados de curva del inventario */
export function inventoryTotals(T: TrackType[], inv: Inventory) {
  const pieces = T.reduce((a, t) => a + (t.k === 'S' || t.k === 'C' ? inv[t.id] || 0 : 0), 0);
  const deg = T.reduce((a, t) => a + (t.k === 'C' ? (inv[t.id] || 0) * (t.u as number) * 22.5 : 0), 0);
  return { pieces, deg };
}
