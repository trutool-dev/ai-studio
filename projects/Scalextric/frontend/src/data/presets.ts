import type { Inventory } from './types.ts';

// Presets de inventario: copia exacta de PRE en reference/app-v3.html
export const PRESETS = {
  /** Inventario de ejemplo */
  ej: { s1: 8, s2: 4, s4: 2, r1: 4, r2: 10, r2s: 4, r3: 4, x: 1, sup: 16 },
  /** Set de inicio básico */
  set: { s1: 6, r2: 8 },
  /** Poner a cero */
  zero: {},
} as const satisfies Record<string, Inventory>;

export type PresetId = keyof typeof PRESETS;
