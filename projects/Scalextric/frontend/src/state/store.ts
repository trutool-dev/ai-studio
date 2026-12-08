import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { PRESETS, SYSTEMS, type Inventory, type PresetId } from '../data/index.ts';
import type { Circuit, Mode } from '../engine/types.ts';

// Store persistido (ADR-008): clave scalextric:v1 en localStorage

/** Circuito guardado completo: se dibuja sin volver a buscar (criterio 9) */
export interface SavedCircuit extends Circuit {
  systemId: string;
  /** Radios usados al generarlo */
  R: number[];
  /** shapeKey del circuito */
  key: string;
  savedAt: number;
}

/** Circuito con su sistema y radios (guardado o no) */
export type CircuitData = Omit<SavedCircuit, 'savedAt'> & { savedAt?: number };

export interface Conditions {
  /** cm */
  tableW: number;
  /** cm */
  tableH: number;
  minPieces: number;
  /** mm */
  tol: number;
  allowRight: boolean;
}

export interface PersistedState {
  systemId: string;
  inventory: Record<string, Inventory>;
  radii: Record<string, number[]>;
  conditions: Conditions;
  modes: Record<Mode, boolean>;
  saved: SavedCircuit[];
  buildStep: Record<string, number>;
  /** Último circuito abierto (para retomar el montaje tras recargar) */
  current: CircuitData | null;
  /** Montar: centrar el plano en la pieza actual */
  follow: boolean;
}

export interface Actions {
  setSystem: (id: string) => void;
  setCount: (pieceId: string, n: number) => void;
  applyPreset: (p: PresetId) => void;
  setRadius: (i: number, mm: number) => void;
  resetRadii: () => void;
  setCondition: <K extends keyof Conditions>(k: K, v: Conditions[K]) => void;
  toggleMode: (m: Mode) => void;
  toggleSaved: (c: CircuitData) => void;
  setBuildStep: (circuitId: string, step: number) => void;
  setCurrent: (c: CircuitData | null) => void;
  setFollow: (v: boolean) => void;
}

export type AppState = PersistedState & Actions;

export const STORE_KEY = 'scalextric:v1';
export const STORE_VERSION = 1;

export const DEFAULT_CONDITIONS: Conditions = { tableW: 360, tableH: 240, minPieces: 10, tol: 5, allowRight: true };

export const defaultState = (): PersistedState => ({
  systemId: 'sport',
  inventory: {},
  radii: {},
  conditions: { ...DEFAULT_CONDITIONS },
  modes: { loop: true, eight: true, bridge: true },
  saved: [],
  buildStep: {},
  current: null,
  follow: true,
});

/** Identificador estable de un circuito: sistema + forma */
export const circuitId = (c: { systemId: string; key: string }) => `${c.systemId}:${c.key}`;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, d: number, lo: number, hi: number) =>
  typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : d;

/** ¿Tiene forma de circuito guardado? (los datos de localStorage pueden estar corruptos) */
function isSaved(v: unknown): v is SavedCircuit {
  if (!isObj(v)) return false;
  return typeof v.systemId === 'string' && SYSTEMS.some(s => s.id === v.systemId) && typeof v.key === 'string'
    && Array.isArray(v.seq) && Array.isArray(v.R) && isObj(v.start) && typeof v.len === 'number'
    && (v.mode === 'loop' || v.mode === 'eight' || v.mode === 'bridge') && Array.isArray(v.zones);
}

