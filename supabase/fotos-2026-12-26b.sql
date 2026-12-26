-- Fotos en color de dos tropas que estaban en gris (los colores salen de una captura del dueño).
-- Pegar recién cuando la web ya tenga publicadas las imágenes. Volver a pegarlo no cambia nada.
update public.tropas t set img = v.img, gris = false
from (values
  ('Jinete de Bahamut negro', 'img/ebb7b4e1dbe.png', 'img/xbb7b4e1dbe.png'),
  ('Jinete de Bahamut rojo', 'img/eab9ca51849.png', 'img/xab9ca51849.png')
) v(nombre, antes, img) where t.nombre_norm = public.norm(v.nombre) and t.img = v.antes;

-- Tiene que dar 2.
select count(*) as fotos_en_color from public.tropas where img in ('img/xbb7b4e1dbe.png', 'img/xab9ca51849.png') and not gris;
