# BUGS — Scalextric (agente tests)

Formato: ID · severidad · estado · dónde · repro mínimo · test de regresión.

## BUG-001 · Baja · Abierto (en la referencia; el port lo copia a propósito)

**Puente: un punto del paso inferior cae unos milímetros dentro de la rampa del paso superior.**

- Dónde: `bridgeCheck` (`reference/engine.js` y `frontend/src/engine/bridgeCheck.ts`, idénticos).
  Comprueba la separación entre el paso inferior y el centro del puente con el **promedio** de los pares
  de puntos cercanos de cada cruce (`cd(l, u) < H + 80`), no punto a punto. Los puntos extremos del paso
  inferior pueden quedar a menos de `ramp` del centro del puente, es decir, sobre el pie de la rampa.
- Repro mínimo (Node, motor TS o referencia, da lo mismo; motor tras la corrección de `firstS`):
  ```js
  const sys = SYSTEMS.find(s => s.id === 'sport');
  const T = buildTypes(sys, sys.R);
  const inv = T.map(t => ({s1:8,s2:4,s4:2,r1:4,r2:10,r2s:4,r3:4,x:1,sup:16})[t.id] || 0);
  const c = attempt(T, inv, {minN:10,maxN:40,tol:5,allowRight:true,maxW:3600,maxH:2400,ramp:1100}, 3682335, 2500, 'bridge');
  // c.zones = [[-793.7, 1406.3]] → centro u = 306.3, rampa 1100 mm.
  // Un punto del paso inferior a < 148 mm del paso superior está a 1042,5 mm (a lo largo de la vuelta) de u:
  // 57,5 mm dentro de la zona elevada, aunque el centro del paso inferior cumple H + 80.
  ```
- Impacto: con rampa lineal, la vía inferior en ese punto estaría a ~5 % de la altura libre
  (≈ 5 mm sobre 100 mm). Poco relevante en la práctica, pero incumple la regla estricta de TE-4
  («el tramo inferior fuera de la zona elevada») y el criterio 3 si se interpreta punto a punto.
  Frecuencia: 1 de 27 circuitos con puente (500 semillas × 4 sistemas). Antes del cambio de `firstS`
  aparecía en classic/exin con la semilla 3745687 (7 mm dentro): el defecto es de la regla, no de una semilla.
- Propuesta (para H3, cuando el diferencial de `bridge` deje de estar fijado): comprobar la distancia
  por punto, o usar un margen `H + 80` que tenga en cuenta la extensión del cruce.
- Regresión: `unit/bugs.test.ts` (`it.fails` mientras exista; se reproduce también en la referencia) y la
  excepción en `fixtures/known-bugs.ts`, que usa la prueba estricta de `engine.sport.test.ts`.

## Peculiaridades intencionadas (NO corregir: el port replica la referencia, ADR-002)

- **Q-1 · `buildTypes` pierde las notas de rectas y cruces.** La referencia lee la nota de `p[6]`, que solo
  existe en curvas; las notas de S/X están en `p[5]`. Fijado en `unit/engine.diff.test.ts`
  («peculiaridad fijada…»). Los datos (`SYSTEMS`) sí conservan las notas (`unit/data.diff.test.ts`).

## Corregido

- **Q-2 (antes peculiaridad) · `firstS` se ignoraba cuando la recta era la pieza 0** (`c.firstS && …` con 0
  falsy). Corregido por el orquestador en referencia y port (`c.firstS !== undefined && c.firstS >= 0`).
  Tests: `engine.<sistema>.test.ts` («el circuito empieza por una recta», loop y bridge, sobre todo el corpus)
  y `engine.unit.test.ts` (`walk` con `firstS: 0` empieza por la pieza 0). Ambos fallan con la condición antigua.
- **BUG-002 · Media · Corregido** (introducido por la corrección de `firstS`; corregido por el orquestador en
  referencia y port con `si = T.findIndex((t, i) => t.k === 'S' && cnt[i] > 0)`).

  **Sin rectas en el inventario ya no se genera ningún circuito simple ni con puente.**

  - Dónde: `attempt` pasa `firstS: si` (índice de la primera recta del CATÁLOGO, `T.findIndex(k === 'S')`),
    aunque el usuario tenga 0 piezas de esa recta (o de ninguna). `walk` exige entonces `T[i].k === 'S'` como
    primera pieza y descarta todas las curvas → no hay circuito.
  - Repro mínimo (sport, mesa 360 × 240, `minN: 4`): inventario `{r2: 8}` (un círculo de 8 curvas R2 de 45°)
    o `{r2: 10, r1: 4}` → `attempt(..., 'loop')` devuelve `null` en las 20 primeras semillas (`n * 7919`).
    Con la condición anterior (`c.firstS && …`) salían 19 de 50 y 42 de 50 circuitos respectivamente.
  - Impacto: un usuario con solo curvas (o con el preset a cero más algunas curvas) ve «Sin circuitos»,
    aunque el requisito «Simples: una vuelta sin cruzarse» se cumple con un círculo.
  - Propuesta: pasar `firstS` solo si alguna recta tiene existencias (p. ej.
    `si = T.findIndex((t, i) => t.k === 'S' && cnt[i] > 0)`, y `undefined`/`-1` si no hay), o en `walk` aplicar la
    regla solo cuando haya alguna recta con `cnt > 0`. Cambio en referencia y port a la vez (ADR-002).
  - Regresión: `unit/bugs.test.ts` «BUG-002 (corregido)»: con `{r2: 8}` y `{r2: 10, r1: 4}` hay circuitos simples
    (TS ≡ referencia) y, con `s1` a cero, el circuito empieza por la recta que sí hay. Con la línea `si` anterior
    los dos primeros tests fallan.
