// Comprobaciones de instalabilidad de la PWA desplegada (DO-4).
// Lighthouse >= 12 ya no tiene categoría PWA: aquí se valida lo que Chrome exige para
// instalar (manifest con campos requeridos, iconos 192/512, start_url/scope dentro de la
// subruta) y que el service worker y los recursos del index responden.
// La activación real del SW y el modo sin conexión los cubre el agente tests (TE-8).
//
// Uso: node check-pwa.mjs <base_url>
//   p. ej.: node check-pwa.mjs https://trutool-dev.github.io/ai-studio/scalextric/

const base = process.argv[2];
if (!base || !base.endsWith('/')) {
  console.error('Uso: node check-pwa.mjs <base_url terminada en />');
  process.exit(2);
}

const failures = [];
const ok = (msg) => console.log(`OK    ${msg}`);
const fail = (msg) => {
  failures.push(msg);
  console.log(`FALLO ${msg}`);
};

// Descarga sin caché y devuelve la respuesta (o null si hay error de red)
async function get(url) {
  try {
    return await fetch(url, { cache: 'no-store', redirect: 'follow' });
  } catch (err) {
    fail(`${url} → error de red: ${err.message}`);
    return null;
  }
}

async function expect200(url, label, typePattern) {
  const res = await get(url);
  if (!res) return null;
  if (res.status !== 200) {
    fail(`${label} → HTTP ${res.status} (${url})`);
    return null;
  }
  const type = res.headers.get('content-type') ?? '';
  if (typePattern && !typePattern.test(type)) {
    fail(`${label} → content-type inesperado '${type}'`);
    return res;
  }
  ok(`${label} → 200 ${type}`);
  return res;
}

const baseUrl = new URL(base);
const inBase = (u) => u.href.startsWith(baseUrl.href);

// 1. index.html
const indexRes = await expect200(base, 'index.html', /text\/html/);
const html = indexRes ? await indexRes.text() : '';

// 2. Enlace al manifest desde el index
const manifestHref = html.match(/<link[^>]+rel="manifest"[^>]+href="([^"]+)"/)?.[1];
if (manifestHref) ok(`index enlaza el manifest (${manifestHref})`);
else fail('index.html no enlaza ningún manifest');
const manifestUrl = new URL(manifestHref ?? 'manifest.webmanifest', base);
if (!inBase(manifestUrl)) fail(`el manifest está fuera de la subruta: ${manifestUrl.href}`);

// 3. Recursos JS/CSS referenciados por el index (rutas con base correcta)
const assets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map((m) => new URL(m[1], base));
if (assets.length === 0) fail('index.html no referencia JS/CSS');
for (const a of assets) {
  if (!inBase(a)) fail(`recurso fuera de la subruta: ${a.href}`);
  else await expect200(a.href, `recurso ${a.pathname}`);
}

// 4. Manifest: campos requeridos para instalar
const manRes = await expect200(manifestUrl.href, 'manifest.webmanifest', /(manifest\+json|application\/json)/);
if (manRes) {
  let m = null;
  try {
    m = await manRes.json();
  } catch {
    fail('manifest.webmanifest no es JSON válido');
  }
  if (m) {
    for (const key of ['name', 'short_name', 'start_url', 'display']) {
      if (m[key]) ok(`manifest.${key} = ${JSON.stringify(m[key])}`);
      else fail(`manifest.${key} ausente`);
    }
    if (!['standalone', 'fullscreen', 'minimal-ui'].includes(m.display)) {
      fail(`manifest.display '${m.display}' no permite instalar`);
    }
    // start_url y scope se resuelven contra la URL del manifest y deben quedar bajo la subruta
    for (const key of ['start_url', 'scope']) {
      if (!m[key]) continue;
      const u = new URL(m[key], manifestUrl);
      if (inBase(u)) ok(`manifest.${key} resuelve dentro de la subruta (${u.pathname})`);
      else fail(`manifest.${key} resuelve fuera de la subruta (${u.href})`);
    }
    // Iconos PNG de 192 y 512 (requisito de instalación en Chrome)
    const icons = Array.isArray(m.icons) ? m.icons : [];
    for (const size of ['192x192', '512x512']) {
      const icon = icons.find((i) => (i.sizes ?? '').split(/\s+/).includes(size));
      if (!icon) {
        fail(`manifest sin icono ${size}`);
        continue;
      }
      await expect200(new URL(icon.src, manifestUrl).href, `icono ${size}`, /image\/png/);
    }
    const maskable = icons.find((i) => (i.purpose ?? '').includes('maskable'));
    if (maskable) await expect200(new URL(maskable.src, manifestUrl).href, 'icono maskable', /image\/png/);
    else console.log('AVISO manifest sin icono maskable (recomendado en Android)');
  }
}

// 5. Service worker
const swRes = await expect200(new URL('sw.js', base).href, 'sw.js', /javascript/);
if (swRes) {
  const sw = await swRes.text();
  if (/precache/i.test(sw)) ok('sw.js contiene la precarga de Workbox');
  else fail('sw.js no parece un SW de Workbox con precarga');
}

if (failures.length > 0) {
  console.log(`\n${failures.length} comprobación(es) fallida(s)`);
  process.exit(1);
}
console.log('\nPWA: todas las comprobaciones OK');
