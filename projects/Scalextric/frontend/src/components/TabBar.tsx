import type { KeyboardEvent, ReactNode } from 'react';
import type { Tab } from '../state/ui.ts';
import { IconBuild, IconCircuits, IconPieces } from './Icons.tsx';

// Pestañas: abajo en móvil (con icono) y arriba de la columna derecha en escritorio

const TAB_DEFS: { id: Tab; name: string; icon: ReactNode }[] = [
  { id: 'pieces', name: 'Piezas', icon: <IconPieces /> },
  { id: 'circuits', name: 'Circuitos', icon: <IconCircuits /> },
  { id: 'build', name: 'Montar', icon: <IconBuild /> },
];

interface Props {
  tabs: Tab[];
  active: Tab;
  onSelect: (t: Tab) => void;
  variant: 'bottom' | 'top';
}

export function TabBar({ tabs, active, onSelect, variant }: Props) {
  const defs = TAB_DEFS.filter(d => tabs.includes(d.id));
  const onKey = (e: KeyboardEvent, i: number) => {
    // Flechas para moverse entre pestañas (patrón ARIA tabs)
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = defs[(i + d + defs.length) % defs.length];
    onSelect(next.id);
    document.getElementById(`tab-${variant}-${next.id}`)?.focus();
  };
  return (
    <nav className={`tabs tabs-${variant}`} aria-label="Secciones">
      <div role="tablist" aria-label="Secciones" className="tablist">
        {defs.map((d, i) => (
          <button
            key={d.id}
            id={`tab-${variant}-${d.id}`}
            type="button"
            role="tab"
            aria-selected={active === d.id}
            aria-controls={`panel-${d.id}`}
            tabIndex={active === d.id ? 0 : -1}
            className="tab"
            onClick={() => onSelect(d.id)}
            onKeyDown={e => onKey(e, i)}
          >
            {variant === 'bottom' && d.icon}
            <span>{d.name}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
