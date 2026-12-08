// API pública del motor (port 1:1 de reference/engine.js)
export type { Mode, Dir, TrackType, Pose, GenOptions, Circuit, TraceSeg, SamplePoint, BridgeResult, CrossEvent, Box, WalkConfig, WalkResult } from './types.ts';
export { U, TW, CLR } from './constants.ts';
export { rng } from './rng.ts';
export { place, angDiff } from './geometry.ts';
export { buildTypes } from './buildTypes.ts';
export { walk } from './walk.ts';
export { bridgeCheck } from './bridgeCheck.ts';
export { shapeKey } from './shapeKey.ts';
export { attempt } from './attempt.ts';
export { trace } from './trace.ts';

import { attempt } from './attempt.ts';
/** Alias semántico de attempt (misma firma: types, inventory, options, seed, budget, mode) */
export const generate = attempt;
export { metrics, type Metrics } from './metrics.ts';
export { runSearch, SEARCH_MS, SEARCH_MAX_RESULTS, SEARCH_BUDGET, type SearchRequest, type SearchEvent, type SearchOptions } from './search.ts';
