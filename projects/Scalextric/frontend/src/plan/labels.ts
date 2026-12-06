import type { Entry } from '../state/entries.ts';
import { MODE_NAME, meters, pieceCount, plural } from './format.ts';

// Textos de un circuito para la interfaz

/** Subtítulo del circuito (port de psub de la referencia) */
export function subtitle(e: Entry): string {
  const c = e.c;
  const how = c.mode === 'bridge' ? 'el tramo más claro, con soportes, va elevado'
    : c.mode === 'eight' ? 'los dos carriles miden lo mismo'
      : e.m.right ? `incluye ${plural(e.m.right, 'curva', 'curvas')} a la derecha` : 'todas las curvas en el mismo sentido';
  return `${pieceCount(c)} piezas · ${how}`;
}

export function planLabel(e: Entry): string {
  return `Plano del circuito ${MODE_NAME[e.c.mode].toLowerCase()} de ${meters(e.c.len)} m con ${pieceCount(e.c)} piezas`;
}

