import { expect, type Page } from '@playwright/test';

export const MODE_TAGS = { loop: 'Simple', eight: 'En 8 con cruce', bridge: 'En 8 con puente' } as const;

/** Página limpia (sin estado previo en localStorage) y app cargada */
export async function openFresh(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole('heading', { name: 'SlotCircuit' })).toBeVisible();
}

export const isWide = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1000;

/** Pestaña (abajo en móvil, arriba en escritorio; Piezas no es pestaña en escritorio) */
export async function goTab(page: Page, name: 'Piezas' | 'Circuitos' | 'Montar') {
  if (isWide(page) && name === 'Piezas') return;
  const tab = page.getByRole('tab', { name });
  await tab.click();
  await expect(tab).toHaveAttribute('aria-selected', 'true');
}

/** Inventario de ejemplo + Generar; espera a que aparezcan los tres tipos de circuito */
export async function generateExample(page: Page, timeout = 25_000) {
  await goTab(page, 'Piezas');
  await page.getByRole('button', { name: 'Inventario de ejemplo' }).click();
  await page.getByRole('button', { name: 'Generar circuitos' }).last().click();
  if (!isWide(page)) await expect(page.getByRole('tab', { name: 'Circuitos' })).toHaveAttribute('aria-selected', 'true');
  for (const mode of Object.keys(MODE_TAGS)) await expect(page.locator(`.card .t-${mode}`).first()).toBeAttached({ timeout });
}

/**
 * Sin scroll horizontal: (1) el documento no es más ancho que la ventana, (2) ningún contenedor con
 * overflow-x auto/scroll (p. ej. el scroller de .main-narrow) tiene contenido más ancho que él y
 * (3) ningún elemento visible (fuera del SVG del plano) se sale por la derecha o la izquierda.
 * Excepción documentada en design/DESIGN.md §3.4: las filas de chips (.chips) hacen scroll dentro de su
 * contenedor; se exige que la fila en sí quepa, no su contenido.
 */
export async function expectNoHScroll(page: Page) {
  const r = await page.evaluate(() => {
    const vw = window.innerWidth, de = document.documentElement;
    const ALLOWED = '.chips';
    const all = [...document.querySelectorAll<HTMLElement>('body *')].filter(el => !el.closest('svg') && !el.parentElement?.closest(ALLOWED));
    const name = (el: Element) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''}`;
    const scrollers = all.filter(el => { const o = getComputedStyle(el).overflowX; return (o === 'auto' || o === 'scroll') && !el.matches(ALLOWED) && el.scrollWidth > el.clientWidth + 1; })
      .map(el => `${name(el)} (${el.scrollWidth} > ${el.clientWidth})`);
    const outside = all.filter(el => {
      const b = el.getBoundingClientRect(), cs = getComputedStyle(el);
      return b.width > 0 && b.height > 0 && cs.visibility !== 'hidden' && (b.right > vw + 1 || b.left < -1);
    }).slice(0, 5).map(el => `${name(el)} [${Math.round(el.getBoundingClientRect().left)}, ${Math.round(el.getBoundingClientRect().right)}]`);
    return { vw, sw: Math.max(de.scrollWidth, document.body.scrollWidth), scrollers, outside };
  });
  expect(r.sw, 'ancho del documento').toBeLessThanOrEqual(r.vw);
  expect(r.scrollers, 'contenedores con scroll horizontal').toEqual([]);
  expect(r.outside, `elementos fuera de los ${r.vw} px`).toEqual([]);
}

/** viewBox del plano visible como [x, y, w, h] */
export async function viewBox(page: Page, sel = '.plan-svg') {
  const v = await page.locator(sel).first().getAttribute('viewBox');
  return (v ?? '').split(' ').map(Number);
}
