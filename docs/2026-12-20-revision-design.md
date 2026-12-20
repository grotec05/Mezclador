# Revisión: el admin aprueba los aportes antes de publicarlos (diseño corto)

Aprobado por el dueño el 2026-12-20 ("eso exactamente busco").

## Para qué
Hoy una mezcla nueva, una tropa nueva, una imagen o un poder que sube cualquiera se publican al instante. Solo las mezclas con % distintos esperan al admin.
El dueño quiere decidir antes de que algo se vea en la wiki. Esto va antes de "Pegar captura", que va a hacer mucho más fácil subir.

## Qué cambia
- **Lo que sube otra persona queda pendiente entero:** mezclas nuevas, mezclas con otros %, tropas nuevas, imágenes y poder. No toca la wiki hasta que el admin lo apruebe.
  Las imágenes se suben igual al almacenamiento, porque el admin las tiene que ver; las de un aporte rechazado quedan sueltas, sin usar.
- **Lo que sube el admin se publica directo.** Si una mezcla suya tiene otros %, reemplaza a la que había.
- **Admin, sección "Para revisar":** un paquete por aporte, con quién lo subió y cuándo, más un botón Bloquear. Adentro:
  - cada mezcla con una casilla: "nueva", o "cambia %" con lo de ahora al lado de lo propuesto, mostrando las cartas con imagen y nombre;
  - cada cambio de tropa con una casilla: tropa nueva (con su imagen y poder), imagen nueva para una tropa gris o sin imagen, poder nuevo;
  - lo que ya está igual en la wiki no se muestra, solo se cuenta.
  - Todo arranca marcado. Botones: **Aprobar lo marcado** y **Rechazar todo**. Aprobar publica lo marcado y descarta el resto; el aporte queda cerrado.
  - Si se aprueba una mezcla que usa una tropa nueva, esa tropa se crea aunque su casilla no esté marcada (sin imagen ni poder).
- **Lo aprobado sigue las reglas de hoy:** se une por nombre, y una imagen solo reemplaza a una que falta o es gris. El poder solo se llena si falta.
  Una mezcla aprobada con otros % reemplaza a la anterior.
- **Deshacer** sigue funcionando para los aportes publicados y aprobados. Ahora también devuelve los % anteriores de una mezcla reemplazada.
- **Al que sube:** antes de confirmar ve "El admin lo revisa antes de publicarlo"; después, "Tu aporte quedó pendiente de revisión".
- **Menú:** "Admin (N)", donde N es la cantidad de aportes para revisar.
- La lista de "Mezclas con % distintos" de antes se sigue mostrando solo si quedó alguna sin revisar.
- **Últimos aportes:** muestra el estado de cada uno (publicado, pendiente, aprobado, rechazado).

## Formas consideradas
- **A, elegida:** guardar el aporte entero tal como llegó, y que el admin elija qué partes publicar. Al aprobar se aplica con las reglas de hoy.
  Es poco código nuevo, porque reusa la misma función que publica hoy, y nada pendiente toca las tablas públicas.
- **B, descartada:** publicar todo, pero oculto hasta que se apruebe (una marca "visible" en cada fila).
  Toca todas las lecturas públicas y es fácil que algo oculto se filtre.

## No es parte de esto
Aviso por Discord o email al admin, editar los % antes de aprobar y borrar del almacenamiento las imágenes rechazadas.
