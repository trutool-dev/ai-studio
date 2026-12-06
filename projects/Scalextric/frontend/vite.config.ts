import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configuración de Vite (ADR-001: alias de solo lectura; ADR-007: base configurable)
export default defineConfig({
  // En local '/', en el workflow de Pages '/ai-studio/scalextric/'
  base: process.env.VITE_BASE ?? '/',
  plugins: [
    react(),
    // vite-plugin-pwa se configura en FE-11 (manifest, service worker, iconos)
  ],
  resolve: {
    alias: {
      // Tokens e iconos del agente design (carpeta hermana, solo lectura)
      '@design': fileURLToPath(new URL('../design', import.meta.url)),
    },
  },
  worker: {
    format: 'es',
  },
  server: {
    fs: {
      // Permite servir archivos de ../design en desarrollo
      allow: ['..'],
    },
  },
});
