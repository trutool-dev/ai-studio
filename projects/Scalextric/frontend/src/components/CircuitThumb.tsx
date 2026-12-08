import { memo } from 'react';
import { plan } from '@design/tokens.ts';
import { seg, type PlanGeom } from '../plan/geom.ts';

// Miniatura de la galería (port de thumb()): sin tablero; tramo elevado en rojo con hueco
const f = (v: number) => v.toFixed(1);

export const CircuitThumb = memo(function CircuitThumb({ g }: { g: PlanGeom }) {
  const { tr, box } = g, p = plan.thumb.pad;
  const ground = tr.filter(s => !s.up).map(s => seg(s, 0)).join('');
  const up = tr.filter(s => s.up).map(s => seg(s, 0)).join('');
  return (
    <svg className="thumb" viewBox={`${f(box[0] - p)} ${f(box[1] - p)} ${f(box[2] + 2 * p)} ${f(box[3] + 2 * p)}`} aria-hidden="true">
      {/* Un solo trazado por nivel: sin costuras de antialias entre piezas */}
      {ground && <path d={ground} fill="none" stroke={plan.color.thumbTrack} strokeWidth={plan.trackWidth} />}
      {up && <path d={up} fill="none" stroke={plan.color.thumbGap} strokeWidth={plan.thumb.upGap} />}
      {up && <path d={up} fill="none" stroke={plan.color.thumbUp} strokeWidth={plan.trackWidth} />}
    </svg>
  );
});
