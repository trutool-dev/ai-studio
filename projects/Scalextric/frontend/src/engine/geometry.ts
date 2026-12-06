import { U } from './constants.ts';
import type { Dir, Pose, SamplePoint, TrackType } from './types.ts';

// Coloca la pieza t en la pose p con sentido d; devuelve la pose final y los puntos muestreados
export function place(p: Pose, t: TrackType, d: Dir): Pose & { pts: SamplePoint[] } {
  const th = p.h * U, pts: SamplePoint[] = [];
  if (t.k !== 'C') {
    const len = t.len as number;
    const c = Math.cos(th), s = Math.sin(th), n = Math.max(1, Math.round(len / 45));
    for (let i = 1; i <= n; i++) pts.push([p.x + c * len * i / n, p.y + s * len * i / n, len * i / n, th]);
    return { x: p.x + c * len, y: p.y + s * len, h: p.h, pts };
  }
  const r = t.r as number, u = t.u as number;
  const cx = p.x - r * Math.sin(th) * d, cy = p.y + r * Math.cos(th) * d, a = u * U * d;
  const n = Math.max(2, Math.round(t.arc / 45));
  for (let i = 1; i <= n; i++) {
    const b = th + a * i / n;
    pts.push([cx + r * Math.sin(b) * d, cy - r * Math.cos(b) * d, t.arc * i / n, b]);
  }
  const e = pts[pts.length - 1];
  return { x: e[0], y: e[1], h: ((p.h + u * d) % 16 + 16) % 16, pts };
}

// Diferencia entre dos direcciones (sin sentido), en [0, π/2]
export const angDiff = (a: number, b: number): number => {
  const d = Math.abs(((a - b) % Math.PI + Math.PI) % Math.PI);
  return Math.min(d, Math.PI - d);
};
