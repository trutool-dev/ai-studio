import type { TrackSystem } from '../data/types.ts';
import { label, type PlanGeom } from './geom.ts';
import { MODE_NAME, cm, meters } from './format.ts';
import type { Mode } from '../engine/types.ts';

// Texto de la lista de montaje (formato del botón «Copiar lista» de la referencia)
export function buildListText(sys: TrackSystem, c: { mode: Mode; len: number; w: number; h: number }, g: PlanGeom): string {
  return `${sys.name} · ${MODE_NAME[c.mode]} de ${meters(c.len)} m (${cm(c.w)} × ${cm(c.h)} cm)\n`
    + g.tr.map((p, k) => `${k + 1}. ${label(p.t, p.d, p, k, g.tr)}${p.sup ? ' · soporte en el inicio' : ''}`).join('\n');
}

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

/** Web Share API; si no existe, portapapeles */
export async function shareText(title: string, text: string): Promise<ShareResult> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      // Otros errores (p. ej. NotAllowedError): se intenta copiar
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}
