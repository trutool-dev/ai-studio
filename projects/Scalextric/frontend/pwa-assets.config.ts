// Iconos PWA generados desde los SVG del agente design (ADR-005, DESIGN.md §4).
// Lo lee scripts/icons.ts (npm run icons, se ejecuta antes de cada build) con la API de
// @vite-pwa/assets-generator. Se usan dos fuentes, por eso no basta un preset único:
//  - icon.svg          → iconos «any» 64, 192, 512 y favicon
//  - icon-maskable.svg → 512 maskable y apple-touch-icon 180 (iOS aplica su propia máscara)
export interface IconJob {
  source: string;
  kind: 'transparent' | 'maskable';
  size: number;
  file: string;
}

export const OUT_DIR = 'public/icons';

export const ICONS: IconJob[] = [
  { source: '../design/icons/icon.svg', kind: 'transparent', size: 64, file: 'pwa-64x64.png' },
  { source: '../design/icons/icon.svg', kind: 'transparent', size: 192, file: 'pwa-192x192.png' },
  { source: '../design/icons/icon.svg', kind: 'transparent', size: 512, file: 'pwa-512x512.png' },
  { source: '../design/icons/icon-maskable.svg', kind: 'maskable', size: 512, file: 'maskable-icon-512x512.png' },
  { source: '../design/icons/icon-maskable.svg', kind: 'maskable', size: 180, file: 'apple-touch-icon-180x180.png' },
];

export default { OUT_DIR, ICONS };
