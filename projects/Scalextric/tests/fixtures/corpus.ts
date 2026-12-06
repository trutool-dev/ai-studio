// Corpus de circuitos generados con semillas fijas (una vez por archivo de test, en un worker_thread).
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { buildTypes } from '@engine';
import type { Circuit, Mode, TrackType } from '@engine';
import { SYSTEMS } from '@data';
import type { TrackSystem } from '@data';
import { BUDGET, MODES, invFor, optsFor, seeds } from './common.ts';

export interface Run { mode: Mode; seed: number; c: Circuit | null }
export interface Corpus { sys: TrackSystem; T: TrackType[]; inv: number[]; runs: Run[] }

const FE = process.env.FRONTEND_SRC ?? fileURLToPath(new URL('../../frontend/src', import.meta.url));

export async function buildCorpus(systemId: string, nSeeds: number): Promise<Corpus> {
  const sys = SYSTEMS.find(s => s.id === systemId)!;
  const T = buildTypes(sys, sys.R), inv = invFor(T);
  // Las semillas y opciones del worker deben coincidir con las de common.ts
  const S = seeds(nSeeds);
  const runs = await new Promise<Run[]>((resolve, reject) => {
    const w = new Worker(new URL('./corpus.worker.ts', import.meta.url), {
      workerData: { feSrc: FE, systemId, nSeeds, modes: [...MODES], mul: S[0], budget: BUDGET },
    });
    w.once('message', resolve);
    w.once('error', reject);
    w.once('exit', code => { if (code) reject(new Error('corpus worker exit ' + code)); });
  });
  // Comprobación de coherencia con la configuración del test
  const o = optsFor(sys);
  if (runs.length !== nSeeds * MODES.length || runs[nSeeds - 1].seed !== S[nSeeds - 1] || o.maxW !== 3600) throw new Error('corpus incoherente');
  return { sys, T, inv, runs };
}
