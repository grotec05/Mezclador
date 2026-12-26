# CÓMO RETOMAR (escrito el 2026-12-26; lo de más abajo es historial y puede estar superado)

- **Herramientas:** no están en este repositorio porque es público y el predictor es privado. El dueño tiene `mezclador-herramientas.zip`: pedirle que lo adjunte, descomprimir y seguir su LEEME.md (`restaurar.sh` deja todo listo y comprueba).
  Sin el zip: `pred.js` y `datos.json` se pueden bajar del artefacto del predictor (a2210951-106a-4ebe-8b4d-dbaa89be1214) y los scripts hay que rehacerlos.
- **Rama de trabajo:** claude/capturas-2026-12-21c (notas y SQL). La web es main (57790b6). claude/fotos-color ya está entera en main.
- **Base:** 408 mezclas y 561 tropas. No hay nada sin pegar. La próxima tanda va en supabase/capturas-2026-12-26c.sql.
- **Regla (pred.js):** a + b, S = suma de poderes exactos (ataque × vida ÷ 10).
  1. Salen tropas más fuertes que las dos, entre el piso (0,5525·S; 0,585 desde 7.000; 0,525 desde 217.000) y el techo (0,90·S hasta 2.090; 0,775 hasta 17.500; 0,725 hasta 30.000; 0,675 hasta 180.000; desde ahí, PROVISORIO, 0,65·S sin
     pasar de 1,18 × la más fuerte, o 1,15 si la más fuerte es jinete de dragón). El techo no se estira.
  2. La que sale no ocupa más población que las dos juntas. En dragones salvajes, jinetes extremos y al rojo vivo ese dato está puesto a mano (parche).
  3. Por nivel de estrellas (4★ 97 %, 5★ 3 %): las del mismo tipo de ataque; si hay una o ninguna, todas las del nivel. Draggies, dragones y jinetes de dragón son un tipo. Los jinetes de dragón no salen nunca. Un nivel con una sola no sale.
  4. 5★ + 5★ no da 4★. Con una de 1★ salen casi siempre las de 1★. Si puede salir una sola tropa o ninguna, el juego no deja mezclar.
  5. Porcentajes: 5★ pesan 1, Draggies y dragones 0,8, Dragón furioso, tormentoso y Saiyan 3 puntos fijos más; cada 4★ tiene su peso.
- **Medida:** 403 de 403. Quedan afuera 7 mezclas viejas, de antes de que el juego cambiara estrellas; hay 2 que el predictor conoce y la web no.
- **Donde falla:** Dragón ancestral rúnico. El juego deja solo con Jinete de dragón épico demonio negro, Jinete de dragón ancestral rúnico y otro igual; pred.js dice lo contrario en los cuatro casos (también dice que sí con Jinete de dragón épico
  nebulosa). Faltan en la web dragones de más de 172.680 de poder.
- **Lo próximo:** posibles resultados de Dragón ancestral rúnico + Dragón ancestral rúnico. Fijo antes: sale Dragón forja y al menos un dragón que no está en la web, todas con el mismo %. Después, el mismo dragón con los otros dos jinetes.
- **Nombres que faltan:** dragón rojo con cuernos 232.470; jinete de dragón de hojas 211.500 (¿Ent Ancient Dragon Rider?); jinete de dragón negro y amarillo 198.360; rinoceronte gris 550 (5★); araña chica 315; demonio chico 300.
- **Otras pruebas sin hacer:** Avatar de Anubis + Caballero arquero pesado (se espera Mago 100 %); Arquero elfo + Arquero chino (Espadachín de élite 61,9 y Caballero de la alianza 38,1).
- **No proponer:** 1★ + 1★, Soldado celestial como ingrediente, Dragón furioso / King Kong / Araña tigre de 2.500 (debilitados).

---

# Mezclador de tropas — cómo seguir en esta PC

**Para vos (el dueño del proyecto):**
1. Descomprimí este .zip en una carpeta, por ejemplo `Documentos\Mezclador-codigo`.
   No uses `Documentos\Mezclador`: ahí guarda sus datos la app.
2. Abrí la app de Claude, pestaña **Code**, y elegí esa carpeta.
3. Escribile a Claude: **"Leé CONTINUAR.md y seguimos con la web"**.

---

**Para Claude (notas de la sesión anterior, 2026-12-13 a 2026-12-18):**

