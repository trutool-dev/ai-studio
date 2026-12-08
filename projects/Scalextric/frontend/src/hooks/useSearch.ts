import { SEARCH_MS, runSearch, type SearchEvent, type SearchRequest } from '../engine/search.ts';
import type { Circuit } from '../engine/types.ts';
import { shapeKey } from '../engine/shapeKey.ts';
import { sortEntries, toEntry, typesFor, type CircuitData, type Entry } from '../state/entries.ts';
import { MODES, inventoryTotals, modeAvailable } from '../state/modes.ts';
import { selectInventory, selectRadii, selectSystem, useStore } from '../state/store.ts';
import { useUi } from '../state/ui.ts';

// Búsqueda de circuitos: un único worker para toda la app (estado en useUi).
// Resultados agrupados cada 250 ms; si el worker falla, fallback troceado en el hilo principal.

const FLUSH_MS = 250;
const SLICE_MS = 60;

let worker: Worker | null = null;
let token = 0;
let pending: Entry[] = [];
let flushTimer: ReturnType<typeof setTimeout> | 0 = 0;
let lastProg = 0;

function flush() {
  flushTimer = 0;
  if (!pending.length) return;
  const ui = useUi.getState();
  const found = ui.found.concat(pending);
  pending = [];
  useUi.setState({ found });
  // Se elige el mejor mientras haya pocos resultados, solo hasta la primera acción del usuario sobre un
  // circuito (ui.userPicked); después los resultados solo llenan la galería. Sin circuito abierto se rellena.
  const st = useStore.getState();
  const cur = st.current;
  if (!cur || (!ui.userPicked && found.length <= 6 && ui.sort === 'rec')) {
    const best = sortEntries(found, 'rec')[0];
    if (best) st.setCurrent(best.c);
  }
}

function finish(status: string) {
  if (worker) { worker.terminate(); worker = null; }
  if (flushTimer) { clearTimeout(flushTimer); }
  flush();
  useUi.setState({ running: false, status });
}

export function stopSearch() {
  if (!useUi.getState().running) return;
  token++;
  const n = useUi.getState().found.length + pending.length;
  finish(`Detenido. ${n} circuito${n === 1 ? '' : 's'}.`);
}

export function startSearch() {
  if (useUi.getState().running) stopSearch();
  const st = useStore.getState();
  const sys = selectSystem(st), R = selectRadii(st), I = selectInventory(st), c = st.conditions;
  const T = typesFor(sys.id, R);
  const inv = T.map(t => I[t.id] || 0);
  const { pieces, deg } = inventoryTotals(T, I);
  const modes = MODES.filter(m => st.modes[m.id] && modeAvailable(m, T, I)).map(m => m.id);

  const my = ++token;
  pending = [];
  useUi.setState(s => ({
    found: [], progress: null, status: '', searched: true, invAtRun: { ...I }, userPicked: false,
    sort: s.sort === 'saved' ? 'rec' : s.sort, running: false,
  }));
  st.setCurrent(null);
  if (!modes.length) { useUi.setState({ status: 'Marca al menos un tipo de circuito.' }); return; }
  if (deg < 360 || pieces < 4) { useUi.setState({ status: '' }); return; }

  const req: SearchRequest = {
    systemId: sys.id, R: R.slice(), inv,
    o: { minN: Math.min(c.minPieces, pieces), maxN: pieces, tol: c.tol, allowRight: c.allowRight, maxW: c.tableW * 10, maxH: c.tableH * 10, ramp: sys.ramp },
    modes, seed: (Date.now() & 0xffffff) + 1, ms: SEARCH_MS,
  };
  useUi.setState({ running: true, progress: { n: 0, t: 0 } });
  lastProg = 0;
  const t0 = Date.now();

  const onEvent = (e: SearchEvent) => {
    if (my !== token) return;
    if (e.type === 'found') {
      const r: Circuit = e.r;
      const data: CircuitData = { ...r, systemId: sys.id, R: req.R, key: shapeKey(T, r.seq) };
      pending.push(toEntry(data));
      if (!flushTimer) flushTimer = setTimeout(flush, FLUSH_MS);
    } else if (e.type === 'prog') {
      const now = Date.now();
      if (now - lastProg > 200) { lastProg = now; useUi.setState({ progress: { n: e.n, t: e.t } }); }
    } else {
      const n = useUi.getState().found.length + pending.length;
      finish(n ? `Listo: ${n} circuito${n === 1 ? '' : 's'} distinto${n === 1 ? '' : 's'} tras ${e.n} intentos.` : '');
    }
  };

  const fallback = () => {
    if (worker) { worker.terminate(); worker = null; }
    void runSearch(req, onEvent, { sliceMs: SLICE_MS, shouldStop: () => my !== token, now: () => Date.now() });
  };

  try {
    worker = new Worker(new URL('../worker/search.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<SearchEvent>) => onEvent(e.data);
    worker.onerror = ev => { ev.preventDefault(); if (my === token && Date.now() - t0 < SEARCH_MS) fallback(); };
    worker.postMessage(req);
  } catch {
    fallback();
  }
}

/** Estado de la búsqueda y acciones */
export function useSearch() {
  const running = useUi(s => s.running);
  const progress = useUi(s => s.progress);
  const status = useUi(s => s.status);
  return { running, progress, status, start: startSearch, stop: stopSearch };
}
