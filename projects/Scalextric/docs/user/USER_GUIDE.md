# Guía de uso de SlotCircuit

SlotCircuit te propone circuitos de slot cerrados que puedes montar **con las piezas que tienes** y que caben en tu
mesa, te los dibuja a escala y te guía pieza a pieza para montarlos. Es compatible con varios sistemas de vía
Scalextric. Funciona en el navegador, se puede instalar como una app y, una vez abierta con conexión, funciona sin
conexión.

> **Estado:** versión 0.1.0, todavía sin publicar. Aún no hay una dirección web pública; esta guía describe la app
> tal como está hoy.

La app tiene tres pestañas abajo: **Piezas**, **Circuitos** y **Montar**. En una pantalla ancha (tablet en
horizontal u ordenador), Piezas queda fija a la izquierda y Circuitos / Montar a la derecha.

---

## 1. Elegir tu sistema de vía

En **Piezas → Tu sistema de vía** aparece el sistema activo con una pista para reconocerlo (color, enganche,
referencias). Pulsa **«Otros 3 sistemas»** para ver el resto:

| Sistema | Época |
|---------|-------|
| Scalextric Sport / Digital / ARC | Hornby (Reino Unido), 2001 a hoy |
| Scalextric Classic | Tri-ang / Hornby (Reino Unido), años 60 a 2001 |
| Exin Scalextric | España, 1962 a 1993 |
| SCX / Scalextric Original y Digital System | Tecnitoys y Scalextric España, 1993 a hoy |

También puedes cambiar de sistema tocando su nombre en la barra superior. Cada sistema guarda su propio inventario
y sus propias medidas.

## 2. Indicar tus piezas

En **Tus piezas** hay una fila por pieza (rectas, curvas, cruce y soportes) con su dibujo, nombre, referencia y
medida, y un contador **− / +**. Los dibujos están a escala entre sí y muestran la pieza vista desde arriba.

Atajos para rellenar el inventario:
- **Inventario de ejemplo** (es lo que verás la primera vez).
- **Set básico (óvalo)**: 6 rectas estándar y 8 curvas estándar.
- **Poner a cero**.

Abajo verás un resumen, por ejemplo «36 rectas y curvas · 810° de curva». Para cerrar una vuelta hacen falta
**al menos 360° de curva**.

### Qué circuitos buscar

| Tipo | Necesitas |
|------|-----------|
| Circuitos simples | Rectas y curvas |
| En forma de 8 con cruce plano | Una pieza de cruce |
| En forma de 8 con puente | Al menos 4 soportes o pilares de elevación |

Si te falta algo, la casilla aparece desactivada y te dice el motivo. En esta versión el puente es uno solo.

### Condiciones

- **Ancho y fondo de la mesa (cm)**: el circuito debe caber (por defecto 360 × 240 cm).
- **Mínimo de piezas por circuito**.
- **Holgura de encaje (mm)**: cuánto puede «forzarse» el cierre del circuito.
- **Permitir contracurvas**: curvas a la derecha, eses y chicanes.
- **Ajustar medidas de este sistema**: radios de las curvas (ver el apartado 9).

## 3. Generar circuitos

Pulsa **«Generar circuitos»**. La app pasa a la pestaña **Circuitos** y busca durante un máximo de 15 segundos;
verás el tiempo, los circuitos encontrados y los intentos. Puedes pulsar **«Detener»** cuando quieras y, al
terminar, **«Buscar más»** para otra tanda.

Una búsqueda nueva sustituye la lista anterior, y los resultados no se conservan al cerrar la app: marca con la
estrella los que quieras guardar (apartado 6).

Si no encuentra ninguno, prueba a añadir curvas, ampliar la mesa, bajar el mínimo de piezas o subir un poco la
holgura.

Debajo del plano está la galería. Ordénala con **Recomendados**, **Más largos**, **Más técnicos**,
**Más compactos** o **Guardados**, y toca una tarjeta para abrir ese circuito.

## 4. El plano y el zoom

El plano está a escala sobre un tablero de madera: asfalto, dos carriles, pianos en las curvas, juntas entre
piezas, salida a cuadros y flecha de sentido. El cruce plano va marcado y, en los circuitos con puente, el tramo
elevado se ve más claro, con sombra y marcas de soporte.