## El usuario
- Habla español: respondé siempre en español, simple y sin jerga. No es técnico; describe lo que quiere lograr y deja el "cómo" a Claude.
- Juega Empires Reborn (https://empires.socialreborn.com/client/), que tiene un "Mezclador de Almas":
  tropa A + tropa B da una de N tropas posibles, cada una con su %.

## Qué hay en esta carpeta
- `mezclador/`: primera versión, página web suelta (ya no se usa; quedó como referencia).
- `app/`: la app de escritorio (Electron). Cada persona tiene su catálogo en `Documentos\Mezclador`
  (`datos.json` + `imagenes/` + `copias/`).
  - `main.js`, `preload.js`, `store.js` (archivos de datos, importar y exportar), `ui/` (pantalla), `ui/logic.js` (lógica pura, con `mergeImport`).
  - Pruebas: `npm test`. Para armar el exe: `npm install` y después `npm run dist`, que genera `dist/Mezclador.exe`, portable, de unos 110 MB.
    Si npm saltea el postinstall de electron, correr `node node_modules/electron/install.js`.
  - Para mandar el exe se partió en 4 partes de 28 MB más `unir.bat` (`copy /b`), por el límite de tamaño al enviar archivos.
  - `dist/LEEME.txt`: instrucciones para quien recibe el exe.
- `app/catalogo/`: datos sacados del juego.
  - `tropas.mezclador`: las 72 tropas del usuario, con nombre e imagen.
  - `catalogo-completo.mezclador`: 194 tropas y 266 mezclas con sus %. Es el archivo final; ya se lo mandé.
  - `mezclas.tsv`: datos crudos (`A	B	capturas	nombre=pct|...`). `construir.py` arma el catálogo a partir de él.
    Las capturas de pantalla que usan `construir.py` y `cartas.py` (unos 67 MB) quedaron en la otra PC y no vienen en este zip.
  - `PROGRESO.md`: cómo se capturaron las mezclas en el juego, más las reglas de seguridad.
  - `NOTAS.txt`: nombres de tropa inferidos porque el cartel se veía cortado.
- `docs/`: diseño y planes de la app.

## Formato del catálogo (.mezclador)
`{v:1, tropas:{id:{nombre,img}}, mezclas:{"idA+idB" (ordenados):{a,b,res:[{t:id,p:número}]}}, imagenes:{"nombre.png": base64}}`.
Los nombres de imagen tienen que cumplir `^[a-z0-9-]+\.(png|jpe?g|webp|gif)$`.
Al importar, "Combinar" une las tropas por nombre (sin tildes ni mayúsculas), y en una misma mezcla los % que llegan reemplazan a los propios.
"Combinar" y "Reemplazar" guardan antes una copia en `copias/`.

## Hecho
- App de escritorio con catálogo propio por persona, imágenes, deshacer, exportar e importar.
- Catálogo completo sacado del juego (194 tropas, 266 mezclas).
  "Caballero real" no se mezcla con ninguna tropa del usuario.
  Nombres inferidos: "Esbirro del dios Génesis de la tierra", "Draggy sacromuerte de 2 cabezas",
  "Jinete de dragón I", "Mascota del gladiador sacerdote".
- Combinar ahora guarda copia antes, igual que Reemplazar. Ya se mandó el exe nuevo.

## Pendiente: web pública / wiki (está en diseño, todavía no se construyó nada)
Lo que pidió el usuario:
- Una web pública, gratis y de libre acceso.
- Que guarde las mezclas que agreguen los demás.
- Que la app se sincronice con la web y, cuando el usuario lo pida, baje lo nuevo.
- Que con todo eso se arme una wiki completa.

Propuesto y sin objeción del usuario (confirmar antes de construir):
- **Mirar** no pide cuenta. **Aportar** sí pide cuenta.
- **Botones de la app:**
  - "Bajar de la web" no pide usuario: muestra cuántas tropas y mezclas nuevas hay y las combina con `mergeImport`, guardando copia antes.
  - Subir: exportar el `.mezclador` desde la app y subirlo en la web con la cuenta. Así la app sigue sin login.
- **Moderación:** las mezclas nuevas se publican al instante. Si alguien sube % distintos para una mezcla que ya existe, queda en "pendientes" hasta que el admin (el usuario) apruebe.
  El admin puede borrar, deshacer y bloquear usuarios.
  Motivo: el juego muestra los mismos % a todos, así que dos datos distintos para la misma mezcla son un error.
- **Páginas de la wiki:** buscador; ficha por tropa (imagen, de qué mezclas sale y con qué %, con qué se mezcla); ficha por mezcla A + B.
  La web arranca con las 266 mezclas de `catalogo-completo.mezclador`.
- **Hosting gratis:**
  - La página y las imágenes del catálogo base en Cloudflare Pages (tráfico ilimitado) o GitHub Pages.
  - Datos, usuarios e imágenes subidas en Supabase, plan gratis: 50.000 usuarios activos por mes, 500 MB de base de datos, 1 GB de archivos, 5 GB de tráfico por mes.
    Se pausa tras una semana sin actividad; se reactiva gratis.
- **Login:** solo con **Discord** (respondido el 2026-12-18).
- **Cuentas:** las crea el usuario (Supabase, Cloudflare o GitHub, y la app de desarrollador de Google o Discord). Claude lo guía paso a paso.
  Publicar la web es una acción pública: pedir su OK antes.
- **Nota que ya se le dio:** las imágenes son del juego, y el dueño podría pedir que se saquen.

**Confirmado el 2026-12-18:** login solo Discord; moderación como arriba (pendientes los % distintos, aprueba el admin).
Diseño corto: `docs/2026-12-18-web-wiki-design.md`. El código ahora vive en un repositorio de GitHub.
`otros/app.py`: una versión aparte en Flask + SQLite que el usuario subió en la sesión del 2026-12-18; no forma parte del plan, quedó de referencia.

## Estado al 2026-12-18 (rama `web-wiki` en GitHub, todavía sin unir a `main`)
Plan: `docs/plans/2026-12-18-web-wiki.md`. Hechas las partes 1 a 7:
- `supabase/`: `schema.sql` (tablas, permisos, `aportar`, funciones de admin), `storage.sql` (bucket de imágenes), `semilla.sql` (catálogo base, generado por `generar_semilla.py`).
  Pruebas: `PGHOST=... PGPORT=... bash supabase/test/run.sh` contra un Postgres local (`apt-get install postgresql postgresql-contrib`).
- `web/`: página estática (inicio con buscador y elegir A + B, ficha de tropa, ficha de mezcla, Subir mezclas, Admin). Sin `config.js` funciona en modo demo con `datos/base.json`.
  Pruebas: `node --test web/logic.test.js` y `node web/revisar.js` (Playwright).
- `app/`: botón "Bajar de la web" (`web.js`, `web.json`). Pruebas: `npm test` y `node ui/revisar.js` en `app/`.
- El exe se puede armar en Linux con `npx electron-builder --win portable -c.win.signAndEditExecutable=false` (sin ícono ni metadatos de Windows).
- Los textos de la web y de la app usan "tú", igual que la app.

Publicada el 2026-12-19 en https://grotec05.github.io/Mezclador/ (ojo: M mayúscula). Supabase: proyecto `tqagckikyepnnasiwagu`, Discord activado. Repositorio público; Pages con GitHub Actions; se publica solo al cambiar `web/` en `main`.
Terminado el 2026-12-19: el dueño entra con Discord y es admin (tabla `public.admins`); exe nuevo con "Bajar de la web" entregado
(armado en Linux, sin ícono; no se probó en Windows desde la nube).
Pendientes menores anotados en la revisión final: sin tope de resultados totales por aporte; sin cuota de imágenes por usuario (1 GB gratis);
un dato inválido rechaza el archivo entero.

## Si alguna vez hay que volver a capturar en el juego (ver PROGRESO.md)
- Nunca tocar MEZCLAR (gasta tropas) ni el botón de gemas que está al lado.
- En "Posibles resultados" nunca tocar una carta ni su ELEGIR, porque gasta cash. Solo pasar el mouse, usar las flechas y la X.
- No tocar el cartel "Hay una versión nueva del juego".
- No usar JavaScript en la pestaña del juego. Si aparece "Juego en pausa: cierra las herramientas de desarrollador", parar.
- No ingresar contraseñas: el usuario inicia sesión él mismo.

## Enciclopedia cargada (2026-12-20)
- El dueño mandó 37 capturas de la enciclopedia del juego ("Colección de unidades"). Están en `.capturas/enciclopedia/pNN.png`, solo en la PC donde se trabajó; no se suben.
  Transcriptas en `app/catalogo/enciclopedia.tsv` (página, grupo, nombre, poder, marca de nombre deducido): 558 unidades.
  Controles: cartas por página, 89 en color (= "89 / 558" del juego) y el poder de las tropas ya conocidas.
- Ocultas (no están en la enciclopedia): "Gólem invocado" y "Esbirro de Lythos".
  Nombre repetido en el juego: el mitológico se llama "Escorpión (mitológico)"; el de asedio queda "Escorpión".
  Mosca y Mishy (Mascotas) no muestran poder.
- 16 nombres deducidos porque en la captura se tapaban (marca 1 en el TSV). Se le pasó la lista al dueño para confirmar.
- Tropas con `poder`, `grupo`, `orden` y `gris` (imagen gris de una unidad que el dueño no tiene).
  Un aporte con imagen en color reemplaza la gris; la web revisa los colores antes de subirla. Un aporte con poder lo llena si falta.
  Deshacer devuelve todo, y nunca borra una unidad de la enciclopedia.
- Web: poder en la ficha y página "Unidades" (`#/unidades`). App: campo Poder; "Bajar de la web" trae el poder.
- `generar_semilla.py` necesita las capturas para recortar imágenes nuevas. Diseño: `docs/2026-12-20-enciclopedia-design.md`; plan: `docs/plans/2026-12-20-enciclopedia.md`.
  Pruebas SQL: también `test/migracion` (pega lo nuevo sobre la base anterior con un aporte).
- En vivo desde el 2026-12-20 (el dueño pegó schema.sql y semilla.sql): 560 tropas, 558 de la enciclopedia, 271 mezclas.
- Pendientes menores de la revisión:
  - la app no cambia una imagen gris local por la de color cuando aparece en la web;
  - Subir no avisa si salteó una imagen por verla gris;
  - el cliente no limita el poder a 10.000.000;
  - una tropa aportada que se unió con la enciclopedia conserva la escritura del usuario.
- **Siguiente paso pedido por el dueño:** "Pegar captura" para cargar mezclas sin ir resultado por resultado.
  En el juego, la pantalla "Posibles resultados" muestra las cartas sin nombre: hay que reconocerlas por imagen, como hacía `cartas.py`.

## Revisión de aportes (2026-12-20)
- El dueño pidió decidir qué se publica. Desde ahora, lo que sube otra persona queda **pendiente entero**: mezclas, tropas, imágenes y poder.
  No toca la wiki hasta que el admin lo aprueba. Lo que sube el admin se publica directo, y si trae otros % reemplaza a la mezcla que había.
- Base de datos (`schema.sql`):
  - `aportes` tiene las columnas nuevas `estado`, `datos` y `revisado`.
  - `_aplicar()` es lo que publica. `aportar()` lo prueba y lo deshace cuando lo sube alguien que no es el admin.
    Así rechaza al instante los datos inválidos. Si no hay nada nuevo, no guarda el aporte.
  - Hay un tope de 20 aportes pendientes por persona.
  - Funciones del admin: `admin_revisar`, `aprobar_aporte(id, mezclas[], tropas[])` y `rechazar_aporte`.
    Los números de mezclas y tropas son posiciones en `datos`, contando desde 0.
  - Deshacer también devuelve los % anteriores de una mezcla reemplazada.
- Web:
  - Admin tiene la sección "Para revisar": un paquete por aporte, con casillas, "Aprobar lo marcado" y "Rechazar todo". El menú dice "Admin (N)".
  - Subir avisa que el admin lo revisa, y al terminar dice "Tu aporte quedó pendiente de revisión".
  - `W.revisar()` arma la lista que se muestra.
- La tabla vieja `pendientes` (mezclas con % distintos de antes) ya no recibe nada nuevo. Su sección en Admin se muestra solo si queda alguna.
- Diseño: `docs/2026-12-20-revision-design.md`; plan: `docs/plans/2026-12-20-revision.md`.
- Para ponerlo en vivo hay que pegar primero `schema.sql` en Supabase (no hace falta la semilla) y después unir a `main`.
  La web nueva llama a funciones nuevas.
- En vivo desde el 2026-12-20 (el dueño pegó schema.sql).

## Imágenes con el poder (2026-12-20)
- El dueño pidió que todas las imágenes muestren el poder. Dijo que el poder importa más que el color.
- 122 imágenes no tenían el cartel del poder:
  - 120 del catálogo, sacadas de la pantalla de resultados (con estrellas abajo);
  - 2 aportadas: Caballero elfo imperial y Draggy Bahamut supremo.
- Pasaron a la carta de la enciclopedia: 12 en color y 110 en gris (`gris = true`; un aporte en color las puede reemplazar).
- Mosca (sin poder) y las 2 ocultas quedaron como estaban.
- `generar_semilla.py` usa `tiene_cartel()` (cartel oscuro arriba al centro; revisado a ojo: sin cartel ≤ 0,30, con cartel ≥ 0,34)
  y `SUBIDAS_SIN_CARTEL`. `semilla.sql` trae un `update` que cambia la imagen solo si la tropa todavía tiene la vieja.
- En vivo desde el 2026-12-20: 469 grises y 486 cartas. Las 560 imágenes cargan.
- Pendiente si el dueño lo pide: la app de escritorio sigue con las imágenes viejas ("Bajar de la web" solo completa las que faltan).
  Las imágenes viejas siguen en `web/img/` sin usarse; se pueden borrar.

## Pegar captura (2026-12-21, en vivo)
- En "Subir mezclas" se escriben las dos tropas y se pega (Ctrl+V) o se elige la captura de "Posibles resultados".
  La página encuentra las cartas, reconoce la tropa y lee el %. Todo se puede corregir. Pide que la suma dé 100 (±0,1).
- `web/captura.js` reconoce; `web/pegar.js` es la pantalla; `W.deCaptura` (logic.js) arma el aporte.
- Las huellas de las 558 cartas (`web/datos/cartas.bin`, `cartas.json`) y los ejemplos de dígitos (`digitos.json`) se arman con
  `node supabase/generar_huellas.js` a partir de las capturas en `.capturas/resultados/` (no se suben a git) y de
  `supabase/capturas.json` (qué dice cada carta). Ese script también mide cuántos % lee bien.
- Números: además de los de las capturas, `generar_huellas.js` dibuja ejemplos de los 10 dígitos con letras parecidas a la
  del juego (Liberation Sans y DejaVu Sans Bold, sobre los dos verdes del cartel). Medido con cada captura leída con los
  ejemplos de las otras: 28 de 38 bien (al principio; ver abajo lo medido después).
- No hay forma confiable de saber si un número se leyó bien. Lo que avisa es la suma: si lo leído no suma 100 (±0,1),
  la página marca en amarillo todos los %. Si suma 100, solo pudo fallar algún centésimo (al dueño no le importan).
- El juego muestra "10 %" sin decimales cuando es redondo y "8,2 %" sin el 0 final. El cartel es verde oliva, verde vivo
  (% altos), naranja (% medios) o rojo (resultados raros, como 0,43 %).
- Lectura del % (2026-12-21b): cartel naranja y rojo; "0,43" leído aunque la coma se pegue ("043"); en capturas chicas
  (cartas de 85 px, letras de 6 px de alto) dos números pegados se cortan por la columna casi vacía (mirando el brillo
  real), y un 0 no se corta por su agujero. Con las 25 capturas anotadas: 93 de 162 bien leídas con los ejemplos de las
  otras capturas, y 130 de 162 con todos los ejemplos (lo que hace la web). Siguen mal las capturas borrosas (webp con
  letras tenues) y la del celular en inglés (antes 2 de 7, ahora 0 de 7).
- Si una tropa tiene en los resultados otro dibujo que en la enciclopedia (Dragón Bahamut negro), su carta de la captura
  se agrega como referencia extra al final de `cartas.bin`.
- Con más capturas del dueño: copiarlas a `.capturas/resultados/`, anotarlas en `capturas.json` y volver a correr el script.
- Capturas del celular (2000 px, borrosas, a veces en inglés con punto): las tropas se reconocen bien; los % casi nunca
  (las letras se pegan). Hay ejemplos dibujados borrosos y `CORTES` (umbrales de letra que se prueban en orden), pero falta.
- Una carta "ELEGIDA" (borde dorado) se encuentra por su lugar en la grilla y su cartel verde (`tieneCartel`). En vivo desde el 2026-12-21.
- Mejoras de lectura en vivo desde el 2026-12-21 (en la web real: Dragón Bahamut negro reconocido, 33,33 y 50 bien leídos).
- Dato nuevo `o` en cada resultado: la otra tropa posible (Jefe Dragón mortal y Dragón negro tienen la misma carta).
  Sin la clave `o` se mantiene la publicada; `"o": null` la borra. La app de escritorio no la ve todavía.
- En vivo desde el 2026-12-21: el dueño pegó `schema.sql` (cambiaron `_canon` y `_aplicar`) y la web se publicó. En la web real reconoce bien las 9 cartas de la captura de prueba.

## Excel de unidades del dueño (2026-12-21)
- En vivo desde 2026-12-21: el dueño pegó excel.sql y quedó comprobado (563 tropas, 561 con poder, 133 grises, 341 fotos del Excel).
- "Arañita espinosa" (315) y "Esbirro infernal" (300) eran filas repetidas (misma foto que Araña espinosa y Demonio
  infernal; lo confirmó el dueño): van en `REPETIDAS` de generar_excel.py y excel.sql las borra si ninguna mezcla las usa.
  Pegado y comprobado en vivo (2026-12-21): 561 tropas, 559 con poder, 133 grises, 339 fotos del Excel; sus fotos ya se borraron.
- El dueño pasó un Excel con 418 unidades: nombre, poder y una foto en color (sin cartel). Está en `.capturas/unidades.xlsx`
  (no se sube); lo que se usa queda en `app/catalogo/excel.tsv`.
- `python3 -I supabase/generar_excel.py .capturas/unidades.xlsx` (después de generar_semilla.py) escribe `web/img/x*.png`,
  `supabase/excel.sql` y actualiza `web/datos/base.json`. Las pruebas SQL pegan excel.sql después de semilla.sql.
- Qué foto es de qué tropa se decide comparando el dibujo con las cartas de la enciclopedia (las primeras filas del Excel
  tienen fotos de más). Gana la foto de la propia fila si se parece a la carta.
- 336 cartas grises pasan a la foto en color con el cartel del poder dibujado (`con_cartel`). Quedan 133 grises: no están en el Excel.
- Poder nuevo: Esbirro de Lythos 490 y Gólem invocado 2500 (también con foto y cartel). Tropas nuevas (sin grupo):
  Esbirro infernal 300, Arañita espinosa 315, Espíritu ent 400 (usan el dibujo de su versión grande).
- Nombres distintos: Trol rehabilitado = Trol pequeño; Dragón escarcha y fuego de 2 cabezas = Dragón escarcha y fuego;
  el Escorpión de 1980 = Escorpión (mitológico).
- Si el poder no coincide, gana la enciclopedia: Sanador vudú (Excel 90, enc. 150), Drácula (432/640); el dueño confirmó 150 y 640 el 2026-12-25. El Trol de guerra (520/640) es de 520: lo dijo el dueño y así lo usa el mezclador;
  Esqueleto y Jinete de rinoceronte están dos veces en el Excel con dos poderes.

## Regla del mezclador (deducida, 2026-12-21)
Con 5 capturas del dueño (Balrog / Kong nevado / Mago potenciador de ataque + Draggy épico del trueno / Draggy Bahamut
supremo; capturas en `.capturas/resultados/`, todavía no cargadas) y las mezclas de la web:
- Estrellas: en cada mezcla todos los resultados tienen las mismas estrellas (164 de 164 mezclas con estrellas conocidas).
  Las 5 tropas mezcladas tienen 5 estrellas y los 47 resultados también. Hades, Esfinge, Vulcano, Titán Pyros y Paladín
  plateado (4 estrellas, dato del dueño) tienen el poder justo pero no salen.
- Poder: el resultado tiene como máximo ~0,775 × (suma del poder de las dos) y como mínimo lo mayor entre la tropa más
  fuerte de las dos y ~0,58 × suma. Las dos tropas mezcladas no salen.
- Los % van por escalones (Dragón tormentoso y furioso suelen estar arriba); falta saber qué los decide.
- Falta: qué estrellas salen si se mezclan tropas de distintas estrellas. En las mezclas viejas la franja de poder encaja
  en ~la mitad (pueden tener errores o faltar las estrellas para filtrar).
- Las pastillas naranjas de % (p. ej. 8,82 %) no se leen todavía en Pegar captura.
- Estrellas dichas por el dueño (2026-12-21): Balrog, Kong nevado, Mago potenciador de ataque, Draggy épico del trueno y
  Draggy Bahamut supremo = 5; Hades, Esfinge, Vulcano, Titán Pyros y Paladín plateado = 4. Pedido del dueño: si una
  imagen del juego muestra otras estrellas para alguna de estas, corregir el dato y avisarle (la imagen manda).
- Primera predicción (2026-12-21): Jinete de dragón I (2100) + Draggy Bahamut negro (1783), suma 3883
  (`.capturas/prediccion-1.json`; captura `.capturas/resultados/jinete-de-dragon-i+draggy-bahamut-negro.webp`).
  Salieron 14, todas de 5 estrellas, 5 × 8,2 % (Jinete de dragón III, Bárbaro, Campeón espartano, Jinete de dragón II,
  Parca) y 9 × 6,56 % (Draggies). Acertadas 11 de 14. Fallos: el mínimo de 0,58 × suma está mal (salieron 3 Draggies de
  2210 = 0,569); el mínimo que se cumple es "más fuerte que la tropa más fuerte" (2100 no sale), salvo Cría de la reina
  bestia en Balrog + Draggy épico del trueno. No salieron Gólem invocado, Yeti invocado, Esbirro del dios del mal oscuro
  ni Víbora gigante (5 estrellas, en la franja): falta saber por qué. Escalones de %: suelen ir de a × 1,25.
- Segunda predicción: Parca (2275) + Draggy Bahamut negro (1783), suma 4058 (`.capturas/prediccion-2.json`).
  Salieron 9, las 9 predichas: Jinete de dragón II y III, Campeón espartano, Bárbaro (12,5 % cada una) y 5 Draggies
  (10 % cada uno); proporción 1,25 como se predijo. Todo lo que se predijo que no salía no salió (Draggy sacromuerte de
  2275, igual a Parca: confirma "estrictamente más fuerte"). Falló Yeti negro (3125 = 0,770 × suma, 5 estrellas): no
  salió, aunque en otra mezcla salió una de 0,7725 × suma; se suma a las que faltan explicar (invocados, Víbora gigante…).
- Tercera predicción: Jinete de dragón II (2470) + Alto elfo (825), suma 3295 (`.capturas/prediccion-3.json`). Se
  predijo lo mismo que la mezcla vieja Alto elfo + Necroguerrero alado (suma 3300): Campeón espartano, Gólem invocado,
  Yeti invocado y Draggy galaxia. Salieron solo Campeón espartano 55,56 % y Draggy galaxia 44,44 % (proporción 1,25 otra
  vez, Draggy abajo). Los invocados no salieron. Cuarta predicción (`prediccion-4.json`): repetir hoy Necroguerrero
  alado + Alto elfo para ver si las mezclas viejas de la web están desactualizadas.
- Cuarta predicción falló: Necroguerrero alado (4★, 2475) + Alto elfo (5★, 825) hoy da igual que el dato viejo
  (Campeón espartano, Gólem invocado, Yeti invocado 26,32 %; Draggy galaxia 21,05 %). El dueño dice que es por las
  estrellas: con un 4★ en la mezcla entran 5★ que con dos 5★ no salen (invocados, Víbora gigante, Esbirro del dios del
  mal oscuro, Yeti negro; todas 5★ en sus imágenes). Sin cerrar: según datos viejos, con Necroguerrero alado y
  compañeras de 1250 o más (Neptuno, Thor, Aquiles) salen solo 4★, y con compañeras de 1120 o menos salen 5★.
- Quinta predicción acertada: Thor (5★, 1500) + Necroguerrero alado (4★, 2475) da igual que el dato viejo:
  Minotauro 27,41, Cerbero 24,59, Ballestero élfico 22,93, Supremo celestial 22,07 (4★, pastilla verde) y 7 de 5★ a
  0,43 % con pastilla roja (Jinete de dragón III, Bárbaro, Víbora gigante, Esbirro del dios del mal oscuro, Campeón
  espartano, Gólem invocado, Yeti invocado). Los Draggies de 5★ en la franja no aparecen como raros. Las pastillas
  rojas tampoco se leen todavía en Pegar captura.
- Sexta predicción: Parca (5★, 2275) + Guerrero infernal (4★, 1140), suma 3415 (`prediccion-6.json`). Se predijo 5★
  (una sola 4★ posible en la franja, Minotauro): bien. Pero salieron solo Campeón espartano y Jinete de dragón II,
  50 % cada una (sin escalones); ni invocados ni Draggies. Parece haber "familias" de 5★ que se prenden o apagan según
  el par (héroes: Campeón, Jinetes de dragón, Bárbaro, Parca; Draggies; invocados; Víbora gigante y Esbirro del dios del
  mal oscuro). Falta descubrir qué las decide.
- Séptima: Parca + Tigre élfico (4★, 980), suma 3255 → Jinete de dragón II 55,56 % y Draggy galaxia 44,44 %
  (Campeón espartano quedó afuera por arriba, como se predijo). Octava, prueba doble: Jinete de dragón I + Tigre élfico
  y + Espadachín de Hermes dieron lo mismo: Parca 20 % y 5 Draggies 16 % (sacromuerte de 2 cabezas, dinastía
  eléctrico, escarcha y fuego, solar, Draggy dinastía 2145 → 5★). La idea "los elfos traen Draggies" queda descartada.
  Sin explicar: Draggy galaxia (2520) sale con Parca + Tigre élfico pero no con Parca + Guerrero infernal (franja más
  ancha). Ninguna franja de poder única lo explica: puede que el mezclador use otro valor que no es el poder.
  Todas estas mezclas ya están en vivo (`supabase/capturas-2026-12-21.sql` y `capturas-2026-12-21b.sql`, pegados por el dueño; 300 mezclas).
- Barrido con Parca (5★, 2275): + Tigre élfico (980) → Jinete de dragón II, Draggy galaxia; + Espadachín guardián
  (4★, 1120) y + Guerrero infernal (4★, 1140) → Campeón espartano, Jinete de dragón II 50/50; + Momia (4★, 1250) y +
  Thor (5★, 1500) → Bárbaro, Campeón espartano, Jinete de dragón II 33,33 cada una (sin Draggies aunque Thor es 5★).
  + Espadachín de Hermes (938): el juego no deja elegirlo (no hay resultados posibles). Raro: con Tigre élfico (980,
  suma 3255) sale Draggy galaxia (2520 = 0,774 × suma), pero con Hermes (suma 3213) ni Jinete de dragón II (2470 =
  0,769 × suma) entra. El tope de arriba no es una fracción fija de la suma; puede depender de algo más.
  Idea que encaja con todo lo visto: salen las tropas de la "familia" de las mezcladas (héroes con Parca / Jinete de
  dragón; Draggies si una es Draggy) dentro de la franja; si de esa familia entra una sola, se suman otras (Draggies,
  invocados…).
- Pista: en la configuración de Social Empires los Draggies tienen `potion` 2 y Campeón espartano / Jinetes de dragón
  `potion` 4; los invocados `potion` 1 y raza 'a'. Sin comprobar si tiene que ver.
- Mezclas con estrellas distintas: en las mezclas viejas no se ve una regla clara (hasta dos de 4 estrellas dan 5).
- Ataque × vida ÷ 10 = poder (comprobado con la configuración de Social Empires, github.com/AcidCaos/socialemperors).
- Pruebas 9 a 18 (2026-12-21, `supabase/capturas-2026-12-21c.sql`, 10 mezclas, sin pegar todavía): ver la nota de abajo.
- Estrellas: el dueño completó `estrellas-tropas.xlsx` (fuera de git; 220 tropas con estrellas, todas las que aparecen en
  mezclas salvo Espadachín de élite). Hay 1★ y 2★ (Espadachín real, Caballero real, Arquero poderoso, Esqueleto…).
- Regla de estrellas probada contra 246 mezclas sin dos 5★: las principales son de 4★ si en la franja de poder
  (más que la más fuerte, hasta 0,775 × suma) entran 2 o más tropas de 4★ que salen en alguna mezcla; si entra 1 o
  ninguna, son de 5★. Dos 5★ dan siempre 5★ (35 de 35). Acierta 226 de 246. Fallan: 17 mezclas de poco poder (con
  Arquero infernal o Guerrero atlante), donde los resultados llegan a 0,8-0,88 × suma (el tope no es fijo a poco poder),
  y 3 con suma 3660-3720 (Ent + Thor, Aquiles + Ent, Jinete de dragón II + Momia) que dan 5★ aunque entran Minotauro
  y Cerbero; con Necroguerrero alado (2475) + Guerrero infernal o Neptuno sí dan 4★.
- Pruebas 19 a 21: Espadachín de Hermes + Guerrero infernal (2078) da exactamente lo mismo que Tigre élfico +
  Espadachín guardián (2100), con los mismos %; Mago rojo + Guerrero infernal (2078) suma Medusa, Mascota del gladiador
  sacerdote y la "familia de magos". Hermes + Momia (2188) no trae Gladiador espadachín, Orco triturador ni Mago solar,
  que salen solo si una de las mezcladas es Mago, Mago rojo o Alto elfo (15 de 15 y 0 de 31). El salto de techo
  0,90 / 0,775 entre suma 2080 y 2100 queda en duda: puede ser parte de esas familias. Cada tropa tiene un peso fijo
  (sus % mantienen la proporción entre mezclas).
- Pruebas 22 a 24: Jinete de dragón II + Espadachín guardián = Bárbaro y Campeón espartano 50/50, sin Víbora gigante
  (los "extras" de cada par no siguen un patrón visible). Tigre élfico + Espadachín de Hermes = exacta: lo mismo que
  Tigre élfico + Mago rojo sin la familia de magos; los % se predicen con los pesos de otra mezcla con error < 0,01.
  Alto elfo + Espadachín de Hermes (1763) = 18 principales de 4★ y 10 raras de 5★ (Mago rojo + Alto elfo, dos 5★,
  da solo 4 magos de 5★): las estrellas de las mezcladas sí importan (dos 5★ = 5★). Aquiles 1550 = 0,879 × suma:
  confirma el techo ~0,90 a poco poder.
- Ent + Caballero elfo imperial (6840) = Zombi aterrador y Topo monstruo 50/50 (5★); Necroguerrero alado + Caballero
  elfo imperial (7155) = Sacerdote elfo 53,68 y T-Rex 43,32 (4★), raras 1: T-Rex de fuego, Zombi aterrador, Topo
  monstruo. Cumplen franja (techo 0,77) y regla de estrellas. Ent + Espadachín guardián y Necro + Ent salieron
  idénticas a la web. La pantalla del mezclador muestra una silueta de una tropa posible (Parca; un bulto; un
  dinosaurio; ninguna con Necro + Ent) y dice "Puede salir 1 de N tropas". Según el dueño, la silueta no agrega nada: es la misma info de Probabilidades. Descartada.
- Poder alto: Ballestero élfico + Supremo celestial ya estaba en la web y salió idéntica (7 principales acertadas).
  Heraldo de Horus + Aplastador demoníaco (6840, misma suma que Ent + Caballero elfo imperial) = Caballero elfo imperial
  34,86, Orco lancero 33,51, T-Rex 28,63 (4★); raras 1: Zombi aterrador, Topo monstruo, Araña tigre. Ningún Draggy
  ni Necro aunque entran en la franja: con poder alto la lista es corta y repite las mismas tropas.
- Caballero elfo imperial + Draggy genio de fuego azul (8840) =
  Sacerdote elfo 17,43, Elfo imperial con hacha 17,02, Cíclope 16,36, Jinete de jabalí con hacha 15,7, Orco sacerdote
  15,6, Gladiador sacerdote 14,88 (4★); raras 0,5: Mago límite, Jinete turco, Kong nevado, Cría de la reina bestia,
  Balrog, Zombi aterrador. Sin T-Rex (0,56 × suma) ni Topo: el piso acá es más alto (entre 0,56 y 0,59). Ningún
  Draggy de 5040 ni Necropaladín: en poder alto los Draggies no salen como resultado.
- Dato del dueño: MEZCLAR gasta solo 1 de las 2 tropas y no cobra cristales; los cristales (3 o 5 según la mezcla)
  son opcionales para no perder ninguna. La tropa que se pierde es al azar.
- Idea del dueño, "dos familias": los Draggies y el resto, y solo importa el poder. Probado con 303 mezclas:
  - La familia Draggy incluye 6 tropas más: Esbirro del pantano, Esbirro de Vulcano y los Esbirros elementales del
    bosque, del alma, del agua y de la luz (se portan como Draggies en el 100 % de los casos).
  - La familia Draggy es un bloque de todo o nada: en 278 de 279 mezclas salen todos los del rango de poder o ninguno.
    Si una de las mezcladas es de la familia, salen siempre (23 de 24). Si no, a veces sí y a veces no (78 sí, 177 no),
    y depende de las tropas mezcladas (Thor los trae 16 de 25 veces, Neptuno 1 de 21). Ese interruptor no está resuelto.
  - El resto, solo con poder: 68 % de acierto, 56 de 303 mezclas perfectas (69 % y 78 con la regla de estrellas).
    El resto no es una sola familia.
  Scripts: dos_familias.py y bloques.py en el scratchpad (se pierden al cerrar la sesión).
- Interruptor de la familia Draggy (279 mezclas con Draggies en el rango):
  1. Si una de las mezcladas es de la familia Draggy, salen siempre (44 de 44).
  2. Si no, salen cuando de las demás tropas de 5★ que salen hay 0 o 1 (216 de 235): los Draggies rellenan
     cuando faltan 5★. Ejemplo: Jinete de dragón II + Hermes (solo Campeón de 5★) trae Draggies; Jinete II + Tigre
     élfico (Campeón + 2 invocados) no.
  En total 260 de 279 (93 %). Falla sobre todo en sumas de 2375 a 2690 con Jinete de elefante o Aquiles (2 de 5★ y
  salen igual) y con Necroguerrero alado + Alto elfo o Mago rojo. La regla 2 necesita saber qué 5★ salen de las otras
  familias, así que todavía no predice sola.
- Idea del dueño "la familia es 5★": no; las 5★ salen partidas en 237 de 301 mezclas. Pero apareció algo mejor:
  los GRUPOS DEL JUEGO (campo grupo, el de la enciclopedia: Héroes III, Magos II, Bestias originales, Jinetes…) salen
  en bloque. Contando grupo + estrellas, en el 98 % de los casos salen todas sus tropas del rango o ninguna
  (546 todas, 302 ninguna, 20 algunas). La familia Draggy es justamente un grupo del juego original.
  Próximo paso: averiguar qué decide qué grupos se prenden (¿una tabla grupo + grupo → grupos?).
- Qué prende cada grupo (2452 casos grupo-mezcla, con regla de estrellas y sin los del borde del rango):
  - Solo el grupo (cada grupo sí o no fijo): acierta 76 % en casos nuevos.
  - Tabla "tropa mezclada (o su grupo) → grupos que trae", aprendida de otras mezclas: 85 %. Par de grupos: 87 %.
  - No importa la posición por poder dentro del rango, ni hay un número fijo de grupos prendidos.
  - Cercanía en la enciclopedia: tendencia débil (80 % prendido si están cerca, ~55 % lejos).
  Conclusión provisoria: el juego tendría una tabla a mano por grupos (no tropa por tropa), más el relleno de Draggies.
- Idea del dueño: usar los grupos del juego original (campo groups de la config de 2012: tipo de ataque melee/ranged,
  tamaño small/medium/big, velocidad slow/normal/fast, y especiales draggy/dragon/god). Cruzamos tropas por poder
  (ataque × vida / 10) y palabras del nombre: 323 de 561 cruzadas (146 de las 196 que salen; las nuevas no están).
  - Si una tropa del rango es del mismo grupo original que una mezclada, sale el 96 % de las veces.
  - Mejor regla simple: sale si coincide en TIPO (cuerpo a cuerpo / a distancia) con alguna mezclada: 85,4 %
    (si coincide sale 88 %, si no 18 %). Tamaño y velocidad no suman.
  - Modelo completo (poder + estrellas + tipo + relleno de Draggies): 84 % de acierto contra 58 % de solo poder;
    73 de 171 mezclas perfectas. Error principal: tropas cuerpo a cuerpo que coinciden y no salen (149).
  Scripts en el scratchpad: se_map.py (cruce) y se_test.py (pruebas).
- Afinando la regla del tipo (1699 casos tropa-mezcla, sin Draggies):
  - Solo tipo: 86,3 %. Separar por tipo, sumar tamaño o velocidad, otros campos del juego original (raza, alcance,
    vuela, etc.), corrección por grupo de la enciclopedia o "escalones" (grupo exacto y después tipo): no mejoran.
  - Lo que sí mejora: aprender de otras mezclas, para cada tropa resultado, cómo se porta según coincida en tipo y en
    grupo exacto con las mezcladas: 90,6 % en mezclas que no se usaron para aprender.
  - Ejemplos: Jinete de elefante y Thor tienen el mismo poder (1500), pero solo el Jinete (mismo grupo exacto,
    melee medium normal) trae al Elefante negro. Escorpión (mitológico) casi nunca sale (1 de 27). Los invocados
    salen sobre todo con el Necroguerrero alado.
- Predictor de prueba (2026-12-23): archivo predictor.html (local, fuera de git; no publicado). Lógica: rango de poder,
  regla de estrellas, tipo de ataque + grupo exacto del juego original con ajuste aprendido por tropa, relleno de
  Draggies, pesos por tropa para los %. Tipos deducidos de los datos para las tropas que no están en el juego original
  (Mago rojo a distancia; Hermes, Bárbaro, Caballero infernal y grifo, cuerpo a cuerpo…). Contra las 299 mezclas
  conocidas (que usó para aprender): 153 perfectas, 87 % de las tropas, error de % de 0,01 en las perfectas.
  Fuentes en el scratchpad: pred/ (datos.py, pred.js, armar.py, probar.js, diag.js).
- Primera prueba del predictor con una mezcla nueva: Caballero elfo imperial + Orco lancero (9240). Real: 7 principales
  de 4★ (Sacerdote elfo 15,02, Elfo imperial con hacha 14,67, Cíclope 14,1, Jinete de jabalí con hacha 13,52, Orco con
  doble hacha 13,44, Orco sacerdote 13,44, Gladiador sacerdote 12,82) y 5 raras de 0,6. Predicción: acertó 10 de 12;
  le faltó Cíclope (lo descartó) y Orco con doble hacha (6900, nunca visto, de Orcos oscuros III: ¿lo trae el Orco
  lancero?); agregó Zombi aterrador que no salió. Piso con poder alto: Zombi 5250 = 0,568 × suma afuera, Sacerdote elfo
  0,591 adentro (con poco poder era 0,537-0,557).
- 2026-12-23, mezclas de poder alto cargadas por el dueño desde la web (aportes 24-34). Encontrado:
  Jinetes de dragón (con dragón) nunca salen como resultado (hasta 7 en el rango, ninguno salió); si en el rango solo
  hay jinetes, salen las siguientes de arriba (Draggy dinastía eléctrico + Jinete de dragón solar = Colosos a 1,09 × suma);
  el techo baja a 0,61-0,72 × suma; escalón × 1,25 entre dioses y dragones; el juego deja mezclar 2210 con 27720.
  Dos cartas mal leídas (aportes 28 y 29) corregidas en este SQL. Rara, a confirmar: Draggy ancestral + Dragón extremo
  del bosque dio dragones épicos a 1,4-1,47 × suma, saltando 15 dragones del medio.
  Calculadora "Soul Mixer - God Slayers" (archivo del dueño): rango mayor+1 a suma × 0,835/0,76/0,69/0,625, familias por
  categoría (humanos, bestias, colosos, dragones, draggies, jinetes); contra 297 mezclas: 5 perfectas (nuestra: 152),
  44 % de acierto (nuestra: 86 %); llama imposibles a 20 mezclas reales.
- El dueño pidió quitar las 7 mezclas de poder alto que subió juntas (2026-12-23, 21:19-21:34): el SQL ya no las carga
  y las borra. Lo deducido arriba con ellas (techo 0,61-0,72, jinetes que no salen, salto a las de arriba) queda en duda
  hasta tener capturas confirmadas.
- 2026-12-23 ~21:51-22:03, el dueño subió 17 mezclas nuevas (aportes 38-56), sumas de 4190 a 263264. Todas cumplen
  "más fuerte que la mayor". Los Jinetes de dragón y Jinetes de Bahamut nunca salen como resultado, ni en medio del rango.
  Con poder alto pesa el tipo (categorías de la calculadora God Slayers): dragón + dragón da solo dragones; coloso + coloso
  da solo colosos y dioses; mixtas dan los dos tipos con escalón × 1,25 entre tipos. Draggy + Draggy (extremo del bosque
  + épico del trueno) dio solo bestias, pero el dueño pidió sacar esa mezcla: no tomarla en cuenta. El rango con poder alto es una franja
  angosta que depende del par: Coloso del bosque + bosque/fuego da dioses elementales (0,60 × suma) y bosque + agua da
  Coloso Génesis de la tierra y Dios elemental del alma (0,70-0,73). Coloso del bosque + Dragón Bahamut celeste repite el
  resultado de la mezcla quitada con "Jinete de dragón Bahamut celeste": esa tenía mal leída la tropa mezclada.
  Siguen en la base 2 de las 7 quitadas (Coloso del bosque / Dios elemental del agua + Jinete de dragón Bahamut celeste).
- Predictor actualizado (2026-12-23): usa todas las mezclas de la base más el SQL pendiente (334). Con suma de 10.000 o
  más usa otra regla: franja 0,58-0,67 × suma, nunca jinetes, solo del mismo tipo si las dos mezcladas son del mismo tipo
  (categorías de la calculadora God Slayers; jinete = dragón), y si la franja está vacía, las primeras de más arriba.
  Probado sin ver cada mezcla (21 de poder alto): regla vieja 34 % de tropas y 2 exactas; nueva 40,6 % y 5 exactas.
  Con poder alto sigue flojo: la franja cambia según el par (Coloso del bosque + agua vs + bosque).
- 2026-12-24 (02:55-03:01), 8 mezclas nuevas del dueño, sumas 8750-20275. El predictor, sin haberlas visto, acertó 27 %.
  Aprendido: Draggy + Dragón da solo dragones (el Draggy cuenta como dragón); Draggy + Draggy da bestias y humanos de
  4★ (Balrog, Kong nevado, Mago límite...), ningún Draggy, igual que la mezcla que el dueño había sacado; con tipos
  mezclados los dragones van un escalón abajo (× 0,8: 12,82/10,26, 20,9/16,72, 10,66/8,53, 4/3,2). El techo baja con el
  poder: 0,775 hasta 15.000, 0,72 hasta 30.000, 0,67 más arriba (parecido a la calculadora God Slayers). Predictor
  cambiado a eso (piso 0,58): mezclas de 10.000 o más pasan de 35 % y 5 exactas a 48 % y 10 exactas (27 mezclas).
  Lo más flojo: sumas de 10.000 a 15.000 (38 %).
- 2026-12-25: primera predicción exacta de una mezcla nunca vista. Para sacar Espadachín elfo imperial el predictor
  propuso Momia (o Neptuno) + una tropa muy floja; Momia + Esqueleto dio Caballero infernal 53, Espadachín elfo imperial
  44, Paladín alado y Willy Wallace 1,5: igual a la predicción, % incluidos (el dueño confirmó que fue con Esqueleto).
  Momia + Caballero de la alianza dio exactamente lo mismo (2.ª predicción exacta).
- 2026-12-25: dos reglas nuevas, vistas en todas las mezclas:
  1) Con 5★ + 5★ no salen tropas de 4★ (42 de 43 mezclas). Solo en ese caso: con una de 1★ a 3★ sí salen (30 de 35).
  2) Draggy + otra tropa (no Draggy): los resultados son del mismo tipo de ataque que la otra (cuerpo a cuerpo o a distancia), más dragones
     y Draggies. Se cumple en todas las mezclas de más de 3.800 de suma (más abajo, la mayoría).
  Predictor con las dos: acierto 80,9 % → 86,2 % y 174 → 191 mezclas exactas de 351 (medido sobre las mismas mezclas).
  Además: pestaña "Buscar una tropa" en el predictor (mezclas probadas y predichas para sacar una tropa, con tropas excluibles).
