# Pegar captura: cargar una mezcla desde la pantalla "Posibles resultados" (diseño corto)

Pedido del dueño: "una manera más sencilla de cargar las mezclas, algo no tan tedioso como cargar tropa por tropa".
Va en la web (lo puede usar cualquiera), en la página Subir mezclas.

## Cómo se usa
1. Eliges la tropa A y la tropa B (con autocompletar, como en el inicio).
2. Pegas la captura de "Posibles resultados" (Ctrl + V), o eliges el archivo. Si tiene página 2, pegas también esa.
3. La web encuentra las cartas, reconoce cada tropa por su dibujo y lee el %. Muestra una fila por carta:
   - el recorte de la carta;
   - la tropa reconocida, que se puede cambiar buscando por nombre;
   - el %, que se puede corregir.
   - Dudas:
     - Si dos tropas tienen el mismo dibujo, quedan las dos: "X o Y".
     - Si no reconoce la tropa, la fila pide elegirla.
     - Si no puede leer el %, la fila lo pide.
   - Abajo se muestra la suma de los % (tiene que dar 100).
4. "Subir": va por `aportar()`. Lo del admin se publica y lo de los demás queda para revisar.

## Cómo reconoce
- **Cartas:** rectángulos blancos casi cuadrados sobre el fondo beige. No importa el tamaño de la captura.
- **Tropa:** el dibujo se compara con las 558 cartas de la enciclopedia, que son las mismas imágenes que ya usa la wiki.
  - Se compara en gris, con el contraste igualado y los bordes, así la carta en color se parece a la versión gris de la enciclopedia.
  - El encuadre (qué parte de la carta de resultados equivale a la de la enciclopedia) se calibró con tropas conocidas.
  - Prueba con 2 capturas: 17 cartas, 16 bien (0,80 a 0,93 contra menos de 0,47 de la siguiente).
    La que falta es el dibujo compartido por Jefe Dragón mortal y Dragón negro (0,76 y 0,75).
  - Las huellas de las 558 cartas se calculan de antemano con el mismo código de la página, corrido en Chromium.
    Quedan en `web/datos/cartas.bin` y se bajan solo al usar Pegar captura.
- **%:** el cartel verde de arriba a la derecha. Se separa cada letra blanca y se compara con ejemplos sacados de capturas reales.
  Si una letra no se parece a ninguna, el % queda para escribir a mano.

## Dato nuevo: resultado con dos posibles tropas
- Cada resultado puede tener `o`: la otra tropa posible. Por ejemplo `{t: Jefe Dragón mortal, p: 10.25, o: Dragón negro}`.
- La wiki lo muestra como "Jefe Dragón mortal o Dragón negro". En la ficha de cada una de las dos aparece en "Sale de" con "(o la otra)".
- El servidor lo valida y lo guarda: `o` es una tropa, distinta de `t`.
- La app de escritorio por ahora no lo ve: muestra solo `t`.
- Por eso, un resultado que llega sin la clave `o` (la app, o versiones viejas de la app en otras computadoras) mantiene la `o` que
  ya está publicada para esa tropa en esa mezcla. Para sacarla hay que mandar `"o": null`. "Pegar captura" siempre manda `o`
  (el nombre o `null`), porque el usuario revisó carta por carta. La misma regla está en `_aplicar()` y en `W.resumen`/`W.revisar`.

## Fuera de esto
- Leer A y B de la captura del mezclador.
- Leer el nombre que aparece al pasar el mouse.
- Usarlo desde la app.
