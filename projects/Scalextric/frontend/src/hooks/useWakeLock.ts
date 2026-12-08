import { useEffect } from 'react';

// Mantiene la pantalla encendida mientras `active` (Screen Wake Lock API).
// Se libera al ocultar la página y se vuelve a pedir al volver. Sin soporte: no hace nada.
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const request = async () => {
      if (document.visibilityState !== 'visible' || lock) return;
      try {
        const l = await navigator.wakeLock.request('screen');
        if (cancelled) { void l.release(); return; }
        lock = l;
        l.addEventListener('release', () => { if (lock === l) lock = null; });
      } catch {
        // Denegado (batería baja, permisos): se ignora
      }
    };
    const onVis = () => { if (document.visibilityState === 'visible') void request(); };
    void request();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      if (lock) { void lock.release(); lock = null; }
    };
  }, [active]);
}
