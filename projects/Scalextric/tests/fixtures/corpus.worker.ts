// Genera el corpus en un worker_thread de Node puro (type stripping nativo de Node ≥ 22.18), sin la
// transformación de Vite: el motor corre ~2× más rápido que importado desde un test. El código ejecutado
// es el mismo frontend/src (o la copia indicada en FRONTEND_SRC). Datos devueltos por structured clone (exactos).
import { parentPort, workerData } from 'node:worker_threads';
import { pathToFileURL } from 'node:url';

const { feSrc, systemId, nSeeds, modes, mul, budget } = workerData as {
  feSrc: string; systemId: string; nSeeds: number; modes: string[]; mul: number; budget: number;
};
const E = await import(pathToFileURL(feSrc + '/engine/index.ts').href);
const D = await import(pathToFileURL(feSrc + '/data/index.ts').href);
const sys = D.SYSTEMS.find((s: { id: string }) => s.id === systemId);
const T = E.buildTypes(sys, sys.R);
const inv = T.map((t: { id: string }) => (D.PRESETS.ej as Record<string, number>)[t.id] || 0);
const o = { minN: 10, maxN: 40, tol: 5, allowRight: true, maxW: 3600, maxH: 2400, ramp: sys.ramp };
const runs = [];
for (const mode of modes) for (let i = 1; i <= nSeeds; i++) {
  const seed = i * mul;
  runs.push({ mode, seed, c: E.attempt(T, inv, o, seed, budget, mode) });
}
parentPort!.postMessage(runs);
