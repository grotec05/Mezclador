-- Mezclas sacadas de capturas del dueño desde el 2026-12-25. Se publican como un aporte del admin (se puede deshacer desde
-- la página de admin). Volver a pegarlo no cambia nada: las mezclas iguales a las publicadas se cuentan como "iguales".
do $$
declare v bigint; r jsonb;
begin
  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Capturas del dueño', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, '{"tropas": [], "mezclas": [{"a": "Trol amable", "b": "Gólem de piedra", "res": [{"t": "Mago negro", "p": 15.15}, {"t": "Mago rojo", "p": 15.15}, {"t": "Mago blanco", "p": 15.15}, {"t": "Alto elfo", "p": 15.15}, {"t": "Rey Arthur", "p": 15.15}, {"t": "Draggy punk oscuro", "p": 12.12}, {"t": "Draggy relámpago", "p": 12.12}]}, {"a": "Parca", "b": "Supremo celestial", "res": [{"t": "Hércules", "p": 26.16}, {"t": "Aplastador demoníaco", "p": 24.56}, {"t": "Poseidón", "p": 24.1}, {"t": "Paladín vengador", "p": 22.18}, {"t": "Cobra colosal", "p": 0.13}, {"t": "Esbirro del dios Génesis de la tierra", "p": 0.13}, {"t": "Esbirro Génesis del viento", "p": 0.13}, {"t": "Esbirro Génesis de la sombra", "p": 0.13}, {"t": "Esbirro Génesis del hielo", "p": 0.13}, {"t": "Esbirro Génesis del hierro", "p": 0.13}, {"t": "Draggy Bahamut supremo", "p": 0.11}, {"t": "Draggy épico neón", "p": 0.11}, {"t": "Draggy épico calavera", "p": 0.11}, {"t": "Draggy épico shogun", "p": 0.11}, {"t": "Draggy épico taiji", "p": 0.11}, {"t": "Draggy épico dorado", "p": 0.11}, {"t": "Draggy épico negro", "p": 0.11}, {"t": "Draggy épico eléctrico", "p": 0.11}, {"t": "Draggy épico de joyas", "p": 0.11}, {"t": "Draggy épico al rojo vivo", "p": 0.11}, {"t": "Draggy extremo eléctrico", "p": 0.11}, {"t": "Draggy extremo dorado", "p": 0.11}, {"t": "Draggy extremo de fuego", "p": 0.11}, {"t": "Draggy extremo toro", "p": 0.11}, {"t": "Draggy extremo de escarcha", "p": 0.11}, {"t": "Draggy extremo del bosque", "p": 0.11}, {"t": "Draggy extremo del viento", "p": 0.11}, {"t": "Draggy extremo del alma", "p": 0.11}, {"t": "Draggy primigenio de 3 cabezas", "p": 0.11}, {"t": "Draggy extremo verde", "p": 0.11}, {"t": "Draggy abismo infernal", "p": 0.11}]}, {"a": "Coloso elemental del bosque", "b": "Dios elemental del agua", "res": [{"t": "Coloso Génesis de la tierra", "p": 50}, {"t": "Dios elemental del alma", "p": 50}]}]}'::jsonb);
  update public.aportes set resumen = r where id = v;
end $$;

-- Estaba cargada como Coloso elemental del agua + Coloso elemental del bosque; la captura muestra Dios elemental del agua (queda bien cargada arriba).
-- Solo la borra si sigue teniendo esos dos resultados.
delete from public.mezclas where clave = 'r698935f7c3+rb5947246b7' and jsonb_array_length(res) = 2
  and (select count(*) from jsonb_array_elements(res) e join public.tropas t on t.id = e->>'t'
       where t.nombre in ('Coloso Génesis de la tierra', 'Dios elemental del alma')) = 2;

-- Tiene que dar 3.
select count(*) as mezclas_cargadas from public.mezclas z join public.tropas a on a.id = z.a join public.tropas b on b.id = z.b
where (a.nombre in ('Trol amable', 'Gólem de piedra') and b.nombre in ('Trol amable', 'Gólem de piedra') and a.id <> b.id) or (a.nombre in ('Parca', 'Supremo celestial') and b.nombre in ('Parca', 'Supremo celestial') and a.id <> b.id) or (a.nombre in ('Coloso elemental del bosque', 'Dios elemental del agua') and b.nombre in ('Coloso elemental del bosque', 'Dios elemental del agua') and a.id <> b.id);
