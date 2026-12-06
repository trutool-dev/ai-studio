// TE-5 — Criterio de aceptación 1 en Node: Sport, inventario de ejemplo, mesa 360 × 240,
// en ≤ 15 s aparecen circuitos simples (loop), con cruce (eight) y con puente (bridge).
// Opciones como run() de app-v3.html: minN = min(10, total), maxN = total.
import { describe, expect, it } from 'vitest';
import { buildTypes, runSearch, SEARCH_MS } from '@engine';
import type { Circuit, Mode, SearchEvent } from '@engine';
import { PRESETS, SYSTEMS } from '@data';
import { invFor } from '@fixtures/common.ts';
import { searchLikeReference } from '@fixtures/searchHarness.ts';

const sys = SYSTEMS.find(s => s.id === 'sport')!;
const T = buildTypes(sys, sys.R), inv = invFor(T, PRESETS.ej);
const total = T.reduce((a, t, i) => a + (t.k === 'S' || t.k === 'C' ? inv[i] : 0), 0);
const o = { minN: Math.min(10, total), maxN: total, tol: 5, allowRight: true, maxW: 3600, maxH: 2400, ramp: sys.ramp };
const modes: Mode[] = ['loop', 'eight', 'bridge'];
const allModes = (f: Circuit[]) => modes.every(m => f.some(c => c.mode === m));
const req = (seed: number) => ({ systemId: 'sport', R: sys.R, inv, o, modes, seed, ms: SEARCH_MS });

describe('TE-5 · criterio 1 con runSearch (FE-4)', () => {
  it('la búsqueda dura 15 s como máximo', () => expect(SEARCH_MS).toBe(15_000));

  // Semillas fijas (la app usa una por hora). Se para en cuanto hay de los 3 tipos.
  it.each([1])('semilla %i: aparecen loop, eight y bridge antes de 15 s', seed => {
    const found: Circuit[] = [];
    let stop = false, done = false, clock = 0, attempts = 0;
    // Reloj simulado: cada intento cuesta MS_PER_ATTEMPT, la velocidad medida en un portátil de 2 núcleos
    // (≈1155 intentos en 15 s). Así el test no depende de la CPU del runner de CI ni de la cobertura v8.
    const MS_PER_ATTEMPT = 13;
    runSearch(req(seed), (e: SearchEvent) => {
      if (e.type === 'found') { found.push(e.r); if (allModes(found)) stop = true; }
      if (e.type === 'done') done = true;
    }, { now: () => clock, shouldStop: () => { attempts++; clock += MS_PER_ATTEMPT; return stop; } });
    expect(done).toBe(true);
    // runSearch corta al llegar a 15 s de reloj simulado: si los 3 tipos están, aparecieron dentro del plazo.
    expect(found.map(c => c.mode)).toEqual(expect.arrayContaining(modes));
    console.info(`TE-5: 3 tipos en ${attempts} intentos (${clock} ms simulados, ${found.length} circuitos)`);
  }, 20_000);

  it('runSearch encuentra exactamente lo mismo, en el mismo orden, que el bucle WCODE de la referencia', () => {
    const found: Circuit[] = [];
    runSearch({ ...req(777), maxResults: 3 }, e => { if (e.type === 'found') found.push(e.r); });
    const ref = searchLikeReference(req(777), f => f.length >= 3).found;
    expect(found).toStrictEqual(ref);
  }, 20_000);

  it('emite progreso cada 25 intentos y done al final; sin modos termina sin buscar', () => {
    const ev: SearchEvent[] = [];
    let n = 0;
    runSearch(req(5), e => ev.push(e), { shouldStop: () => ++n > 60 });
    const prog = ev.filter(e => e.type === 'prog') as { n: number }[];
    expect(prog.map(p => p.n)).toStrictEqual([25, 50]);
    expect(ev.at(-1)).toMatchObject({ type: 'done' });
    const ev2: SearchEvent[] = [];
    runSearch({ ...req(5), modes: [] }, e => ev2.push(e));
    expect(ev2).toStrictEqual([{ type: 'done', n: 0 }]);
  });

  it('modo troceado (sliceMs) devuelve una promesa y respeta shouldStop', async () => {
    let n = 0;
    const ev: SearchEvent[] = [];
    await runSearch(req(9), e => ev.push(e), { sliceMs: 20, shouldStop: () => ++n > 30 });
    expect(ev.at(-1)).toMatchObject({ type: 'done' });
  });
});
