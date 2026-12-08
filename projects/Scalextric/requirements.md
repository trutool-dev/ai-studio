# Requirements — Scalextric (generador de circuitos de slot)

## Descripción del proyecto
Scalextric es una app web instalable (PWA) que genera circuitos de slot a partir
de las piezas de vía y accesorios que tiene el usuario. El usuario elige su sistema
de vía, indica cuántas piezas tiene de cada tipo y la app le propone trazados
cerrados que caben en su mesa: simples, con cruces, con uno o varios puentes y
varios niveles, circuitos espectaculares y circuitos que se parecen a trazados
reales donde se corre la Fórmula 1. Después le guía pieza a pieza para montarlo.

Existe una versión funcional de referencia (un solo archivo HTML) en
`reference/`. El motor de generación y los datos de los sistemas de vía están
validados y deben portarse, no reinventarse.

## Tipo de proyecto
- PWA (Progressive Web App) instalable en Android e iOS desde el navegador
- 100 % estática y sin conexión una vez instalada: sin backend, sin base de datos,
  sin cuentas de usuario, sin IA
- Uso principal: móvil, en vertical, con una mano, en el suelo junto a las piezas

## Usuarios objetivo
- Aficionados al slot con una caja de piezas mezcladas (sets de inicio, ampliaciones,
  vías antiguas heredadas)
- Coleccionistas de vía española antigua (Exin, SCX) que no recuerdan medidas ni
  referencias
- Padres y madres montando el circuito con sus hijos

## Diferenciadores clave
- Circuitos generados con TUS piezas, no con un set comercial cerrado
- Varios sistemas y generaciones de vía, con ayuda para identificar cada pieza
- Modo Montar: la app dicta la siguiente pieza y centra el plano en ella
- Funciona sin conexión y se instala como una app

## Funcionalidades principales

### 1. Sistema de vía
- Selector con todos los sistemas y generaciones de vía de la marca, actuales e
  históricos, para los que existan datos fiables. Como mínimo:
  - 1:32 Reino Unido: Scalextric Sport / Digital / ARC (2001–hoy) y Scalextric Classic
    (Tri-ang / Hornby, años 60–2001)
  - 1:32 España: Exin Scalextric (1962–1993) y SCX / Scalextric Original y
    Digital System (Tecnitoys y Scalextric España, 1993–hoy)
  - 1:43 Scalextric Compact (España) y 1:64 Micro Scalextric / My First Scalextric
  - Otros (por ejemplo Super 124 de 1968–1970, o vías 4x4 / rally) si se encuentran
    medidas fiables; si no, se listan como «no soportado todavía»
- Al elegir uno se muestra cómo reconocerlo (enganche, color, escala, referencias)
- Avisos de compatibilidad entre sistemas (por ejemplo Classic ↔ Sport solo con la
  recta adaptadora C8222; las escalas distintas no se mezclan)

### 2. Catálogo de piezas y accesorios
- El catálogo incluye todas las piezas y accesorios conocidos de cada sistema,
  clasificados en cuatro grupos según cómo los usa la app:
  1. **Vía con geometría**: rectas de todas las longitudes, curvas de todos los radios
     y ángulos, rectas de cierre y adaptadoras. El motor las coloca.
  2. **Vía especial**: cruces (90° y otros ángulos), cambios de carril digitales,
     entrada y salida de boxes, chicanes, curvas peraltadas, Side Swipe, saltos,
     loops, rectas de salida / parrilla, cuentavueltas, rectas de conexión al
     transformador o powerbase. El motor las coloca con su geometría y sus reglas
     (por ejemplo, el powerbase en una recta, el loop con su espacio de entrada y salida).
  3. **Elevación**: soportes y pilares de cada altura, kits de puente, puentes
     elevados (C8295 y equivalentes), rampas. El motor los usa para puentes y niveles.
  4. **Bordes y decoración**: bordes interiores y exteriores, vallas, pianos, gradas,
     boxes, pórticos. No cambian el trazado; la app calcula cuántos hacen falta para
     el circuito elegido y cuántos sobran.
- Cada pieza lleva: nombre, referencia(s) por época, grupo, medidas (longitud, radio al
  centro de la vía, ángulo, altura, ancho), dibujo vectorial a escala para
  identificarla, compatibilidades y **fuente del dato con estado: verificado / estimado**
- El catálogo vive en archivos de datos (JSON o TS) separados del código, uno por
  sistema, para poder ampliarlo sin tocar el motor
- Como la marca ha sacado cientos de referencias en 60 años, se acepta que el
  catálogo inicial tenga huecos; por eso existe **«Añadir pieza personalizada»**: el
  usuario introduce longitud, o radio y ángulo, o altura, y la pieza entra en el
  motor como cualquier otra

### 2b. Inventario
- Una fila por pieza con su dibujo, nombre, referencia, medida y contador − / +,
  agrupadas como en el catálogo y con buscador por nombre o referencia
- Solo se muestran por defecto las piezas habituales del sistema; «Ver catálogo
  completo» despliega el resto
