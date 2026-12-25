-- Fotos en color de 14 tropas que estaban en gris. Los colores salen de capturas del dueño.
-- Pegar recién cuando la web ya tenga publicadas las imágenes. Volver a pegarlo no cambia nada.
update public.tropas t set img = v.img, gris = false
from (values
  ('Yeti invocado', 'img/e2a1c9b44e7.png', 'img/x2a1c9b44e7.png'),
  ('Draggy Bahamut supremo', 'img/e0813ab38d9.png', 'img/x0813ab38d9.png'),
  ('Dragón épico láser', 'img/e79e0183877.png', 'img/x79e0183877.png'),
  ('Dragón salvaje de roca', 'img/e7f90d5bd88.png', 'img/x7f90d5bd88.png'),
  ('Dragón salvaje de choque', 'img/eb63a452d52.png', 'img/xb63a452d52.png'),
  ('Dragón salvaje abrasador', 'img/e1e2dd1a90a.png', 'img/x1e2dd1a90a.png'),
  ('Dragón salvaje', 'img/e32c23967c7.png', 'img/x32c23967c7.png'),
  ('Dragón épico demonio negro', 'img/eb347b33b7d.png', 'img/xb347b33b7d.png'),
  ('Dragón ancestral rúnico', 'img/e2f97c14306.png', 'img/x2f97c14306.png'),
  ('Dragón demonio', 'img/e5aa906c25d.png', 'img/x5aa906c25d.png'),
  ('Dragón ancestral chamán', 'img/e4ccb4bb777.png', 'img/x4ccb4bb777.png'),
  ('Dragón San Jorge', 'img/e2dfe8309b1.png', 'img/x2dfe8309b1.png'),
  ('Jinete de dragón Bahamut celeste', 'img/e7170e54183.png', 'img/x7170e54183.png'),
  ('Jinete de dragón estelar', 'img/ef06092e2c7.png', 'img/xf06092e2c7.png')
) v(nombre, antes, img) where t.nombre_norm = public.norm(v.nombre) and t.img = v.antes;

-- Tiene que dar 14.
select count(*) as fotos_en_color from public.tropas where img in ('img/x2a1c9b44e7.png', 'img/x0813ab38d9.png', 'img/x79e0183877.png', 'img/x7f90d5bd88.png', 'img/xb63a452d52.png', 'img/x1e2dd1a90a.png', 'img/x32c23967c7.png', 'img/xb347b33b7d.png', 'img/x2f97c14306.png', 'img/x5aa906c25d.png', 'img/x4ccb4bb777.png', 'img/x2dfe8309b1.png', 'img/x7170e54183.png', 'img/xf06092e2c7.png') and not gris;
