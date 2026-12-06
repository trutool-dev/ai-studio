// Servidor de los e2e: copia frontend/ y design/ a una carpeta temporal (sin tocar frontend/),
// genera iconos, compila con Vite y sirve el build con `vite preview` (el mismo que se despliega).
// Uso: node e2e/serve.mjs [puerto]   ·   E2E_SKIP_BUILD=1 reutiliza el último build.
import { cpSync, existsSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const proj = resolve(here, '../..');
const port = process.argv[2] ?? '4318';
const out = join(tmpdir(), 'scalextric-e2e');
const fe = join(out, 'frontend');

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { cwd: fe, stdio: 'inherit', env: { ...process.env, VITE_BASE: '/' } });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

if (!process.env.E2E_SKIP_BUILD || !existsSync(join(fe, 'dist'))) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  // Fuera: dependencias, builds y artefactos generados (se regeneran aquí)
  const src = join(proj, 'frontend'), skip = new Set(['node_modules', 'dist', 'dev-dist', 'tsconfig.tsbuildinfo']);
  cpSync(src, fe, { recursive: true, filter: s => s === src || !skip.has(s.slice(src.length + 1).split('/')[0]) });
  cpSync(join(proj, 'design'), join(out, 'design'), { recursive: true });
  symlinkSync(join(proj, 'frontend', 'node_modules'), join(fe, 'node_modules'), 'dir');
  run('npm', ['run', 'icons']);
  run('npx', ['vite', 'build']);
}
const p = spawn('npx', ['vite', 'preview', '--port', port, '--strictPort', '--host', '127.0.0.1'], { cwd: fe, stdio: 'inherit' });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { p.kill(sig); process.exit(0); });
p.on('exit', code => process.exit(code ?? 0));
