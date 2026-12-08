import { useMemo, type ReactNode } from 'react';
import { SYSTEMS } from '../data/systems.ts';
import { CircuitThumb } from '../components/CircuitThumb.tsx';
import { IconStar } from '../components/Icons.tsx';
import { PlanView } from '../components/PlanView.tsx';
import { useCurrent } from '../hooks/useCurrent.ts';
import { SEARCH_MS } from '../engine/search.ts';
import { startSearch, stopSearch, useSearch } from '../hooks/useSearch.ts';
import { SORTS, sortEntries, toEntry } from '../state/entries.ts';
import { circuitId, useStore, type CircuitData } from '../state/store.ts';
import { motion } from '@design/tokens.ts';
import { useUi } from '../state/ui.ts';
import { MODE_NAME, cm, meters, pieceCount, plural } from '../plan/format.ts';
import { planLabel, subtitle } from '../plan/labels.ts';

// Pantalla Circuitos: plano grande, datos, progreso de la búsqueda y galería con orden

const MAX_CARDS = 90;

export function CircuitsScreen() {
  const { entry } = useCurrent();
  const found = useUi(s => s.found);
  const sort = useUi(s => s.sort);
  const setSort = useUi(s => s.setSort);
  const searched = useUi(s => s.searched);
  const setTab = useUi(s => s.setTab);
  const savedList = useStore(s => s.saved);
  const activeSystem = useStore(s => s.systemId);
  const setCurrent = useStore(s => s.setCurrent);
  const { running, progress, status } = useSearch();

  const savedIds = useMemo(() => new Set(savedList.map(circuitId)), [savedList]);
  const savedEntries = useMemo(() => savedList.map(toEntry), [savedList]);
  const list = useMemo(
    () => (sort === 'saved' ? sortEntries(savedEntries, 'saved') : sortEntries(found, sort)).slice(0, MAX_CARDS),
    [sort, savedEntries, found],
  );
  const g = entry ? entry.geom() : null;

  // Abrir un circuito de la galería: en móvil se vuelve arriba para ver el plano
  const open = (c: CircuitData) => {
    useUi.getState().pickCurrent();
    setCurrent(c);
    const scroller = document.querySelector('.main-narrow');
    if (scroller) scroller.scrollTo({ top: 0, behavior: matchMedia(motion.reducedQuery).matches ? 'auto' : 'smooth' });
  };

  const stats: [string, string][] = entry ? [
    ['Longitud por vuelta', `${meters(entry.c.len)} m`],
    ['Ocupa', `${cm(entry.c.w)} × ${cm(entry.c.h)} cm`],
    ['Recta más larga', `${meters(entry.m.maxS)} m`],
    entry.c.mode === 'bridge' ? ['Soportes necesarios', String(entry.c.supports)] : ['Tramos de curva', String(entry.m.runs)],
  ] : [];

  // Estado vacío del plano
  let empty: ReactNode;
  if (running) empty = <p>Buscando circuitos…</p>;
  else if (searched && status) empty = <p>{status}</p>;
  else if (searched) {
    empty = (
      <div>
        <p><b>No he encontrado ningún trazado cerrado.</b></p>
        <p>Prueba a añadir curvas (necesitas 360° en total), ampliar la mesa, bajar el mínimo de piezas o subir un poco la holgura.</p>
        <button type="button" className="btn-secondary" onClick={() => setTab('pieces')}>Ajustar piezas</button>
      </div>
    );
  } else {
    empty = (
      <div>
        <p><b>Todavía no hay circuitos.</b></p>
        <p>Indica tus piezas y pulsa «Generar circuitos».</p>
        <div className="empty-actions">
          <button type="button" className="btn-primary" onClick={() => startSearch()}>Generar circuitos</button>
          {savedList.length > 0 && <button type="button" className="btn-secondary" onClick={() => setSort('saved')}>Ver guardados</button>}
        </div>
      </div>
    );
  }

  const otherSystem = entry && entry.c.systemId !== activeSystem ? SYSTEMS.find(s => s.id === entry.c.systemId)?.name : null;
  const galTitle = sort === 'saved'
    ? (savedList.length ? plural(savedList.length, 'circuito guardado', 'circuitos guardados') : 'Guardados')
    : found.length ? `${found.length} circuito${found.length > 1 ? 's' : ''} encontrado${found.length > 1 ? 's' : ''}` : 'Circuitos encontrados';

  return (
    <div className="circuits">
      <PlanView g={g} label={entry ? planLabel(entry) : 'Sin circuito'} empty={empty} className="plan-circuits" />

      {entry && (
        <div className="plan-head">
          <h2>{MODE_NAME[entry.c.mode]}: {meters(entry.c.len)} m</h2>
          <p className="small">{subtitle(entry)}{otherSystem ? ` · ${otherSystem}` : ''}</p>
        </div>
      )}
      {entry && (
        <dl className="stats">
          {stats.map(([k, v]) => (
            <div key={k} className="stat"><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      )}

      <div className="progress-line" aria-live="polite" hidden={!running && !status}>
        <span>
          {running
            ? `${Math.round((progress?.t ?? 0) / 1000)} s de ${SEARCH_MS / 1000} · ${plural(found.length, 'circuito', 'circuitos')}${progress?.n ? ` · ${progress.n} intentos` : ''}`
            : status}
        </span>
        {running ? (
          <button type="button" className="btn-inverse btn-small" onClick={stopSearch}>Detener</button>
        ) : found.length > 0 && (
          <button type="button" className="btn-secondary btn-small" onClick={() => startSearch()}>Buscar más</button>
        )}
      </div>

      <section aria-labelledby="h-gal" className="gallery-sec" hidden={!found.length && !savedList.length && sort !== 'saved'}>
        <h2 id="h-gal" className="gal-title">{galTitle}</h2>
        <div className="chips" role="group" aria-label="Ordenar circuitos">
          {SORTS.map(s => (
            <button key={s.id} type="button" className="chip" aria-pressed={sort === s.id} onClick={() => setSort(s.id)}>{s.name}</button>
          ))}
        </div>
        {sort === 'saved' && !savedList.length && <p className="small">Marca un circuito con la estrella de arriba para guardarlo. Los guardados se ven aunque no tengas conexión.</p>}
        <div className="gallery">
          {list.map(e => (
            <button key={e.id} type="button" className="card" aria-current={entry?.id === e.id} onClick={() => open(e.c)}>
              <CircuitThumb g={e.geom()} />
              <span className={`tag t-${e.c.mode}`}>{MODE_NAME[e.c.mode]}</span>
              <b>{meters(e.c.len)} m · {pieceCount(e.c)} piezas</b>
              <span className="small">{cm(e.c.w)} × {cm(e.c.h)} cm{e.c.systemId !== activeSystem ? ` · ${SYSTEMS.find(s => s.id === e.c.systemId)?.name ?? ''}` : ''}</span>
              {savedIds.has(e.id) && <span className="card-star" aria-label="Guardado"><IconStar filled /></span>}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
