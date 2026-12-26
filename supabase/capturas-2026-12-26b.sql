-- Mezclas sacadas de capturas del dueño desde el 2026-12-25. Se publican como un aporte del admin (se puede deshacer desde
-- la página de admin). Volver a pegarlo no cambia nada: las mezclas iguales a las publicadas se cuentan como "iguales".
do $$
declare v bigint; r jsonb;
begin
  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Capturas del dueño', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, '{"tropas": [], "mezclas": [{"a": "Dragón ancestral", "b": "Dragón genio de fuego azul", "res": [{"t": "Dragón épico demonio negro", "p": 20}, {"t": "Dragón ancestral rúnico", "p": 20}, {"t": "Dragón demonio", "p": 20}, {"t": "Dragón ancestral chamán", "p": 20}, {"t": "Dragón San Jorge", "p": 20}]}, {"a": "Dragón ancestral", "b": "Jinete de dragón épico nebulosa", "res": [{"t": "Dragón épico demonio negro", "p": 20}, {"t": "Dragón ancestral rúnico", "p": 20}, {"t": "Dragón demonio", "p": 20}, {"t": "Dragón ancestral chamán", "p": 20}, {"t": "Dragón San Jorge", "p": 20}]}]}'::jsonb);
  update public.aportes set resumen = r where id = v;
end $$;

-- Tiene que dar 2.
select count(*) as mezclas_cargadas from public.mezclas z join public.tropas a on a.id = z.a join public.tropas b on b.id = z.b
where (a.nombre in ('Dragón ancestral', 'Dragón genio de fuego azul') and b.nombre in ('Dragón ancestral', 'Dragón genio de fuego azul') and a.id <> b.id) or (a.nombre in ('Dragón ancestral', 'Jinete de dragón épico nebulosa') and b.nombre in ('Dragón ancestral', 'Jinete de dragón épico nebulosa') and a.id <> b.id);
