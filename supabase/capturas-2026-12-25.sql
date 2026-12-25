-- Mezclas sacadas de capturas del dueño desde el 2026-12-25. Se publican como un aporte del admin (se puede deshacer desde
-- la página de admin). Volver a pegarlo no cambia nada: las mezclas iguales a las publicadas se cuentan como "iguales".
do $$
declare v bigint; r jsonb;
begin
  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Capturas del dueño', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, '{"tropas": [], "mezclas": [{"a": "Jinete de dragón III", "b": "T-Rex", "res": [{"t": "Sacerdote elfo", "p": 25.72}, {"t": "Elfo imperial con hacha", "p": 25.11}, {"t": "Jinete de jabalí con hacha", "p": 23.16}, {"t": "Orco sacerdote", "p": 23.01}, {"t": "Caballero T-Rex", "p": 1.5}, {"t": "T-Rex de fuego", "p": 1.5}]}]}'::jsonb);
  update public.aportes set resumen = r where id = v;
end $$;

-- Tiene que dar 1.
select count(*) as jinete_iii_con_t_rex from public.mezclas z join public.tropas a on a.id = z.a join public.tropas b on b.id = z.b
where 'Jinete de dragón III' in (a.nombre, b.nombre) and 'T-Rex' in (a.nombre, b.nombre) and jsonb_array_length(z.res) = 6;
