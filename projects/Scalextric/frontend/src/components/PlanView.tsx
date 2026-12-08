import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { usePanZoom } from '../hooks/usePanZoom.ts';
import type { PlanGeom, SvgBox } from '../plan/geom.ts';
import { IconFit, IconMinus, IconPlus } from './Icons.tsx';
import { PlanLayers } from './PlanLayers.tsx';

// Marco del plano: SVG con zoom/arrastre, controles flotantes + / − / Encuadrar y capa opcional encima
interface Props {
  g: PlanGeom | null;
  label: string;
  step?: number;
  /** Caja a encuadrar (Montar con «Seguir pieza»); null = no mover */
  focus?: SvgBox | null;
  onPieceTap?: (i: number) => void;
  /** Contenido cuando no hay circuito */
  empty?: ReactNode;
  /** Controles extra arriba a la izquierda (interruptor «Seguir pieza») */
  overlay?: ReactNode;
  className?: string;
}

export function PlanView({ g, label, step, focus, onPieceTap, empty, overlay, className }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const onTap = useCallback((el: Element | null) => {
    const p = el?.closest?.('[data-i]');
    if (p && onPieceTap) onPieceTap(Number(p.getAttribute('data-i')));
  }, [onPieceTap]);
  const api = usePanZoom(svgRef, g ? g.box : null, onTap);

  const { centerOn } = api;
  useEffect(() => { if (focus) centerOn(focus); }, [focus, centerOn]);

  return (
    <div className={`plan-frame ${className ?? ''}`}>
      <svg ref={svgRef} className="plan-svg" role="img" aria-label={label} style={g ? undefined : { display: 'none' }}>
        {g && <PlanLayers g={g} step={step} />}
      </svg>
      {!g && <div className="plan-empty">{empty}</div>}
      {g && overlay && <div className="plan-overlay">{overlay}</div>}
      {g && (
        <div className="plan-controls">
          <button type="button" className="float-btn" onClick={api.zoomIn} aria-label="Acercar"><IconPlus /></button>
          <button type="button" className="float-btn" onClick={api.zoomOut} aria-label="Alejar"><IconMinus /></button>
          <button type="button" className="float-btn" onClick={api.fit} aria-label="Encuadrar el circuito"><IconFit /></button>
        </div>
      )}
    </div>
  );
}
