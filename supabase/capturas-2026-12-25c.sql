-- Mezclas sacadas de capturas del dueño desde el 2026-12-25. Se publican como un aporte del admin (se puede deshacer desde
-- la página de admin). Volver a pegarlo no cambia nada: las mezclas iguales a las publicadas se cuentan como "iguales".
do $$
declare v bigint; r jsonb;
begin
  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Capturas del dueño', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, '{"tropas": [], "mezclas": [{"a": "Jinete de dragón II", "b": "Neptuno", "res": [{"t": "Bárbaro", "p": 50}, {"t": "Campeón espartano", "p": 50}]}, {"a": "Jinete de dragón III", "b": "Parca", "res": [{"t": "Cobra colosal", "p": 4.39}, {"t": "Esbirro del dios Génesis de la tierra", "p": 4.39}, {"t": "Esbirro Génesis de la sombra", "p": 4.39}, {"t": "Esbirro Génesis del hielo", "p": 4.39}, {"t": "Esbirro Génesis del hierro", "p": 4.39}, {"t": "Esbirro Génesis del viento", "p": 4.39}, {"t": "Draggy abismo infernal", "p": 3.51}, {"t": "Draggy Bahamut supremo", "p": 3.51}, {"t": "Draggy épico al rojo vivo", "p": 3.51}, {"t": "Draggy épico calavera", "p": 3.51}, {"t": "Draggy épico de joyas", "p": 3.51}, {"t": "Draggy épico dorado", "p": 3.51}, {"t": "Draggy épico eléctrico", "p": 3.51}, {"t": "Draggy épico negro", "p": 3.51}, {"t": "Draggy épico neón", "p": 3.51}, {"t": "Draggy épico shogun", "p": 3.51}, {"t": "Draggy épico taiji", "p": 3.51}, {"t": "Draggy extremo de escarcha", "p": 3.51}, {"t": "Draggy extremo de fuego", "p": 3.51}, {"t": "Draggy extremo del alma", "p": 3.51}, {"t": "Draggy extremo del bosque", "p": 3.51}, {"t": "Draggy extremo del viento", "p": 3.51}, {"t": "Draggy extremo dorado", "p": 3.51}, {"t": "Draggy extremo eléctrico", "p": 3.51}, {"t": "Draggy extremo toro", "p": 3.51}, {"t": "Draggy extremo verde", "p": 3.51}, {"t": "Draggy primigenio de 3 cabezas", "p": 3.51}]}, {"a": "Necroguerrero alado", "b": "Espadachín de Hermes", "res": [{"t": "Campeón espartano", "p": 33.33}, {"t": "Gólem invocado", "p": 33.33}, {"t": "Yeti invocado", "p": 33.33}]}]}'::jsonb);
  update public.aportes set resumen = r where id = v;
end $$;

-- Tiene que dar 3.
select count(*) as mezclas_cargadas from public.mezclas z join public.tropas a on a.id = z.a join public.tropas b on b.id = z.b
where (a.nombre in ('Jinete de dragón II', 'Neptuno') and b.nombre in ('Jinete de dragón II', 'Neptuno') and a.id <> b.id) or (a.nombre in ('Jinete de dragón III', 'Parca') and b.nombre in ('Jinete de dragón III', 'Parca') and a.id <> b.id) or (a.nombre in ('Necroguerrero alado', 'Espadachín de Hermes') and b.nombre in ('Necroguerrero alado', 'Espadachín de Hermes') and a.id <> b.id);
