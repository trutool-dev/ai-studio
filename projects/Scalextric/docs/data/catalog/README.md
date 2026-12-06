# Catálogo de piezas (Hito 2) — investigación del coordinador

Un archivo JSON por sistema: `sport`, `classic`, `exin`, `scx`, `micro`, `compact`.
Cada pieza lleva `group` (track · special · elevation · border), `kind` (S recta · C curva · X cruce · P soporte · B borde),
`geometry`, `engine` (si el motor puede colocarla ya), `status` y `sources` (URLs).

## Estados
- **verified**: medida o referencia confirmada por el fabricante o por dos fuentes independientes que coinciden.
- **estimated**: una sola fuente, medición de aficionado o deducción (por ejemplo, longitud igual a una recta estándar).
- **conflict**: las fuentes no coinciden; se indica en `note`.
- **missing** (a nivel de sistema): no hay dato publicado; el usuario debe medirlo.

## Hallazgos clave (2026-12-06)
- Scalextric Sport/Classic: los radios 214/370/526/682 mm que circulan son el **borde exterior**. Radio al centro de la vía
  = 136/292/448/604 mm, comprobado con las longitudes de carril de la curva R4 C8235 (253/222 mm).
- Exin: mismas proporciones que Classic (8 estándar u 8 interiores = 360°; 16 exteriores o superexteriores = 360°).
  Las referencias de las rectas (3060/3063, PT/59/PT/60, 3058/3085) no coinciden entre fuentes.
- SCX / Scalextric Original: recta estándar de 360 mm; radios medidos por aficionados, aproximados.
- Micro (2019+): ancho 74,5 mm, separación de carriles 37,6 mm, rectas de 150 y 75 mm, curvas de 45° con radio ≈223 mm.
- Compact (1:43): rectas de 342, 228 y 114 mm; curvas de 90° y 45°; **sin radios publicados**.

## Huecos conocidos
- Geometría de boxes (C7014/C7015), salto C8211, cuentavueltas, chicanes y curvas peraltadas españolas.
- Radios de Compact y confirmación del de Micro.
- Sistemas no incluidos todavía por falta de datos: Super 124 (1968–1970), vías 4x4/rally, Micro anterior a 2019.

Cualquier pieza que falte se podrá añadir desde la app con «Añadir pieza personalizada» (previsto en el Hito 2).