- 2026-12-25: revisado todo lo del juego original (repo AcidCaos/socialemperors, game_config 20120826). No hay lógica del
  mezclador: soulmixer_temp.json solo define el edificio (id 1529). Campos de tropa probados contra 3074 casos
  (tropa en el rango de una mezcla, sale o no): tipo de ataque explica 87 %. Raza (casi todas 'h'), vuela, tamaño,
  velocidad, alcance, potion (1-5), subcat, costo, vida, ataque, defensa: no suman como regla. Población igual a una
  de las mezcladas sube de 78 % a 97 % la chance cuando el tipo coincide, y la sección del cuartel (store_groups) de 80 a 92 %,
  pero como regla fija empeoran (70 % y 85 %). Pesos: dragones/Draggies ~0,92; potion 1 ~1,13; nada fuerte.
  Probado después: población y cuartel no cambian ninguna decisión (con tipo igual siempre sale más del 50 %) y no explican
  los %: cuando las tropas son las correctas, el peso fijo de cada tropa ya da el % exacto (real/predicho = 1,000 en todos
  los grupos). No se agregan al predictor.
- 2026-12-25: Soul Mixer en el juego original (repo AcidCaos/socialemperors). El programa del juego
  (assets/flash/SocialEmpires1.2.5sec.swf) tiene la ventana del Soul Mixer: "Choose 2 units to take their souls from to
  combine them and try getting a more powerful one", temporizador con acelerar, "power ups" pagos (como el cash para
  subir la probabilidad), START MIXING / GET UNIT.
  CORRECCIÓN: la regla NO estaba en el servidor. Descompilado (JPEXS armado con permiso del dueño), popups.PopupSoulMixer
  elige la tropa en el propio juego: cada tropa tiene un número de orden para mezclar (breeding_order);
  valor = redondeo para arriba de 0,3 × la más débil + 0,7 × la más fuerte (mínimo 10) + azar de 0 a 11; si da más de 400,
  azar entre 400 y el máximo. Sale la primera tropa con orden >= valor, sin contar las dos mezcladas. No mira tipo,
  tamaño, velocidad, estrellas ni familia. Pagar saca la tropa actual y sube en la lista (order_increment).
  Los valores de breeding_order no están en ningún archivo conservado (los game_config son de 2012).
  Probado en Empires Reborn: franja con pesos distintos para la fuerte y la débil, en vez de la suma, buscada en media
  base y medida en la otra media: peor en los 6 rangos de poder. Los mejores pesos dan casi iguales, o sea la suma.
  Empires Reborn usa otra regla. No se cambió el predictor.
- 2026-12-25: armas de asedio afuera del predictor (13: los tres grupos "Armas de asedio" y la Catapulta élfica imperial).
  El dueño confirmó que no se pueden mezclar; tampoco salieron nunca (Torre móvil: 0 de 86 veces en la franja). El
  Ballestero élfico se queda: se mezcla y sale. Además, 25 mezclas viejas de la base (18/12) dicen "Escorpión" (asedio, 112)
  y es el Escorpión (mitológico) (1980): entra en la franja en las 25. Corregido solo en el predictor; la base sigue igual.
  Con todo: 87,4 % y 200 exactas de 351 (antes 86,2 % y 191), medido sobre las mismas mezclas.
- 2026-12-25: supabase/escorpion-2026-12-25.sql corrige en la base las 25 mezclas con el Escorpión equivocado y suma Momia +
  Esqueleto y Momia + Caballero de la alianza (lo único que faltaba de capturas-2026-12-21c.sql, que ya no hace falta pegar).
  Probado en un Postgres local. El dueño lo pegó y se revisó en la web: 351 mezclas, 0 con el equivocado. No queda SQL pendiente.
- 2026-12-25: contador de visitas, solo para el admin (docs/2026-12-25-contador-visitas-design.md). SQL pegado y web publicada
  el 2026-12-25 (main 3db5b18). El dueño confirmó que lo ve en Admin.
- 2026-12-25: GitHub Pages deja que el navegador guarde cada archivo 10 minutos. Con datos.js viejo y app.js nuevo la página quedaba en
  "Cargando…". Arreglado y publicado (main bcac07e): pages.yml pone ?v=<commit> en los enlaces y las llamadas nuevas toleran que falte la función.
- 2026-12-25: captura del dueño, Jinete de dragón III + T-Rex. Fallaba el filtro de tipo de ataque: las dos son cuerpo a cuerpo y las
  cuatro de 4★ que salen son a distancia. Regla nueva: si ninguna 4★ de la franja es del tipo de las mezcladas, salen todas las de 4★
  igual (7 de 7 mezclas; las raras de 5★ sí siguen el tipo). Los % ya daban exactos. Caballero T-Rex es de 5★ (se ve en la captura).
  Ahora 87,7 % y 202 exactas de 352. Mezcla en supabase/capturas-2026-12-25.sql, ya pegado y revisado en la web.
- 2026-12-25: el juego muestra solo las tropas "Compatibles con" la elegida. Con T-Rex (4950) la lista del dueño empieza en 2100
  (Jinete de dragón I) y Neptuno (1250) no lo deja elegir. El predictor da lo mismo sin haberlo usado: sin resultados hasta 2000 y con
  resultados desde 2100. Lectura: son compatibles si hay al menos una tropa en la franja (falta ver el límite de arriba).
  Compatibles que tiene: Orco lancero, Draggy genio de fuego azul, Heraldo de Horus, Ballestero élfico, Supremo celestial, Jinetes de
  dragón I/II/III, Necroguerrero alado, Parca, Ent x2 y Dragón furioso y King Kong.
- 2026-12-25: Dragón furioso y King Kong tienen dos versiones (lo dijo el dueño): la normal (7360 y 9500), que sigue la regla de
  siempre, y una debilitada por los desarrolladores a 2500, que es una excepción y no hay que tomar en cuenta. El predictor usa la
  normal y avisa cuando se elige una de las dos. Las 3 mezclas viejas con Dragón furioso cuadran con 7360, o sea la normal.
  Ojo al leer capturas: el dibujo es el mismo, mirar el poder.
- 2026-12-25: T-Rex + Draggy genio de fuego azul (captura): salieron 8 de 4★ y 4 raras de 5★; el predictor había dicho solo 5 de 5★.
  Los % de las 8 de 4★ sí daban (diferencia máxima 0,01 con los pesos de antes). Reglas corregidas en pred.js:
  1) El tipo de ataque filtra las de 4★ solo si hay al menos dos de ese tipo en la franja; con una o ninguna salen todas las de 4★
     (reemplaza la nota de "ninguna"). 2) Con un Draggy cuenta el tipo de la otra tropa. 3) Sin 4★ y sin Draggy en la mezcla: si no hay
     ninguna de 5★ del tipo, o hay una sola y ningún Draggy en la franja, salen también las de otro tipo (peor en Thor + Valquiria).
  4) La tabla aprendida (datos.py) ya no cuenta los casos que no dicen nada del tipo (5★ + 5★ para una 4★, o menos de dos del tipo).
  Estrellas vistas: Caballero reptil 4, Orco con doble hacha 4, Cazadragones 5, Araña espinosa 5.
  En las mismas 352 mezclas: 87,7 % y 202 exactas -> 89,0 % y 218. Medido sobre las mezclas con las que se armó.
- 2026-12-25: T-Rex + Orco lancero (captura, 2 páginas, 19 tropas). Predicción hecha antes de verla: 17 de las 19, con 4 de más; los % de
  las 7 principales ya conocidas dan igual (diferencia máxima 0,01). Corregido: 1) piso 0,58 de la suma desde 7000 (antes 0,55 hasta
  10000); 2) dragones adultos solo si se mezcla un Draggy o un dragón (un solo caso); 3) Vulcano es de 5★, no de 4★: era la única
  excepción a "con 5★ + 5★ no salen de 4★". Salen por primera vez Esfinge y Grifo de Horus, los dos de 4★. Hombre lobo albino es de 5★.
  La tabla aprendida (bloques.py, rango) usa el mismo piso. Ahora 89,2 % y 223 exactas de 354.
- 2026-12-25: T-Rex + Heraldo de Horus: predicción fijada antes de la captura, 15 de 15 tropas y todos los % (diferencia máxima 0,01).
- 2026-12-25: T-Rex + Parca: predicción fijada antes, exacta (T-Rex de fuego 50, Zombi aterrador 50). Confirma la regla 3: con una sola
  de 5★ del tipo y ningún Draggy en la franja, entra la de otro tipo. Las cinco mezclas con T-Rex están en
  supabase/capturas-2026-12-25.sql (pegado y revisado en la web: 356 mezclas).
