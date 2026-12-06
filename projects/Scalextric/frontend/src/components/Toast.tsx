import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useUi } from '../state/ui.ts';

// Avisos: los breves («Circuito guardado») se pintan dentro de la barra superior, sobre el título,
// y la actualización del service worker es una franja en el flujo bajo la barra: ninguno tapa
// controles ni encabezados del contenido ni la zona del pulgar (Generar, Siguiente).

export function Toast() {
  const toast = useUi(s => s.toast);
  const hide = useUi(s => s.hideToast);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(hide, 2500);
    return () => clearTimeout(t);
  }, [toast, hide]);
  return (
    <div className="toast-zone" role="status" aria-live="polite">
      {toast && <div className="toast" key={toast.id}><span className="toast-text">{toast.text}</span></div>}
    </div>
  );
}

export function UpdateToast() {
  const showToast = useUi(s => s.showToast);
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onOfflineReady: () => showToast('Lista para usar sin conexión'),
    onRegisterError: () => { /* sin service worker la app funciona igual con red */ },
  });
  if (!needRefresh) return null;
  return (
    <div className="update-banner" role="alert">
      <div className="update-banner-inner">
        <span className="update-banner-text">Nueva versión disponible</span>
        <button type="button" className="toast-action" onClick={() => void updateServiceWorker(true)}>Actualizar</button>
        <button type="button" className="toast-close" aria-label="Más tarde" onClick={() => setNeedRefresh(false)}>×</button>
      </div>
    </div>
  );
}
