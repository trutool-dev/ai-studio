// Tipos de datos de los sistemas de vía (port de reference/systems.js)

/** Tipo de pieza: recta, curva, cruce, soporte */
export type PieceKind = 'S' | 'C' | 'X' | 'P';

export interface PieceDef {
  id: string;
  name: string;
  code: string;
  k: PieceKind;
  /** S, X: longitud en mm */
  len?: number;
  /** C: índice de radio 0..3 */
  ri?: number;
  /** C: ángulo en unidades de 22,5° */
  u?: number;
  note?: string;
}

export interface TrackSystem {
  id: string;
  name: string;
  era: string;
  look: string;
  how: string;
  /** Radios al centro de la vía (mm), índices 0..3 = interior/R1 .. superexterior/R4 */
  R: number[];
  /** Longitud de rampa de un puente (mm) */
  ramp: number;
  pieces: PieceDef[];
}

/** Inventario por id de pieza (cantidad) */
export type Inventory = Record<string, number>;