- Presets: inventario de ejemplo, sets comerciales conocidos del sistema (si hay
  datos de su contenido), poner a cero
- Inventario guardado por sistema en el dispositivo (localStorage)
- Ajuste de radios por sistema con botón para volver a los de referencia

### 3. Generación de circuitos
- Tipos a buscar (casillas; los que no son posibles con el inventario aparecen
  desactivados con el motivo):
  - **Simples**: una vuelta sin cruzarse
  - **Con cruce plano**: en 8 o con varios cruces si hay varias piezas de cruce
  - **Con puentes y varios niveles**: uno o varios puentes, tramos que pasan por
    encima de otros a distintas alturas (hasta 3 niveles si hay soportes), incluidos
    puentes apilados
  - **Espectaculares**: aprovechan al máximo las piezas especiales y la elevación
  - **Circuitos reales**: trazados que se parecen a circuitos reales de Fórmula 1
    (sección 3c)
- Condiciones: ancho y fondo de la mesa (cm), altura libre disponible (cm), mínimo de
  piezas, holgura de encaje (mm), permitir contracurvas, pendiente máxima de las rampas
- La búsqueda corre en un Web Worker con progreso y resultados en vivo, durante 15 s
  como máximo; se puede detener
- Ordenar por: recomendados, más largos, más técnicos, más compactos, más
  espectaculares, más parecidos al real, guardados

### 3a. Puentes y niveles
- Cada cruce entre tramos se resuelve como cruce plano (si hay pieza de cruce en ese
  punto) o como paso a distinto nivel
- El motor asigna una altura a cada unión de piezas: en cada cruce el tramo superior
  queda al menos una altura libre por encima del inferior (valor por sistema, unos
  10 cm en 1:32), y entre uniones consecutivas la pendiente no supera la máxima
  configurada
- Cuenta los soportes necesarios por altura y comprueba que el usuario los tiene
- El plano muestra la altura de cada tramo con un tono progresivo y una etiqueta en
  cm; el modo Montar indica qué altura de soporte va en cada unión
- Vista lateral opcional del perfil de alturas a lo largo de la vuelta

### 3b. Circuitos espectaculares
- Puntuación «espectáculo» explicable que suma: número de puentes y niveles, uso de
  piezas especiales (loops, saltos, peraltes, Side Swipe, chicanes), recta larga antes
  de una curva cerrada, cambios de dirección enlazados, aprovechamiento de la mesa
- Cada circuito muestra en una línea por qué es espectacular
  («2 puentes, peralte en la curva 3, recta de 2,1 m antes de la horquilla»)

### 3c. Circuitos reales
- Biblioteca de trazados reales simplificados dibujados por el equipo como línea
  central normalizada, con nombre del circuito y país. Lista inicial: Monza,
  Spa-Francorchamps, Silverstone, Mónaco, Barcelona-Catalunya, Suzuka (en 8, con
  puente), Interlagos, Red Bull Ring, Hungaroring, Zandvoort, Imola, Jarama
- El motor busca circuitos que sigan la forma del trazado elegido, escalado a la
  mesa, guiando la búsqueda por puntos de paso y puntuando el parecido (distancia de
  forma normalizada, mostrada como % de parecido)
- Se muestra la silueta del circuito real superpuesta al plano generado para
  compararlos
- Solo nombres de circuitos como referencia descriptiva: sin logotipos, marcas ni
  imágenes oficiales

### 4. Plano del circuito
- SVG a escala sobre un tablero de madera: asfalto, dos carriles, pianos en curvas,
  juntas entre piezas, salida a cuadros y flecha de sentido
- Tramos elevados con sombra, tono según altura, etiqueta de altura y marcas de
  soporte; cruces planos marcados; piezas especiales con su propio dibujo
- Zoom con dos dedos, arrastre con un dedo, doble toque para encuadrar, botones + y −
- Datos: longitud por vuelta, ocupación (cm), recta más larga, tramos de curva o
  soportes necesarios

### 5. Modo Montar
- Paso a paso: «Pieza 7 de 31», dibujo de la pieza, nombre, sentido (izq./der.),
  altura y soporte que va en su unión cuando aplique; 1.ª y 2.ª pasada de cada cruce
- Al final, paso de bordes y decoración: cuántos bordes y vallas de cada tipo poner
- El plano resalta la pieza actual en rojo, atenúa las pendientes y se centra en ella
  (desactivable)
- Botones grandes Anterior / Siguiente en la zona del pulgar; tocar una pieza del
  plano salta a ese paso; barra de progreso; el paso se recuerda
- Mantener la pantalla encendida mientras se monta (Wake Lock API si está disponible)
- Lista completa plegable y tabla de piezas: usa / tienes / sobran

### 6. Guardar y compartir
- Marcar circuitos como guardados (estrella); se conservan entre sesiones
- Compartir la lista de montaje con Web Share API; si no existe, copiar al portapapeles

