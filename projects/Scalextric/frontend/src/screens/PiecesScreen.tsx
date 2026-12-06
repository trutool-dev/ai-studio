import { useEffect, useMemo, useRef } from 'react';
import { motion } from '@design/tokens.ts';
import { SYSTEMS } from '../data/systems.ts';
import type { PresetId } from '../data/presets.ts';
import type { TrackType } from '../engine/types.ts';
import { Counter } from '../components/Counter.tsx';
import { IconChevron } from '../components/Icons.tsx';
import { NumberField } from '../components/NumberField.tsx';
import { PieceIcon } from '../components/PieceIcon.tsx';
import { startSearch, stopSearch } from '../hooks/useSearch.ts';
import { typesFor } from '../state/entries.ts';
import { MODES, inventoryTotals, modeAvailable } from '../state/modes.ts';
import { selectInventory, selectRadii, selectSystem, useStore } from '../state/store.ts';
import { useUi } from '../state/ui.ts';
import { fmt, pieceSpec } from '../plan/format.ts';

// Pantalla Piezas: sistema de vía, inventario, tipos a buscar, condiciones y «Generar circuitos»

const PRESET_CHIPS: { id: PresetId; name: string }[] = [
  { id: 'ej', name: 'Inventario de ejemplo' },
  { id: 'set', name: 'Set básico (óvalo)' },
  { id: 'zero', name: 'Poner a cero' },
];

const GROUP: Record<TrackType['k'], string> = { S: 'Rectas', C: 'Curvas', X: 'Cruces y puentes', P: 'Cruces y puentes' };

