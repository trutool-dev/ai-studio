import { selectSystem, useStore } from '../state/store.ts';
import { useUi } from '../state/ui.ts';
import { useCurrent } from '../hooks/useCurrent.ts';
import { SYSTEMS } from '../data/systems.ts';
import { buildListText, shareText } from '../plan/share.ts';
import { IconChevron, IconShare, IconStar } from './Icons.tsx';

// Barra superior: nombre de la app, sistema activo (lleva al selector), guardar ★ y compartir

const shortName = (name: string) => name.replace(/^Scalextric /, '');

export function TopBar() {
  const sys = useStore(selectSystem);
  const toggleSaved = useStore(s => s.toggleSaved);
  const requestSystems = useUi(s => s.requestSystems);
  const showToast = useUi(s => s.showToast);
  const { entry, saved } = useCurrent();

  const onSave = () => {
    if (!entry) return;
    toggleSaved(entry.c);
    showToast(saved ? 'Quitado de guardados' : 'Circuito guardado');
  };
  const onShare = async () => {
    if (!entry) return;
    const s = SYSTEMS.find(x => x.id === entry.c.systemId) ?? sys;
    const r = await shareText('SlotCircuit · lista de montaje', buildListText(s, entry.c, entry.geom()));
    if (r === 'copied') showToast('Lista de montaje copiada');
    else if (r === 'failed') showToast('No se pudo compartir ni copiar la lista');
  };

  return (
    <header className="topbar">
      <div className="topbar-title">
        <h1>SlotCircuit</h1>
        <button type="button" className="sys-btn" onClick={requestSystems} aria-label={`Sistema de vía: ${sys.name}. Cambiar`}>
          <span className="sys-short">{shortName(sys.name)}</span>
          <span className="sys-full">{sys.name}</span>
          <IconChevron />
        </button>
      </div>
      <div className="topbar-actions">
        <button type="button" className="bar-btn" aria-pressed={saved} disabled={!entry} onClick={onSave}
          aria-label={saved ? 'Quitar el circuito de guardados' : 'Guardar el circuito'}>
          <span className={saved ? 'star-on' : undefined}><IconStar filled={saved} /></span>
        </button>
        <button type="button" className="bar-btn" disabled={!entry} onClick={onShare} aria-label="Compartir la lista de montaje">
          <IconShare />
        </button>
      </div>
    </header>
  );
}