### 7. PWA
- manifest con nombre, iconos (192, 512, maskable) y apple-touch-icon,
  display standalone, orientación libre, theme-color
- Service worker: precarga de la app para uso sin conexión, actualización automática
  con aviso «Nueva versión disponible · Actualizar»
- Instalable desde Chrome (Android) y Safari (iOS, «Añadir a pantalla de inicio»)

## Interfaz (móvil primero)
- Barra superior fina con el nombre de la app, el sistema activo, guardar y compartir
- Pestañas inferiores: Piezas · Circuitos · Montar, respetando safe areas (notch y barra
  de gestos)
- Al pulsar «Generar circuitos» se pasa a Circuitos
- En pantallas ≥1000 px: Piezas fija a la izquierda y Circuitos/Montar a la derecha
- Identidad propia del mundo del slot (no el sistema de diseño estándar del estudio):
  asfalto #26282c, madera de tablero #e8d3aa, rojo carreras #d7191f, blanco;
  tipografías Titillium Web (títulos) y Barlow (texto)
- Modo oscuro, objetivos táctiles ≥44 px, inputs ≥16 px (sin zoom en iOS),
  contraste WCAG AA, prefers-reduced-motion respetado

## Requisitos no funcionales
- Primera carga < 2 s en 4G; Lighthouse PWA instalable y Accesibilidad ≥ 90
- Sin dependencias de red tras instalar (fuentes cacheadas o con fallback de sistema)
- Navegadores: Chrome Android y Safari iOS de los dos últimos años, escritorio moderno
- Ninguna recogida de datos personales; todo se guarda en el dispositivo

## Fuera de alcance (no hacer)
- Backend, base de datos, autenticación, IA, notificaciones push
- Publicación en Google Play / App Store (posible fase 2 con TWA o Capacitor)
- Simulación de conducción o de tiempos por vuelta
- Mezclar sistemas de escalas distintas en un mismo circuito

## Hitos (cada uno se entrega funcionando y desplegado)
1. **PWA base**: la app de `reference/` portada a la nueva arquitectura, instalable y
   sin conexión, con la interfaz móvil (pestañas, zoom, modo Montar, guardados)
2. **Catálogo completo**: datos de todos los sistemas con fuentes, vía especial,
   bordes y decoración, pieza personalizada, buscador
3. **Puentes y niveles**: varios puentes, alturas, soportes por altura, perfil lateral
4. **Espectaculares**: puntuación y uso de piezas especiales en el motor
5. **Circuitos reales**: biblioteca de trazados, búsqueda guiada por forma, % de
   parecido y silueta superpuesta

## Stack recomendado
- Vite + React + TypeScript (stack web del agente frontend)
- vite-plugin-pwa (Workbox) para manifest y service worker
- Motor y datos de sistemas como módulos TypeScript puros, sin dependencias de UI
- Tests: unitarios del motor (Jest o Vitest) + e2e con Playwright en viewport móvil
- Despliegue: GitHub Pages con GitHub Actions (sitio estático, HTTPS, gratis)

## Agentes del estudio
- Necesarios: orchestrator, design, frontend, tests, devops, docs
- El catálogo de piezas (hito 2) y la biblioteca de circuitos reales (hito 5) son
  trabajo de investigación con fuentes; el orquestador lo asigna como tarea propia
  (por ejemplo al agente docs, que deja los datos en `data/` con sus fuentes) antes
  de que frontend los consuma
- No necesarios: backend, database, ai, security, telegram, jailbreak
- apple-design: sus principios (respuesta inmediata, gestos 1:1, safe areas, reduced
  motion) aplican, pero sus skills están pensados para Expo/Reanimated; usar solo como
  referencia de auditoría

## Criterios de aceptación
1. Con el inventario de ejemplo de Scalextric Sport y mesa 360 × 240 cm, en 15 s
   aparecen circuitos simples, con cruce y con puente
2. Todo circuito generado cierra: el final del trazado coincide con el inicio con
   error ≤ 2 × holgura y mismo rumbo (test unitario sobre cientos de semillas)
3. Ningún tramo se cruza con otro salvo en una pieza de cruce o con la altura libre
   mínima entre niveles; ninguna rampa supera la pendiente máxima
4. Con soportes suficientes aparecen circuitos con 2 o más puentes y al menos un
   punto a 2 niveles por encima del suelo; los soportes calculados por altura cuadran
   con el plano
5. Cada pieza del catálogo tiene fuente y estado (verificado / estimado); una pieza
   personalizada añadida por el usuario aparece en los circuitos generados
6. Para Monza y Suzuka, con piezas suficientes, la app genera al menos un circuito
   con parecido ≥ 70 % y muestra la silueta real superpuesta
7. Los circuitos espectaculares muestran su puntuación y el motivo en una línea
8. En un iPhone de 390 px de ancho se puede elegir sistema, ajustar piezas, generar,
   ampliar el plano con dos dedos y montar paso a paso sin scroll horizontal
9. Instalada la PWA, en modo avión la app abre, genera y muestra circuitos guardados
