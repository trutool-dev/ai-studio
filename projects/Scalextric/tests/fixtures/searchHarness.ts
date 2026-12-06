// Bucle de búsqueda idéntico al WCODE de reference/app-v3.html, sobre el motor TS.
// Sirve para TE-5 mientras FE-4 (src/engine/search.ts · runSearch) no exista; después queda
// como oráculo para comparar con runSearch. Admite parada anticipada (stopWhen) para CI.
import { attempt, buildTypes, shapeKey } from '@engine';
import type { Circuit, GenOptions, Mode } from '@engine';
import { SYSTEMS } from '@data';

export interface HarnessReq { systemId: string; R: number[]; inv: number[]; o: GenOptions; modes: Mode[]; seed: number; ms: number }

export function searchLikeReference(req: HarnessReq, stopWhen?: (found: Circuit[]) => boolean) {
  const S = SYSTEMS.find(s => s.id === req.systemId)!, T = buildTypes(S, req.R);
  const seen = new Set<string>(), found: Circuit[] = [];
  let n = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < req.ms && found.length < 150) {
    const mode = req.modes[n % req.modes.length];
    const r = attempt(T, req.inv, req.o, req.seed + (++n) * 104729, 2500, mode);
    if (r) { const key = shapeKey(T, r.seq); if (!seen.has(key)) { seen.add(key); found.push(r); } }
    if (stopWhen?.(found)) break;
  }
  return { found, n, ms: Date.now() - t0 };
}
