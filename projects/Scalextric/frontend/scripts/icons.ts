import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { generateMaskableAsset, generateTransparentAsset } from '@vite-pwa/assets-generator/api';
import { ICONS, OUT_DIR } from '../pwa-assets.config.ts';

// Genera los PNG de la PWA en public/icons (ignorado por git) a partir de design/icons/*.svg
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, OUT_DIR);
await mkdir(out, { recursive: true });

for (const job of ICONS) {
  const svg = await readFile(resolve(root, job.source));
  const size = { width: job.size, height: job.size };
  const opts = { padding: 0, outputOptions: { compressionLevel: 9 } };
  const img = job.kind === 'maskable'
    ? await generateMaskableAsset('png', svg, size, opts)
    : await generateTransparentAsset('png', svg, size, opts);
  await img.toFile(resolve(out, job.file));
  console.log(`icons: ${job.file}`);
}
