# Enciclopedia: las 558 unidades del juego en la wiki (diseño corto)

Aprobado por el dueño el 2026-12-20.

## Para qué
Cargar mezclas era tedioso: cada tropa nueva se creaba a mano con nombre e imagen.
El juego tiene 558 unidades (más algunas ocultas) y la wiki tenía 194.
La enciclopedia del juego ("Colección de unidades") muestra en cada página el nombre, el poder (⚔) y la imagen de hasta 20 unidades.
Con 37 capturas se carga la lista entera de una vez.
Después vendrá "Pegar captura" para cargar mezclas; queda fuera de este trabajo.

## Qué se hace
- `app/catalogo/enciclopedia.tsv`: las 558 unidades (página, grupo, nombre, poder y una marca de nombre deducido), leídas de las capturas en `.capturas/enciclopedia/` (no se suben al repositorio).
  Controles hechos: la cantidad de cartas por página coincide con la detectada; hay 89 en color, igual que el "89 / 558" del juego; el poder coincide con el de las 28 tropas que ya estaban anotadas en `PROGRESO.md`.
- Las tropas tienen ahora **poder** (número, opcional), **grupo** y **orden** (posición en la enciclopedia), y una marca **gris** para la imagen.
- **Base de datos:** columnas nuevas en `tropas`.
  `semilla.sql` pasa a cargar las 558 unidades más las 2 ocultas que ya existían ("Gólem invocado" y "Esbirro de Lythos", sin poder).
  Se une por nombre (sin tildes ni mayúsculas): una tropa que ya existe recibe poder, grupo y orden, y conserva su id y su imagen; una que falta se crea.
  Se puede volver a pegar sin romper nada.
- **Imágenes nuevas:** se recortan de las capturas, del mismo tamaño que las actuales (81×81, con el poder arriba, como las que ya hay).
  Las unidades que el dueño no tiene quedan en gris, con `gris = true`.
- **Reemplazo de grises:** si alguien aporta una tropa cuya imagen en la web es gris, su imagen la reemplaza (como hoy se llena una que falta), siempre que la suya no sea también gris. La web lo revisa mirando los colores antes de subirla.
  Queda anotado en `cambios`, así que "Deshacer" del admin lo revierte.
- **Aportes:** el `.mezclador` puede traer `poder` por tropa. Si la tropa de la web no tiene poder, se llena (también se puede deshacer). Nunca se pisa un poder que ya existe.
- **Web:** la ficha de tropa muestra poder y grupo. Página nueva **"Unidades"** (`#/unidades`), con todas por grupo en el orden del juego, imagen, nombre y poder; las que no tienen grupo van al final.
  En el menú, "Tropas" sigue siendo el buscador.
- **App:** el diálogo de tropa tiene un campo **Poder** y la lista lo muestra. "Bajar de la web" trae el poder y llena el de las tropas que no lo tienen.
  El diálogo cuenta también cuántas tropas reciben poder.
  Exportar e importar `.mezclador` lo conservan.
- **Nombre repetido:** hay dos "Escorpión" en el juego. El arma de asedio (⚔ 112, la que ya estaba en la wiki) queda como "Escorpión"; el mitológico (⚔ 1980) pasa a ser "Escorpión (mitológico)".
- **Nombres deducidos:** 17 nombres tapados en la captura se dedujeron por el patrón. Quedan marcados en el TSV y se pueden corregir después.

## Formas consideradas
- **A, elegida:** el dueño manda capturas y Claude las transcribe y verifica.
  Son 37 capturas, de una sola vez, porque la lista es igual para todos.
- **B, descartada:** un botón en la app que lea las capturas con OCR.
  Cuesta mucho más, el texto chico falla seguido y alcanza con hacerlo una vez.

## No es parte de esto
"Pegar captura" para las mezclas, editar poder desde la web y mostrar con qué tropas se puede mezclar según el poder (B ≥ A/3).

## Publicar
El dueño pega `schema.sql` y después `semilla.sql` en el editor SQL de Supabase; Claude lo guía.
Las imágenes y la web se publican solas al subir a `main` (GitHub Pages).
Para la app hace falta un exe nuevo, porque cambia el diálogo de tropa.
