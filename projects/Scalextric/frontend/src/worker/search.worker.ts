/// <reference lib="webworker" />
import { runSearch, type SearchEvent, type SearchRequest } from '../engine/search.ts';

// Worker de búsqueda: recibe un SearchRequest y emite los eventos de runSearch
// (runSearch reconstruye T con buildTypes a partir de systemId y R)
const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = (e: MessageEvent<SearchRequest>) => {
  runSearch(e.data, (ev: SearchEvent) => ctx.postMessage(ev));
};
