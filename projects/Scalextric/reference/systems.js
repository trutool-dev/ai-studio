// ---- Sistemas de vía. Radios al centro de la vía (mm), índices 0..3 = interior/R1 .. superexterior/R4 ----
const SYSTEMS = [
  {id: 'sport', name: 'Scalextric Sport / Digital / ARC', era: 'Hornby (Reino Unido) · 2001 a hoy', look: 'sport',
    how: 'Vía negra con enganche a presión por pestañas. Las curvas llevan la marca R1, R2, R3 o R4 y las referencias empiezan por C8…',
    R: [136, 292, 448, 604], ramp: 1100,
    pieces: [
      ['s1', 'Recta estándar', 'C8205', 'S', 350], ['s2', 'Media recta', 'C8207', 'S', 175], ['s4', 'Cuarto de recta', 'C8200', 'S', 87.5],
      ['r1h', 'Curva R1 90° (horquilla)', 'C8201', 'C', 0, 4], ['r1', 'Curva R1 45°', 'C8202', 'C', 0, 2], ['r1s', 'Curva R1 22,5°', 'C8278', 'C', 0, 1],
      ['r2', 'Curva R2 45°', 'C8206', 'C', 1, 2], ['r2s', 'Curva R2 22,5°', 'C8234', 'C', 1, 1],
      ['r3', 'Curva R3 22,5°', 'C8204', 'C', 2, 1], ['r4', 'Curva R4 22,5°', 'C8235', 'C', 3, 1],
      ['x', 'Cruce 90°', 'C8210', 'X', 409], ['sup', 'Soportes de elevación', 'C8226', 'P']
    ]},
  {id: 'classic', name: 'Scalextric Classic', era: 'Tri-ang / Hornby (Reino Unido) · años 60 a 2001', look: 'classic',
    how: 'Vía negra de plástico rígido con enganche de anilla en los extremos. Se une a la vía Sport solo con la recta adaptadora C8222.',
    R: [136, 292, 448, 604], ramp: 1100,
    pieces: [
      ['s1', 'Recta estándar', '', 'S', 350], ['s2', 'Media recta', '', 'S', 175], ['s4', 'Cuarto de recta', '', 'S', 87.5],
      ['r1', 'Curva interior (radio 1) 45°', '', 'C', 0, 2], ['r2', 'Curva estándar 45°', 'C151 / PT51', 'C', 1, 2],
      ['r3', 'Curva exterior 22,5°', '', 'C', 2, 1], ['r4', 'Curva exterior-exterior 22,5°', 'PT/84', 'C', 3, 1],
      ['x', 'Cruce 90°', '', 'X', 350, 'Comprueba que cada brazo mide lo que una recta estándar'], ['sup', 'Soportes de elevación', '', 'P']
    ]},
  {id: 'exin', name: 'Exin Scalextric', era: 'España · 1962 a 1993', look: 'exin',
    how: 'Vía negra fabricada en España con enganche metálico Exin. Las referencias van grabadas debajo: 3060 o PT/60 en las rectas, 3051 o PT/51 en la curva estándar.',
    R: [136, 292, 448, 604], ramp: 1100,
    pieces: [
      ['s1', 'Recta estándar', '3060 · PT/60', 'S', 350], ['s2', 'Recta 175 mm', 'PT/59', 'S', 175], ['s4', 'Recta 87 mm', '', 'S', 87.5],
      ['r1', 'Curva interior 45°', '', 'C', 0, 2], ['r2', 'Curva estándar 45°', '3051 · PT/51', 'C', 1, 2],
      ['r3', 'Curva exterior 22,5°', '', 'C', 2, 1], ['r4', 'Curva superexterior 22,5°', 'PT/84', 'C', 3, 1],
      ['x', 'Cruce 90°', '', 'X', 350, 'Comprueba que cada brazo mide lo que una recta estándar'], ['sup', 'Pilares del juego de puente', '', 'P']
    ]},
  {id: 'scx', name: 'SCX / Scalextric Original y Digital System', era: 'Tecnitoys y Scalextric España · 1993 a hoy', look: 'scx',
    how: 'La recta estándar mide 360 mm en lugar de 350. La vía digital es gris con aspecto de asfalto; la analógica, negra.',
    R: [146, 302, 458, 614], ramp: 1130,
    pieces: [
      ['s1', 'Recta estándar 360 mm', 'U10297X200 · 2000', 'S', 360], ['s2', 'Recta 180 mm', '', 'S', 180], ['s4', 'Recta 90 mm', '', 'S', 90],
      ['sc', 'Recta de cierre', '', 'S', 80, 'Unos 80 mm, según mediciones de aficionados'],
      ['r1', 'Curva interior 45°', '20110', 'C', 0, 2], ['r2', 'Curva estándar 45°', 'U10296X200 · B02001X200', 'C', 1, 2],
      ['r3', 'Curva exterior 22,5°', '', 'C', 2, 1], ['r4', 'Curva superexterior 22,5°', '', 'C', 3, 1],
      ['x', 'Cruce 90°', '', 'X', 360, 'Comprueba que cada brazo mide lo que una recta estándar'], ['sup', 'Pilares del juego de puente', '', 'P']
    ]}
];
if (typeof module !== 'undefined') module.exports = {SYSTEMS};