- **Dos dedos**: ampliar o reducir.
- **Un dedo**: mover el plano.
- **Doble toque**: volver a ver el circuito entero.
- Botones **+**, **−** y **encuadrar**. En ordenador también sirve la rueda del ratón.

Debajo se muestran la longitud por vuelta, lo que ocupa (cm), la recta más larga y los tramos de curva (o los
soportes necesarios si hay puente).

## 5. Montar paso a paso

Abre la pestaña **Montar** con un circuito elegido.

- Arriba ves **«Pieza 7 de 31»**, el dibujo de la pieza, su nombre y si la curva va a la **izq.** o a la **der.**
  (siempre respecto al sentido de la marcha).
- Avisos cuando toca: **«Elevada · soporte en esta unión»**, **«1.ª pasada por el cruce»** y **«2.ª pasada por el
  cruce»**.
- En el plano la pieza actual se marca en **rojo**. Con **«Seguir pieza»** activado, el plano se centra solo en
  ella.
- Botones grandes **Anterior** y **Siguiente**. También puedes tocar una pieza del plano para saltar a ese paso.
- La barra de progreso indica cuánto llevas, y el paso se recuerda aunque cierres la app.
- Mientras montas, la pantalla se mantiene encendida (si tu navegador lo permite).
- **«Lista completa y piezas que usa»** despliega todos los pasos y una tabla **Usa / Tienes / Sobran**.

Empieza por la recta de la salida a cuadros y avanza en el sentido de la marcha.

## 6. Guardar y compartir

- **Guardar**: toca la **estrella ★** de la barra superior. Vuelve a tocarla para quitarlo. Los guardados se ven en
  **Circuitos → Guardados**, se dibujan sin volver a buscar y siguen ahí aunque cambies de sistema.
- **Compartir**: el botón de compartir envía la **lista de montaje** (pieza a pieza, en texto) con el menú de
  compartir del móvil. Si el navegador no lo admite, la lista se copia al portapapeles («Lista de montaje copiada»).

## 7. Instalar la app

Todavía no hay una dirección pública. Cuando la haya, ábrela con conexión y:

- **Android (Chrome)**: menú **⋮** → **«Instalar aplicación»** (o **«Añadir a pantalla de inicio»**).
- **iPhone / iPad (Safari)**: botón **Compartir** → **«Añadir a pantalla de inicio»** → **Añadir**.
- **Ordenador (Chrome o Edge)**: icono de instalar en la barra de direcciones.

SlotCircuit aparecerá con su icono y se abrirá a pantalla completa, sin la barra del navegador.

## 8. Uso sin conexión

La primera vez que abres la app **con conexión**, se descarga entera y aparece el aviso **«Lista para usar sin
conexión»**. A partir de ahí puedes abrirla, generar circuitos, montarlos y ver tus guardados sin internet (por
ejemplo, en modo avión).

Cuando haya una versión nueva verás **«Nueva versión disponible · Actualizar»**.

Todo (piezas, medidas, guardados, paso de montaje) se guarda **solo en este dispositivo y este navegador**. No hay
cuentas ni se envía nada. Si borras los datos del navegador o desinstalas la app, se pierde.

## 9. Medir el radio de una curva («Ajustar medidas»)

Las medidas de fábrica pueden no coincidir con tus piezas, sobre todo en vía antigua. Si los circuitos no cierran
bien al montarlos, mide tus curvas y corrígelas en **Piezas → Condiciones → Ajustar medidas de este sistema**.

La app pide el **radio al centro de la vía, en milímetros**: la distancia desde el centro del círculo hasta la línea
central de la pieza (el punto medio entre las dos ranuras).

Cómo medirlo:

1. Une curvas **iguales** hasta formar **media vuelta (180°)**: 2 curvas de 90°, 4 de 45° u 8 de 22,5°.
2. Ponla en el suelo. Los dos extremos libres quedan uno frente al otro.
3. Mide la distancia entre la **línea central** de un extremo y la del otro (el punto medio entre las dos ranuras
   de cada extremo).
4. **Divide entre 2**: ese es el radio.

Si te resulta más fácil medir por fuera: mide de **borde exterior a borde exterior** de la media vuelta, **resta el
ancho de una pieza** (mídelo de borde a borde en una recta) y **divide entre 2**.

Escribe el valor en la casilla de esa curva. Cada sistema guarda sus propias medidas; **«Volver a las medidas de
referencia»** deshace los cambios.
