-- Mezclas sacadas de capturas del dueño desde el 2026-12-25. Se publican como un aporte del admin (se puede deshacer desde
-- la página de admin). Volver a pegarlo no cambia nada: las mezclas iguales a las publicadas se cuentan como "iguales".
do $$
declare v bigint; r jsonb;
begin
  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Capturas del dueño', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, '{"tropas": [], "mezclas": [{"a": "Dragón ancestral", "b": "Dragón genio de fuego azul", "res": [{"t": "Dragón épico demonio negro", "p": 20}, {"t": "Dragón ancestral rúnico", "p": 20}, {"t": "Dragón demonio", "p": 20}, {"t": "Dragón ancestral chamán", "p": 20}, {"t": "Dragón San Jorge", "p": 20}]}, {"a": "Dragón ancestral", "b": "Jinete de dragón épico nebulosa", "res": [{"t": "Dragón épico demonio negro", "p": 20}, {"t": "Dragón ancestral rúnico", "p": 20}, {"t": "Dragón demonio", "p": 20}, {"t": "Dragón ancestral chamán", "p": 20}, {"t": "Dragón San Jorge", "p": 20}]}, {"a": "Jinete de Dragón Bahamut faraón", "b": "Mesías etéreo medieval", "res": [{"t": "Dragón dinastía dorado", "p": 25}, {"t": "Dragón estelar", "p": 25}, {"t": "Dragón de 3 cabezas", "p": 25}, {"t": "Dragón galaxia", "p": 25}]}, {"a": "Coloso elemental del agua", "b": "Mesías etéreo medieval", "res": [{"t": "Coloso elemental del bosque", "p": 33.33}, {"t": "Coloso elemental del fuego", "p": 33.33}, {"t": "Coloso elemental de la luz", "p": 33.33}]}, {"a": "Dragón Bahamut dorado", "b": "Dragón tormentoso", "res": [{"t": "Titán Atlas", "p": 35.71}, {"t": "Ángel megasanador", "p": 35.71}, {"t": "Dragón Bahamut faraón", "p": 28.57}]}]}'::jsonb);
  update public.aportes set resumen = r where id = v;
end $$;

-- Tiene que dar 5.
select count(*) as mezclas_cargadas from public.mezclas z join public.tropas a on a.id = z.a join public.tropas b on b.id = z.b
where (a.nombre in ('Dragón ancestral', 'Dragón genio de fuego azul') and b.nombre in ('Dragón ancestral', 'Dragón genio de fuego azul') and a.id <> b.id) or (a.nombre in ('Dragón ancestral', 'Jinete de dragón épico nebulosa') and b.nombre in ('Dragón ancestral', 'Jinete de dragón épico nebulosa') and a.id <> b.id) or (a.nombre in ('Jinete de Dragón Bahamut faraón', 'Mesías etéreo medieval') and b.nombre in ('Jinete de Dragón Bahamut faraón', 'Mesías etéreo medieval') and a.id <> b.id) or (a.nombre in ('Coloso elemental del agua', 'Mesías etéreo medieval') and b.nombre in ('Coloso elemental del agua', 'Mesías etéreo medieval') and a.id <> b.id) or (a.nombre in ('Dragón Bahamut dorado', 'Dragón tormentoso') and b.nombre in ('Dragón Bahamut dorado', 'Dragón tormentoso') and a.id <> b.id);
