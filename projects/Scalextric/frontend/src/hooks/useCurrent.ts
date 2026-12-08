import { useMemo } from 'react';
import { toEntry, type Entry } from '../state/entries.ts';
import { circuitId, useStore } from '../state/store.ts';

// Circuito abierto (persistido en el store) como Entry, y si está guardado
export function useCurrent(): { entry: Entry | null; saved: boolean } {
  const current = useStore(s => s.current);
  const savedList = useStore(s => s.saved);
  const entry = useMemo(() => (current ? toEntry(current) : null), [current]);
  const saved = !!entry && savedList.some(s => circuitId(s) === entry.id);
  return { entry, saved };
}
