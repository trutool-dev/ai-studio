import { SYSTEMS } from '../data/systems.ts';
import { attempt } from './attempt.ts';
import { buildTypes } from './buildTypes.ts';
import { shapeKey } from './shapeKey.ts';
import type { Circuit, GenOptions, Mode } from './types.ts';

// Servicio de búsqueda (ADR-009): mismo bucle que el worker inline (WCODE) de la referencia.
// Lo usan el Web Worker y el fallback troceado del hilo principal.

export interface SearchRequest {
  systemId: string;
  R: number[];
  inv: number[];
  o: GenOptions;
  modes: Mode[];
  seed: number;
  ms: number;
  /** Máximo de circuitos únicos (150) */
  maxResults?: number;
  /** Presupuesto de nodos por intento (2500) */
  budget?: number;
}

export type SearchEvent =
  | { type: 'found'; r: Circuit }
  | { type: 'prog'; n: number; t: number }
  | { type: 'done'; n: number };

export interface SearchOptions {
  now?: () => number;
  shouldStop?: () => boolean;
  /** Si se indica, la búsqueda se trocea en rebanadas de sliceMs con setTimeout (devuelve una promesa) */
  sliceMs?: number;
}

export const SEARCH_MS = 15000;
export const SEARCH_MAX_RESULTS = 150;
export const SEARCH_BUDGET = 2500;
const SEED_STEP = 104729;

export function runSearch(req: SearchRequest, emit: (e: SearchEvent) => void, opts: SearchOptions = {}): void | Promise<void> {
  const sys = SYSTEMS.find(s => s.id === req.systemId);
  if (!sys) throw new Error(`Sistema desconocido: ${req.systemId}`);
  const T = buildTypes(sys, req.R);
  const now = opts.now ?? (() => Date.now());
  const shouldStop = opts.shouldStop ?? (() => false);
  const maxResults = req.maxResults ?? SEARCH_MAX_RESULTS;
  const budget = req.budget ?? SEARCH_BUDGET;
  const seen = new Set<string>();
  let n = 0, k = 0;
  const t0 = now();

  // Un intento: el modo se elige antes de incrementar n (igual que WCODE)
  const step = () => {
    const mode = req.modes[n % req.modes.length];
    const r = attempt(T, req.inv, req.o, req.seed + (++n) * SEED_STEP, budget, mode);
    if (r) {
      const key = shapeKey(T, r.seq);
      if (!seen.has(key)) { seen.add(key); k++; emit({ type: 'found', r }); }
    }
    if (n % 25 === 0) emit({ type: 'prog', n, t: now() - t0 });
  };
  const more = () => now() - t0 < req.ms && k < maxResults && !shouldStop();

  if (!req.modes.length) { emit({ type: 'done', n }); return; }

  if (!opts.sliceMs) {
    while (more()) step();
    emit({ type: 'done', n });
    return;
  }

  const sliceMs = opts.sliceMs;
  return new Promise<void>(resolve => {
    const chunk = () => {
      const t1 = now();
      while (now() - t1 < sliceMs && more()) step();
      if (more()) setTimeout(chunk, 0);
      else { emit({ type: 'done', n }); resolve(); }
    };
    chunk();
  });
}
