import type { PieceKind } from '../data/types.ts';

// Tipos públicos del motor (ADR-003: mm, rumbo en unidades de 22,5°)

export type Mode = 'loop' | 'eight' | 'bridge';
/** Sentido: izq. / recta / der. */
export type Dir = 1 | 0 | -1;

export interface TrackType {
  id: string;
  name: string;
  code: string;
  k: PieceKind;
  len?: number;
  ri?: number;
  r?: number;
  u?: number;
  note?: string;
  /** Cuerda (mm) */
  chord: number;
  /** Longitud recorrida por el eje (mm) */
  arc: number;
}

/** Punto muestreado: [x, y, distancia recorrida, rumbo en radianes] */
export type SamplePoint = [number, number, number, number];

export interface Pose {
  x: number;
  y: number;
  h: number;
  pts?: SamplePoint[];
}

export interface GenOptions {
  minN: number;
  maxN: number;
  tol: number;
  allowRight: boolean;
  maxW: number;
  maxH: number;
  ramp: number;
}

export interface Circuit {
  mode: Mode;
  start: Pose;
  seq: [number, Dir][];
  len: number;
  w: number;
  h: number;
  zones: [number, number][];
  supports: number;
}

export interface TraceSeg {
  t: TrackType;
  d: Dir;
  p0: Pose;
  p1: Pose;
  s0: number;
  s1: number;
}

/** Resultado de la comprobación de puentes */
export interface BridgeResult {
  zones: [number, number][];
  supports: number;
  total?: number;
}

/** Evento de cruce a distinto nivel: distancias recorridas de los dos pasos */
export interface CrossEvent {
  a: number;
  b: number;
}

/** Caja envolvente: [minX, maxX, minY, maxY] */
export type Box = [number, number, number, number];

/** Configuración interna de walk (búsqueda de un tramo) */
export interface WalkConfig {
  start: Pose;
  end: Pose;
  turns: number[];
  N: number;
  minN: number;
  tol: number;
  allowRight: boolean;
  maxW: number;
  maxH: number;
  budget: number;
  tmin?: number;
  tmax?: number;
  obs?: [number, number][];
  box0?: Box;
  loop?: boolean;
  firstS?: number;
  bridges?: number;
  validate?: (seq: [number, Dir][], pts: SamplePoint[], total: number, ev: CrossEvent[]) => BridgeResult | Record<string, never> | null;
}

/** Resultado de walk */
export interface WalkResult {
  seq: [number, Dir][];
  len: number;
  w: number;
  h: number;
  pts: SamplePoint[];
  box: Box;
  zones?: [number, number][];
  supports?: number;
  total?: number;
}
