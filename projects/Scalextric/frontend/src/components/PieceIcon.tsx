import { memo, type ReactNode } from 'react';
import { look as LOOKS, pieceIcon, type LookId } from '@design/tokens.ts';
import { U } from '../engine/constants.ts';
import type { TrackType } from '../engine/types.ts';

// Dibujo de pieza vista desde arriba, a escala común en todo el sistema (port de pieceImg de la referencia).
// Decorativo: el nombre de la pieza va siempre en texto al lado.

const W = pieceIcon.width, H = pieceIcon.height, SC = pieceIcon.scale;
const f1 = (v: number) => v.toFixed(1);

export const PieceIcon = memo(function PieceIcon({ t, look }: { t: TrackType; look: string }) {
  const L = LOOKS[(look in LOOKS ? look : 'sport') as LookId];
  const box = { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': true, className: 'piece-icon', width: W, height: H } as const;

  if (t.k === 'P') {
    return (
      <svg {...box}>
        <rect x="31" y="12" width="16" height="38" rx="2" fill={pieceIcon.support.column} />
        <rect x="22" y="8" width="34" height="7" rx="2" fill={pieceIcon.support.cap} />
        <rect x="25" y="48" width="28" height="5" rx="2" fill={pieceIcon.support.cap} />
      </svg>
    );
  }

  const th = 156 * SC, half = th / 2;
  // Enganche en el extremo de la pieza según el sistema
  const conn = (x: number, y: number, ang: number): ReactNode => {
    const c = Math.cos(ang), s = Math.sin(ang);
    const P = (a: number, b: number) => `${f1(x + a * c - b * s)},${f1(y + a * s + b * c)}`;
    if (L.connector === 'tab') return <polygon points={`${P(0, -4)} ${P(3.5, -3)} ${P(3.5, 3)} ${P(0, 4)}`} fill={L.connectorColor} />;
    if (L.connector === 'square') {
      return <rect x={f1(x - 2)} y={f1(y - 2)} width="4" height="4" fill={L.connectorColor} transform={`rotate(${(ang * 180) / Math.PI} ${x} ${y})`} />;
    }
    return [-1, 1].map(k => {
      const q = P(0, k * half * 0.55).split(',');
      return <circle key={k} cx={q[0]} cy={q[1]} r={pieceIcon.ringRadius} fill="none" stroke={L.connectorColor} strokeWidth={pieceIcon.ringWidth} />;
    });
  };

  if (t.k === 'S' || t.k === 'X') {
    const l = Math.min((t.len as number) * SC, pieceIcon.maxStraight), x0 = (W - l) / 2, y0 = H / 2 - half;
    const strip = (rot: number) => (
      <g transform={`rotate(${rot} ${W / 2} ${H / 2})`}>
        <rect x={x0} y={y0} width={l} height={th} fill={L.body} stroke={pieceIcon.outline} strokeWidth={pieceIcon.outlineWidth} />
        <line x1={x0} y1={y0 + 1} x2={x0 + l} y2={y0 + 1} stroke={L.edge} strokeWidth={pieceIcon.edgeWidth} />
        <line x1={x0} y1={y0 + th - 1} x2={x0 + l} y2={y0 + th - 1} stroke={L.edge} strokeWidth={pieceIcon.edgeWidth} />
        {[-1, 1].map(k => (
          <line key={k} x1={x0} y1={H / 2 + (k * th) / 4} x2={x0 + l} y2={H / 2 + (k * th) / 4} stroke={L.rail} strokeWidth={pieceIcon.railWidth} />
        ))}
      </g>
    );
    if (t.k === 'X') return <svg {...box}>{strip(0)}{strip(90)}</svg>;
    return <svg {...box}>{strip(0)}{conn(x0 + l, H / 2, 0)}</svg>;
  }

  const a = (t.u as number) * U, r = (t.r as number) * SC, ro = r + half, ri = Math.max(0.1, r - half);
  const xs: number[] = [], ys: number[] = [];
  for (let i = 0; i <= 12; i++) {
    const b = (a * i) / 12;
    for (const rr of [ri, ro]) { xs.push(rr * Math.cos(b)); ys.push(-rr * Math.sin(b)); }
  }
  const mnx = Math.min(...xs), mxx = Math.max(...xs), mny = Math.min(...ys), mxy = Math.max(...ys);
  const k = Math.min(1, (W - 6) / (mxx - mnx), (H - 6) / (mxy - mny));
  const ox = (W - (mxx - mnx) * k) / 2 - mnx * k, oy = (H - (mxy - mny) * k) / 2 - mny * k;
  const P = (x: number, y: number) => `${f1(ox + x * k)} ${f1(oy + y * k)}`;
  const arc = (rr: number) => `M${P(rr, 0)}A${f1(rr * k)} ${f1(rr * k)} 0 0 0 ${P(rr * Math.cos(a), -rr * Math.sin(a))}`;
  const body = `M${P(ro, 0)}L${P(ri, 0)}A${f1(ri * k)} ${f1(ri * k)} 0 0 0 ${P(ri * Math.cos(a), -ri * Math.sin(a))}L${P(ro * Math.cos(a), -ro * Math.sin(a))}A${f1(ro * k)} ${f1(ro * k)} 0 0 1 ${P(ro, 0)}Z`;
  const ex = ox + r * Math.cos(a) * k, ey = oy - r * Math.sin(a) * k;
  return (
    <svg {...box}>
      <path d={body} fill={L.body} stroke={pieceIcon.outline} strokeWidth={pieceIcon.outlineWidth} />
      {L.curveEdges && (
        <>
          <path d={arc(ri + 1)} fill="none" stroke={L.edge} strokeWidth={pieceIcon.edgeWidth} />
          <path d={arc(ro - 1)} fill="none" stroke={L.edge} strokeWidth={pieceIcon.edgeWidth} />
        </>
      )}
      <path d={arc(r - half / 2)} fill="none" stroke={L.rail} strokeWidth={pieceIcon.railWidth} />
      <path d={arc(r + half / 2)} fill="none" stroke={L.rail} strokeWidth={pieceIcon.railWidth} />
      {conn(ex, ey, -a - Math.PI / 2 + Math.PI)}
    </svg>
  );
});
