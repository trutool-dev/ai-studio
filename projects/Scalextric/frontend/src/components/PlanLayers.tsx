import { memo, type ReactNode } from 'react';
import { plan } from '@design/tokens.ts';
import { U } from '../engine/constants.ts';
import { label, off, seg, type PlanGeom, type PlanSeg } from '../plan/geom.ts';

// Capas del plano (DESIGN.md §5.2), de abajo arriba. Se dibujan dentro del <svg> de PlanView.
// En Montar (step definido): hechas normales, actual en rojo con topes blancos, pendientes atenuadas.

const f = (v: number) => v.toFixed(1);
const C = plan.color;

type PieceState = 'done' | 'cur' | 'pending';

interface Props {
  g: PlanGeom;
  /** Paso actual en Montar; sin definir = vista normal */
  step?: number;
}

export const PlanLayers = memo(function PlanLayers({ g, step }: Props) {
  const { tr, box } = g;
  const state = (i: number): PieceState => (step === undefined || i < step ? 'done' : i === step ? 'cur' : 'pending');
  const op = (i: number) => (state(i) === 'pending' ? plan.build.pendingOpacity : undefined);
  const idx = new Map<PlanSeg, number>(tr.map((s, i) => [s, i]));
  const ground = tr.filter(s => !s.up), up = tr.filter(s => s.up);

  // Capas 3–7 para una lista de piezas (asfalto, borde, pianos, carriles, juntas)
  const layer = (list: PlanSeg[], isUp: boolean, key: string): ReactNode[] => {
    const out: ReactNode[] = [];
    if (isUp) {
      list.forEach(s => {
        const i = idx.get(s)!;
        out.push(<path key={`${key}us${i}`} d={seg(s, 0)} fill="none" stroke={C.shadow} strokeOpacity={plan.upShadow.opacity * (op(i) ?? 1)} strokeWidth={plan.upShadow.width} transform={`translate(${plan.upShadow.dx} ${plan.upShadow.dy})`} />);
      });
    }
    list.forEach(s => {
      const i = idx.get(s)!;
      const stroke = state(i) === 'cur' ? C.highlight : isUp ? C.asphaltUp : C.asphalt;
      out.push(<path key={`${key}a${i}`} d={seg(s, 0)} fill="none" stroke={stroke} strokeWidth={plan.trackWidth} opacity={op(i)} />);
    });
    list.forEach(s => {
      const i = idx.get(s)!;
      for (const o of [plan.edgeOffset, -plan.edgeOffset]) out.push(<path key={`${key}e${i}${o}`} d={seg(s, o)} fill="none" stroke={C.edge} strokeWidth={plan.edgeWidth} opacity={op(i)} />);
    });
    list.forEach(s => {
      const i = idx.get(s)!;
      if (s.t.k !== 'C') return;
      for (const o of [plan.kerbOffset, -plan.kerbOffset]) {
        const p = seg(s, o);
        out.push(<g key={`${key}k${i}${o}`} opacity={op(i)}><path d={p} fill="none" stroke={C.kerbA} strokeWidth={plan.kerbWidth} /><path d={p} fill="none" stroke={C.kerbB} strokeWidth={plan.kerbWidth} strokeDasharray={plan.kerbDash.join(' ')} /></g>);
      }
    });
    list.forEach(s => {
      const i = idx.get(s)!;
      for (const o of [plan.laneOffset, -plan.laneOffset]) {
        const p = seg(s, o);
        out.push(<g key={`${key}l${i}${o}`} opacity={op(i)}><path d={p} fill="none" stroke={C.rail} strokeWidth={plan.railWidth} /><path d={p} fill="none" stroke={C.slot} strokeWidth={plan.slotWidth} /></g>);
      }
    });
    list.forEach(s => {
      const i = idx.get(s)!;
      const a = off(s.p0, plan.joint.halfLength), b = off(s.p0, -plan.joint.halfLength);
      out.push(<line key={`${key}j${i}`} x1={f(a[0])} y1={f(a[1])} x2={f(b[0])} y2={f(b[1])} stroke={C.joint} strokeOpacity={plan.joint.opacity * (op(i) ?? 1)} strokeWidth={plan.joint.width} />);
    });
    return out;
  };

  // Salida a cuadros y flecha: en la primera recta (si la traza empieza en el cruce, la primera S)
  const s0 = tr[0];
  const st0 = s0 && s0.t.k === 'X' ? tr.find(s => s.t.k === 'S') || s0 : s0;
  const start: ReactNode[] = [];
  if (st0) {
    const mid = st0.p0, th = mid.h * U, cs = Math.cos(th), sn = Math.sin(th);
    const { cell, rows, cols, along } = plan.start;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const o = plan.joint.halfLength - (i + 0.5) * cell, al = along + (j + 0.5) * cell;
      const cx = mid.x + cs * al - sn * o, cy = -(mid.y + sn * al + cs * o);
      start.push(<rect key={`st${i}-${j}`} x={f(cx - cell / 2)} y={f(cy - cell / 2)} width={cell} height={cell} fill={(i + j) % 2 ? C.startB : C.startA} transform={`rotate(${-mid.h * 22.5} ${f(cx)} ${f(cy)})`} />);
    }
    const ap = { x: mid.x + cs * plan.arrow.along, y: mid.y + sn * plan.arrow.along };
    const A = (a: number, b: number) => `${f(ap.x + cs * a - sn * b)} ${f(-(ap.y + sn * a + cs * b))}`;
    const [p1, p2, p3] = plan.arrow.points;
    start.push(<path key="arrow" d={`M${A(p1[0], p1[1])}L${A(p2[0], p2[1])}L${A(p3[0], p3[1])}`} fill="none" stroke={C.arrow} strokeWidth={plan.arrow.strokeWidth} strokeLinecap="round" strokeLinejoin="round" />);
  }

  const xs = tr.filter(s => s.t.k === 'X');
  const cur = step !== undefined ? tr[step] : undefined;
  const bm = plan.board.margin;

  return (
    <>
      <rect x={f(box[0] - bm)} y={f(box[1] - bm)} width={f(box[2] + 2 * bm)} height={f(box[3] + 2 * bm)} rx={plan.board.radius} fill={C.board} stroke={C.boardEdge} strokeWidth={plan.board.strokeWidth} />
      {ground.map(s => {
        const i = idx.get(s)!;
        return <path key={`gs${i}`} d={seg(s, 0)} fill="none" stroke={C.shadow} strokeOpacity={plan.groundShadow.opacity * (op(i) ?? 1)} strokeWidth={plan.groundShadow.width} transform={`translate(${plan.groundShadow.dx} ${plan.groundShadow.dy})`} />;
      })}
      {layer(ground, false, 'g')}
      {up.length > 0 && layer(up, true, 'u')}
      {up.length > 0 && tr.map((s, i) => !s.sup ? null : [plan.support.offset, -plan.support.offset].map(o => {
        const p = off(s.p0, o), h = plan.support.size / 2;
        return <rect key={`sp${i}${o}`} x={f(p[0] - h)} y={f(p[1] - h)} width={plan.support.size} height={plan.support.size} rx={plan.support.radius} fill={C.support} stroke={C.supportEdge} strokeOpacity={plan.support.strokeOpacity} strokeWidth={plan.support.strokeWidth} opacity={op(i)} />;
      }))}
      {xs.length > 0 && (() => {
        const m = { x: (xs[0].p0.x + xs[0].p1.x) / 2, y: (xs[0].p0.y + xs[0].p1.y) / 2 }, h = plan.crossing.size / 2;
        return <rect x={f(m.x - h)} y={f(-m.y - h)} width={plan.crossing.size} height={plan.crossing.size} fill="none" stroke={C.mark} strokeWidth={plan.crossing.strokeWidth} strokeDasharray={plan.crossing.dash.join(' ')} />;
      })()}
      {start}
      {cur && [cur.p0, cur.p1].map((p, k) => {
        const a = off(p, plan.joint.halfLength), b = off(p, -plan.joint.halfLength);
        return <line key={`cap${k}`} x1={f(a[0])} y1={f(a[1])} x2={f(b[0])} y2={f(b[1])} stroke={plan.build.capColor} strokeWidth={plan.build.capWidth} />;
      })}
      {tr.map((s, i) => (
        <g className="piece" data-i={i} key={`h${i}`}>
          <path className="hl" d={seg(s, 0)} fill="none" stroke="transparent" strokeWidth={plan.hit.width}>
            <title>{`${i + 1} · ${label(s.t, s.d, s, i, tr)}`}</title>
          </path>
        </g>
      ))}
    </>
  );
});
