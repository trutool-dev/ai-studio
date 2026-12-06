import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Solo el subconjunto latino (la interfaz está en español): menos peso y menos precarga
import '@fontsource/titillium-web/latin-600.css';
import '@fontsource/titillium-web/latin-700.css';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@design/tokens.css';
import './styles/app.css';
import App from './App.tsx';

// Punto de entrada de la app
const root = document.getElementById('root');
if (!root) throw new Error('No se encuentra el elemento #root');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
