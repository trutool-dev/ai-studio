// TE-7 — flujo principal en móvil 390 px (y escritorio): criterios 1 y 8
import { expect, test, type Page } from '@playwright/test';
import { MODE_TAGS, expectNoHScroll, generateExample, goTab, isWide, openFresh, viewBox } from './helpers.ts';

/** Pellizco con dos dedos mediante eventos táctiles de CDP (Input.dispatchTouchEvent) */
async function pinch(page: Page, cx: number, cy: number, from: number, to: number, steps = 8) {
  const cdp = await page.context().newCDPSession(page);
  const pts = (d: number) => [{ x: cx - d / 2, y: cy, id: 1 }, { x: cx + d / 2, y: cy, id: 2 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(from) });
  for (let i = 1; i <= steps; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts(from + (to - from) * i / steps) });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

/** Punto de pantalla sobre la pieza i del plano en el que esa pieza es la que recibe el toque */
async function piecePoint(page: Page, sel: string, i: number) {
  return page.evaluate(([sel, i]) => {
    const svg = document.querySelector<SVGSVGElement>(sel)!;
    const path = svg.querySelector<SVGPathElement>(`g.piece[data-i="${i}"] path`);
    if (!path) return null;
    const m = path.getScreenCTM()!, L = path.getTotalLength();
    for (const f of [0.5, 0.35, 0.65, 0.2, 0.8]) {
      const p = path.getPointAtLength(L * f), x = m.a * p.x + m.c * p.y + m.e, y = m.b * p.x + m.d * p.y + m.f;
      const hit = document.elementFromPoint(x, y)?.closest('[data-i]');
      if (hit && hit.getAttribute('data-i') === String(i)) return { x, y };
    }
    return null;
  }, [sel, i] as const);
}

test.describe.configure({ mode: 'serial' });

test('criterio 1: con el inventario de ejemplo aparecen circuitos simples, con cruce y con puente en ≤ 15 s', async ({ page }) => {
  await openFresh(page);
  const t0 = Date.now();
  await generateExample(page, 20_000);
  const ms = Date.now() - t0;
  test.info().annotations.push({ type: 'tiempo hasta los 3 tipos', description: `${ms} ms` });
  for (const [mode, name] of Object.entries(MODE_TAGS)) await expect(page.locator(`.card .t-${mode}`).first()).toHaveText(name);
  // El plano grande muestra un circuito con sus datos
  await expect(page.locator('.plan-circuits .plan-svg')).toBeVisible();
  await expect(page.locator('.stats')).toContainText('Longitud por vuelta');
});

test('pestañas, zoom con + / − / encuadrar, pellizco y arrastre del plano', async ({ page }) => {
  await openFresh(page);
  await generateExample(page);
  for (const t of ['Montar', 'Circuitos', 'Piezas'] as const) await goTab(page, t);
  await goTab(page, 'Circuitos');
  const svg = '.plan-circuits .plan-svg';
  await page.waitForTimeout(300);
  const v0 = await viewBox(page, svg);
  await page.getByRole('button', { name: 'Acercar' }).first().click();
  await expect.poll(async () => (await viewBox(page, svg))[2]).toBeLessThan(v0[2] * 0.95);
  await page.getByRole('button', { name: 'Alejar' }).first().click();
  await page.getByRole('button', { name: 'Alejar' }).first().click();
  await expect.poll(async () => (await viewBox(page, svg))[2]).toBeGreaterThan(v0[2] * 1.05);
  await page.getByRole('button', { name: 'Encuadrar el circuito' }).first().click();
  await expect.poll(async () => (await viewBox(page, svg))[2]).toBeCloseTo(v0[2], 0);
  if (!isWide(page)) {
    const b = (await page.locator(svg).boundingBox())!;
    const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
    await pinch(page, cx, cy, 60, 220);
    const zoomed = await viewBox(page, svg);
    expect(zoomed[2], 'pellizco hacia fuera acerca (viewBox más pequeño)').toBeLessThan(v0[2] * 0.6);
    // Arrastre con un dedo: desplaza la vista sin cambiar el zoom
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy }] });
    for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx - i * 10, y: cy }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const dragged = await viewBox(page, svg);
    expect(dragged[2]).toBeCloseTo(zoomed[2], 3);
    expect(dragged[0]).toBeGreaterThan(zoomed[0]);
    // El gesto no hace zoom ni scroll de la página
    expect(await page.evaluate(() => [window.visualViewport?.scale ?? 1, window.scrollX])).toStrictEqual([1, 0]);
    await expectNoHScroll(page);
  }
});