- 2026-12-25: UNA SOLA REGLA para todas las mezclas (reemplaza las anteriores y la tabla de casos aprendidos). Con a + b:
  1) franja de poder: más que las dos; piso 0,5516 de la suma (0,58 desde 7000); techo 0,90 (suma < 2090), 0,775 (< 15000), 0,72 (< 30000), 0,67.
  2) POBLACIÓN (dato del juego original, game_config 'population'): la que sale nunca ocupa más que las dos juntas. 0 excepciones en 202 casos.
     Es lo que explicaba Gólem/Yeti invocados, Gólem dorado, Yeti negro y Elefante negro (ocupan 4).
  3) por nivel de estrellas (4★ = 97 %, 5★ = 3 %): salen las del mismo tipo de ataque que las mezcladas; si hay una o ninguna, salen todas las del
     nivel. Draggies y dragones son un tipo propio (por eso aparecen de relleno). Con una sola candidata el nivel no sale.
  4) 5★ + 5★: sin 4★. Con una de 1★: las de 1★ se llevan 98 %, 4★ 1,33 % y 5★ 0,67 %. 1★ + 1★: solo 2★.
  Medida: 333 exactas de 356. Prediciendo cada mezcla sin contar esa mezcla para saber qué tropas pueden salir: 313 de 324 con suma < 10000
  (las reglas sí se sacaron mirando todas) y 13 de 32 con suma >= 10000. % con diferencia < 0,05 en 3244 de 3438.
  Datos corregidos: Mago rojo, Espadachín de Hermes, Espadachín real y Draggy Bahamut negro ocupan 1; Arquero celestial se comporta como 4★;
  Insecto del bosque como Draggy. Estrellas según el juego (corrección pedida por el dueño): Soldado celestial 1★,
  Lancero celestial 2★, Mago 2★. Fuera de las mezclas con 1★, las de 1★ y 2★ no salen.
  Estrellas vistas en el inventario del dueño: Caballero poderoso, Espadachín poderoso, Arquero real 1★; Arquero elfo, Arquero chino, Arquero
  guardián 4★; Caballero arquero poderoso, Caballero arquero pesado, Gólem de piedra 5★. Hay además un rinoceronte de 550 y 5★ que no está en la web.
  Dudosa en la web: Arquero guardián + Arquero infernal tiene Titán Lythos (7.590), imposible con esa suma; será Esbirro de Lythos (490).
- 2026-12-25: EL JUEGO CAMBIA ESTRELLAS. Mago + Mago repetida (captura): ya no salen Soldado celestial (ahora 1★), Lancero celestial (2★) ni Valkyr
  (estrellas nuevas sin confirmar); las otras de 4★ suben ×1,176, o sea que se reparten los mismos 97 %. Lo había dicho el dueño ("cambiale las estrellas").
  En la web quedan 37 mezclas viejas con alguna de las tres (el dueño pidió corregirlas: supabase/estrellas-2026-12-25.sql, 36 calculadas
  más Mago + Mago de la captura; tiene que dar 1, que es Soldado + Soldado, a probar de nuevo; reemplaza a capturas-2026-12-25b.sql; pegado y revisado en la web). El predictor las marca como "captura vieja" y no
  cuentan en la medida (datos.json: cambio, viejas): 333 exactas de 354. SQL: supabase/capturas-2026-12-25b.sql (tiene que dar 23).
- 2026-12-25: primera prueba de la regla única: Jinete de dragón II + Neptuno, predicción fijada antes, exacta (Bárbaro 50, Campeón espartano 50, sin
  Gólem ni Yeti invocados, como manda la población). Las capturas nuevas se juntan en supabase/capturas-2026-12-25c.sql (sin pegar).
- 2026-12-25: Espadachín real + Caballero poderoso no se pueden mezclar: según el dueño, es un error del juego que tienen que corregir. El
  predictor lo avisa (datos.json: noDeja). La regla de 1★ + 1★ queda sin probar con las estrellas nuevas.
- 2026-12-25: Jinete de dragón III + Parca: las 27 tropas predichas, exactas (también el Draggy épico negro); los % no: dio 4,39 las 6 comunes y 3,51
  los 21 Draggies. De ahí salió la regla de % de 5★: cuando las principales son de 5★ todas pesan 1, salvo Draggies y dragones (0,8), y Dragón
  furioso, tormentoso y Saiyan llevan +3 puntos fijos que ponen las demás en proporción. Cierra 670 de 676 % (los otros 6 están en 2 mezclas con
  Jinete de Dragón toro furioso). Las de 4★ siguen con un peso propio por tropa. Está en capturas-2026-12-25c.sql (2 mezclas, sin pegar).
- 2026-12-25: Necroguerrero alado + Espadachín de Hermes: exacta (Campeón espartano, Gólem invocado y Yeti invocado, 33,33). La población queda probada
  para los dos lados. Tanda cerrada: capturas-2026-12-25c.sql con 3 mezclas, pegada y revisada en la web.
- Pruebas que siguen, predicción fijada: Supremo celestial + Jinete de dragón III (Hércules 26,5, Poseidón 24,4, Coloso de Rodas 23,5, Paladín
  vengador 22,5 y 30 raras de 0,1); Soldado celestial + Espadachín poderoso (Lancero celestial 100); Mago blanco + Gólem de piedra (Mago negro y
  Mago rojo 50); Ent + Mecha celestial (Bárbaro, Campeón espartano, Parca, Jinete de dragón II, Víbora gigante y Esbirro del dios del mal oscuro 16,67).
- 2026-12-25: el Soldado celestial está desactivado en el juego por el momento (dicho por el dueño): no es que no se pueda mezclar, así que no va
  en noDeja. No proponer pruebas con él hasta que vuelva: quedan en espera Soldado celestial + Espadachín poderoso y Soldado celestial repetido.
- 2026-12-25: Caballero real + Espadachín poderoso no está activada en el juego (dicho por el dueño). El predictor lo avisa (datos.json: inactivas).
  No proponer más pruebas de 1★ + 1★: esa parte de la regla queda sin confirmar (solo hay 3 capturas, 2 de antes del cambio de estrellas).
- 2026-12-25: **por el momento el juego no deja combinar ninguna tropa de 1★ con otra de 1★** (dicho por el dueño). Reemplaza lo anotado arriba por
  pareja (Espadachín real + Caballero poderoso, Caballero real + Espadachín poderoso): el predictor lo avisa y no las recomienda (pred.js: bloqueada).
- 2026-12-25: Mago blanco + Gólem de piedra: exacta (Mago negro 50, Mago rojo 50). Tanda nueva en supabase/capturas-2026-12-25d.sql (sin pegar).
- 2026-12-25: Supremo celestial + Jinete de dragón III: exacta, 34 de 34 y % a 0,02 como máximo. Confirma tres Draggies que no tenían datos: épico Enel,
  genio de fuego azul y genio rojo. Está en capturas-2026-12-25d.sql (2 mezclas, sin pegar).
- 2026-12-25: el dueño pidió sumar a la web las fotos en color de las tropas grises que aparecen en sus capturas: son Yeti invocado y Draggy Bahamut
  supremo. Rama claude/fotos-color (sin publicar: espera "Publicar mejoras"); después se pega supabase/fotos-2026-12-25.sql (tiene que dar 2).
  La foto es el dibujo de la carta gris con los colores de la captura. Quedan 131 grises, sin captura en color.
- 2026-12-25: las fotos de Yeti invocado y Draggy Bahamut supremo ya están en main (a6a045a). El dueño mandó 10 capturas más y salieron otras 10 en color
  (dragones salvajes, ancestrales, San Jorge, demonio, épico láser y épico demonio negro): rama claude/fotos-color, esperan "Publicar mejoras".
  supabase/fotos-2026-12-25.sql ahora cambia las 12 juntas (tiene que dar 12); pegarlo después de publicar. Quedarían 121 grises. Las cartas que se
  ven achicadas (al pasar el dedo) no se usan, por pedido del dueño. Dos de esas capturas no son mezclas de la web y falta saber qué se mezcló:
  Dios Génesis de la sombra 27,78 + Dios Génesis del hierro 27,78 + Dragón extremo eléctrico 22,22 + Dragón extremo verde 22,22; y Coloso elemental
  del bosque, del fuego, de la luz y del agua, 25 cada uno.
- 2026-12-25: el dueño dijo qué se mezcló en las dos capturas sueltas: Jinete de dragón Bahamut celeste + Dios elemental del agua, y Jinete de dragón
  estelar + Mesías etéreo medieval (esta el predictor ya la daba exacta sin haberla visto). Están en capturas-2026-12-25d.sql (4 mezclas, sin pegar).
  Las 10 fotos de dragones ya están en main (52b4ec0). Los dos jinetes se ven en color en esas capturas: rama claude/fotos-color, esperan "Publicar
  mejoras". fotos-2026-12-25.sql ahora cambia 14 (tiene que dar 14); en vivo todavía no se pegó ninguna.
- 2026-12-25: **poder alto**. La franja va por escalones: techo 0,90 (suma < 2090), 0,775 (< 16500), 0,725 (< 30000), 0,675 (< 100000), 0,625 (más);
  piso 0,5516 (< 7000), 0,585 (< 100000), 0,525 (más). Si no entran al menos dos, el techo sube de a 0,025. Los jinetes de dragón cuentan como
  dragones, menos Jinete de dragón I, II y III. Da 319 de 325 exactas con suma < 10000 y 32 de 34 con más (antes 18); sin usar cada mezcla para
  decidir qué tropas salen, 30 de 34 (los cortes de la franja sí se sacaron de todas). Quedan Coloso elemental del agua + del bosque y Dragón
  furioso + T-Rex de fuego. Los cortes 16500 y 100000 son aproximados: no hay capturas entre 15520 y 17860 ni entre 92020 y 192384.
- 2026-12-25: pegados y revisados en la web capturas-2026-12-25d.sql (4 mezclas; 363 en total) y fotos-2026-12-25.sql (14 fotos; 119 grises). Las fotos
  de los dos jinetes ya están en main (33fc718).
  Dios elemental del agua + Jinete de dragón Bahamut celeste y Mesías etéreo medieval + Jinete de dragón estelar estaban entre las 7 quitadas el
  2026-12-23 "hasta tener capturas confirmadas": ahora la tienen (captura de las dos tropas y de los resultados).
- 2026-12-25: Ent + Mecha celestial, predicción fijada antes: exacta (6 tropas de 5★ a 16,67). Está en capturas-2026-12-25e.sql (tanda nueva, sin
  pegar; por ahora tiene que dar 1). Sigue Ent + Ent, predicción fijada: Minotauro 35,43, Centauro 32,89, Supremo celestial 28,68, Esbirro del dios del
  mal oscuro y Víbora gigante 1,50.
- 2026-12-25: Ent + Ent, predicción fijada antes: las 5 tropas exactas; las tres de 4★ dieron 35,58 / 32,77 / 28,65 (se había dicho 35,43 / 32,89 / 28,68).
  La diferencia era del ajuste: **cada 4★ tiene un peso fijo** y, con el Minotauro en 380, 46 de 69 dan enteros (las otras se ven poco o salen con % chico).
  Cierran a menos de 0,05 en 227 de 232 mezclas; las de Arquero infernal con Guerrero atlante, Arquero guardián y Princesa guerrera, no. Los pesos no
  salen de ningún campo de Social Empires. Ya están en el predictor: 3495 de 3517 porcentajes (antes 3379). La mezcla está en capturas-2026-12-25e.sql
  (tiene que dar 2, sin pegar). Sigue Mecha celestial + Mago rojo, predicción fijada: Mascota del gladiador sacerdote 23,81; Draggy Bahamut negro,
  Draggy Bahamut paladín, Draggy faraón y Esbirro del pantano 19,05.
  Pesos: Vikingo 513.8, Jinete de camello 509, Alabardero infernal 476, Guerrero azteca 473, Elfo real 461, Avatar de Anubis 439, Guerrero infernal
  437, Guerrero elfo 431.6, Momia 422, Tigre élfico 417, Arpía 409, Neptuno 405, Vikingo con hacha 401.4, Druida elfo 401.4, Sacerdote celestial 397,
  Aquiles 396, Ent 389, Demonio infernal 389, Escorpión (mitológico) 385, Caballero infernal 383, Segador celestial 382, Minotauro 380, Ícaro 362,
  Jinete de rinoceronte 361.9, Arquero real elfo 357.8, Mecha celestial 353, Centauro 350, Esfinge 348.2, Espadachín de Hermes 344, Sacerdote elfo
  342, Caballero grifo 342, Hércules 342, Cerbero 341, Medusa 340, Heraldo de Horus 337, Caballero elfo imperial 336, Elfo imperial con hacha 334,
  Grifo de Horus 331, Lancero de Hermes 328, Orco lancero 323, Cíclope 321, Aplastador demoníaco 321, Espadachín guardián 320, Caballero reptil 318,
  Espadachín elfo imperial 318, Ballestero élfico 318, Poseidón 315, Gladiador espadachín 315, Hacha guardián 312.4, Jinete de elefante 311, Jinete de
  jabalí con hacha 308, Orco con doble hacha 306, Orco sacerdote 306, Orco triturador 306, Supremo celestial 306, Gladiador lancero 305, Coloso de
  Rodas 303, Arquero elfo imperial 299.2, Guerrero egipcio 297.8, Orco TNT 297, Ulises 296.7, Gladiador sacerdote 292, Paladín vengador 290, Arquero
  celestial 279.3, T-Rex 276, Ninja negro 273.4, Caballero maestro de élite 259, Gladiador con maza 250, Caballero alado 177.
- 2026-12-25: Mecha celestial + Mago rojo, predicción fijada antes: exacta en tropas y porcentajes (23,81 y cuatro de 19,05). Confirma el relleno con
  Draggies cuando entra una sola 5★ común. capturas-2026-12-25e.sql tiene que dar 3 (sin pegar). Sigue repetir Arquero guardián + Arquero infernal: en la
  web figura Titán Lythos (7590 de poder, imposible con suma 685) y seguro es Esbirro de Lythos; además sus % no van con Arquero infernal + Guerrero atlante.
  Predicción fijada para esa repetición (pesos 310 / 310 / 205, los de Arquero infernal + Guerrero atlante): Hacha guardián y Arquero elfo imperial 36,45,
  Ninja negro 24,10; Mago de tierra, Mini Anubis, Princesa guerrera y Esbirro de Lythos 0,54; Draggy e Insecto del bosque 0,43. La web dice 33,14 / 33,14 / 31.
- 2026-12-25: repetida Arquero guardián + Arquero infernal: salió lo fijado (36,43 / 36,43 / 24,13; Esbirro de Lythos en vez de Titán Lythos). La carga vieja
  estaba mal; la corrige capturas-2026-12-25e.sql (tiene que dar 4: 3 nuevas y 1 corregida, sin pegar). Con eso los pesos de 4★ cierran en las 232 mezclas
  (peor diferencia 0,12): Hacha guardián y Arquero elfo imperial 308, Ninja negro 204, Guerrero elfo 426 (los de la lista de arriba eran otros). El predictor
  ya las tiene: 358 de 364 exactas, 3553 de 3568 porcentajes. Titán Lythos ya no sale en ninguna captura.
- 2026-12-25: Vikingo con hacha + Arquero infernal: Arquero guardián 58,43, Ninja negro 38,57; Esbirro de Lythos, Espíritu ent y Esbirro escarabajo 0,65;
  Draggy e Insecto del bosque 0,52. Se habían dicho las dos principales (60,42 / 36,58) y de las nueve chicas salieron cinco: Arquero esqueleto, Caballero de
  élite, Ingeniero y Necrosoldado de horca no salen (no son de 5★). Vistas en la captura: Espíritu ent, Esbirro escarabajo e Insecto del bosque son de 5★. Peso
  del Arquero guardián: 309. capturas-2026-12-25e.sql ahora tiene que dar 5 (4 nuevas y 1 corregida, sin pegar). Predictor: 359 de 365 exactas, 3560 de 3575 %.
  Sigue Vikingo con hacha + Esqueleto, predicción fijada: Guerrero azteca, Guerrero elfo, Guerrero atlante, Arquero guardián y Ninja negro como principales;
  Esbirro de Lythos, Esbirro escarabajo, Espíritu ent y Trol de batalla chicas (el Trol de batalla y el peso del Guerrero atlante, sin datos).
- 2026-12-25: Vikingo con hacha + Esqueleto: Guerrero azteca 20,54, Guerrero elfo 18,74, Guerrero atlante 18,65, Caballero de élite 16,5, Arquero guardián 13,59,
  Ninja negro 8,97; Trol de guerra, Esbirro de Lythos, Espíritu ent y Esbirro escarabajo 0,75. De lo fijado salieron 8 de 9: en vez del Trol de batalla salió el
  Trol de guerra (el de 520 de poder y 3 lugares, id 552 de Social Empires, no el de 640) y apareció el Caballero de élite, que es de 4★ y pega de cerca (por
  eso no salió con Arquero infernal). Pesos: azteca 467, elfo 426, atlante 424, élite 375, guardián 309, Ninja 204, Vikingo 514. El Trol de batalla no sale.
  capturas-2026-12-25e.sql ahora tiene que dar 6 (5 nuevas y 1 corregida) y además pasa el Trol de guerra a 520. Sin pegar al cierre de esta nota.
  La carta del Trol de guerra con 520 dibujado y base.json: publicada en main (15e7903). Predictor: 360 de 366 exactas, 3570 de 3585 %.
- 2026-12-25: pegada y revisada en la web capturas-2026-12-25e.sql (6 mezclas, 368 en total, Trol de guerra 520).
  Trol amable + Gólem de piedra, predicción fijada antes: exacta en tropas y porcentajes (el Draggy relámpago sale). Está en capturas-2026-12-25f.sql
  (tanda nueva, por ahora tiene que dar 1, sin pegar).
  **Piso de la franja: 0,5525** (era 0,5516): las que no salieron llegan a 0,55241 y las que sí empiezan en 0,55263. Arregla cinco mezclas de una vez:
  365 de 367 exactas, 3651 de 3666 porcentajes. Quedan Coloso elemental del agua + del bosque, y Parca + Supremo celestial: en la web le falta el Draggy
  épico negro (con él las raras dan 0,13, como dice la web; sin él darían 0,14). Sigue repetir esa: 31 tropas, las 30 de la web y el Draggy épico negro 0,11.
- 2026-12-25: Parca + Supremo celestial repetida (2 páginas): 31 tropas, las fijadas, con el Draggy épico negro 0,11. La corrige capturas-2026-12-25f.sql, que ahora
  tiene que dar 2 (1 nueva y 1 corregida, sin pegar). Predictor: 366 de 367 exactas. Queda Coloso elemental del agua + del bosque: su resultado (Coloso Génesis
  de la tierra y Dios elemental del alma) es el que la regla da si uno de los dos fuera Dios elemental en vez de Coloso elemental (p. ej. Dios elemental del
  agua + Coloso elemental del bosque); puede ser un error de carga, preguntar al dueño.
  Límites todavía flojos: el corte de 2090 (sirve cualquiera entre 2080 y 2120) y el de 7000 (entre 6100 y 7600). Sigue Draggy + Mecha celestial (suma 2100):
  dice de qué lado del corte cae. Scripts nuevos: lote.py (reconoce cartas) y bordes.js (límites flojos), en el scratchpad.
- 2026-12-25: el dueño mandó la captura de la mezcla que faltaba explicar (de una versión vieja del juego, "tomalo con pinzas"): era Coloso elemental del
  bosque + **Dios** elemental del agua = Coloso Génesis de la tierra y Dios elemental del alma, 50 y 50. Es justo lo que da la regla, así que en la web estaba
  mal el nombre. capturas-2026-12-25f.sql la carga bien y borra la equivocada (Coloso del agua + Coloso del bosque): tiene que dar 3; quedan 369 mezclas.
  **Predictor: 367 de 367 exactas** (sin contar Soldado celestial ×2 y Espadachín real ×2, que son viejas). La regla se ajustó con estas mismas mezclas:
  la prueba de verdad son las que vengan. Sigue pendiente Draggy + Mecha celestial.
