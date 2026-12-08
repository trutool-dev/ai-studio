// TE-6 — Store Zustand persistido (FE-5): clave scalextric:v1, acciones, saneado de JSON corrupto.
// localStorage se simula con un Map (entorno node). Cada test recarga el módulo para simular una recarga de la app.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PRESETS } from '@data';

class MemStorage {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
  removeItem(k: string) { this.m.delete(k); }
  clear() { this.m.clear(); }
}
let ls: MemStorage;
const load = async () => { vi.resetModules(); return import('@frontend/state/store.ts'); };
const saved = (over: object = {}) => ({ mode: 'loop', start: { x: 0, y: 0, h: 0 }, seq: [[0, 0]], len: 1000, w: 500, h: 400,
  zones: [], supports: 0, systemId: 'sport', R: [136, 292, 448, 604], key: 'S:350', ...over });

beforeEach(() => { ls = new MemStorage(); vi.stubGlobal('localStorage', ls); });

describe('store', () => {
  it('estado por defecto sin nada guardado', async () => {
    const { useStore, defaultState, selectInventory, selectRadii, selectSystem } = await load();
    const s = useStore.getState();
    expect(s).toMatchObject(defaultState());
    expect(selectSystem(s).id).toBe('sport');
    expect(selectInventory(s)).toStrictEqual(PRESETS.ej);
    expect(selectRadii(s)).toStrictEqual([136, 292, 448, 604]);
  });

  it('persiste en scalextric:v1 y se recupera tras recargar', async () => {
    let m = await load();
    const st = m.useStore.getState();
    st.setSystem('scx'); st.setCount('s1', 12); st.setRadius(1, 310); st.setCondition('tableW', 300);
    st.toggleMode('bridge'); st.toggleSaved(saved({ systemId: 'scx' }) as never); st.setBuildStep('scx:S:350', 7.9);
    const raw = JSON.parse(ls.getItem(m.STORE_KEY)!);
    expect(m.STORE_KEY).toBe('scalextric:v1');
    expect(raw.version).toBe(1);
    m = await load();
    const s = m.useStore.getState();
    expect(s.systemId).toBe('scx');
    expect(s.inventory.scx).toStrictEqual({ ...PRESETS.ej, s1: 12 });
    expect(s.radii.scx).toStrictEqual([146, 310, 458, 614]);
    expect(s.conditions.tableW).toBe(300);
    expect(s.modes.bridge).toBe(false);
    expect(s.saved).toHaveLength(1);
    expect(s.buildStep['scx:S:350']).toBe(7);
  });

  it('acciones: preset, límites 0..99, resetRadii, sistema desconocido, quitar guardado', async () => {
    const { useStore } = await load();
    const st = useStore.getState;
    st().applyPreset('set'); expect(st().inventory.sport).toStrictEqual(PRESETS.set);
    st().setCount('s1', 500); expect(st().inventory.sport.s1).toBe(99);
    st().setCount('s1', -3); expect(st().inventory.sport.s1).toBe(0);
    st().setRadius(0, 10); expect(st().radii.sport[0]).toBe(50);
    st().setRadius(0, NaN); expect(st().radii.sport[0]).toBe(50);
    st().resetRadii(); expect(st().radii.sport).toBeUndefined();
    st().setSystem('nope'); expect(st().systemId).toBe('sport');
    const c = saved() as never;
    st().toggleSaved(c); st().toggleSaved(c); expect(st().saved).toHaveLength(0);
    st().setCurrent(c); expect(st().current).toBe(c);
    st().setFollow(false); expect(st().follow).toBe(false);
  });

  it('JSON corrupto en localStorage → estado por defecto, sin lanzar', async () => {
    ls.setItem('scalextric:v1', '{no es json');
    const { useStore, defaultState } = await load();
    expect(useStore.getState()).toMatchObject(defaultState());
  });

  it('localStorage que lanza (modo privado) → la app funciona igual', async () => {
    vi.stubGlobal('localStorage', { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } });
    const { useStore } = await load();
    expect(() => useStore.getState().setCount('s1', 3)).not.toThrow();
    expect(useStore.getState().inventory.sport.s1).toBe(3);
  });

  it('sanitize descarta campos inválidos y conserva los válidos', async () => {
    const { sanitize, defaultState } = await load();
    expect(sanitize(null)).toStrictEqual(defaultState());
    expect(sanitize([1, 2])).toStrictEqual(defaultState());
    const s = sanitize({
      systemId: 'marte', inventory: { sport: { s1: 3.6, r2: 'x', r1: 1e9 }, bad: 5 }, radii: { sport: [1, 2, 3, 4], scx: [100, 200, 300, 400], exin: [1] },
      conditions: { tableW: 'ancho', tableH: 99999, minPieces: 1, tol: 3, allowRight: 'si' }, modes: { loop: false, eight: 'no' },
      saved: [saved(), saved({ systemId: 'marte' }), 'x', saved({ mode: 'zigzag' })], buildStep: { a: 3.7, b: -1, c: 'x' },
      current: saved({ seq: 'no' }), follow: false,
    });
    expect(s.systemId).toBe('sport');
    expect(s.inventory).toStrictEqual({ sport: { s1: 4, r1: 99 } });
    expect(s.radii).toStrictEqual({ scx: [100, 200, 300, 400] });
    expect(s.conditions).toStrictEqual({ tableW: 360, tableH: 2000, minPieces: 4, tol: 3, allowRight: true });
    expect(s.modes).toStrictEqual({ loop: false, eight: true, bridge: true });
    expect(s.saved).toHaveLength(1);
    expect(s.buildStep).toStrictEqual({ a: 3 });
    expect(s.current).toBeNull();
    expect(s.follow).toBe(false);
  });

  it('circuitId = sistema + forma', async () => {
    const { circuitId } = await load();
    expect(circuitId({ systemId: 'sport', key: 'L292:8' })).toBe('sport:L292:8');
  });
});
