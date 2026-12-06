// TE-7 (criterio 8) — sin scroll horizontal en cada pantalla a 390 px, 320 px y escritorio
import { test } from '@playwright/test';
import { expectNoHScroll, generateExample, goTab, openFresh } from './helpers.ts';

test('ninguna pantalla tiene scroll horizontal (antes y después de generar)', async ({ page }, info) => {
  await openFresh(page);
  for (const t of ['Piezas', 'Circuitos', 'Montar'] as const) { await goTab(page, t); await expectNoHScroll(page); }
  // Selector de sistemas desplegado y medidas avanzadas abiertas (lo más ancho de Piezas)
  await goTab(page, 'Piezas');
  await page.getByRole('button', { name: /Otros \d+ sistemas/ }).click();
  await page.getByText('Ajustar medidas de este sistema').click();
  await expectNoHScroll(page);
  await generateExample(page);
  await expectNoHScroll(page);
  await page.screenshot({ path: `e2e/__screenshots__/${info.project.name}-circuits.png` });
  await goTab(page, 'Montar');
  await expectNoHScroll(page);
  await page.getByText('Lista completa y piezas que usa').click();
  await expectNoHScroll(page);
  await page.screenshot({ path: `e2e/__screenshots__/${info.project.name}-build.png`, fullPage: true });
  await goTab(page, 'Piezas');
  await expectNoHScroll(page);
  await page.screenshot({ path: `e2e/__screenshots__/${info.project.name}-pieces.png` });
});
