import { useState } from 'react';

// Contador − / input / + (132 × 44): tres celdas táctiles de 44 px
interface Props {
  value: number;
  onChange: (v: number) => void;
  name: string;
  max?: number;
}

export function Counter({ value, onChange, name, max = 99 }: Props) {
  // Borrador mientras se escribe; fuera de edición se muestra el valor del store
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? String(value);
  const commit = (v: number) => onChange(Math.max(0, Math.min(max, v)));
  return (
    <div className="counter">
      <button type="button" onClick={() => commit(value - 1)} disabled={value <= 0} aria-label={`Quitar ${name}`}>−</button>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={text}
        aria-label={`Cantidad de ${name}`}
        onChange={e => {
          const t = e.target.value.replace(/\D/g, '').slice(0, 2);
          setDraft(t);
          if (t !== '') commit(parseInt(t, 10));
        }}
        onBlur={() => { if (draft === '') commit(0); setDraft(null); }}
        onFocus={e => e.target.select()}
      />
      <button type="button" onClick={() => commit(value + 1)} disabled={value >= max} aria-label={`Añadir ${name}`}>+</button>
    </div>
  );
}