- 2026-12-25: pegada y revisada en la web capturas-2026-12-25f.sql (3 mezclas y la equivocada borrada): 369 mezclas en total.
- 2026-12-25: el dueño mandó "Compatibles con Draggy" (39 tropas). La Mecha celestial (suma 2100) no está: el corte del techo 0,90 queda entre 2080 y 2100.
  La pantalla "Compatibles con X" muestra las tropas que tenés y dan algún resultado; coincide con el predictor en 53 de 55 del inventario anotado. No están y el
  predictor las daría: Soldado celestial (desactivado) y Lancero celestial (no se sabe si lo sigue teniendo o si también está desactivado). Aparece un
  rinoceronte de 550 y 5★ que no está en la web: en Social Empires hay dos "Rhino Rider" de 550 (ids 601 y 640, 4 lugares) además del de 875 (id 687).
  Sirve para fijar cortes de a muchas parejas. Sigue "Compatibles con Aquiles": si está el Caballero poderoso (suma 2090), el corte queda entre 2090 y 2100.
- 2026-12-25: el dueño mandó "Compatibles con Aquiles" (34 tropas, lista completa: la cuenta da las 105 que dice la pantalla). El Caballero poderoso (suma 2090) no está: el corte
  queda en 2080–2090 o igual a 2090 sin incluirlo; no cambia nada. La predicción fijada antes acertó 47 de 56 y falló en 9 (daba por posibles 9 que no están). De ahí salen DOS REGLAS
  NUEVAS de cuándo el juego no deja mezclar (pred.js, `motivo`): (1) si puede salir una sola tropa (Mini Anubis, Vikingo, Druida elfo, Gólem de piedra, Draggy genio de fuego
  azul); (2) si una es de 1★ y no puede salir ninguna de 1★ (Caballero real, Espadachín poderoso). Con ellas: Draggy 53/55 y Aquiles 54/56; quedan Soldado celestial
  (desactivado) y Lancero celestial (falta en las dos listas: no se sabe si lo tiene o está desactivado). Se ajustaron mirando estas listas: falta probarlas con otra.
  Draggy + Caballero real SÍ se puede: la única de 1★ que entra es el Soldado celestial, así que quizás sale con el 98 % (`falta`); comprobar con captura.
  Predicción fija para "Compatibles con Mecha celestial": 29 sí; no: 15 por una sola (Avatar de Anubis, Caballero cangrejo, Mini Anubis, Vikingo, Hacha guardián, Espadachín real,
  Guerrero egipcio, Caballero poderoso, Druida elfo, Gólem de piedra, Caballero pesado, Arquero infernal, Arquero real, Esqueleto, Draggy genio de fuego azul), 2 por la de 1★
  (Caballero real 810, Espadachín poderoso 385) y 8 por poder. Sí están Arquero guardián 440 y Vikingo con hacha 350.
- 2026-12-25 (dicho por el dueño): el Espíritu ent (400, 5★) solo entra en mezclas de poder bajo. Coincide con la regla. No confundirlo con el Ent (2.160, 4★): el dibujo es casi igual, mirar el poder.
- 2026-12-25: "Compatibles con Mecha celestial" (30 tropas, cuenta 101 completa) salió EXACTA como estaba fijada: 28 que tenían que estar y 25 que no, 53 de 53 (la Mecha misma no cuenta:
  el dueño tiene una sola; Dragón furioso y King Kong debilitados tampoco). Confirma las dos reglas de cuándo no deja mezclar (15 por una sola candidata, 2 por la de 1★). El Lancero celestial
  falta en las tres listas. Próxima, fija: Draggy + Caballero real (suma 1310). A: Soldado celestial 98 y 26 raras (Jinete de camello 0,14; Alabardero infernal 0,13…). B, si el Soldado
  tampoco sale como resultado: las 26 sin él (Jinete de camello 10,08; Alabardero infernal 9,42; Guerrero infernal 8,65; Tigre élfico 8,26…). Se espera A.
- 2026-12-25: Draggy + Caballero real (captura, 28 tropas): salió el Soldado celestial (95) y las 24 de 4★/5★ predichas en las dos opciones; no estaban predichos Lancero celestial y **Valkyr (2★, visto)** con 1,56
  cada una, ni los 98 (fue 95), y sobraba el Jinete de rinoceronte (ocupa 4 lugares; faltaba cargar que el Draggy ocupa 1). REGLA NUEVA: con una de 1★ también salen las de 2★ (si hay al menos
  dos): 1★ 95, 2★ 3,125, 4★ 1,25, 5★ 0,625; sin 2★ sigue 98 / 1,33 / 0,67. Con eso da exacta con los 28 %. El Soldado celestial, aunque no se puede mezclar, SÍ sale como resultado.
  OJO: 5 mezclas de la web con Espadachín real (Mago, Caballero cangrejo, Princesa guerrera, Príncipe Arturo, Guerrero atlante) son de cuando Soldado, Lancero y Valkyr eran 4★ y en
  estrellas-2026-12-25.sql se las recalculó sin ellas: con esta regla eso está mal (deberían dar Caballero real + Soldado celestial 95 entre las dos y las 2★). El predictor las marca como viejas y no
  cuentan. Medida: 363 de 363. Próxima, fija: Mago + Espadachín real (25 tropas): Caballero real y Soldado celestial ~47,5 cada una, Lancero celestial y Valkyr 1,56, resto raras de 0,07 a 0,14.
  Si sale, preparar la corrección de las otras cuatro. SQL: supabase/capturas-2026-12-25g.sql (sin pegar, tiene que dar 1).
- 2026-12-25: Mago + Espadachín real (captura): las 25 tropas predichas, exactas, y los % de 2★, 4★ y 5★ también; las dos de 1★ no van a la par: Soldado celestial 59,26 y Caballero real 35,74 (peso
  1,6581 a 1). capturas-2026-12-25g.sql ahora trae 5 (tiene que dar 5, sin pegar): las dos capturas y tres CALCULADAS (Espadachín real con Caballero cangrejo, Princesa guerrera y Príncipe Arturo).
  Falta Espadachín real + Guerrero atlante: entran Valkyr y Mago (2★) y solo la Valkyr es del tipo; no se sabe si sale el Mago ni cómo se reparten. Lo resuelve Draggy + Espadachín real
  (suma 1063), predicción fija, 16 tropas: Soldado celestial 59,26, Caballero real 35,74, Mago y Valkyr 1,56, Vikingo y Jinete de camello 0,25, Elfo real 0,23, Avatar de Anubis 0,22,
  Espadachín de Hermes 0,17, Caballero maestro de élite 0,13, Mini Anubis, Príncipe Arturo, Rey Arthur y Trol amable 0,11, Draggy punk oscuro y Draggy relámpago 0,09. Medida: 364 de 364.
- 2026-12-25 (pedido del dueño): el predictor, en "Buscar una tropa", tiene la opción "Mayor porcentaje primero" (junta probadas y predicciones); por defecto sigue "Probadas primero".
  Las mezclas viejas (datos.json: viejas) ya no figuran ahí como probadas. En la web todas las listas con % ya salen de mayor a menor (369 de 369 revisadas).
- 2026-12-25: pegada y revisada en la web capturas-2026-12-25g.sql (5): 370 mezclas en total.
- 2026-12-25: Draggy + Espadachín real (captura, 15 tropas): no sale el Mago; la Valkyr sola se lleva 3,13. El resto, exacto. Regla: el nivel de 2★ (solo con una de 1★) lleva las del tipo aunque sea una sola.
  capturas-2026-12-25h.sql (sin pegar, tiene que dar 2): esa captura y Espadachín real + Guerrero atlante CALCULADA. Con eso no quedan mezclas de Espadachín real con datos viejos, salvo la repetida (1★ + 1★).
  Medida: 365 de 365. Próxima, fija: "Compatibles con Caballero real":
    SI 18 Trol amable 750 (suma 1560, 21), Mago 700 (suma 1510, 29), Avatar de Anubis 650 (suma 1460, 22), Caballero cangrejo 650 (suma 1460, 23), Mini Anubis 600 (suma 1410, 21), Vikingo 598 (suma 1408, 20), Hacha guardián 575 (suma 1385, 24), Guerrero egipcio 550 (suma 1360, 17), Draggy 500 (suma 1310, 28), Arquero guardián 440 (suma 1250, 19), Vikingo con hacha 350 (suma 1160, 15), Druida elfo 342 (suma 1152, 14), Gólem de piedra 300 (suma 1110, 19), Arquero infernal 245 (suma 1055, 9), Esqueleto 240 (suma 1050, 12), Caballero de la alianza 220 (suma 1030, 6), Arquero elfo 192 (suma 1002, 5), Caballero arquero poderoso 180 (suma 990, 8)
    NO nadie 9 T-Rex 4950, Orco lancero 4560, Draggy genio de fuego azul 4160, Heraldo de Horus 3600, Ballestero élfico 3000, Supremo celestial 2960, Jinete de dragón III 2940, Parca 2275, Arquero chino 63
    NO sin1 20 Necroguerrero alado 2475, Jinete de dragón II 2470, Ent 2160, Jinete de dragón I 2100, Draggy Bahamut negro 1783, Mecha celestial 1600, Aquiles 1550, Jinete de elefante 1500, Caballero infernal 1318, Momia 1250, Neptuno 1250, Guerrero infernal 1140, Segador celestial 1140, Espadachín guardián 1120, Tigre élfico 980, Espadachín de Hermes 938, Mago rojo 938, Mago blanco 850, Gladiador lancero 780, Caballero arquero pesado 144
    NO uno 6 Espadachín real 563, Caballero poderoso 540, Espadachín poderoso 385, Caballero pesado 280, Arquero real 240, Arquero poderoso 150
- 2026-12-25: "Compatibles con Espadachín real" (19 tropas; el dueño pidió restar las de 1★): sin las 1★, 48 de 48 del inventario coinciden con el predictor tal como estaba (14 que están y 34 que no). Aparece también el
  rinoceronte de 550 (5★), que sigue sin estar en la web. De 1★ aparecen Caballero poderoso, Espadachín poderoso, Caballero pesado y Arquero real; no aparecen Caballero real ni Arquero poderoso (dato para cuando
  se habiliten las 1★ + 1★). Sigue pendiente la de Caballero real, con la predicción de arriba.
- 2026-12-25: "Compatibles con Caballero real" (19 tropas) salió exacta como estaba fijada: 18 que están y 35 que no, 53 de 53 (más el rinoceronte de 550, sin ficha). Confirma la regla de la de 1★ (20 casos).
  Próxima, fija: "Compatibles con Draggy genio de fuego azul" (4160), 12 que sí: T-Rex, Orco lancero, Heraldo de Horus, Ballestero élfico, Supremo celestial, Jinete de dragón III, Necroguerrero alado, Jinete de
  dragón II, Parca, Ent, Jinete de dragón I y Draggy Bahamut negro (1783). No: Mecha celestial 1600, Aquiles 1550 y Jinete de elefante 1500 (saldría una sola) ni ninguna de 1318 o menos. Dragón furioso y King Kong
  de 2500 no cuentan.
- 2026-12-25: "Compatibles con Draggy genio de fuego azul" salió exacta como estaba fijada: 12 que sí y las demás no (más Dragón furioso y King Kong debilitados). La regla de "una sola candidata no deja" vale también con
  poder alto (Mecha celestial, Aquiles, Jinete de elefante no están). Van cuatro listas seguidas sin errores.
  Próxima, fija: Ballestero élfico + Heraldo de Horus (suma 6600), para ubicar el corte de 7000 (piso 0,5525 → 0,585). A, corte arriba de 6600 (lo que dice hoy), 14: Caballero elfo imperial 49,46,
  Orco lancero 47,54, Araña tigre y Topo monstruo 0,3, y 10 Draggies de 0,24. B, corte abajo, 10: iguales las dos primeras, Araña tigre y Topo monstruo 0,44 y 6 Draggies de 0,35 (sin Draggy épico
  calavera, neón, shogun ni taiji).
- 2026-12-25: Ballestero élfico + Heraldo de Horus (captura): las 14 tropas y todos los % como estaban fijados (opción A). El corte del piso queda entre 6600 y 7600. capturas-2026-12-25h.sql ahora trae 3
  (sin pegar, tiene que dar 3). Medida: 366 de 366. Próxima, fija: Draggy genio de fuego azul + Orco lancero: 8720 5101 6758 12: Sacerdote elfo 5460 4★ 17.43, Elfo imperial con hacha 5880 4★ 17.02, Cíclope 6600 4★ 16.36, Jinete de jabalí con hacha 5805 4★ 15.70, Orco sacerdote 5850 4★ 15.60, Gladiador sacerdote 6300 4★ 14.88, Balrog 5775 5★ 0.50, Cría de la reina bestia 6000 5★ 0.50, Jinete turco 6750 5★ 0.50, Kong nevado 6080 5★ 0.50, Mago límite 6750 5★ 0.50, Zombi aterrador 5250 5★ 0.50
- 2026-12-25: pegada y revisada en la web capturas-2026-12-25h.sql (3): 372 mezclas en total.
- 2026-12-25: Draggy genio de fuego azul + Orco lancero (captura): las 12 tropas y todos los % como estaban fijados. capturas-2026-12-25i.sql (sin pegar, tiene que dar 1). Medida: 367 de 367.
  Próxima, fija: Draggy genio de fuego azul + Jinete de dragón III (suma 7100, dos de 5★), 4 tropas: T-Rex de fuego y Topo monstruo 27,78; Draggy épico del trueno y Draggy épico nebulosa 22,22.
- 2026-12-25: Draggy genio de fuego azul + Jinete de dragón III (captura): 4 de 4 y todos los % como estaban fijados. capturas-2026-12-25i.sql ahora trae 2 (sin pegar, tiene que dar 2). Medida: 368 de 368.
  Próxima, fija: Caballero infernal + Esqueleto (suma 1558): Esbirro del asesino, Espadachín espartano y Mago solar 18,52; Draggy Bahamut, Draggy Bahamut eléctrico y Draggy Bahamut rojo (nunca vistas) 14,81.
  Si los tres Draggies no salen: las otras tres, 33,33 cada una.
- 2026-12-25: Caballero infernal + Esqueleto (captura): 6 de 6 y todos los % como estaban fijados; primera vez que salen Draggy Bahamut, Draggy Bahamut rojo y Draggy Bahamut eléctrico. capturas-2026-12-25i.sql ahora
  trae 3 (sin pegar, tiene que dar 3). Medida: 369 de 369. Próxima, fija: Caballero arquero pesado + Arquero chino (suma 207): Caballero arquero poderoso, Hermes, Escarabajo y Sanador vudú, 25 cada una. Ninguna se vio
  salir nunca y las estrellas de Hermes, Escarabajo y Sanador vudú no se conocen (se supuso 5★): lo más útil es ver sus estrellas.
- 2026-12-25: Caballero arquero pesado + Arquero chino (captura): salieron 2 de las 4 fijadas, Caballero arquero poderoso y Escarabajo (5★, visto), 50 cada una. No salieron Hermes (180) ni Sanador vudú (150), que se
  habían supuesto de 5★: no lo son (o hay algo más que no se sabe); si una fuera 4★ y la otra no, tampoco saldría. Quedan con r 0 hasta conocer sus estrellas. capturas-2026-12-25i.sql ahora trae 4 (sin pegar,
  tiene que dar 4). Medida: 370 de 370. Próxima, fija: Arquero poderoso + Caballero arquero pesado (suma 294), 7 tropas: Arquero real 95; Espadachín de élite 1,40, Esqueleto 0,87 y Caballero de la alianza 0,86 (2★);
  Arquero real elfo 0,65, Arquero elfo 0,61 y Arquero infernal 0,61 (4★). Si Hermes es de 1★, 2★ o 4★, aparece acá.
- 2026-12-25: Arquero poderoso + Caballero arquero pesado (captura, 6 tropas): Arquero real 98 (primera vez), Caballero arquero poderoso 0,67, Arquero real elfo 0,4, Arquero infernal 0,37, **Hermes 0,3 (4★, visto)** y Arquero
  elfo 0,26. De las 7 fijadas salieron 4. Dos ajustes para las mezclas con una de 1★: (a) las de 2★ salen solo si son del tipo de alguna mezclada, nunca "de relleno"; (b) un nivel con una sola tropa sí sale (0,67 = todo lo
  de 5★). Hermes 4★ explica Caballero arquero pesado + Arquero chino: era la única de 4★ y sin una de 1★ un nivel con una sola no sale. Sanador vudú sigue sin saberse. capturas-2026-12-25i.sql: 5 (sin pegar). Medida: 371 de 371.
  Próxima, fija: Espadachín poderoso + Esqueleto 625 385 563  10: Caballero poderoso? 1★ 98.00, Guerrero azteca 4★ 0.39, Guerrero elfo 4★ 0.35, Guerrero atlante 4★ 0.35, Guerrero egipcio 4★ 0.25, Esbirro de Lythos 5★ 0.13, Esbirro escarabajo 5★ 0.13, Espíritu ent 5★ 0.13, Princesa guerrera 5★ 0.13, Trol de guerra 5★ 0.13
- 2026-12-25: Espadachín poderoso + Esqueleto (captura, 11 tropas): las 10 fijadas con sus % de 4★ y 5★, más el Espadachín real; las de 1★ se reparten Espadachín real 54,76 y Caballero poderoso 43,24 (peso 1,2664 a 1).
  Hallazgo: el juego muestra el poder redondeado para arriba, pero usa el exacto (ataque × vida ÷ 10): Espadachín real 25 × 225 = 562,5 y el techo era 0,9 × 625 = 562,5, o sea que el techo se incluye. Cargado el
  medio punto en 19 tropas (exacto.json del scratchpad: Mago rojo, Espadachín de Hermes y Draggy punk oscuro 937,5; Rey Arthur 812,5; Elfo real 742,5; Draggy Bahamut negro 1782,5; Caballero infernal 1317,5; etc.).
  capturas-2026-12-25i.sql: 6 (tiene que dar 6). Medida: 372 de 372. Próxima, fija: Mago blanco + Arquero elfo (suma 1042, techo 937,8):
    A, poder exacto: 1042 850.0 937.8 5: Jinete de camello 4★ 57.88, Espadachín de Hermes 4★ 39.12, Mago rojo 5★ 1.15, Draggy punk oscuro 5★ 0.92, Draggy relámpago 5★ 0.92
    B, poder redondeado: 1042 850.0 937.8 0: 