export function PiecesScreen() {
  const sys = useStore(selectSystem);
  const inv = useStore(selectInventory);
  const R = useStore(selectRadii);
  const conditions = useStore(s => s.conditions);
  const modesOn = useStore(s => s.modes);
  const { setSystem, setCount, applyPreset, setRadius, resetRadii, setCondition, toggleMode } = useStore.getState();
  const running = useUi(s => s.running);
  const setTab = useUi(s => s.setTab);
  const showOthers = useUi(s => s.systemsOpen);
  const setShowOthers = useUi(s => s.setSystemsOpen);
  const focusSystems = useUi(s => s.focusSystems);
  const systemsFocused = useUi(s => s.systemsFocused);
  const sysRef = useRef<HTMLElement>(null);

  const T = typesFor(sys.id, R);
  const notes = useMemo(() => new Map(sys.pieces.map(p => [p.id, p.note])), [sys]);
  const { pieces, deg } = inventoryTotals(T, inv);

  // La barra superior pide llevar el selector de sistema a la vista
  useEffect(() => {
    if (!focusSystems) return;
    sysRef.current?.scrollIntoView({ block: 'start', behavior: matchMedia(motion.reducedQuery).matches ? 'auto' : 'smooth' });
    sysRef.current?.querySelector<HTMLInputElement>('input:checked')?.focus({ preventScroll: true });
    systemsFocused();
  }, [focusSystems, systemsFocused]);

  const groups: { name: string; items: TrackType[] }[] = [];
  for (const t of T) {
    const g = GROUP[t.k];
    if (!groups.length || groups[groups.length - 1].name !== g) groups.push({ name: g, items: [] });
    groups[groups.length - 1].items.push(t);
  }
  const others = SYSTEMS.filter(s => s.id !== sys.id);
  const curveNames = sys.pieces.filter(p => p.k === 'C');
  const radiusLabel = (i: number) => {
    const p = curveNames.find(q => q.ri === i);
    return p ? p.name.replace(/ \d.*$/, '').replace(/ \(.*\)/, '') : `Radio ${i + 1}`;
  };

  const go = () => {
    if (running) { stopSearch(); return; }
    startSearch();
    setTab('circuits');
  };

  const sysOption = (s: typeof sys) => (
    <label key={s.id} className="sys-opt">
      <input type="radio" name="system" value={s.id} checked={s.id === sys.id} onChange={() => { setSystem(s.id); setShowOthers(false); }} />
      <span>
        <b>{s.name}</b>
        <span className="small">{s.era}</span>
        {s.id === sys.id && <span className="how">{s.how}</span>}
      </span>
    </label>
  );

  return (
    <div className="pieces">
      <div className="pieces-body">
        <section ref={sysRef} aria-labelledby="h-sys" className="sec">
          <h2 id="h-sys">Tu sistema de vía</h2>
          <div className="sys-list" role="radiogroup" aria-labelledby="h-sys">
            {sysOption(sys)}
            {showOthers && others.map(sysOption)}
          </div>
          <button type="button" className="link-btn" aria-expanded={showOthers} onClick={() => setShowOthers(!showOthers)}>
            {showOthers ? 'Ocultar otros sistemas' : `Otros ${others.length} sistemas`} <IconChevron dir={showOthers ? 'up' : 'down'} />
          </button>
        </section>

        <section aria-labelledby="h-inv" className="sec">
          <h2 id="h-inv">Tus piezas</h2>
          <p className="small">Los dibujos están a escala entre sí y muestran la pieza vista desde arriba con su enganche.</p>
          <div className="chips" role="group" aria-label="Rellenar inventario">
            {PRESET_CHIPS.map(p => (
              <button key={p.id} type="button" className="chip" onClick={() => applyPreset(p.id)}>{p.name}</button>
            ))}
          </div>
          {groups.map(g => (
            <div key={g.name} role="group" aria-label={g.name}>
              <h3 className="grp">{g.name}</h3>
              {g.items.map(t => {
                const note = notes.get(t.id);
                return (
                  <div key={t.id} className="inv-row">
                    <PieceIcon t={t} look={sys.look} />
                    <div className="inv-text">
                      <b>{t.name}</b>
                      <span className="small">{t.code ? `${t.code} · ` : ''}{pieceSpec(t)}</span>
                      {note && <span className="note">{note}</span>}
                    </div>
                    <Counter value={inv[t.id] || 0} name={t.name} onChange={v => setCount(t.id, v)} />
                  </div>
                );
              })}
            </div>
          ))}
        </section>

        <section aria-labelledby="h-modes" className="sec">
          <h2 id="h-modes">Qué circuitos buscar</h2>
          {MODES.map(m => {
            const can = modeAvailable(m, T, inv);
            return (
              <label key={m.id} className={`mode ${can ? '' : 'off'}`}>
                <input type="checkbox" checked={can && modesOn[m.id]} disabled={!can} onChange={() => toggleMode(m.id)} />
                <span>
                  <b>{m.name}</b>
                  <span className="small">{can ? m.desc : m.why}</span>
                </span>
              </label>
            );
          })}
        </section>

        <section aria-labelledby="h-cond" className="sec">
          <h2 id="h-cond">Condiciones</h2>
          <NumberField label="Ancho de la mesa (cm)" value={conditions.tableW} min={80} max={2000} step={10} onChange={v => setCondition('tableW', v)} />
          <NumberField label="Fondo de la mesa (cm)" value={conditions.tableH} min={80} max={2000} step={10} onChange={v => setCondition('tableH', v)} />
          <NumberField label="Mínimo de piezas por circuito" value={conditions.minPieces} min={4} max={200} onChange={v => setCondition('minPieces', v)} />
          <NumberField label="Holgura de encaje (mm)" value={conditions.tol} min={1} max={20} onChange={v => setCondition('tol', v)} />
          <label className="check">
            <input type="checkbox" checked={conditions.allowRight} onChange={e => setCondition('allowRight', e.target.checked)} />
            <span>Permitir contracurvas (curvas a la derecha, eses y chicanes)</span>
          </label>
          <details className="adv">
            <summary>Ajustar medidas de este sistema</summary>
            <p className="small">Radio al centro de la vía, en mm. Si mides tus curvas (del centro del círculo a la línea central entre los dos carriles) y no coinciden, corrígelas aquí.</p>
            {R.map((v, i) => (
              <NumberField key={`${sys.id}-${i}`} label={radiusLabel(i)} value={v} min={50} max={2000} onChange={x => setRadius(i, x)} />
            ))}
            <button type="button" className="btn-secondary" onClick={resetRadii}>Volver a las medidas de referencia</button>
          </details>
        </section>
      </div>

      <div className="gen-foot">
        <p className="small" aria-live="polite">
          {pieces} rectas y curvas · {fmt(deg)}° de curva{deg < 360 ? ' (hacen falta al menos 360° para cerrar una vuelta)' : ''}
        </p>
        <button type="button" className={running ? 'btn-inverse btn-wide' : 'btn-primary btn-wide'} onClick={go}>
          {running ? 'Detener búsqueda' : 'Generar circuitos'}
        </button>
      </div>
    </div>
  );
}
