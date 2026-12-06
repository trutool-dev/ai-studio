# Tests — Scalextric

```
npm ci
npm run test:unit          # Vitest: motor, datos, plano, store (≈ 45-60 s en 2 núcleos)
npm run test:coverage      # + cobertura v8 (umbral 80 %)
npx playwright install chromium && npm run test:e2e   # E2E con @playwright/test
```

- E2E: `e2e/serve.mjs` copia `frontend/` y `design/` a una carpeta temporal, compila y sirve con `vite preview`
  (puerto 4318; `E2E_SKIP_BUILD=1` reutiliza el build). No escribe en `frontend/`.
- Proyectos: `iphone-390` (390 × 844, táctil, DPR 3), `narrow-320` (solo anchura) y `desktop-1280`.
- Navegador: en este entorno la descarga de Chromium está bloqueada, así que se usó el Chrome del sistema con
  `CHROME_PATH=/usr/bin/google-chrome npm run test:e2e`. No hizo falta el fallback de Python (TE-9).
- `FRONTEND_SRC=<copia de frontend/src>` apunta los tests unitarios a una copia mutada (pruebas de mutación).
- Bugs y peculiaridades: `BUGS.md`.
