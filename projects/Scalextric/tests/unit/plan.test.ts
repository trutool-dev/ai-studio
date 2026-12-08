// TE-6 — Geometría del plano, textos y ordenaciones contra el código de dibujo de app-v3.html (oráculo).
import { describe, expect, it } from 'vitest';
import { attempt, buildTypes, metrics, trace } from '@engine';
import type { Circuit, Mode } from '@engine';
import { SYSTEMS } from '@data';
import { geom, label, off, seg, segBox } from '@frontend/plan/geom.ts';
import { buildListText } from '@frontend/plan/share.ts';
import { cm, fmt, meters, MODE_NAME, pieceCount, pieceSpec, plural } from '@frontend/plan/format.ts';
import { sortEntries, toEntry, typesFor, type SortId } from '@frontend/state/entries.ts';
import { BUDGET, invFor, optsFor } from '@fixtures/common.ts';
import { refCopyText, refPlan, refSortFns } from '@fixtures/reference.ts';

const sys = SYSTEMS[0], T = buildTypes(sys, sys.R), inv = invFor(T), o = optsFor(sys);
const CASES: [Mode, number][] = [['loop', 197975], ['loop', 372193], ['eight', 1639233], ['bridge', 332598], ['bridge', 467221]];
const circuits: Circuit[] = CASES.map(([m, s]) => attempt(T, inv, o, s, BUDGET, m)!);
// La referencia cuelga T del circuito y le añade la caché g
const refOf = (c: Circuit) => ({ ...c, T });

describe('plan/geom ≡ geom() de la referencia', () => {
  it('los circuitos de muestra existen', () => expect(circuits.every(Boolean)).toBe(true));
  it.each(CASES.map((k, i) => [k.join(' '), i] as const))('%s: misma caja, marcas up/sup y trazados SVG', (_n, i) => {
    const c = circuits[i], g = geom(T, c), r = refPlan.geom(refOf(c));
    expect(g.box).toStrictEqual(r.box);
    expect(g.tr.map(s => [s.up, s.sup])).toStrictEqual(r.tr.map((s: { up: boolean; sup: boolean }) => [s.up, s.sup]));
    g.tr.forEach((s, k) => {
      for (const ofs of [0, 39, -39, 74, -74]) expect(seg(s, ofs)).toBe(refPlan.seg(r.tr[k], ofs));
      expect(off(s.p0, 78)).toStrictEqual(refPlan.off(r.tr[k].p0, 78));
      expect(label(s.t, s.d, s, k, g.tr)).toBe(refPlan.label(r.tr[k].t, r.tr[k].d, r.tr[k], k, r.tr));
    });
  });
  it('bridge: hay piezas elevadas y las uniones con soporte coinciden con supports', () => {
    for (const c of circuits.filter(c => c.mode === 'bridge')) {
      const g = geom(T, c);
      expect(g.tr.some(s => s.up)).toBe(true);
      expect(g.tr.filter(s => s.sup).length).toBe(c.supports);
    }
  });
  it('loop y eight: nada elevado', () => {
    for (const c of circuits.filter(c => c.mode !== 'bridge')) expect(geom(T, c).tr.some(s => s.up || s.sup)).toBe(false);
  });
  it('eight: el cruce se etiqueta como 1.ª y 2.ª pasada', () => {
    const g = geom(T, circuits[2]);
    const xs = g.tr.map((s, k) => [s, k] as const).filter(([s]) => s.t.k === 'X').map(([s, k]) => label(s.t, s.d, s, k, g.tr));
    expect(xs).toStrictEqual(['Cruce 90° (1.ª pasada)', 'Cruce 90° (2.ª pasada por la misma pieza)']);
  });
  it('segBox contiene los extremos de la pieza (y invertida)', () => {
    const s = trace(T, circuits[0].seq, circuits[0].start)[1], [x, y, w, h] = segBox(s);
    for (const p of [s.p0, s.p1]) {
      expect(p.x).toBeGreaterThanOrEqual(x - 1e-9); expect(p.x).toBeLessThanOrEqual(x + w + 1e-9);
      expect(-p.y).toBeGreaterThanOrEqual(y - 1e-9); expect(-p.y).toBeLessThanOrEqual(y + h + 1e-9);
    }
  });
});

describe('textos (plan/format, plan/share)', () => {
  it('texto de compartir ≡ «Copiar lista» de la referencia', () => {
    for (const c of circuits) expect(buildListText(sys, c, geom(T, c))).toBe(refCopyText(sys.name, refOf(c)));
  });
  it('formatos y nombres', () => {
    expect([meters(6300), cm(3576), fmt(87.5), fmt(350)]).toStrictEqual([refPlan.m(6300), refPlan.cm(3576), '87,5', '350']);
    expect(MODE_NAME).toStrictEqual(refPlan.MNAME);
    expect(pieceCount(circuits[2])).toBe(circuits[2].seq.length - 1);
    expect(pieceCount(circuits[0])).toBe(circuits[0].seq.length);
    expect([plural(1, 'curva', 'curvas'), plural(2, 'curva', 'curvas')]).toStrictEqual(['1 curva', '2 curvas']);
    const by = (id: string) => T.find(t => t.id === id)!;
    expect([pieceSpec(by('s4')), pieceSpec(by('x')), pieceSpec(by('r2s')), pieceSpec(by('sup'))])
      .toStrictEqual(['87,5 mm', 'cada brazo 409 mm', '22,5° · radio 292 mm', 'uno por cada unión elevada']);
  });
});

