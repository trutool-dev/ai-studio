import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useUi } from '../state/ui.ts';

// Avisos flotantes: mensajes breves («Copiada») y actualización del service worker

export function Toast() {
  const toast = useUi(s => s.toast);
  const hide = useUi(s => s.hideToast);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(hide, 2600);
    return () => clearTimeout(t);
  }, [toast, hide]);
  return (
    <div className="toast-zone" role="status" aria-live="polite">
      {toast && <div className="toast" key={toast.id}>{toast.text}</div>}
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
    <div className="toast-zone toast-zone-update" role="alert">
      <div className="toast toast-update">
        <span>Nueva versión disponible</span>
        <button type="button" className="toast-action" onClick={() => void updateServiceWorker(true)}>Actualizar</button>
        <button type="button" className="toast-close" aria-label="Más tarde" onClick={() => setNeedRefresh(false)}>×</button>
      </div>
    </div>
  );
}
