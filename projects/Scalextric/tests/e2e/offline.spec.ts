// TE-8 (criterio 9) — instalada la PWA, sin conexión la app abre, genera y muestra los guardados
import { expect, test } from '@playwright/test';
import { generateExample, goTab, openFresh } from './helpers.ts';

test.skip(({ isMobile }) => !isMobile, 'solo en el proyecto móvil');

test('modo avión: abre, muestra el guardado y genera circuitos', async ({ page, context }) => {
  await openFresh(page);
  // Service worker instalado y controlando la página (registerType «prompt»: controla tras recargar)
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 15_000 }).toBe(true);
  // Manifest instalable
  const manifest = await page.evaluate(async () => {
    const href = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')?.href;
    return href ? (await fetch(href)).json() : null;
  });
  expect(manifest).toMatchObject({ display: 'standalone', start_url: '.', scope: '.' });
  expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));

  await generateExample(page);
  await page.getByRole('button', { name: 'Guardar el circuito' }).click();
  await expect(page.getByRole('button', { name: 'Quitar el circuito de guardados' })).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'SlotCircuit' })).toBeVisible();
  // Fuentes empaquetadas: ninguna petición a terceros
  await goTab(page, 'Circuitos');
  await expect(page.locator('.plan-circuits .plan-svg')).toBeVisible();
  const ver = page.getByRole('button', { name: 'Ver guardados' });
  if (await ver.isVisible()) await ver.click(); else await page.getByRole('button', { name: 'Guardados', exact: true }).click();
  await expect(page.locator('#h-gal')).toHaveText('1 circuito guardado');
  // Generar sin red (worker precargado)
  await generateExample(page);
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
  await context.setOffline(false);
});
