# Requirements — Scalextric (generador de circuitos de slot)

## Descripción del proyecto
Scalextric es una app web instalable (PWA) que genera circuitos de slot a partir
de las piezas de vía que tiene el usuario. El usuario elige su sistema de vía,
indica cuántas piezas tiene de cada tipo y la app le propone trazados cerrados que
caben en su mesa: simples, en forma de 8 con cruce plano y en forma de 8 con puente.
Después le guía pieza a pieza para montar el circuito elegido.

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
- Selector con 4 sistemas: Scalextric Sport/Digital/ARC, Scalextric Classic,
  Exin Scalextric, SCX/Scalextric Original y Digital System
- Al elegir uno se muestra cómo reconocerlo (enganche, color, referencias)
- Datos completos en `reference/systems.js` (piezas, referencias, longitudes, radios,
  ángulos, rampa de puente). Se portan tal cual.

### 2. Inventario de piezas
- Una fila por pieza: dibujo vectorial a escala (vista superior, color y enganche del
  sistema), nombre, referencia si se conoce, medida, y contador − / + / campo numérico
- Grupos: Rectas, Curvas, Cruces y puentes (cruce 90° y soportes de elevación)
- Presets: inventario de ejemplo, set de inicio típico, poner a cero
- Inventario guardado por sistema en el dispositivo (localStorage)
- Ajuste de los radios de curva por sistema, con botón para volver a los de referencia

### 3. Generación de circuitos
- Tipos a buscar (casillas): simples · en 8 con cruce plano (requiere ≥1 cruce) ·
  en 8 con puente (requiere ≥4 soportes). Los no disponibles aparecen desactivados
  con el motivo.
- Condiciones: ancho y fondo de la mesa (cm), mínimo de piezas, holgura de encaje (mm),
  permitir contracurvas
- La búsqueda corre en un Web Worker durante 15 s como máximo, muestra progreso y los
  circuitos aparecen según se encuentran; se puede detener
- Ordenar por: recomendados, más largos, más técnicos, más compactos, guardados
- Motor: `reference/engine.js` (búsqueda en profundidad aleatorizada con poda por
  alcance y giro, detección de colisiones con separación a lo largo de la pista,
  cierre por holgura, figura en 8 por dos lóbulos, puentes con rampa y recuento
  de soportes). Se porta a TypeScript sin cambiar su comportamiento.

### 4. Plano del circuito
- SVG a escala sobre un tablero de madera: asfalto, dos carriles, pianos en curvas,
  juntas entre piezas, salida a cuadros y flecha de sentido
- Tramo elevado más claro con sombra y marcas de soporte; cruce plano marcado
- Zoom con dos dedos, arrastre con un dedo, doble toque para encuadrar, botones + y −
- Datos: longitud por vuelta, ocupación (cm), recta más larga, tramos de curva o
  soportes necesarios

### 5. Modo Montar
- Paso a paso: «Pieza 7 de 31», dibujo de la pieza, nombre, sentido (izq./der.),
  «elevada» y «soporte en el inicio» cuando aplique; 1.ª y 2.ª pasada del cruce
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
- Micro Scalextric (1:64), Compact (1:43), piezas especiales (cambio de carril
  digital, curvas peraltadas, Side Swipe), puentes dobles

## Stack recomendado
- Vite + React + TypeScript (stack web del agente frontend)
- vite-plugin-pwa (Workbox) para manifest y service worker
- Motor y datos de sistemas como módulos TypeScript puros, sin dependencias de UI
- Tests: unitarios del motor (Jest o Vitest) + e2e con Playwright en viewport móvil
- Despliegue: GitHub Pages con GitHub Actions (sitio estático, HTTPS, gratis)

## Agentes del estudio
- Necesarios: orchestrator, design, frontend, tests, devops, docs
- No necesarios: backend, database, ai, security, telegram, jailbreak
- apple-design: sus principios (respuesta inmediata, gestos 1:1, safe areas, reduced
  motion) aplican, pero sus skills están pensados para Expo/Reanimated; usar solo como
  referencia de auditoría

## Criterios de aceptación
1. Con el inventario de ejemplo de Scalextric Sport y mesa 360 × 240 cm, en 15 s
   aparecen circuitos de los tres tipos
2. Todo circuito generado cierra: el final del trazado coincide con el inicio con
   error ≤ 2 × holgura y mismo rumbo (test unitario sobre cientos de semillas)
3. Ningún circuito simple se cruza consigo mismo; los de cruce y puente se cruzan
   exactamente una vez
4. En un iPhone de 390 px de ancho se puede elegir sistema, ajustar piezas, generar,
   ampliar el plano con dos dedos y montar paso a paso sin scroll horizontal
5. Instalada la PWA, en modo avión la app abre, genera y muestra circuitos guardados
6. Los datos de piezas y radios coinciden con `reference/systems.js`
