import { SYSTEMS } from '../data/systems.ts';
import { buildTypes } from '../engine/buildTypes.ts';
import { metrics, type Metrics } from '../engine/metrics.ts';
import type { TrackType } from '../engine/types.ts';
import { geom, type PlanGeom } from '../plan/geom.ts';
import { circuitId, type CircuitData } from './store.ts';

// Circuito listo para la interfaz: datos + tipos de pieza + métricas + geometría (perezosa)

export type { CircuitData };

export interface Entry {
  id: string;
  /** Orden de llegada (desempate estable) */
  uid: number;
  c: CircuitData;
  T: TrackType[];
  m: Metrics;
  geom: () => PlanGeom;
}

export type SortId = 'rec' | 'len' | 'tec' | 'cmp' | 'saved';

export const SORTS: { id: SortId; name: string }[] = [
  { id: 'rec', name: 'Recomendados' },
  { id: 'len', name: 'Más largos' },
  { id: 'tec', name: 'Más técnicos' },
  { id: 'cmp', name: 'Más compactos' },
  { id: 'saved', name: 'Guardados' },
];

// Caché de tipos por sistema y radios (buildTypes es barato, pero así T es estable entre renders)
const typesCache = new Map<string, TrackType[]>();
export function typesFor(systemId: string, R: number[]): TrackType[] {
  const k = systemId + '|' + R.join(',');
  let T = typesCache.get(k);
  if (!T) {
    const sys = SYSTEMS.find(s => s.id === systemId) ?? SYSTEMS[0];
    T = buildTypes(sys, R);
    typesCache.set(k, T);
  }
  return T;
}

const entryCache = new WeakMap<object, Entry>();
let uidSeq = 0;

/** Crea (o recupera de caché) la entrada de un circuito */
export function toEntry(c: CircuitData): Entry {
  const hit = entryCache.get(c);
  if (hit) return hit;
  const T = typesFor(c.systemId, c.R);
  let g: PlanGeom | null = null;
  const e: Entry = { id: circuitId(c), uid: ++uidSeq, c, T, m: metrics(T, c), geom: () => (g ??= geom(T, c)) };
  entryCache.set(c, e);
  return e;
}

export function sortEntries(list: Entry[], by: SortId): Entry[] {
  const fn: Record<Exclude<SortId, 'saved'>, (x: Entry, y: Entry) => number> = {
    rec: (x, y) => y.m.score - x.m.score,
    len: (x, y) => y.c.len - x.c.len,
    tec: (x, y) => (y.m.runs + y.m.right) - (x.m.runs + x.m.right),
    cmp: (x, y) => x.c.w * x.c.h - y.c.w * y.c.h,
  };
  if (by === 'saved') return list.slice().sort((x, y) => (y.c.savedAt ?? 0) - (x.c.savedAt ?? 0));
  return list.slice().sort((x, y) => fn[by](x, y) || x.uid - y.uid);
}