describe('ordenaciones (state/entries) ≡ sorted() de la referencia', () => {
  const data = circuits.map((c, i) => ({ ...c, systemId: 'sport', R: sys.R, key: 'k' + i }));
  const entries = data.map(toEntry);
  it.each(['rec', 'len', 'tec', 'cmp'] as SortId[])('%s', by => {
    const ref = entries.map(e => ({ ...e.c, ...e.m, e })).sort(refSortFns[by]).map(x => x.e.id);
    expect(sortEntries(entries, by).map(e => e.id)).toStrictEqual(ref);
  });
  it('saved: los guardados más recientes primero', () => {
    const es = data.map((c, i) => toEntry({ ...c, key: 's' + i, savedAt: [5, 1, 9, 3, 7][i] }));
    expect(sortEntries(es, 'saved').map(e => e.c.savedAt)).toStrictEqual([9, 7, 5, 3, 1]);
  });
  it('toEntry y typesFor usan caché y calculan métricas', () => {
    expect(toEntry(data[0])).toBe(entries[0]);
    expect(typesFor('sport', sys.R)).toBe(typesFor('sport', sys.R.slice()));
    expect(entries[0].m).toStrictEqual(metrics(T, circuits[0]));
    expect(entries[0].geom()).toBe(entries[0].geom());
  });
});

import { afterEach, vi } from 'vitest';
import { subtitle, planLabel } from '@frontend/plan/labels.ts';
import { shareText } from '@frontend/plan/share.ts';
import { MODES as UI_MODES, modeAvailable, inventoryTotals } from '@frontend/state/modes.ts';
import { PRESETS } from '@data';

describe('textos de la interfaz (plan/labels) ≡ psub/ptitle de la referencia', () => {
  const e = (i: number) => toEntry({ ...circuits[i], systemId: 'sport', R: sys.R, key: 'lab' + i });
  it('subtítulo según el modo', () => {
    expect(subtitle(e(3))).toBe(`${circuits[3].seq.length} piezas · el tramo más claro, con soportes, va elevado`);
    expect(subtitle(e(2))).toBe(`${circuits[2].seq.length - 1} piezas · los dos carriles miden lo mismo`);
    const l = e(0), r = l.m.right;
    expect(subtitle(l)).toBe(`${circuits[0].seq.length} piezas · ` + (r ? `incluye ${r} curva${r > 1 ? 's' : ''} a la derecha` : 'todas las curvas en el mismo sentido'));
  });
  it('etiqueta accesible del plano', () => {
    expect(planLabel(e(0))).toBe(`Plano del circuito simple de ${refPlan.m(circuits[0].len)} m con ${circuits[0].seq.length} piezas`);
  });
});

describe('compartir (plan/share): Web Share → portapapeles → fallo', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('usa navigator.share si existe', async () => {
    const share = vi.fn(async () => {});
    vi.stubGlobal('navigator', { share });
    expect(await shareText('t', 'x')).toBe('shared');
    expect(share).toHaveBeenCalledWith({ title: 't', text: 'x' });
  });
  it('cancelar el diálogo no copia', async () => {
    vi.stubGlobal('navigator', { share: async () => { throw new DOMException('no', 'AbortError'); }, clipboard: { writeText: vi.fn() } });
    expect(await shareText('t', 'x')).toBe('cancelled');
  });
  it('sin Web Share (o con error) copia al portapapeles; si tampoco puede, «failed»', async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal('navigator', { share: async () => { throw new DOMException('no', 'NotAllowedError'); }, clipboard: { writeText } });
    expect(await shareText('t', 'x')).toBe('copied');
    expect(writeText).toHaveBeenCalledWith('x');
    vi.stubGlobal('navigator', { clipboard: { writeText: async () => { throw new Error('x'); } } });
    expect(await shareText('t', 'x')).toBe('failed');
  });
});

describe('tipos a buscar (state/modes) ≡ MODES de la referencia', () => {
  it('eight necesita cruce y bridge ≥ 4 soportes; totales de piezas y grados', () => {
    const [loop, eight, bridge] = UI_MODES;
    expect(UI_MODES.map(m => m.id)).toStrictEqual(['loop', 'eight', 'bridge']);
    expect([modeAvailable(loop, T, {}), modeAvailable(eight, T, { x: 1 }), modeAvailable(eight, T, {}),
      modeAvailable(bridge, T, { sup: 4 }), modeAvailable(bridge, T, { sup: 3 })]).toStrictEqual([true, true, false, true, false]);
    // ej: 8+4+2 rectas + 4+10+4+4 curvas; grados = (4·2 + 10·2 + 4·1 + 4·1) · 22,5
    expect(inventoryTotals(T, PRESETS.ej)).toStrictEqual({ pieces: 36, deg: 810 });
  });
});