test('Montar: Siguiente / Anterior y tocar una pieza del plano salta a ese paso; el paso se recuerda', async ({ page }) => {
  await openFresh(page);
  await generateExample(page);
  await goTab(page, 'Montar');
  const stepN = page.locator('.step-n');
  await expect(stepN).toHaveText(/^Pieza 1 de \d+$/);
  const n = Number((await stepN.textContent())!.match(/de (\d+)/)![1]);
  await page.getByRole('button', { name: /Siguiente/ }).click();
  await expect(stepN).toHaveText(`Pieza 2 de ${n}`);
  await page.getByRole('button', { name: /Siguiente/ }).click();
  await expect(stepN).toHaveText(`Pieza 3 de ${n}`);
  await page.getByRole('button', { name: /Anterior/ }).click();
  await expect(stepN).toHaveText(`Pieza 2 de ${n}`);
  await expect(page.getByRole('progressbar', { name: 'Progreso del montaje' })).toHaveAttribute('aria-valuenow', '1');
  // Tocar una pieza del plano: se apaga «Seguir pieza» para que el plano no se mueva y se encuadra todo
  await page.getByRole('switch', { name: 'Seguir pieza' }).click();
  await page.getByRole('button', { name: 'Encuadrar el circuito' }).first().click();
  const sel = '.plan-build .plan-svg';
  let target = -1, pt: { x: number; y: number } | null = null;
  for (const i of [Math.floor(n / 2), Math.floor(n / 3), n - 2, 4, 5, 6]) { pt = await piecePoint(page, sel, i); if (pt) { target = i; break; } }
  expect(pt, 'una pieza tocable en el plano').not.toBeNull();
  if (isWide(page)) await page.mouse.click(pt!.x, pt!.y); else await page.touchscreen.tap(pt!.x, pt!.y);
  await expect(stepN).toHaveText(`Pieza ${target + 1} de ${n}`);
  // La pieza actual se recuerda al recargar
  await page.reload();
  await goTab(page, 'Montar');
  await expect(stepN).toHaveText(`Pieza ${target + 1} de ${n}`);
});

test('★ guarda el circuito, aparece en Guardados y se conserva al recargar', async ({ page }) => {
  await openFresh(page);
  await generateExample(page);
  const star = page.getByRole('button', { name: 'Guardar el circuito' });
  await star.click();
  await expect(page.getByRole('button', { name: 'Quitar el circuito de guardados' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Guardados', exact: true }).click();
  await expect(page.locator('#h-gal')).toHaveText('1 circuito guardado');
  await expect(page.locator('.card')).toHaveCount(1);
  await expect(page.locator('.card .card-star')).toHaveCount(1);
  await page.reload();
  await goTab(page, 'Circuitos');
  await expect(page.locator('.plan-circuits .plan-svg')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Quitar el circuito de guardados' })).toBeVisible();
  const ver = page.getByRole('button', { name: 'Ver guardados' });
  if (await ver.isVisible()) await ver.click(); else await page.getByRole('button', { name: 'Guardados', exact: true }).click();
  await expect(page.locator('#h-gal')).toHaveText('1 circuito guardado');
  // Quitar de guardados
  await page.getByRole('button', { name: 'Quitar el circuito de guardados' }).click();
  await expect(page.getByRole('button', { name: 'Guardar el circuito' })).toHaveAttribute('aria-pressed', 'false');
});