- 2026-12-25: capturas-2026-12-25i.sql quedó con 5, pegada y revisada en la web (377 mezclas). Espadachín poderoso + Esqueleto pasó a capturas-2026-12-25j.sql (sin pegar, tiene que dar 1).
- 2026-12-25: Mago blanco + Arquero elfo (captura): 5 de 5 y todos los % como estaban fijados. Confirma el poder exacto (Espadachín de Hermes, Mago rojo y Draggy punk oscuro son 937,5 y el techo era 937,8; con 938 no
  habría salido ninguna). Agregada a capturas-2026-12-25j.sql (sin pegar, tiene que dar 2). Medida: 373 de 373. Próxima, fija: Mini Anubis + Esqueleto (muestra las estrellas de Drácula):
    base 840 600 756 6: Elfo real 4★ 36.15, Avatar de Anubis 4★ 34.42, Caballero cangrejo? 4★ 26.43, Drácula? null★ 1.00, Príncipe Arturo 5★ 1.00, Trol amable 5★ 1.00
    Drácula 5★ 840 600 756 6: Elfo real 4★ 36.15, Avatar de Anubis 4★ 34.42, Caballero cangrejo? 4★ 26.43, Drácula? 5★ 1.00, Príncipe Arturo 5★ 1.00, Trol amable 5★ 1.00
    Drácula 4★ 840 600 756 6: Elfo real 4★ 36.13, Avatar de Anubis 4★ 34.39, Caballero cangrejo? 4★ 26.41, Príncipe Arturo 5★ 1.50, Trol amable 5★ 1.50, Drácula? 4★ 0.08
    Drácula 2★ 840 600 756 5: Elfo real 4★ 36.15, Avatar de Anubis 4★ 34.42, Caballero cangrejo? 4★ 26.43, Príncipe Arturo 5★ 1.50, Trol amable 5★ 1.50
- 2026-12-25: Mini Anubis + Esqueleto (captura): Elfo real 33,47, Avatar de Anubis 31,87, Caballero cangrejo 31,66 (primera vez; peso 436), Trol amable y Príncipe Arturo 1,5. Salió la variante "Drácula no aparece" que
  estaba fijada: Drácula (640) no es de 4★ ni de 5★, o está apagada como resultado. capturas-2026-12-25j.sql: 3 (sin pegar, tiene que dar 3; la web sigue en 377). Medida: 374 de 374. Próxima, fija:
    Caballero pesado + Esqueleto 520 287.3 468.0 6: Espadachín poderoso? 385 1★ 98.00, Guerrero atlante 440 4★ 0.71, Caballero de élite 360 4★ 0.63, Esbirro escarabajo 400 5★ 0.22, Espíritu ent 400 5★ 0.22, Gólem de piedra? 300 5★ 0.22
- 2026-12-25: Caballero pesado + Esqueleto (captura, 9 tropas): las 6 fijadas (Espadachín poderoso y Gólem de piedra, primera vez) y tres de 5★ más, 0,11 cada una: **Yeti (300, 5★, gris en la web)** y dos tropas que
  FALTAN en la web: una araña con el dibujo de la Araña espinosa (Social Empires 783, Little Spiky Spider, 315, 1 lugar) y un demonio parecido al Demonio infernal (659, Infernal Minion, 300, 2 lugares). Faltan sus
  nombres en el juego (pedidos al dueño); en el predictor están con nombre provisorio (scratchpad faltan.json). La mezcla NO está en capturas-2026-12-25j.sql (sigue con 3) hasta tener los nombres.
  Foto en color del Yeti en claude/fotos-color, sin publicar en main (falta "Publicar mejoras" y el SQL de la foto).
  Ajuste: si puede salir una de 1★, las de 4★ y 5★ son solo del tipo, sin relleno (por Arquero infernal + Arquero poderoso, que no dio ninguna de 5★). Medida: 375 de 375. Próxima, fija: Caballero real + Esqueleto:
    A (sin relleno): 1050 6: Soldado celestial 95.00, Valkyr 3.13, Rey Arthur 0.63, Jinete de camello 0.52, Jinete de rinoceronte 0.37, Espadachín de Hermes 0.35
    B (con relleno): 1050 12: Soldado celestial 95.00, Valkyr 3.13, Jinete de camello 0.52, Jinete de rinoceronte 0.37, Espadachín de Hermes 0.35, Alto elfo 0.09, Mago blanco 0.09, Mago negro 0.09, Mago rojo 0.09, Rey Arthur 0.09, Draggy punk oscuro 0.08, Draggy relámpago 0.08
- 2026-12-25: Caballero real + Esqueleto (captura): 6 de 6 y todos los % como estaban fijados. Confirma que con una de 1★ los demás niveles son solo del tipo, sin relleno, y que un nivel con una sola sale (Rey Arthur 0,63).
  capturas-2026-12-25j.sql: 4 (sin pegar, tiene que dar 4; la web sigue en 377). Medida: 376 de 376. Próxima, fija: Espadachín real + Vikingo con hacha:
    fija: 912.5 13: Caballero real 1★ 95.00, Mago 2★ 3.13, Vikingo 4★ 0.28, Elfo real 4★ 0.25, Avatar de Anubis 4★ 0.24, Hacha guardián 4★ 0.17, Gladiador lancero 4★ 0.17, Caballero maestro de élite 4★ 0.14, Mago de tierra 5★ 0.13, Mini Anubis 5★ 0.13, Príncipe Arturo 5★ 0.13, Rey Arthur 5★ 0.13, Trol amable 5★ 0.13
    si el Mago no puede salir: 912.5 12: Caballero real 1★ 98.00, Vikingo 4★ 0.30, Elfo real 4★ 0.27, Avatar de Anubis 4★ 0.26, Hacha guardián 4★ 0.18, Gladiador lancero 4★ 0.18, Caballero maestro de élite 4★ 0.15, Mago de tierra 5★ 0.13, Mini Anubis 5★ 0.13, Príncipe Arturo 5★ 0.13, Rey Arthur 5★ 0.13, Trol amable 5★ 0.13
- 2026-12-25: Espadachín real + Vikingo con hacha (captura, 12 tropas): salió entera la variante "si el Mago no puede salir" (Caballero real 98 y todos los % justos). El Mago queda con r 0: desde que es de 2★ no sale.
  capturas-2026-12-25j.sql: 5 (sin pegar, tiene que dar 5; la web sigue en 377). Medida: 377 de 377. Próxima, fija (prueba al Yeti, la araña y el demonio chicos):
    Caballero de la alianza 220 2★ o1 | Caballero arquero pesado 144 5★ o2
    fija: 364 220.0 327.6 8: Arquero real elfo 252 4★ 27.44, Arquero infernal 245 4★ 25.38, Ulises 300 4★ 22.76, Arquero celestial 266 4★ 21.42, Araña espinosa chica (nombre por confirmar) 315 5★ 0.75, Demonio infernal chico (nombre por confirmar) 300 5★ 0.75, Gólem de piedra 300 5★ 0.75, Yeti 300 5★ 0.75
    si la araña pasa de 315,9: 364 220.0 327.6 7: Arquero real elfo 252 4★ 27.44, Arquero infernal 245 4★ 25.38, Ulises 300 4★ 22.76, Arquero celestial 266 4★ 21.42, Demonio infernal chico (nombre por confirmar) 300 5★ 1.00, Gólem de piedra 300 5★ 1.00, Yeti 300 5★ 1.00
- 2026-12-25: Caballero de la alianza + Caballero arquero pesado (captura, 8 tropas): Arquero real elfo 27,62, Arquero infernal 25,15, Ulises 22,99, **Esqueleto 21,24 (2★)** y, 0,75 cada una, la araña chica, Gólem de piedra,
  Yeti y el demonio chico: confirma el poder de la araña (hasta 327,6) y del demonio. No salió el Arquero celestial (266): cambió de estrellas o está apagado (r 0, va en CAMBIO). La mezcla NO está en el SQL (faltan los nombres
  de las dos tropas); quedó en faltan.json. En la línea de la próxima anterior, la variante mal rotulada "315,9" era "si la araña pasa de 327,6".
  REGLA NUEVA: no sale ninguna tropa con menos estrellas que la más baja de las dos mezcladas (5★+5★ solo 5★; con 4★, 4★ y 5★; con 2★, también 2★; con 1★, también 1★). Con una de 2★ y ninguna de 1★, las de 2★ del tipo se
  reparten el 97 % junto con las de 4★. Pesos de 2★ en la escala de las de 4★: Lancero celestial y Valkyr 331,9, Esqueleto 299, Espadachín de élite 482, Caballero de la alianza 296,5.
  Error mío: al cambiar las estrellas saqué Lancero celestial y Valkyr de 5 mezclas del Mago (con Tigre élfico, Príncipe Arturo, Guerrero atlante, Princesa guerrera y Caballero cangrejo). Las capturas originales, sin el Soldado
  celestial, dan justo la regla nueva (dif. 0,005). En la web siguen mal: preparar el SQL si la próxima prueba confirma. Mientras tanto van en VIEJAS (no cuentan). Medida: 373 de 373. Próxima, fija:
    A regla nueva: Gladiador lancero + Caballero de la alianza 1000 780.0 900.0 5: Jinete de camello 4★ 58.71, Valkyr 2★ 38.29, Alto elfo 5★ 1.00, Mago blanco 5★ 1.00, Rey Arthur 5★ 1.00
    B regla vieja: Gladiador lancero + Caballero de la alianza 1000 780.0 900.0 3: Alto elfo 5★ 33.33, Mago blanco 5★ 33.33, Rey Arthur 5★ 33.33
- 2026-12-25: Gladiador lancero + Caballero de la alianza (captura): Mago blanco, Alto elfo y Rey Arthur 33,33. Salió la "regla vieja": NO salen ni Valkyr ni Jinete de camello. CORRECCIÓN de lo anotado arriba: la regla "no sale
  nada con menos estrellas que la más baja" no vale así como estaba, y NO está probado que las 5 mezclas del Mago de la web estén mal (las capturas viejas son de cuando Lancero celestial y Valkyr eran 4★): no tocarlas.
  Quedan dos ideas: A) con una de 2★, las de 2★ del tipo se suman al nivel de 4★ solo si ya hay dos de 4★ (374 de 374; es la cargada en el predictor); B) el Esqueleto sale como si fuera de 4★ aunque muestre 2★, y las demás
  de 2★ no salen sin una de 1★ (373 de 374, falla solo Arquero poderoso ×2, captura vieja; explica más simple que Mago + Mago no diera Valkyr ni Lancero). capturas-2026-12-25j.sql: 6 (sin pegar). Próxima, fija:
    A: Trol amable + Caballero de la alianza 970 750.0 873.0 6: Jinete de camello 4★ 44.89, Valkyr 2★ 29.27, Caballero maestro de élite 4★ 22.84, Alto elfo 5★ 1.00, Mago blanco 5★ 1.00, Rey Arthur 5★ 1.00
    B: Trol amable + Caballero de la alianza 970 750.0 873.0 5: Jinete de camello 4★ 64.29, Caballero maestro de élite 4★ 32.71, Alto elfo 5★ 1.00, Mago blanco 5★ 1.00, Rey Arthur 5★ 1.00
- 2026-12-25: Trol amable + Caballero de la alianza (captura): Jinete de camello 64,29, Caballero maestro de élite 32,71, Mago blanco, Alto elfo y Rey Arthur 1. Salió exacta la idea B: el Esqueleto muestra 2★ pero sale como si
  fuera de 4★ (campo m:4 en datos, peso 299,5); las demás de 2★ solo salen si puede salir una de 1★. Descartada la idea A. Las 5 mezclas del Mago de la web están BIEN: no hay que corregir nada (vuelven a contar). Arquero
  poderoso ×2 pasa a VIEJAS (captura vieja de 1★+1★). capturas-2026-12-25j.sql: 7 (sin pegar, tiene que dar 7; la web sigue en 377). Medida: 379 de 379. Próxima, fija:
    Draggy + Arquero guardián 940 519.4 846.0 5: Hacha guardián 575 4★ 32.43, Arquero elfo imperial 540 4★ 32.43, Gladiador lancero 780 4★ 32.14, Alto elfo 825 5★ 1.50, Mago de tierra 600 5★ 1.50
- 2026-12-25: Draggy + Arquero guardián (captura): 5 de 5; % con 0,01-0,02 de diferencia (Hacha guardián y Arquero elfo imperial 32,44, Gladiador lancero 32,12), pesos reajustados. capturas-2026-12-25j.sql: 8 (sin pegar, tiene
  que dar 8; la web sigue en 377). Medida: 380 de 380. El corte de 7000 (piso) no cambia ningún resultado con las tropas del dueño: no hace falta afinarlo. Próxima, fija: Orco lancero + Necroguerrero alado:
    fija: 7035 4560-5452 Caballero elfo imperial 4★ 53.26, T-Rex 4★ 43.74, T-Rex de fuego 5★ 0.65, Topo monstruo 5★ 0.65, Zombi aterrador 5★ 0.65, Draggy épico del trueno 5★ 0.52, Draggy épico nebulosa 5★ 0.52
    sin relleno (Zombi aterrador solo, no saldría): Caballero elfo imperial 54.91, T-Rex 45.09
- 2026-12-25: Orco lancero + Necroguerrero alado (captura): 7 de 7 (Caballero elfo imperial 53,25, T-Rex 43,75; las de 5★ justas). El relleno de otros tipos funciona igual con poder alto. capturas-2026-12-25j.sql: 9 (sin
  pegar, tiene que dar 9; la web sigue en 377). Medida: 381 de 381. Próxima, fija:
    Orco lancero + Supremo celestial 7520 4560-5828 4★ o2 g6 5 3 + 4★ o2 g1 5 3 9: Sacerdote elfo 5460 4★ 26.29, Caballero elfo imperial 4680 4★ 25.82, Jinete de jabalí con hacha 5805 4★ 23.67, T-Rex 4950 4★ 21.21, Balrog 5775 5★ 0.60, Caballero T-Rex 5775 5★ 0.60, T-Rex de fuego 5440 5★ 0.60, Topo monstruo 4810 5★ 0.60, Zombi aterrador 5250 5★ 0.60
- 2026-12-25: Orco lancero + Supremo celestial (captura): 9 de 9, % justos (Caballero elfo imperial 25,83 por 25,82), sin Draggies. capturas-2026-12-25j.sql: 10 (sin pegar, tiene que dar 10; la web sigue en 377). Medida:
  382 de 382. Próxima, fija: Mago rojo + Draggy (para ver si sale Draggy Vulcano, la única sin datos que se puede probar con las tropas del dueño):
    fija: 1437.5 937.5-1293.8 14: Arquero turco 1200 5★ 8.33, Mago de agua 1045 5★ 8.33, Mago de antimateria 1150 5★ 8.33, Mago negro 945 5★ 8.33, Draggy celestial 1062.5 5★ 6.67, Draggy cornudo 960 5★ 6.67, Draggy de cristal 1062.5 5★ 6.67, Draggy de la muerte 1170 5★ 6.67, Draggy de rubíes 1062.5 5★ 6.67, Draggy dorado 1000 5★ 6.67, Draggy negro 1035 5★ 6.67, Draggy pesado 960 5★ 6.67, Draggy verde 960 5★ 6.67, Draggy Vulcano 1282.5 5★ 6.67
    si Draggy Vulcano no puede salir: 1437.5 937.5-1293.8 13: Arquero turco 1200 5★ 8.93, Mago de agua 1045 5★ 8.93, Mago de antimateria 1150 5★ 8.93, Mago negro 945 5★ 8.93, Draggy celestial 1062.5 5★ 7.14, Draggy cornudo 960 5★ 7.14, Draggy de cristal 1062.5 5★ 7.14, Draggy de la muerte 1170 5★ 7.14, Draggy de rubíes 1062.5 5★ 7.14, Draggy dorado 1000 5★ 7.14, Draggy negro 1035 5★ 7.14, Draggy pesado 960 5★ 7.14, Draggy verde 960 5★ 7.14
- 2026-12-25: Mago rojo + Draggy (captura): 14 de 14 y todos los % justos; primera vez que sale Draggy Vulcano. Con las tropas del dueño ya no queda ninguna sin datos. capturas-2026-12-25j.sql: 11 (sin pegar, tiene que dar
  11; la web sigue en 377). Medida: 383 de 383. Próxima, fija: lista "Compatibles con Draggy Bahamut negro" (sin contar Soldado celestial, apagado; Lancero celestial no apareció en listas anteriores, quizás ya no lo tiene):
    Draggy Bahamut negro SÍ 31 : Orco lancero, Draggy genio de fuego azul, Heraldo de Horus, Ballestero élfico, Supremo celestial, Jinete de dragón III, Necroguerrero alado, Jinete de dragón II, Parca, Ent, Jinete de dragón I, Draggy Bahamut negro, Mecha celestial, Aquiles, Jinete de elefante, Caballero infernal, Momia, Neptuno, Guerrero infernal, Segador celestial, Espadachín guardián, Lancero celestial, Tigre élfico, Espadachín de Hermes, Mago rojo, Mago blanco, Gladiador lancero, Trol amable, Mago, Caballero cangrejo, Gólem de piedra
    NO 24 : T-Rex (nadie), Caballero real (sin1), Avatar de Anubis (sola), Mini Anubis (sola), Vikingo (sola), Hacha guardián (sola), Espadachín real (sola), Guerrero egipcio (sola), Caballero poderoso (nadie), Draggy (nadie), Arquero guardián (nadie), Espadachín poderoso (nadie), Vikingo con hacha (nadie), Druida elfo (nadie), Caballero pesado (sola), Arquero infernal (sola), Arquero real (sola), Esqueleto (sola), Caballero de la alianza (sola), Arquero elfo (nadie), Caballero arquero poderoso (nadie), Arquero poderoso (nadie), Caballero arquero pesado (nadie), Arquero chino (nadie)
- 2026-12-25: lista "Compatibles con Draggy Bahamut negro" (dos capturas, 31 tropas): 29 de 29 y ninguna de más, 53 parejas (sin contar Dragón furioso y King Kong de 2.500, debilitadas). El Lancero celestial tampoco está: se
  toma que el dueño ya no lo tiene. Las siete listas coinciden enteras (359 parejas, contando repetidas). La web sigue en 377; capturas-2026-12-25j.sql: 11 (sin pegar). Próxima, fija: lista "Compatibles con Caballero arquero poderoso":
    SÍ 28 : Momia, Neptuno, Guerrero infernal, Segador celestial, Espadachín guardián, Tigre élfico, Espadachín de Hermes, Mago rojo, Caballero real, Gladiador lancero, Trol amable, Mago, Vikingo, Hacha guardián, Guerrero egipcio, Caballero poderoso, Draggy, Arquero guardián, Vikingo con hacha, Druida elfo, Gólem de piedra, Caballero pesado, Arquero infernal, Arquero real, Esqueleto, Caballero de la alianza, Arquero elfo, Arquero poderoso
    NO 25 : T-Rex (nadie), Orco lancero (nadie), Draggy genio de fuego azul (nadie), Heraldo de Horus (nadie), Ballestero élfico (nadie), Supremo celestial (nadie), Jinete de dragón III (nadie), Necroguerrero alado (nadie), Jinete de dragón II (nadie), Parca (nadie), Ent (nadie), Jinete de dragón I (nadie), Draggy Bahamut negro (nadie), Mecha celestial (nadie), Aquiles (nadie), Jinete de elefante (nadie), Caballero infernal (sola), Mago blanco (sola), Avatar de Anubis (sola), Caballero cangrejo (sola), Mini Anubis (nadie), Espadachín real (sin1), Espadachín poderoso (sin1), Caballero arquero pesado (nadie), Arquero chino (nadie)
