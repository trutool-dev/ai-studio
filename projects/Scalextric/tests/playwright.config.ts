import { defineConfig, devices } from '@playwright/test';

// E2E (TE-7, TE-8): build de producción de ../frontend servido con `vite preview` (e2e/serve.mjs, en una
// copia temporal: no se escribe en frontend/). Navegador: el Chromium de Playwright (CI: `npx playwright
// install chromium`) o, si CHROME_PATH está definido, ese Chrome (este entorno no puede descargar navegadores).
const PORT = Number(process.env.E2E_PORT ?? 4318);
const executablePath = process.env.CHROME_PATH || undefined;

const mobile = (w: number, h: number) => ({
  viewport: { width: w, height: h }, screen: { width: w, height: h },
  deviceScaleFactor: 3, isMobile: true, hasTouch: true,
  userAgent: devices['iPhone 13'].userAgent,
});

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0, // TE-10: endurecer el test intermitente de Montar en desktop-1280
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  outputDir: 'test-results',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: 'es-ES',
    reducedMotion: 'reduce',
    serviceWorkers: 'allow',
    trace: 'retain-on-failure',
    launchOptions: { executablePath },
  },
  webServer: {
    command: `node e2e/serve.mjs ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'iphone-390', use: mobile(390, 844) },
    { name: 'narrow-320', use: mobile(320, 640), testMatch: /layout\.spec\.ts/ },
    { name: 'desktop-1280', use: { viewport: { width: 1280, height: 800 } }, testMatch: /(layout|flow)\.spec\.ts/ },
  ],
});
