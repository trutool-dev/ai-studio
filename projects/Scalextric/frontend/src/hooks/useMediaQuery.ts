import { useSyncExternalStore } from 'react';

// Suscripción a una media query (p. ej. el corte de escritorio ≥ 1000 px)
export function useMediaQuery(q: string): boolean {
  return useSyncExternalStore(
    cb => { const m = matchMedia(q); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); },
    () => matchMedia(q).matches,
    () => false,
  );
}
