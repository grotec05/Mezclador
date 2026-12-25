-- Mezclas sacadas de capturas del dueño desde el 2026-12-25. Se publican como un aporte del admin (se puede deshacer desde
-- la página de admin). Volver a pegarlo no cambia nada: las mezclas iguales a las publicadas se cuentan como "iguales".
do $$
declare v bigint; r jsonb;
begin
  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Capturas del dueño', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, '{"tropas": [], "mezclas": [{"a": "Jinete de dragón III", "b": "T-Rex", "res": [{"t": "Sacerdote elfo", "p": 25.72}, {"t": "Elfo imperial con hacha", "p": 25.11}, {"t": "Jinete de jabalí con hacha", "p": 23.16}, {"t": "Orco sacerdote", "p": 23.01}, {"t": "Caballero T-Rex", "p": 1.5}, {"t": "T-Rex de fuego", "p": 1.5}]}, {"a": "Draggy genio de fuego azul", "b": "T-Rex", "res": [{"t": "Sacerdote elfo", "p": 13.13}, {"t": "Elfo imperial con hacha", "p": 12.82}, {"t": "Cíclope", "p": 12.32}, {"t": "Caballero reptil", "p": 12.21}, {"t": "Jinete de jabalí con hacha", "p": 11.82}, {"t": "Orco con doble hacha", "p": 11.75}, {"t": "Orco sacerdote", "p": 11.75}, {"t": "Gladiador sacerdote", "p": 11.21}, {"t": "Araña espinosa", "p": 0.75}, {"t": "Cazadragones", "p": 0.75}, {"t": "Caballero T-Rex", "p": 0.75}, {"t": "T-Rex de fuego", "p": 0.75}]}]}'::jsonb);
  update public.aportes set resumen = r where id = v;
end $$;

-- Tiene que dar 2 (T-Rex con Jinete de dragón III y con Draggy genio de fuego azul).
select count(*) as mezclas_con_t_rex from public.mezclas z join public.tropas a on a.id = z.a join public.tropas b on b.id = z.b
where 'T-Rex' in (a.nombre, b.nombre)
  and (a.nombre in ('Jinete de dragón III', 'Draggy genio de fuego azul') or b.nombre in ('Jinete de dragón III', 'Draggy genio de fuego azul'));
