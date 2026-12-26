-- Fotos en color de 16 tropas que estaban en gris (los colores salen de capturas del dueño) y el poder que muestra el juego en tres de ellas.
-- Pegar recién cuando la web ya tenga publicadas las imágenes. Volver a pegarlo no cambia nada.
update public.tropas t set img = v.img, gris = false, poder = coalesce(v.poder, t.poder)
from (values
  ('Dragón forja', 'img/eb05339a648.png', 'img/xb05339a648.png', 186480),
  ('Jinete de dragón épico demonio negro', 'img/e75e17c3b55.png', 'img/x75e17c3b55.png', 172680),
  ('Jinete de dragón ancestral rúnico', 'img/ee1640f16f8.png', 'img/xe1640f16f8.png', 169080),
  ('Dragón ancestral', 'img/e9c7f68bba0.png', 'img/x9c7f68bba0.png', null::integer),
  ('Jinete de dragón épico nebulosa', 'img/ed80f41ec4a.png', 'img/xd80f41ec4a.png', null::integer),
  ('Jinete de dragón épico al rojo vivo', 'img/ec4d768601f.png', 'img/xc4d768601f.png', null::integer),
  ('Jinete de dragón extremo del bosque', 'img/e169ab80adc.png', 'img/x169ab80adc.png', null::integer),
  ('Jinete de Dragón angelical', 'img/e0e52be0794.png', 'img/x0e52be0794.png', null::integer),
  ('Yeti', 'img/e7ceb7ce77a.png', 'img/x7ceb7ce77a.png', null::integer),
  ('Jinete de Dragón Bahamut faraón', 'img/e56bb67e26b.png', 'img/x56bb67e26b.png', null::integer),
  ('Jinete de dragón extremo de fuego', 'img/e7fc886d38b.png', 'img/x7fc886d38b.png', null::integer),
  ('Dragón de Pascua', 'img/ecd26a21bbc.png', 'img/xcd26a21bbc.png', null::integer),
  ('Dragón épico shogun oscuro', 'img/eac3190d881.png', 'img/xac3190d881.png', null::integer),
  ('Dragón salvaje engendro', 'img/ecffca89c76.png', 'img/xcffca89c76.png', null::integer),
  ('Dragón salvaje espacial', 'img/e7204442d8f.png', 'img/x7204442d8f.png', null::integer),
  ('Dragón salvaje de diamantes', 'img/e497a0097c1.png', 'img/x497a0097c1.png', null::integer)
) v(nombre, antes, img, poder) where t.nombre_norm = public.norm(v.nombre) and t.img = v.antes;

-- Tiene que dar 16 y 3.
select count(*) as fotos_en_color, count(*) filter (where (nombre, poder) in (('Dragón forja', 186480), ('Jinete de dragón épico demonio negro', 172680), ('Jinete de dragón ancestral rúnico', 169080))) as poderes
from public.tropas where img in ('img/xb05339a648.png', 'img/x75e17c3b55.png', 'img/xe1640f16f8.png', 'img/x9c7f68bba0.png', 'img/xd80f41ec4a.png', 'img/xc4d768601f.png', 'img/x169ab80adc.png', 'img/x0e52be0794.png', 'img/x7ceb7ce77a.png', 'img/xcd26a21bbc.png', 'img/xac3190d881.png', 'img/xcffca89c76.png', 'img/x7204442d8f.png', 'img/x497a0097c1.png', 'img/x7fc886d38b.png', 'img/x56bb67e26b.png') and not gris;
