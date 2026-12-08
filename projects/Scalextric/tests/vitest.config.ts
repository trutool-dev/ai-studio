import { availableParallelism } from 'node:os';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

// Alias de solo lectura (ADR-001): el código a probar vive en carpetas hermanas
const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));
// FRONTEND_SRC permite apuntar a una copia mutada de frontend/src (pruebas de mutación manuales)
const FE = process.env.FRONTEND_SRC ?? r('../frontend/src');

export default defineConfig({
  resolve: {
    alias: {
      '@engine': FE + '/engine',
      '@data': FE + '/data',
      '@frontend': FE,
      // plan/geom.ts importa tokens del agente design
      '@design': r('../design'),
      '@reference': r('../reference'),
      '@fixtures': r('./fixtures'),
    },
  },
  test: {
    include: ['unit/**/*.test.ts'],
    environment: 'node',
    testTimeout: 30_000,
    // Con 2 núcleos Vitest usaría 1 worker: los archivos pesados del motor van en paralelo
    maxWorkers: Math.max(2, availableParallelism()),
    coverage: {
      provider: 'v8',
      allowExternal: true,
      include: ['engine', 'data', 'plan', 'state'].map(d => FE + '/' + d + '/**/*.ts'),
      exclude: ['**/types.ts', '**/index.ts'],
      reporter: ['text', 'json-summary'],
      reportsDirectory: './coverage',
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
