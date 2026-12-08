import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { meta } from '../design/tokens.ts';

// Configuración de Vite (ADR-001: alias de solo lectura; ADR-007: base configurable)
export default defineConfig({
  // En local '/', en el workflow de Pages '/ai-studio/scalextric/'
  base: process.env.VITE_BASE ?? '/',
  plugins: [
    react(),
    // PWA (FE-11): manifest, service worker con precarga y aviso de actualización
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: 'SlotCircuit',
        short_name: 'SlotCircuit',
        description: 'Genera circuitos de slot con tus propias piezas de vía y móntalos paso a paso.',
        lang: 'es',
        dir: 'ltr',
        display: 'standalone',
        orientation: 'any',
        theme_color: meta.manifestThemeColor,
        background_color: meta.manifestBackground,
        // Relativos a base (ADR-007)
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icons/pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'icons/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Todo el build: JS (incluido el worker), CSS, HTML, fuentes woff2, iconos y JSON.
        // Las .woff no se precargan: los navegadores objetivo usan woff2.
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,ico,json,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
      devOptions: { enabled: false },
    }),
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
