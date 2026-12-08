// Datos y opciones comunes de los tests del motor
import type { GenOptions, TrackType } from '@engine';
import type { TrackSystem } from '@data';
import { PRESETS } from '@data';

/** Inventario de ejemplo (preset `ej`) alineado con los tipos T */
export const invFor = (T: { id: string }[], want: Record<string, number> = PRESETS.ej): number[] =>
  T.map(t => want[t.id] || 0);

/** Opciones del smoke test de la referencia: mesa 360 × 240 cm */
export const optsFor = (sys: TrackSystem): GenOptions => ({
  minN: 10, maxN: 40, tol: 5, allowRight: true, maxW: 3600, maxH: 2400, ramp: sys.ramp,
});

/** Semillas fijas y reproducibles (mismo patrón que engine.smoke-test.js) */
export const seeds = (n: number, mul = 7919, offset = 0): number[] =>
  Array.from({ length: n }, (_, i) => (i + 1 + offset) * mul);

export const MODES = ['loop', 'eight', 'bridge'] as const;
export const BUDGET = 2500;

/** Distancia circular a lo largo de una vuelta de longitud total */
export const cyc = (a: number, b: number, total: number): number => {
  const d = Math.abs(a - b) % total;
  return Math.min(d, total - d);
};

export type { TrackType };