/** Sanea el estado leído de localStorage: cualquier campo inválido vuelve a su valor por defecto */
export function sanitize(raw: unknown): PersistedState {
  const d = defaultState();
  if (!isObj(raw)) return d;
  const out = d;
  if (typeof raw.systemId === 'string' && SYSTEMS.some(s => s.id === raw.systemId)) out.systemId = raw.systemId;
  if (isObj(raw.inventory)) {
    for (const [sid, inv] of Object.entries(raw.inventory)) {
      if (!isObj(inv)) continue;
      const clean: Inventory = {};
      for (const [pid, n] of Object.entries(inv)) if (typeof n === 'number' && Number.isFinite(n)) clean[pid] = clamp(Math.round(n), 0, 99);
      out.inventory[sid] = clean;
    }
  }
  if (isObj(raw.radii)) {
    for (const [sid, r] of Object.entries(raw.radii)) {
      if (Array.isArray(r) && r.length === 4 && r.every(x => typeof x === 'number' && x >= 50 && x <= 2000)) out.radii[sid] = r as number[];
    }
  }
  if (isObj(raw.conditions)) {
    const c = raw.conditions;
    out.conditions = {
      tableW: num(c.tableW, d.conditions.tableW, 80, 2000),
      tableH: num(c.tableH, d.conditions.tableH, 80, 2000),
      minPieces: num(c.minPieces, d.conditions.minPieces, 4, 200),
      tol: num(c.tol, d.conditions.tol, 1, 20),
      allowRight: typeof c.allowRight === 'boolean' ? c.allowRight : d.conditions.allowRight,
    };
  }
  if (isObj(raw.modes)) for (const m of ['loop', 'eight', 'bridge'] as Mode[]) if (typeof raw.modes[m] === 'boolean') out.modes[m] = raw.modes[m] as boolean;
  if (Array.isArray(raw.saved)) out.saved = raw.saved.filter(isSaved);
  if (isObj(raw.buildStep)) for (const [k, v] of Object.entries(raw.buildStep)) if (typeof v === 'number' && v >= 0) out.buildStep[k] = Math.floor(v);
  if (isSaved(raw.current)) out.current = raw.current;
  if (typeof raw.follow === 'boolean') out.follow = raw.follow;
  return out;
}

// localStorage que nunca lanza (modo privado, cuota llena, JSON corrupto)
const safeStorage: StateStorage = {
  getItem: name => {
    try {
      const v = localStorage.getItem(name);
      if (v === null) return null;
      JSON.parse(v);
      return v;
    } catch {
      return null;
    }
  },
  setItem: (name, value) => { try { localStorage.setItem(name, value); } catch { /* sin espacio: se ignora */ } },
  removeItem: name => { try { localStorage.removeItem(name); } catch { /* se ignora */ } },
};

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...defaultState(),
      setSystem: id => { if (SYSTEMS.some(s => s.id === id)) set({ systemId: id }); },
      setCount: (pieceId, n) => {
        const { systemId, inventory } = get();
        const inv = { ...(inventory[systemId] ?? PRESETS.ej), [pieceId]: clamp(Math.round(n) || 0, 0, 99) };
        set({ inventory: { ...inventory, [systemId]: inv } });
      },
      applyPreset: p => {
        const { systemId, inventory } = get();
        set({ inventory: { ...inventory, [systemId]: { ...PRESETS[p] } } });
      },
      setRadius: (i, mm) => {
        const { systemId, radii } = get();
        const r = (radii[systemId] ?? SYSTEMS.find(s => s.id === systemId)!.R).slice();
        if (!Number.isFinite(mm)) return;
        r[i] = clamp(Math.round(mm), 50, 2000);
        set({ radii: { ...radii, [systemId]: r } });
      },
      resetRadii: () => {
        const { systemId, radii } = get();
        const next = { ...radii };
        delete next[systemId];
        set({ radii: next });
      },
      setCondition: (k, v) => set({ conditions: { ...get().conditions, [k]: v } }),
      toggleMode: m => set({ modes: { ...get().modes, [m]: !get().modes[m] } }),
      toggleSaved: c => {
        const id = circuitId(c);
        const saved = get().saved;
        set({ saved: saved.some(s => circuitId(s) === id) ? saved.filter(s => circuitId(s) !== id) : [{ ...c, savedAt: Date.now() }, ...saved] });
      },
      setBuildStep: (id, step) => set({ buildStep: { ...get().buildStep, [id]: Math.max(0, Math.floor(step)) } }),
      setCurrent: c => set({ current: c }),
      setFollow: v => set({ follow: v }),
    }),
    {
      name: STORE_KEY,
      version: STORE_VERSION,
      storage: createJSONStorage(() => safeStorage),
      partialize: s => ({
        systemId: s.systemId, inventory: s.inventory, radii: s.radii, conditions: s.conditions, modes: s.modes,
        saved: s.saved, buildStep: s.buildStep, current: s.current, follow: s.follow,
      }),
      // Sin migraciones todavía: cualquier versión desconocida se sanea
      migrate: persisted => sanitize(persisted),
      merge: (persisted, current) => ({ ...current, ...sanitize(persisted) }),
    },
  ),
);

// Selectores derivados
export const selectSystem = (s: PersistedState) => SYSTEMS.find(x => x.id === s.systemId) ?? SYSTEMS[0];
export const selectInventory = (s: PersistedState): Inventory => s.inventory[s.systemId] ?? PRESETS.ej;
export const selectRadii = (s: PersistedState): number[] => s.radii[s.systemId] ?? selectSystem(s).R;
