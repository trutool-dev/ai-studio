import { useId, useState } from 'react';

// Campo numérico de condiciones (alto 44, 16 px para que iOS no haga zoom)
interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
}

export function NumberField({ label, value, min, max, step = 1, onChange }: Props) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={step}
        value={draft ?? String(value)}
        onChange={e => {
          setDraft(e.target.value);
          const v = Number(e.target.value);
          if (e.target.value !== '' && Number.isFinite(v) && v >= min && v <= max) onChange(v);
        }}
        onBlur={() => {
          if (draft !== null && draft !== '') {
            const v = Number(draft);
            if (Number.isFinite(v)) onChange(Math.max(min, Math.min(max, v)));
          }
          setDraft(null);
        }}
      />
    </div>
  );
}
