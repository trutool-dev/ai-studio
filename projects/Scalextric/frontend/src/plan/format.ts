import type { Mode, TrackType } from '../engine/types.ts';

// Formato de cifras en español (port de fmt, m, cm de la referencia)
export const fmt = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
/** mm → «6,30» (metros con dos decimales) */
export const meters = (mm: number) => (mm / 1000).toFixed(2).replace('.', ',');
/** mm → cm redondeados */
export const cm = (mm: number) => Math.round(mm / 10);

export const MODE_NAME: Record<Mode, string> = { loop: 'Simple', eight: 'En 8 con cruce', bridge: 'En 8 con puente' };

/** Medida de una pieza (port de spec()) */
export function pieceSpec(t: TrackType): string {
  if (t.k === 'S') return fmt(t.len as number) + ' mm';
  if (t.k === 'X') return 'cada brazo ' + fmt(t.len as number) + ' mm';
  if (t.k === 'P') return 'uno por cada unión elevada';
  return fmt((t.u as number) * 22.5) + '° · radio ' + Math.round(t.r as number) + ' mm';
}

/** Piezas que cuenta el título: en el 8 el cruce aparece dos veces en la secuencia */
export const pieceCount = (c: { seq: unknown[]; mode: Mode }) => c.seq.length - (c.mode === 'eight' ? 1 : 0);

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
