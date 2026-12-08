import { create } from 'zustand';
import type { Inventory } from '../data/types.ts';
import type { Entry, SortId } from './entries.ts';

// Estado de la sesión (no persistido): pestaña, resultados de la búsqueda, orden, avisos

export type Tab = 'pieces' | 'circuits' | 'build';

export interface SearchProgress {
  /** Intentos */
  n: number;
  /** ms transcurridos */
  t: number;
}

export interface UiState {
  tab: Tab;
  found: Entry[];
  running: boolean;
  progress: SearchProgress | null;
  /** Mensaje final de la búsqueda («Listo: …», «Detenido…») */
  status: string;
  /** Ya se ha buscado al menos una vez en esta sesión */
  searched: boolean;
  /** Inventario en el momento de buscar (tabla usa / tienes / sobran) */
  invAtRun: Inventory | null;
  sort: SortId;
  toast: { id: number; text: string } | null;
  /** Selector de sistema desplegado (todos los sistemas visibles) */
  systemsOpen: boolean;
  /** Pendiente de llevar el selector de sistema a la vista (lo pide la barra superior) */
  focusSystems: boolean;
  /** El usuario ya actuó sobre un circuito en esta búsqueda (abrir tarjeta, ★, compartir, abrir Montar,
   *  cambiar de paso): desde entonces los resultados nuevos solo llegan a la galería y no cambian el abierto */
  userPicked: boolean;
  /** Marca userPicked (lo llaman las acciones del usuario sobre el circuito) */
  pickCurrent: () => void;
  setTab: (t: Tab) => void;
  setSort: (s: SortId) => void;
  showToast: (text: string) => void;
  hideToast: () => void;
  requestSystems: () => void;
  setSystemsOpen: (v: boolean) => void;
  systemsFocused: () => void;
}

let toastSeq = 0;

export const useUi = create<UiState>()(set => ({
  tab: 'pieces',
  found: [],
  running: false,
  progress: null,
  status: '',
  searched: false,
  invAtRun: null,
  sort: 'rec',
  toast: null,
  systemsOpen: false,
  focusSystems: false,
  userPicked: false,
  pickCurrent: () => set({ userPicked: true }),
  // Abrir Montar cuenta como acción sobre el circuito: Montar nunca cambia de circuito por sí solo
  setTab: tab => set(tab === 'build' ? { tab, userPicked: true } : { tab }),
  setSort: sort => set({ sort }),
  showToast: text => set({ toast: { id: ++toastSeq, text } }),
  hideToast: () => set({ toast: null }),
  requestSystems: () => set({ tab: 'pieces', systemsOpen: true, focusSystems: true }),
  setSystemsOpen: systemsOpen => set({ systemsOpen }),
  systemsFocused: () => set({ focusSystems: false }),
}));
