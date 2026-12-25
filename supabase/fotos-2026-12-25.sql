-- Fotos en color de Yeti invocado y Draggy Bahamut supremo, que estaban en gris. Los colores salen de capturas del dueño.
-- Pegar recién cuando la web ya tenga publicadas las dos imágenes. Volver a pegarlo no cambia nada.
update public.tropas t set img = v.img, gris = false
from (values
  ('Yeti invocado', 'img/e2a1c9b44e7.png', 'img/x2a1c9b44e7.png'),
  ('Draggy Bahamut supremo', 'img/e0813ab38d9.png', 'img/x0813ab38d9.png')
) v(nombre, antes, img) where t.nombre_norm = public.norm(v.nombre) and t.img = v.antes;

-- Tiene que dar 2.
select count(*) as fotos_en_color from public.tropas where img in ('img/x2a1c9b44e7.png', 'img/x0813ab38d9.png') and not gris;
