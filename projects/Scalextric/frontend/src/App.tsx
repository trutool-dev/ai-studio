import type { ReactNode } from 'react';
import { TabBar } from './components/TabBar.tsx';
import { Toast, UpdateToast } from './components/Toast.tsx';
import { TopBar } from './components/TopBar.tsx';
import { useMediaQuery } from './hooks/useMediaQuery.ts';
import { BuildScreen } from './screens/BuildScreen.tsx';
import { CircuitsScreen } from './screens/CircuitsScreen.tsx';
import { PiecesScreen } from './screens/PiecesScreen.tsx';
import { useUi, type Tab } from './state/ui.ts';

// Shell: barra superior, contenido y pestañas. ≥ 1000 px: Piezas fija a la izquierda y
// Circuitos/Montar a la derecha con pestañas superiores.

const WIDE = '(min-width: 1000px)';

export default function App() {
  const wide = useMediaQuery(WIDE);
  const tab = useUi(s => s.tab);
  const setTab = useUi(s => s.setTab);
  // En escritorio la parte derecha solo tiene Circuitos y Montar
  const right: Tab = wide && tab === 'pieces' ? 'circuits' : tab;

  const panel = (id: Tab, node: ReactNode, labelled: string) => (
    <div id={`panel-${id}`} role="tabpanel" aria-labelledby={labelled} className={`panel panel-${id}`}>{node}</div>
  );

  return (
    <div className={`app ${wide ? 'is-wide' : 'is-narrow'}`}>
      <TopBar />
      {wide ? (
        <div className="wide-grid">
          <aside className="side" aria-label="Tu sistema, tus piezas y condiciones">
            <PiecesScreen />
          </aside>
          <main className="main">
            <TabBar variant="top" tabs={['circuits', 'build']} active={right} onSelect={setTab} />
            {right === 'circuits'
              ? panel('circuits', <CircuitsScreen />, 'tab-top-circuits')
              : panel('build', <BuildScreen visible />, 'tab-top-build')}
          </main>
        </div>
      ) : (
        <main className="main main-narrow">
          {tab === 'pieces' && panel('pieces', <PiecesScreen />, 'tab-bottom-pieces')}
          {tab === 'circuits' && panel('circuits', <CircuitsScreen />, 'tab-bottom-circuits')}
          {tab === 'build' && panel('build', <BuildScreen visible />, 'tab-bottom-build')}
        </main>
      )}
      {!wide && <TabBar variant="bottom" tabs={['pieces', 'circuits', 'build']} active={tab} onSelect={setTab} />}
      <Toast />
      <UpdateToast />
    </div>
  );
}