- 2026-12-25: lista "Compatibles con Caballero arquero poderoso" (dos capturas, 34 tropas): están las 28 fijadas y **5 de más**: Avatar de Anubis, Caballero cangrejo, Mini Anubis, Caballero arquero pesado y Arquero chino. Además el
  rinoceronte gris de 550 (5★, lo confirmó el dueño; falta el nombre). La carta dice 180 y 5★ (vista en 4 capturas), el dato estaba bien. Descartado: que salgan las de igual poder que la mayor (73 capturas en contra).
  Hipótesis: si con las de 4★ y 5★ no alcanza, entra una de 2★ que esté en la franja (Mago 700, Espadachín de élite 198, Caballero de la alianza 220): 5 de 5 a favor y ninguna en contra en las ocho listas (sin contar las que
  llevan una de 1★, que tienen su regla). El predictor TODAVÍA NO tiene este cambio: falta ver qué sale y con qué %. Próximas, fijas (capturas de "Posibles resultados"):
    Avatar de Anubis + Caballero arquero poderoso (franja 650-747): A) Mago solo, 100; B) Mago, Príncipe Arturo y Elfo real.
    Caballero arquero pesado + Caballero arquero poderoso (franja 180-292):
      pesado, solo 2★: Espadachín de élite 2★ 61.91, Caballero de la alianza 2★ 38.09
      pesado, solo 2★ con Esqueleto: Espadachín de élite 2★ 44.71, Caballero de la alianza 2★ 27.50, Esqueleto 2★ 27.78
      pesado, 4★ y 2★ juntas: Arquero real elfo 4★ 18.76, Arquero infernal 4★ 17.08, Arquero elfo 4★ 12.11, Esqueleto 2★ 14.46, Espadachín de élite 2★ 23.27, Caballero de la alianza 2★ 14.32
      pesado, solo 4★: Arquero real elfo 4★ 30.06, Arquero infernal 4★ 27.37, Arquero elfo 4★ 19.40, Esqueleto 2★ 23.17 | null
- 2026-12-25: Avatar de Anubis + Caballero arquero poderoso (captura): **Elfo real solo, 100 %** (4★). No fue ninguna de las dos opciones fijadas. Regla nueva en pred.js: si con lo normal quedan menos de dos y no hay una de 1★
  mezclada, se juntan las de 4★ y las de 2★ de la franja; si suman dos o más, salen las de 4★ aunque sea una sola (las de 2★ hacen número y no salen). Vale también con 5★ + 5★. En unas 50 capturas con una sola de 4★ y ninguna de
  2★, la de 4★ nunca salió. Caballero arquero poderoso ocupa 2 lugares (deducido: si no, daría con el Mago blanco, que no está en la lista). Listas: las ocho enteras. Medida: 384 de 384. OJO: la regla se armó mirando estos
  casos; falta confirmarla con una captura nueva. capturas-2026-12-25j.sql: 12 (sin pegar, tiene que dar 12; la web sigue en 377). Próxima, fija:
    Caballero arquero poderoso + Caballero arquero pesado 324 180-292  Arquero real elfo 252 4★ 39.13, Arquero infernal 245 4★ 35.63, Arquero elfo 192 4★ 25.25
    Caballero arquero poderoso + Mini Anubis 780 600-702  Avatar de Anubis 650 4★ 50.17, Caballero cangrejo 650 4★ 49.83
    Caballero arquero poderoso + Arquero chino 242.5 180-218  Arquero elfo 192 4★ 100.00
    Caballero arquero poderoso + Caballero cangrejo 830 650-747  Elfo real 742.5 4★ 100.00
- 2026-12-25: Caballero arquero pesado + Caballero arquero poderoso (captura): 3 de 3 (Arquero real elfo 39,06, Arquero infernal 35,57, Arquero elfo 25,36). Confirma la regla nueva: no sale ninguna de 2★ y tampoco el
  Esqueleto (se respeta el tipo). Peso del Esqueleto de 299,5 a 305,5 por la escala nueva. capturas-2026-12-25j.sql: 13 (sin pegar, tiene que dar 13; la web sigue en 377). Medida: 385 de 385. Próxima, fija: lista
  "Compatibles con Caballero arquero pesado" (prueba la regla nueva en 5 parejas; Trol amable, Mini Anubis y Gólem de piedra son 5★ + 5★ con dos o más de 4★ y ninguna de 2★, el caso sin comprobar):
    SÍ 24 : Tigre élfico, Espadachín de Hermes, Mago rojo, Gladiador lancero, Trol amable, Mago, Mini Anubis, Vikingo, Hacha guardián, Guerrero egipcio, Caballero poderoso, Draggy, Arquero guardián, Vikingo con hacha, Druida elfo, Gólem de piedra, Arquero infernal, Arquero real, Esqueleto, Caballero de la alianza, Arquero elfo, Caballero arquero poderoso, Arquero poderoso, Arquero chino
    NO 29 : T-Rex (nadie), Orco lancero (nadie), Draggy genio de fuego azul (nadie), Heraldo de Horus (nadie), Ballestero élfico (nadie), Supremo celestial (nadie), Jinete de dragón III (nadie), Necroguerrero alado (nadie), Jinete de dragón II (nadie), Parca (nadie), Ent (nadie), Jinete de dragón I (nadie), Draggy Bahamut negro (nadie), Mecha celestial (nadie), Aquiles (nadie), Jinete de elefante (nadie), Caballero infernal (nadie), Momia (nadie), Neptuno (nadie), Guerrero infernal (sola), Segador celestial (sola), Espadachín guardián (nadie), Mago blanco (sola), Caballero real (sin1), Avatar de Anubis (nadie), Caballero cangrejo (nadie), Espadachín real (sin1), Espadachín poderoso (sin1), Caballero pesado (sin1)
    POR LA REGLA NUEVA: Tigre élfico, Trol amable, Mini Anubis, Gólem de piedra, Caballero arquero poderoso
- 2026-12-25: lista "Compatibles con Caballero arquero pesado" (dos capturas, 25 tropas con el rinoceronte de 550): 49 de 53 parejas como estaban fijadas. Faltan Tigre élfico y Gólem de piedra; de más, Avatar de Anubis y Caballero
  cangrejo. La regla de rescate queda en dos partes (pred.js):
    a) 5★ + 5★: si no hay NINGUNA de 5★ en la franja, salen las de 4★. Explica Trol amable y Mini Anubis (sí), Gólem de piedra (no: araña de 315) y Mago blanco (no: Draggy relámpago). Se armó mirando la lista.
    b) si no son dos de 5★ y hay una de 2★ en la franja, el juego deja mezclar: con una de 4★ sale esa sola (visto); sin ninguna de 4★ (Avatar de Anubis o Caballero cangrejo + Caballero arquero pesado, solo está el Mago)
       se supone que sale la de 2★, SIN COMPROBAR. PROVISORIO: vale solo con suma menor a 1000, porque Tigre élfico + Caballero arquero pesado (1124; Lancero de Hermes 4★, Lancero celestial 2★, Draggy dorado 5★) no se
       puede. El motivo verdadero no se sabe.
  Con eso las nueve listas coinciden enteras y la medida sigue en 385 de 385. capturas-2026-12-25j.sql: 13 (sin pegar). Próxima, fija: Avatar de Anubis + Caballero arquero pesado (franja 650-715): A) Mago 100;
  B) si sale Elfo real (742,5) u otra de más de 715, el juego está subiendo el techo y no es por la de 2★. Después: Arquero elfo + Arquero chino (franja 192-229): Espadachín de élite 61,9 y Caballero de la alianza 38,1.
- 2026-12-26: el dueño mandó otro inventario (juego en inglés, 42 tropas, 35 cartas distintas, de 600 a 232.470): "tengo estas tropas". Todas las de más de 7.000 son de 5★. Poder corregido por la carta: Dragón forja 186.480 (decía
  166.320), Jinete de dragón épico demonio negro 172.680 (178.948) y Jinete de dragón ancestral rúnico 169.080 (174.988); en estos dos jinetes es el del dragón + 10.000, no + 10 % (los demás jinetes de más de 130.000 que no se
  vieron pueden estar mal). La Araña tigre es la de 2.500 (la normal es de 4.320): parece debilitada como Dragón furioso y King Kong; no se usa. Tres que no están en la web, falta el nombre: dragón rojo con cuernos 232.470,
  jinete de dragón de hojas y ramas 211.500 (tiene 2) y jinete de dragón negro y amarillo 198.360, las tres 5★. Lista de cartas: Dragón forja, Jinetes épico demonio negro, ancestral rúnico, épico nebulosa, épico al rojo vivo,
  extremo del bosque, Bahamut celeste y angelical; Dragones ancestral rúnico x2, ancestral, genio de fuego azul, Bahamut dorado y tormentoso; Dios elemental del alma; Colosos elementales del bosque, fuego x2, luz x3 y agua x2;
  Cazadragones, Gladiador sacerdote, Jinete de jabalí con hacha, Coloso de Rodas, Cobra colosal, Supremo celestial, Araña tigre, Parca, Samurái rojo y Magos de agua, rojo, blanco, común x2 y de tierra.
  Fotos: 8 más en color en la rama claude/fotos-color (con la del Yeti son 9), SIN publicar; después de publicar, pegar supabase/fotos-2026-12-26.sql (tiene que dar 9 y 3). Medida: 385 de 385. Próxima, fija:
    Jinete de dragón épico nebulosa + Dragón genio de fuego azul 250575 134655-156609 8: Dragón ancestral 152000¿? 12.5, Dragón ancestral chamán 155520 12.5, Dragón de Pascua 152000¿? 12.5, Dragón demonio 155520 12.5, Dragón épico láser 135000 12.5, Dragón épico shogun oscuro 148520¿? 12.5, Dragón salvaje engendro 145080¿? 12.5, Dragón San Jorge 153600 12.5
  (¿? = nunca vista salir). Después: Jinete de dragón Bahamut celeste + Dios elemental del alma (7, tres nunca vistas).
- 2026-12-26: Jinete de dragón épico nebulosa + Dragón genio de fuego azul (S 250.575): 8 a 12,5 %, 6 de las 8 predichas. Salieron Dragón San Jorge, de Pascua, ancestral, épico shogun oscuro, salvaje engendro, épico láser y, en lugar de
  Dragón demonio y ancestral chamán (155.520), salvaje espacial (141.680) y salvaje de diamantes (138.320), que se daban por "no salen" por culpa de un techo demasiado alto. El techo con S ≥ 100.000 pasa de 0,625 a **0,62**
  (tiene que estar entre 0,6186 y 0,6207). Queda UNA sin coincidir: Dragón genio de fuego azul + Jinete de dragón épico al rojo vivo (S 227.184, cargada el 2026-12-23): salieron 5 a 20 % y la regla agrega el salvaje de diamantes.
  Dos explicaciones: esa tropa no estaba habilitada entonces, o el techo no va por la suma sino por algo como 0,8·mayor + 0,4·menor (explica las cinco de S ≥ 100.000; ningún k·S las explica). Sin decidir. **Próxima: repetir esa misma
  mezcla** (tiene las dos tropas). Predicción fija: las 6 a 16,67 (épico láser, salvaje, abrasador, choque, diamantes, roca); si vuelven a salir 5 a 20 %, el techo no va por la suma.
  La mezcla está sumada a capturas-2026-12-25j.sql, que ahora tiene que dar 14. Fotos: 5 más en color (Pascua, shogun oscuro, engendro, espacial y diamantes): son 14, sin publicar; fotos-2026-12-26.sql tiene que dar 14 y 3.
- 2026-12-26: Dragón genio de fuego azul + Jinete de dragón épico al rojo vivo repetida: otra vez 5 a 20 % (épico láser, salvaje de roca, de choque, abrasador y salvaje), sin el de diamantes. La captura del 2026-12-23 estaba bien (no hay
  nada nuevo para cargar) y la predicción de 6 falló: con S ≥ 100.000 el techo NO va solo por la suma. Pasa a **0,8·mayor + 0,4·menor** (provisorio: 14 pares de números parecidos, de 0,72/0,49 a 0,84/0,35, explican las mismas cinco
  capturas; si no entran dos, sigue subiendo de a 0,025·S). Por debajo de 100.000 el techo por suma explica todo, así que ahí no se toca. Medida: **386 de 386**, 3823 de 3842 porcentajes, 379 de 386 sin mirarse a sí mismas, nueve listas
  iguales. **Próxima, fija:** Dragón genio de fuego azul + Jinete de dragón extremo del bosque (S 207.000) = épico del trueno, salvaje, salvaje abrasador y salvaje de choque, 25 % cada una. Con techo 0,62·S serían 3 (sin choque) a 33,33
  y con 0,60·S serían 2 a 50. Después: Jinete de dragón épico nebulosa + Jinete de dragón extremo del bosque = épico láser, salvaje de diamantes y salvaje espacial, 33,33.
- 2026-12-26: Dragón genio de fuego azul + Jinete de dragón extremo del bosque (S 207.000) = salvaje de roca, de choque, abrasador y salvaje, 25 % cada una. Predicción 3 de 4: salió roca (131.720) y no el del trueno (119.000).
  El 0,8/0,4 no alcanza: ningún x·mayor + y·menor explica esta junto con las demás. Provisorio en pred.js: con S de 100.000 a 217.000, piso 0,585·S y techo 0,64·S (el piso es el mismo de 7.000 para arriba); desde 217.000 sigue
  piso 0,525·S y techo 0,8·mayor + 0,4·menor. Medida: 386 de 387 (379 sin mirarse a sí mismas), nueve listas iguales. La única que no coincide: Jinete de dragón extremo de fuego + Jinete de dragón épico al rojo vivo (S 192.384), la regla
  agrega el salvaje (122.120); pide techo < 0,6348·S y la de hoy pide ≥ 0,6363·S: por tan poco, puede ser que el poder del Jinete extremo de fuego (81.120, nunca visto en una carta) sea algo menor. También puede ser que el del trueno tenga
  menos poder que 119.000 y el piso no haya cambiado. **Próxima, fija:** Jinete de dragón épico al rojo vivo + Jinete de dragón extremo del bosque (S 202.344) = épico del trueno, salvaje, salvaje abrasador y salvaje de choque, 25 % cada
  una. Si aparecen épico nebulosa (112.880) y genio de fuego azul (115.920), el piso no es 0,585·S. capturas-2026-12-25j.sql ahora tiene que dar 15.
- 2026-12-26: Jinete de dragón épico al rojo vivo + Jinete de dragón extremo del bosque: el dueño dice "no deja". Predicción fallada (la regla daba 4). No se puede arreglar solo con poder: Dragón genio de fuego azul + el mismo Jinete
  extremo del bosque, casi con la misma suma (207.000 y 202.344), da 4. Dos ideas: (A) ahora no se pueden mezclar dos jinetes de dragón (el 2026-12-23 y 24 se podía: extremo de fuego + al rojo vivo, y toro furioso + Bahamut rojo);
  (B) con un jinete como la más fuerte el techo es menor (extremo de fuego + al rojo vivo también pedía menos techo). No se tocó pred.js. **Próxima: pantalla "Compatibles con Jinete de dragón épico al rojo vivo"**. Fija, según la regla:
  Dragón ancestral rúnico, ancestral, genio de fuego azul, Dios elemental del alma, Colosos del bosque, fuego, luz y agua, y los jinetes épico nebulosa y Bahamut celeste. Con A faltarían los dos jinetes; con B faltarían las más débiles
  que él (Colosos, Dios elemental del alma y Bahamut celeste).
- 2026-12-26: "Compatibles con Jinete de dragón épico al rojo vivo": 4 (Dragón ancestral 152.000, Jinete épico nebulosa 134.655, Dragón genio de fuego azul 115.920 y Jinete extremo de fuego 81.120, tropa nueva del dueño: ese poder estaba
  bien). Quedan descartadas las ideas A y B. Lo que lo explica todo (31 de 31):
  1) **El techo NO se estira.** Eso se había agregado solo por Dragón ancestral + Jinete de dragón extremo verde (S 218.240, cargada el 2026-12-23) y daba 7 de más en esta lista. Sacado de pred.js. Sospecha: en esa mezcla el jinete era el
     extremo **del bosque** (también verde): con él la regla da justo lo que está cargado (Dragón San Jorge, demonio y ancestral chamán, 33,33). No se corrigió nada en la web: falta comprobarlo.
  2) **Población** (deducida, en FIJO.o de reglas.js): jinetes de dragón épicos y extremos 3, dragones épicos y genio 6, dragones salvajes 7. Con dos jinetes (6) no entra ningún salvaje; con genio + jinete (9) sí. Por eso al rojo vivo +
     extremo del bosque no se puede (queda solo el del trueno) y extremo de fuego + al rojo vivo no da el salvaje.
  Medida: 386 de 387 (la única es la del extremo verde), nueve listas iguales. **Próxima, fija:** Dragón ancestral + Jinete de dragón extremo del bosque = Dragón San Jorge, demonio y ancestral chamán, 33,33. Después: Jinete épico
  nebulosa + Jinete épico al rojo vivo = sin ningún dragón salvaje (épico láser, épico shogun oscuro y, si su población lo permite, ancestral y de Pascua, 25 cada una): prueba la población.
  Fotos: se sumó Jinete de dragón extremo de fuego; son 15 y fotos-2026-12-26.sql tiene que dar 15 y 3.
- 2026-12-26: Dragón ancestral + Jinete de dragón extremo del bosque = Dragón demonio, ancestral chamán y San Jorge, 33,33 cada una: exacta, predicha antes. Es el mismo resultado que tenía cargado el extremo verde, así que esa era la del
  bosque. Preparado supabase/correccion-2026-12-26.sql (saca la del verde; tiene que dar 1), aparte, para que el dueño lo pegue si está de acuerdo; hasta entonces queda como la única sin coincidir (387 de 388). capturas-2026-12-25j.sql
  ahora tiene que dar 16. **Próxima, fija:** Jinete de dragón épico nebulosa + Jinete de dragón épico al rojo vivo (S 245.919) = Dragón épico láser, épico shogun oscuro, ancestral y de Pascua, 25 cada una, y NINGÚN dragón salvaje
  (de diamantes, espacial ni engendro). Si salen los salvajes, la población deducida está mal.
- 2026-12-26: Jinete de dragón épico nebulosa + Jinete de dragón épico al rojo vivo (S 245.919): 8 a 12,5 %, las mismas que nebulosa + genio de fuego azul: San Jorge, de Pascua, ancestral, épico shogun oscuro, salvaje engendro, espacial,
  de diamantes y épico láser. Predichas 4 de 8 (las otras cuatro no se dijeron); la población deducida de los jinetes queda REFUTADA como regla general: salen dragones salvajes con dos jinetes. Se le sacó la población al Jinete nebulosa y a
  láser, shogun oscuro, diamantes, espacial y engendro. Quedan los 3 de al rojo vivo, extremo de fuego y extremo del bosque, 6 del genio, épico nebulosa y trueno y 7 de salvaje, abrasador, choque y roca SOLO como parche para que cierren
  extremo de fuego + al rojo vivo y al rojo vivo + extremo del bosque: no tomarlos como dato.
  Estado: por debajo de 100.000, 381 de 381; por encima, 6 de 8 (la del extremo verde, que parece mal anotada, y esta, a la que le falta San Jorge 153.600 porque el techo provisorio da 152.230).
  Lo que hay que explicar (techo/S posible): bosque + genio 0,6363-0,6522; bosque + ancestral 0,6398-0,6544; al rojo vivo + nebulosa 0,6246-0,6324; genio + nebulosa 0,6130-0,6207; genio + al rojo vivo 0,5942-0,6088; al rojo vivo +
  ancestral ≥ 0,6179; extremo de fuego + al rojo vivo 0,6186-0,6348; y al rojo vivo + extremo del bosque no se puede. Ningún techo que use solo la suma, ni mayor y menor con pesos fijos, explica todas: falta un dato de las tropas (¿el tipo?).
  **Próximo pedido:** el menú "All types" / "Todos los tipos" de la pantalla de elegir tropa, abierto, para ver qué tipos usa el juego; después, filtrar por tipo para saber el de cada dragón. capturas-2026-12-25j.sql ahora tiene que dar 17.
