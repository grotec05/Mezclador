-- Mezclas sacadas de capturas del dueño desde el 2026-12-25. Se publican como un aporte del admin (se puede deshacer desde
-- la página de admin). Volver a pegarlo no cambia nada: las mezclas iguales a las publicadas se cuentan como "iguales".
do $$
declare v bigint; r jsonb;
begin
  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Capturas del dueño', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, '{"tropas": [], "mezclas": [{"a": "Mago blanco", "b": "Gólem de piedra", "res": [{"t": "Mago negro", "p": 50}, {"t": "Mago rojo", "p": 50}]}, {"a": "Supremo celestial", "b": "Jinete de dragón III", "res": [{"t": "Hércules", "p": 26.54}, {"t": "Poseidón", "p": 24.44}, {"t": "Coloso de Rodas", "p": 23.51}, {"t": "Paladín vengador", "p": 22.5}, {"t": "Araña tigre", "p": 0.12}, {"t": "Cobra colosal", "p": 0.12}, {"t": "Esbirro del dios Génesis de la tierra", "p": 0.12}, {"t": "Esbirro Génesis de la sombra", "p": 0.12}, {"t": "Esbirro Génesis del hielo", "p": 0.12}, {"t": "Esbirro Génesis del hierro", "p": 0.12}, {"t": "Esbirro Génesis del viento", "p": 0.12}, {"t": "Draggy Bahamut supremo", "p": 0.09}, {"t": "Draggy épico al rojo vivo", "p": 0.09}, {"t": "Draggy épico calavera", "p": 0.09}, {"t": "Draggy épico de joyas", "p": 0.09}, {"t": "Draggy épico dorado", "p": 0.09}, {"t": "Draggy épico eléctrico", "p": 0.09}, {"t": "Draggy épico Enel", "p": 0.09}, {"t": "Draggy épico negro", "p": 0.09}, {"t": "Draggy épico neón", "p": 0.09}, {"t": "Draggy épico shogun", "p": 0.09}, {"t": "Draggy épico taiji", "p": 0.09}, {"t": "Draggy extremo de escarcha", "p": 0.09}, {"t": "Draggy extremo de fuego", "p": 0.09}, {"t": "Draggy extremo del alma", "p": 0.09}, {"t": "Draggy extremo del bosque", "p": 0.09}, {"t": "Draggy extremo del viento", "p": 0.09}, {"t": "Draggy extremo dorado", "p": 0.09}, {"t": "Draggy extremo eléctrico", "p": 0.09}, {"t": "Draggy extremo toro", "p": 0.09}, {"t": "Draggy extremo verde", "p": 0.09}, {"t": "Draggy genio de fuego azul", "p": 0.09}, {"t": "Draggy genio rojo", "p": 0.09}, {"t": "Draggy primigenio de 3 cabezas", "p": 0.09}]}]}'::jsonb);
  update public.aportes set resumen = r where id = v;
end $$;

-- Tiene que dar 2.
select count(*) as mezclas_cargadas from public.mezclas z join public.tropas a on a.id = z.a join public.tropas b on b.id = z.b
where (a.nombre in ('Mago blanco', 'Gólem de piedra') and b.nombre in ('Mago blanco', 'Gólem de piedra') and a.id <> b.id) or (a.nombre in ('Supremo celestial', 'Jinete de dragón III') and b.nombre in ('Supremo celestial', 'Jinete de dragón III') and a.id <> b.id);
