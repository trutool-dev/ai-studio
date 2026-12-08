import { useCallback, useMemo } from 'react';
import { SYSTEMS } from '../data/systems.ts';
import { PieceIcon } from '../components/PieceIcon.tsx';
import { PlanView } from '../components/PlanView.tsx';
import { useCurrent } from '../hooks/useCurrent.ts';
import { useWakeLock } from '../hooks/useWakeLock.ts';
import { label, segBox } from '../plan/geom.ts';
import { pieceSpec } from '../plan/format.ts';
import { planLabel } from '../plan/labels.ts';
import { selectInventory, useStore } from '../state/store.ts';
import { useUi } from '../state/ui.ts';

// Modo Montar: paso a paso con la pieza actual resaltada en el plano

export function BuildScreen({ visible }: { visible: boolean }) {
  const { entry } = useCurrent();
  const stepMap = useStore(s => s.buildStep);
  const follow = useStore(s => s.follow);
  const setFollow = useStore(s => s.setFollow);
  const setBuildStep = useStore(s => s.setBuildStep);
  const invNow = useStore(selectInventory);
  const activeSystem = useStore(s => s.systemId);
  const invStored = useStore(s => (entry ? s.inventory[entry.c.systemId] : undefined));
  const invAtRun = useUi(s => s.invAtRun);
  const found = useUi(s => s.found);
  const setTab = useUi(s => s.setTab);

  const g = entry ? entry.geom() : null;
  const n = g ? g.tr.length : 0;
  const step = entry ? Math.min(stepMap[entry.id] ?? 0, n) : 0;
  const done = !!entry && step >= n;
  const go = useCallback((i: number) => {
    if (!entry) return;
    useUi.getState().pickCurrent();
    setBuildStep(entry.id, Math.max(0, Math.min(n, i)));
  }, [entry, n, setBuildStep]);

  useWakeLock(visible && !!entry && !done);

  // Encuadre de la pieza actual (memo: solo cambia con el paso, no en cada render)
  const focus = useMemo(() => (g && follow && step < n ? segBox(g.tr[step]) : null), [g, follow, step, n]);

  if (!entry || !g) {
    return (
      <div className="build build-empty">
        <div className="empty-card">
          <p><b>Elige un circuito para montarlo.</b></p>
          <p className="small">La app te dirá qué pieza va en cada paso y la marcará en el plano.</p>
          <button type="button" className="btn-secondary" onClick={() => setTab('circuits')}>Ver circuitos</button>
        </div>
      </div>
    );
  }

  const sys = SYSTEMS.find(s => s.id === entry.c.systemId) ?? SYSTEMS[0];
  const notes = new Map(sys.pieces.map(p => [p.id, p.note]));
  const seg = done ? null : g.tr[step];
  const xFirst = g.tr.findIndex(s => s.t.k === 'X');

  // Tabla usa / tienes / sobran (port de select() de la referencia)
  const fromRun = invAtRun && found.some(e => e.id === entry.id) ? invAtRun : null;
  const have = fromRun ?? (entry.c.systemId === activeSystem ? invNow : invStored ?? {});
  const use: Record<number, number> = {};
  entry.c.seq.forEach(([i]) => { use[i] = (use[i] || 0) + 1; });
  const xi = entry.T.findIndex(t => t.k === 'X'); if (use[xi]) use[xi] = 1;
  const pi = entry.T.findIndex(t => t.k === 'P'); if (pi >= 0 && entry.c.supports) use[pi] = entry.c.supports;
  const rows = entry.T.map((t, i) => ({ t, use: use[i] || 0, have: have[t.id] || 0 })).filter(r => r.use || r.have);

  const tags: string[] = [];
  if (seg?.sup) tags.push('Elevada · soporte en esta unión');
  else if (seg?.up) tags.push('Elevada');
  if (seg?.t.k === 'X') tags.push(step === xFirst ? '1.ª pasada por el cruce' : '2.ª pasada por el cruce');
  const note = seg ? notes.get(seg.t.id) : undefined;
  const pct = Math.round((step / n) * 100);

  const followSwitch = (
    <button type="button" role="switch" aria-checked={follow} className="switch" onClick={() => setFollow(!follow)}>
      <span className="switch-track" aria-hidden="true"><span className="switch-thumb" /></span>
      Seguir pieza
    </button>
  );

  return (
    <div className="build">
      <div className="build-progress" role="progressbar" aria-label="Progreso del montaje" aria-valuemin={0} aria-valuemax={n} aria-valuenow={step} aria-valuetext={`${step} de ${n} piezas colocadas`}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <div className="build-main">
        <PlanView
          g={g}
          label={`${planLabel(entry)}. ${done ? 'Montaje terminado' : `Pieza actual: ${step + 1}`}`}
          step={done ? undefined : step}
          focus={focus}
          onPieceTap={go}
          overlay={followSwitch}
          className="plan-build"
        />
        <div className="build-side">
          <div className="step-card" aria-live="polite">
            {seg ? (
              <>
                <PieceIcon t={seg.t} look={sys.look} />
                <div className="step-text">
                  <p className="step-n">Pieza {step + 1} de {n}</p>
                  <p className="step-name">{seg.t.name}{seg.t.k === 'C' ? (seg.d > 0 ? ' · izq.' : ' · der.') : ''}</p>
                  <p className="small">{seg.t.code ? `${seg.t.code} · ` : ''}{pieceSpec(seg.t)}</p>
                </div>
              </>
            ) : (
              <div className="step-text">
                <p className="step-n">Circuito montado</p>
                <p className="small">Has colocado las {n} piezas. Comprueba que todas las uniones encajan antes de correr.</p>
              </div>
            )}
          </div>
          {(tags.length > 0 || note) && (
            <div className="step-tags">
              {tags.map(t => <span key={t} className="tag-warn">{t}</span>)}
              {note && <span className="note">{note}</span>}
            </div>
          )}
          <details className="adv build-list">
            <summary>Lista completa y piezas que usa</summary>
            <p className="small">Empieza por la recta de salida (la bandera a cuadros) y avanza en el sentido de la marcha. «Izq.» y «Der.» se refieren al sentido de la marcha.</p>
            <ol className="steps">
              {g.tr.map((s, k) => (
                <li key={k}>
                  <button type="button" aria-current={k === step ? 'step' : undefined} onClick={() => go(k)}>
                    <span className="n">{k + 1}</span>
                    <span>{label(s.t, s.d, s, k, g.tr)}{s.sup ? ' · soporte en el inicio' : ''}</span>
                  </button>
                </li>
              ))}
            </ol>
            <table className="use">
              <thead><tr><th scope="col">Pieza</th><th scope="col" className="r">Usa</th><th scope="col" className="r">Tienes</th><th scope="col" className="r">Sobran</th></tr></thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.t.id}><td>{r.t.name}</td><td className="r">{r.use}</td><td className="r">{r.have}</td><td className="r">{r.have - r.use}</td></tr>
                ))}
              </tbody>
            </table>
            {entry.c.mode === 'bridge' && (
              <p className="small">Puente: cada lado necesita una rampa de algo más de 1 m y un soporte bajo cada unión elevada; ve subiendo la altura de los soportes de forma gradual hasta el punto de cruce.</p>
            )}
            <p className="small">Medidas de referencia aproximadas. Si tus piezas no encajan como en el plano, mide los radios y ajústalos en «Ajustar medidas».</p>
          </details>
          <div className="build-nav">
            <button type="button" className="btn-secondary" onClick={() => go(step - 1)} disabled={step === 0}>‹ Anterior</button>
            {done ? (
              <button type="button" className="btn-primary" onClick={() => go(0)}>Empezar de nuevo</button>
            ) : (
              <button type="button" className="btn-primary" onClick={() => go(step + 1)}>{step === n - 1 ? 'Terminar' : 'Siguiente ›'}</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