- 2026-12-26: el menú de tipos del juego (captura del dueño): Dragons, Special units, Ranged y Melee (además de All types). Con "Special units" elegido se ve el Coloso elemental del fuego (32.900). Nuestra regla usa hoy un tipo propio 'D'
  para Draggies, dragones y jinetes, y los tipos de Social Empires para el resto. **Próximo pedido:** la lista de "Choose the first troop" filtrada por Dragons, por Special units y por Ranged (lo que no esté en ninguna es Melee).
  Lo que interesa: si los jinetes de dragón (al rojo vivo, extremos, nebulosa) están en Dragons o en otro, y el tipo de los Colosos y Dioses.
- 2026-12-26: listas por tipo del dueño (45 tropas). Melee 6, Ranged 10, Special units 11, Dragons 20 cartas-unidades: coincide entera con nuestros tipos y los jinetes de dragón SON Dragons. Special units junta Colosos y Dioses. El tipo no
  explica lo de más de 100.000. Tropas nuevas del dueño: Bárbaro 2.713, Dios elemental del agua 40.180, Jinete extremo de fuego 81.120 y Jinete de Dragón Bahamut faraón 20.100.
  En el repositorio de Social Empires, config/patch/unit_patch.json trae los dragones grandes: todos los dragones ocupan 5 y los jinetes 6, así que la población tampoco explica (los 3/6/7 de FIJO.o son un parche). Los poderes de la web para los
  dragones salvajes, láser, San Jorge, demonio y ancestral chamán salen de ahí y NUNCA se vieron en una carta; Forja ya cambió en este juego (186.480 contra 166.320). Con esos poderes libres (alta/modelo2.py del scratchpad) una sola idea explica
  las 8 capturas, la lista y lo que no deja: techo = lo menor entre k·S (0,62-0,656 hasta 217.000; 0,647-0,654 más arriba) y 1,163-1,18 × la mayor; piso 0,575-0,587·S y más arriba 0,525-0,545·S. Pide salvajes entre 125.300 y
  134.700 y demonio y chamán entre 156.600 y 159.000. Son pocas capturas para tantos números libres: NO está probado y no se tocó pred.js.
  **Próxima, fija:** Dragón genio de fuego azul + Jinete de dragón extremo de fuego (S 197.040): con la idea nueva NO DEJA (queda solo el del trueno, en las 24 versiones que cierran); con pred.js de hoy da trueno, salvaje y abrasador, 33,33.
  Nombres que faltan (232.470, 211.500 y 198.360): eligiéndolas como primera tropa, el título de la pantalla siguiente dice "Compatible with <nombre>".
  Fotos: se sumó Jinete de Dragón Bahamut faraón; son 16 y fotos-2026-12-26.sql tiene que dar 16 y 3.
- 2026-12-26: Dragón genio de fuego azul + Jinete de dragón extremo de fuego (S 197.040) = salvaje abrasador, salvaje y épico del trueno, 33,33: EXACTO lo que daba pred.js sin tocar. La idea nueva (modelo2: "no deja", con los poderes de los
  salvajes cambiados) queda REFUTADA; los poderes de la web para los salvajes sirven. El dueño agrega que el Jinete extremo de fuego (81.120) es "el mas bajo que deja" con el genio: la regla dice lo mismo (con Jinete Bahamut celeste
  51.840 y las de menos poder no hay ninguna posible). Medida: 388 de 390 (381 sin mirarse a sí mismas); sin coincidir, la del extremo verde (corrección preparada) y nebulosa + al rojo vivo (falta San Jorge).
  Lo que sigue sin explicarse es por qué los salvajes no salen con dos jinetes flojos (extremo de fuego + al rojo vivo; al rojo vivo + extremo del bosque no se puede), que en pred.js está puesto a mano como población.
  **Próxima, fija:** Jinete de dragón épico nebulosa + Jinete de dragón extremo del bosque (S 225.735) = Dragón épico láser, salvaje de diamantes y salvaje espacial, 33,33 cada una. capturas-2026-12-25j.sql ahora tiene que dar 18.
- 2026-12-26: Jinete de dragón épico nebulosa + Jinete de dragón extremo del bosque (S 225.735) = salvaje engendro, salvaje espacial, salvaje de diamantes y épico láser, 25 cada una. La predicción eran 3 de esas 4: FALLÓ (faltaba el engendro 145.080; el techo
  de 0,8 × mayor + 0,4 × menor daba 144.156). Techo nuevo desde 100.000, en pred.js: lo menor entre 0,65·S y 1,18 × la más fuerte (1,15 si la más fuerte es un jinete). El 0,65 sale de varias capturas; el 1,18 y el 1,15 salen de
  una y dos capturas y son ajustados DESPUÉS de verlas. Ahora 390 de 391 (383 sin mirarse a sí mismas), lista de al rojo vivo 35/35 y las nueve listas bien; solo queda sin coincidir la del extremo verde (corrección preparada).
  Sigue puesto a mano el lugar que ocupan (o) de los salvajes y de los jinetes extremos y al rojo vivo: sin eso, extremo de fuego + al rojo vivo sumaría el Dragón salvaje. Copia anterior: pred.antes36.js.
  **Próxima, fija:** Jinete de dragón épico nebulosa + Jinete de dragón extremo de fuego (S 215.775) = Dragón épico láser y Dragón salvaje de diamantes, 50 cada una (techo 140.254). Con el techo de antes (0,64·S = 138.096) quedaba solo el láser: no dejaría.
  capturas-2026-12-25j.sql ahora tiene que dar 19.
- 2026-12-26: Jinete de dragón épico nebulosa + Jinete de dragón extremo de fuego (S 215.775) = salvaje de diamantes y épico láser, 50 cada una: EXACTO, con la predicción escrita antes. Confirma el 0,65·S (con 0,64 no dejaba).
  Medida: 391 de 392 (384 sin mirarse a sí mismas); nueve listas y lista de al rojo vivo bien. Sin coincidir, solo la del extremo verde.
  **Próxima, fija:** Jinete de dragón extremo del bosque + Jinete de dragón extremo de fuego (S 172.200) = Dragón épico shogun y Dragón épico taiji, 50 cada una (100.737 a 104.742). Prueba el otro límite, 1,15 × la más fuerte si es jinete: si manda
  solo el 0,65·S (111.930) salen además Dragón épico Enel (106.920) y Dragón genio rojo (109.880), 25 cada una. Ninguna de esas cuatro se vio salir todavía. capturas-2026-12-25j.sql ahora tiene que dar 20.
- 2026-12-26: Jinete de dragón extremo del bosque + Jinete de dragón extremo de fuego (S 172.200) = genio de fuego azul, épico nebulosa, genio rojo, Enel, taiji y shogun, 16,67 cada una. La predicción eran 2 (shogun y taiji): FALLÓ, y tampoco era lo
  otro que se había escrito (4 con el 0,65 solo). El techo quedó entre 0,6732 y 0,6910 de la suma: el mismo 0,675 que ya regía de 30.000 a 100.000. En pred.js el 0,675 llega ahora hasta 180.000 (el cambio está entre 172.200 y 192.384); desde ahí
  siguen el 0,65·S y los límites 1,18 y 1,15 (que solo se usan de 227.184 para arriba). El piso de 0,585 se confirma: no salió épico calavera (98.280). 392 de 393 (385 sin mirarse a sí mismas), nueve listas y la de al rojo vivo bien.
  Probado y descartado: que cada tropa grande tenga un poder "real" distinto; con al rojo vivo + extremo del bosque (no deja) no cierra. Copia anterior: pred.antes37.js.
  **Próxima, fija:** Jinete de dragón Bahamut celeste + Jinete de dragón extremo de fuego (S 132.960) = Dragón épico dorado, negro y eléctrico, 33,33 cada una (techo 89.748). Con 0,65 (86.424) saldrían solo dorado y negro, 50. Ninguna se vio salir.
  capturas-2026-12-25j.sql ahora tiene que dar 21.
- 2026-12-26: Jinete de dragón Bahamut celeste + Jinete de dragón extremo de fuego (S 132.960) = épico eléctrico, negro y dorado, 33,33 cada una: EXACTO, con la predicción escrita antes. Confirma el 0,675 entre 100.000 y 180.000.
  393 de 394 (386 sin mirarse a sí mismas); nueve listas y la de al rojo vivo bien.
  **Próxima, fija:** Dragón ancestral rúnico + Jinete de dragón épico nebulosa (S 293.735) = Dragón épico demonio negro y Dragón forja, 50 cada una (techo 187.714, por el límite de 1,18; Forja 186.480 entra raspando). Si el techo es apenas más bajo, no deja.
  Es la suma más alta probada y Forja no se vio salir. capturas-2026-12-25j.sql ahora tiene que dar 22.
- 2026-12-26: "Compatible with Rune Ancient Dragon" (Dragón ancestral rúnico, 159.080) = solo 3: Jinete de dragón épico demonio negro (172.680), Jinete de dragón ancestral rúnico (169.080) y otro Dragón ancestral rúnico. pred.js FALLÓ en 4: decía que
  sí con Jinete de dragón épico nebulosa (no deja) y que no con esas tres. No deja tampoco con ancestral, genio, al rojo vivo, forja ni las tres sin nombre. En la base, por encima de 172.680 solo hay forja (186.480), Jinete de dragón forja y
  Bahamut supremo, y hacen falta dos resultados: tienen que existir dragones fuertes que no están en la web (Social Empires tiene unos 25 de 166.320 para arriba, y acá los poderes cambiaron: Forja 186.480 = 222 × 8.400 y allá 198 × 8.400).
  Con forja como única conocida: techo de nebulosa + rúnico < 186.480 (0,6349·S) y rúnico + ancestral también puede tener una sola. No se tocó pred.js: primero hay que ver qué sale.
  Las tres sin nombre, por el dibujo (sin confirmar): la de hojas parece Ent Ancient Dragon Rider, la negra y amarilla algún Ancient Dragon Rider de lava (Hellborn o Core) y la roja con cuernos, ninguna idea firme.
  **Próximo pedido:** posibles resultados de Dragón ancestral rúnico con cada una de las tres. **Fijo antes:** en rúnico + rúnico sale Dragón forja y al menos un dragón que no está en la web, todas de 5★ y con el mismo %; nunca Dragón épico demonio negro
  (queda debajo del piso, 0,525·S = 167.034).
- 2026-12-26: el dueño dijo "Publicar mejoras": las 16 fotos en color y los tres poderes ya están en main (57790b6) y servidas por la web, comprobado archivo por archivo. Falta que pegue supabase/fotos-2026-12-26.sql (tiene que dar 16 y 3),
  capturas-2026-12-25j.sql (22) y, si está de acuerdo, correccion-2026-12-26.sql (1).
- 2026-12-26: el dueño pegó los tres archivos, comprobado en la base: 398 mezclas (las 22 iguales al archivo, borrada Dragón ancestral + Jinete de dragón extremo verde, nada más cambió) y las 16 fotos con los tres poderes. Predictor rehecho con esos
  datos, misma regla: 393 de 393 (386 sin mirarse a sí mismas); nueve listas y la de al rojo vivo bien. Ojo: la lista del Dragón ancestral rúnico sigue fallando en 4 y no entra en esa cuenta. La próxima tanda va en capturas-2026-12-26a.sql.
  Pendiente: posibles resultados de Dragón ancestral rúnico + Dragón ancestral rúnico (y con los dos jinetes de la lista).
- 2026-12-26: Jinete de Dragón angelical + Jinete de Dragón Bahamut faraón (S 31.566) = Dragón dinastía y Dragón dinastía eléctrico, 50 cada una: exacta, predicha antes. El dueño escribió primero "dragon bahamut faraon" y confirmó que era el jinete.
  394 de 394. Está en capturas-2026-12-26a.sql (tiene que dar 1), SIN PEGAR: el dueño va a mandar más capturas del angelical. Predichas para él: tormentoso, Cazadragones, Gladiador sacerdote, Jinete de jabalí con hacha.
- 2026-12-26: Jinete de Dragón angelical + Dragón tormentoso (S 19.221) = Dragón Bahamut rojo, Dragón Bahamut verde y Dragón Vulcano, 33,33 cada una: exacta, predicha antes. 395 de 395. capturas-2026-12-26a.sql ahora tiene que dar 2, SIN PEGAR.
  El angelical + Dragón Bahamut dorado repetido dio igual que lo cargado.
- 2026-12-26: Jinete de Dragón angelical + Cazadragones (S 17.766) = Dragón Bahamut verde y Dragón Vulcano, 50 cada una: exacta, predicha antes. 396 de 396. capturas-2026-12-26a.sql ahora tiene que dar 3, SIN PEGAR.
- 2026-12-26: Jinete de Dragón angelical + Gladiador sacerdote (S 17.766; el dueño escribió "gladiador monje", y es la única tropa de la web que da esa lista) = Guerrero león espadachín, T-Rex metálico y Gólem Vulcano 17,91, Gladiador en cuadriga 17,62,
  Dragón Bahamut verde y Dragón Vulcano 14,33: las seis tropas, predichas antes; los % con 0,24 de diferencia como mucho. 397 de 397. Gladiador en cuadriga pesa 0,984 y no 1 (igual en las 3 mezclas donde sale): corregido en pred.js,
  todavía NO subido al artefacto del predictor. capturas-2026-12-26a.sql ahora tiene que dar 4, SIN PEGAR.
- 2026-12-26: Jinete de Dragón angelical + Jinete de jabalí con hacha (S 17.271) = Orco de 2 cabezas, Guerrero león espadachín, T-Rex metálico y Gólem Vulcano 15,19, Gladiador en cuadriga 14,95, Dragón Bahamut verde y Dragón Vulcano 12,15.
  La predicción FALLÓ: decía 5 y faltaron Orco de 2 cabezas (12.980) y Dragón Bahamut verde (12.760). Causa: el corte entre los techos 0,775 y 0,725 estaba puesto a ojo en 16.500, sin capturas cerca. Ahora se sabe que está entre 17.271 y 17.766
  (con 0,775 el techo da 13.385: entra el orco y queda afuera Demonio malvado, 13.500); puesto en 17.500. Con eso, exacta con sus %. 398 de 398, las nueve listas y la de al rojo vivo bien. pred.js corregido, falta subirlo al artefacto del predictor.
  capturas-2026-12-26a.sql ahora tiene que dar 5; enlace pasado al dueño, SIN PEGAR.
- 2026-12-26: el dueño pegó capturas-2026-12-26a.sql, comprobado en la base: 403 mezclas y 561 tropas, las 5 iguales al archivo y nada más cambió. Se sube al artefacto del predictor pred.js (corte en 17.500 y peso de la cuadriga) y datos.json.
  La próxima tanda va en capturas-2026-12-26b.sql. Pendiente: Dragón ancestral rúnico + Dragón ancestral rúnico. Zip de herramientas rehecho con todo esto y probado en una carpeta vacía (398 de 398); se le pasó al dueño.
- 2026-12-26: Dragón ancestral + Dragón genio de fuego azul (S 267.920) = Dragón épico demonio negro, ancestral rúnico, demonio, ancestral chamán y San Jorge, 20 cada una: exacta (pred.js ya la daba antes de la captura). Nueva, en capturas-2026-12-26b.sql (tiene que dar 1), SIN PEGAR. 399 de 399.
  Repetidas e iguales a lo cargado: al rojo vivo + ancestral, al rojo vivo + nebulosa. Una captura anotada "coloso de fuego + jinete Bahamut celeste" (épicos eléctrico, negro y dorado) no cerraba y el dueño pidió ignorarla.
- 2026-12-26: Dragón ancestral + Jinete de dragón épico nebulosa (S 286.655, la suma más alta cargada) = las mismas cinco (épico demonio negro, ancestral rúnico, demonio, ancestral chamán y San Jorge), 20 cada una: exacta, predicha antes. 400 de 400. No sale Dragón forja (186.480 = 0,6505·S). capturas-2026-12-26b.sql ahora tiene que dar 2, SIN PEGAR.
- 2026-12-26: Jinete de Dragón Bahamut faraón + Mesías etéreo medieval (S 41.100) = Dragón dinastía dorado, Dragón estelar, Dragón de 3 cabezas y Dragón galaxia, 25 cada una: exacta, predicha antes. El dueño escribió "bahamut faraon"; la lista es la del jinete y no la del dragón solo.
  Tres que nunca se habían visto salir: dinastía dorado, estelar y de 3 cabezas. 401 de 401. capturas-2026-12-26b.sql ahora tiene que dar 3, SIN PEGAR. Repetidas e iguales: celeste + Coloso del bosque, celeste + Dios elemental del agua, Bahamut dorado + Mesías.
- 2026-12-26: Coloso elemental del agua + Mesías etéreo medieval (S 53.640) = Colosos elementales del bosque, del fuego y de la luz, 33,33 cada una: exacta (pred.js ya la daba, no se había escrito antes en el chat). 402 de 402. capturas-2026-12-26b.sql ahora tiene que dar 4, SIN PEGAR.
- 2026-12-26: Dragón Bahamut dorado + Dragón tormentoso (S 23.355; el dueño escribió "bahamut dorado mas dragon tormenta", y es la única de las cuatro parejas con esos nombres que da la lista) = Titán Atlas y Ángel megasanador 35,71, Dragón Bahamut faraón 28,57: exacta
  (pred.js ya la daba, no se había escrito antes en el chat). 403 de 403. capturas-2026-12-26b.sql ahora tiene que dar 5, SIN PEGAR.
- 2026-12-26: el dueño pegó capturas-2026-12-26b.sql, comprobado en la base: 408 mezclas y 561 tropas, las 5 iguales al archivo y nada más cambió. Predictor (artefacto) actualizado con las 5: 403 de 403, nueve listas bien. La próxima tanda va en capturas-2026-12-26c.sql.
  El zip que tiene el dueño es de cuando había 403 mezclas en la base (398 de 398): falta rehacerlo al cerrar la sesión. pred.js es el mismo.
- 2026-12-26: el dueño pidió el predictor como sección de la web, SOLO para quien entra con Discord y sin que aparezca para los demás. Dijo "Publicar mejoras": está en main (f62cbc0). Pantalla en web/prediccion.js; reglas y datos NO van a la web ni al repositorio:
  los entrega la función predictor() de la base (tabla predictor_privado, exige Discord en app_metadata porque la base también acepta cuentas con correo) y corren en un worker. El dueño ya pegó predictor-privado.sql (tiene que dar 548): comprobado que sin sesión la base niega la función y la tabla. El dueño lo probó con su cuenta de Discord y funciona.
  Si se corrige la regla: rehacer ese archivo privado y que lo vuelva a pegar; la web no se toca.
- 2026-12-26, seguridad: el dueño pegó seguridad-2026-12-26.sql (comprobado en vivo). Email quedó apagado en Supabase y los usuarios nuevos permitidos (comprobado; no apagar "Allow new users to sign up": deja afuera a la gente nueva de Discord). Ahora aportar y subir imágenes exigen Discord, hay tope de 100 imágenes por persona cada 24 horas (el admin no tiene) y de 2 MB por aporte, y los bloqueados no usan el predictor.
  El mismo cambio en schema.sql, storage.sql y sus pruebas está en un commit aparte (e2be784) que falta subir a main; no cambia la página. Si una prueba arma una sesión, tiene que llevar app_metadata.providers = ["discord"].
