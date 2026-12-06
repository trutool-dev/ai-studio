import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { motion, plan } from '@design/tokens.ts';
import type { SvgBox } from '../plan/geom.ts';

// Zoom y arrastre del plano con Pointer Events: pellizco con dos dedos, arrastre con uno,
// doble toque para encuadrar, rueda en escritorio y API para botones y para centrar en una pieza.
// El viewBox se escribe directamente en el DOM: los gestos van 1:1 sin re-renderizar React.

interface View { x: number; y: number; w: number; h: number }

export interface PanZoomApi {
  zoomIn: () => void;
  zoomOut: () => void;
  fit: () => void;
  /** Encuadra una caja SVG con un margen (mm); anima salvo con reduced motion */
  centerOn: (box: SvgBox, pad?: number) => void;
}

const TAP_SLOP = 8; // px que puede moverse el dedo y seguir siendo un toque
const DOUBLE_TAP_MS = 320;
const reduced = () => typeof matchMedia === 'function' && matchMedia(motion.reducedQuery).matches;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function usePanZoom(
  svgRef: RefObject<SVGSVGElement | null>,
  box: SvgBox | null,
  onTap?: (el: Element | null) => void,
): PanZoomApi {
  const base = useRef<View | null>(null);
  const view = useRef<View | null>(null);
  const anim = useRef(0);
  const tapRef = useRef(onTap);
  useEffect(() => { tapRef.current = onTap; }, [onTap]);

  const write = useCallback((v: View) => {
    const b = base.current, svg = svgRef.current;
    if (!b || !svg) return;
    // Límites de zoom relativos al encuadre completo
    const zMin = plan.zoom.min, zMax = plan.zoom.max;
    let k = 1;
    const z = b.w / v.w;
    if (z < zMin) k = z / zMin; else if (z > zMax) k = z / zMax;
    let { x, y, w, h } = v;
    if (k !== 1) { const cx = x + w / 2, cy = y + h / 2; w *= k; h *= k; x = cx - w / 2; y = cy - h / 2; }
    // El centro de la vista no sale del tablero
    const cx = Math.min(Math.max(x + w / 2, b.x), b.x + b.w), cy = Math.min(Math.max(y + h / 2, b.y), b.y + b.h);
    x = cx - w / 2; y = cy - h / 2;
    view.current = { x, y, w, h };
    svg.setAttribute('viewBox', `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
  }, [svgRef]);

  const stopAnim = () => { if (anim.current) cancelAnimationFrame(anim.current); anim.current = 0; };

  const animateTo = useCallback((t: View) => {
    stopAnim();
    const from = view.current;
    if (!from || reduced()) { write(t); return; }
    const t0 = performance.now(), dur = motion.slow;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / dur), e = easeInOut(p);
      write({ x: from.x + (t.x - from.x) * e, y: from.y + (t.y - from.y) * e, w: from.w + (t.w - from.w) * e, h: from.h + (t.h - from.h) * e });
      anim.current = p < 1 ? requestAnimationFrame(tick) : 0;
    };
    anim.current = requestAnimationFrame(tick);
  }, [write]);

  // Nuevo circuito: encuadre completo sin animación
  useLayoutEffect(() => {
    stopAnim();
    if (!box) { base.current = null; view.current = null; return; }
    const p = plan.viewPad;
    base.current = { x: box[0] - p, y: box[1] - p, w: box[2] + 2 * p, h: box[3] + 2 * p };
    write(base.current);
  }, [box, write]);

  // Geometría pantalla ↔ SVG con preserveAspectRatio="xMidYMid meet"
  const metricsFor = (v: View) => {
    const r = svgRef.current!.getBoundingClientRect();
    const s = Math.max(v.w / r.width, v.h / r.height);
    return { r, s, ox: (r.width - v.w / s) / 2, oy: (r.height - v.h / s) / 2 };
  };

  const zoomAt = useCallback((px: number, py: number, k: number) => {
    const v = view.current;
    if (!v || !svgRef.current) return;
    const { r, s, ox, oy } = metricsFor(v);
    const X = v.x + (px - r.left - ox) * s, Y = v.y + (py - r.top - oy) * s;
    write({ x: X - (X - v.x) / k, y: Y - (Y - v.y) / k, w: v.w / k, h: v.h / k });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [write, svgRef]);

  const zoomCenter = useCallback((k: number) => {
    const v = view.current;
    if (!v) return;
    const t = { x: v.x + (v.w - v.w / k) / 2, y: v.y + (v.h - v.h / k) / 2, w: v.w / k, h: v.h / k };
    animateTo(t);
  }, [animateTo]);

  // Gestos
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !box) return;
    const pts = new Map<number, { x: number; y: number }>();
    let drag: { x: number; y: number; v: View; s: number; moved: boolean; tap: boolean } | null = null;
    let pinch: { d0: number; X: number; Y: number; v: View; s: number } | null = null;
    let lastTap = { t: 0, x: 0, y: 0 };

    const startDrag = (x: number, y: number, tap: boolean) => {
      const v = view.current!;
      drag = { x, y, v, s: metricsFor(v).s, moved: !tap, tap };
    };
    const startPinch = () => {
      const [a, b] = [...pts.values()];
      const v = view.current!, { r, s, ox, oy } = metricsFor(v);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, X: v.x + (mx - r.left - ox) * s, Y: v.y + (my - r.top - oy) * s, v, s };
      drag = null;
    };

    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      stopAnim();
      try { svg.setPointerCapture(e.pointerId); } catch { /* sin captura */ }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) startDrag(e.clientX, e.clientY, true);
      else if (pts.size === 2) startPinch();
    };
    const move = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pts.size >= 2) {
        const [a, b] = [...pts.values()];
        const k = Math.hypot(a.x - b.x, a.y - b.y) / pinch.d0;
        const v = pinch.v, { r, ox, oy } = metricsFor(v), s = pinch.s / k;
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        write({ x: pinch.X - (mx - r.left - ox) * s, y: pinch.Y - (my - r.top - oy) * s, w: v.w / k, h: v.h / k });
      } else if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) > TAP_SLOP) drag.moved = true;
        if (drag.moved) write({ ...drag.v, x: drag.v.x - dx * drag.s, y: drag.v.y - dy * drag.s });
      }
    };
    const up = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      const wasTap = drag && drag.tap && !drag.moved && e.type === 'pointerup';
      if (pts.size === 1) { pinch = null; const [p] = [...pts.values()]; startDrag(p.x, p.y, false); return; }
      if (pts.size === 0) {
        pinch = null; drag = null;
        if (!wasTap) return;
        const now = performance.now();
        if (now - lastTap.t < DOUBLE_TAP_MS && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) {
          lastTap = { t: 0, x: 0, y: 0 };
          if (base.current) animateTo(base.current);
          return;
        }
        lastTap = { t: now, x: e.clientX, y: e.clientY };
        tapRef.current?.(document.elementFromPoint(e.clientX, e.clientY));
      }
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      stopAnim();
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      zoomAt(e.clientX, e.clientY, Math.exp(-dy * 0.0015));
    };

    svg.addEventListener('pointerdown', down);
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
    svg.addEventListener('wheel', wheel, { passive: false });
    return () => {
      svg.removeEventListener('pointerdown', down);
      svg.removeEventListener('pointermove', move);
      svg.removeEventListener('pointerup', up);
      svg.removeEventListener('pointercancel', up);
      svg.removeEventListener('wheel', wheel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [box, svgRef, write, animateTo, zoomAt]);

  useEffect(() => stopAnim, []);

  const zoomIn = useCallback(() => zoomCenter(plan.zoom.step), [zoomCenter]);
  const zoomOut = useCallback(() => zoomCenter(1 / plan.zoom.step), [zoomCenter]);
  const fit = useCallback(() => { if (base.current) animateTo(base.current); }, [animateTo]);
  const centerOn = useCallback((b: SvgBox, pad: number = plan.build.centerPadding) => {
    animateTo({ x: b[0] - pad, y: b[1] - pad, w: b[2] + 2 * pad, h: b[3] + 2 * pad });
  }, [animateTo]);

  return { zoomIn, zoomOut, fit, centerOn };
}
