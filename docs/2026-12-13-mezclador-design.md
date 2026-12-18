# Mezclador de tropas — diseño corto

## Para qué
Registro personal de las mezclas de un juego: elegir dos tropas y ver qué tropas pueden salir y con qué probabilidad. Todo se carga y edita a mano, y queda guardado.

## Metas
- Catálogo de tropas: nombre e imagen subida desde el PC. Agregar, editar y borrar.
- Elegir Tropa A y Tropa B del catálogo (se pueden cambiar en cualquier momento).
- Ver los resultados posibles de la pareja: imagen, nombre y %, ordenados de mayor a menor, y "Pueden salir N tropas".
- Agregar, editar y quitar resultados de una pareja. Un resultado es una tropa del catálogo, así que también se puede volver a mezclar.
- A + B = B + A.
- Avisar (sin bloquear) cuando los % no suman 100.
- Los datos se guardan entre visitas.

## Lo que no entra
- Botón "Mezclar" al azar (se preguntó y no se pidió; se puede agregar después).
- Estrellas o rareza de cada tropa.
- El aspecto del juego: diseño propio.

## Enfoques considerados
1. **Página publicada (artifact) con `db` y `assets`** — elegido. No hay que instalar nada, se abre desde cualquier lado, privada y se puede compartir.
2. App local (Node + SQLite): hay que tenerla corriendo en el PC; no aporta nada que la 1 no cubra.
3. Solo en el navegador (localStorage): se pierde al cambiar de equipo o navegador, y las imágenes llenan el almacenamiento.

## Datos
- `tropas`: `{ nombre, imagen }` (la imagen es la URL del asset subido).
- `mezclas`: `{ a, b, resultados: [{ tropa, pct }] }`, con `a` y `b` ordenados por id para que A + B = B + A.
- Borrar una tropa que se usa en mezclas: pedir confirmación y quitar esas referencias.

## Decide quien lo construye
Detalles visuales, la forma de los diálogos de edición y el formato de los números (coma decimal, como en las capturas).
