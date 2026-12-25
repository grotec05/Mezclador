-- Corrige el Escorpión (2026-12-25). 25 mezclas viejas dicen que sale el "Escorpión" de asedio (112 de poder), que no se
-- puede mezclar ni salir: es el "Escorpión (mitológico)" (1980). Solo cambia ese nombre; los % quedan igual.
-- Suma también dos mezclas nuevas del dueño (Momia + Esqueleto y Momia + Caballero de la alianza).
-- Se publica como un aporte del admin: se puede deshacer desde la página de admin. Si ya se pegó, no cambia nada.
do $$
declare v bigint; m jsonb; r jsonb; n int;
begin
  if (select count(*) from public.tropas where nombre in ('Escorpión', 'Escorpión (mitológico)', 'Momia', 'Esqueleto',
      'Caballero de la alianza', 'Caballero infernal', 'Espadachín elfo imperial', 'Paladín alado', 'Willy Wallace')) <> 9 then
    raise exception 'Falta alguna tropa: no se cambió nada.';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('a', a.nombre, 'b', b.nombre, 'res', (
           select jsonb_agg(jsonb_build_object('t', case when t.nombre = 'Escorpión' then 'Escorpión (mitológico)' else t.nombre end,
                                               'p', e -> 'p')
                            || case when o.nombre is null then '{}'::jsonb else jsonb_build_object('o', o.nombre) end)
           from jsonb_array_elements(z.res) e
           join public.tropas t on t.id = e ->> 't'
           left join public.tropas o on o.id = e ->> 'o'))), '[]'::jsonb), count(*)
    into m, n
  from public.mezclas z
  join public.tropas a on a.id = z.a
  join public.tropas b on b.id = z.b
  where exists (select 1 from jsonb_array_elements(z.res) e join public.tropas t on t.id = e ->> 't' where t.nombre = 'Escorpión');

  if n = 0 and (select count(*) from public.mezclas z join public.tropas a on a.id = z.a join public.tropas b on b.id = z.b
                where 'Momia' in (a.nombre, b.nombre) and (a.nombre in ('Esqueleto', 'Caballero de la alianza')
                      or b.nombre in ('Esqueleto', 'Caballero de la alianza'))) = 2 then
    raise notice 'Ya estaba corregido: no cambia nada.';
    return;
  end if;

  m := m || '[
    {"a": "Momia", "b": "Esqueleto", "res": [{"t": "Caballero infernal", "p": 53}, {"t": "Espadachín elfo imperial", "p": 44}, {"t": "Paladín alado", "p": 1.5}, {"t": "Willy Wallace", "p": 1.5}]},
    {"a": "Momia", "b": "Caballero de la alianza", "res": [{"t": "Caballero infernal", "p": 53}, {"t": "Espadachín elfo imperial", "p": 44}, {"t": "Paladín alado", "p": 1.5}, {"t": "Willy Wallace", "p": 1.5}]}
  ]'::jsonb;

  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Corrección del Escorpión', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, jsonb_build_object('tropas', '[]'::jsonb, 'mezclas', m));
  update public.aportes set resumen = r where id = v;
end $$;

-- Tiene que dar: con_el_equivocado 0, con_el_correcto 27, momia 2.
select
  (select count(*) from public.mezclas z where exists (select 1 from jsonb_array_elements(z.res) e join public.tropas t on t.id = e ->> 't' where t.nombre = 'Escorpión')) as con_el_equivocado,
  (select count(*) from public.mezclas z where exists (select 1 from jsonb_array_elements(z.res) e join public.tropas t on t.id = e ->> 't' where t.nombre = 'Escorpión (mitológico)')) as con_el_correcto,
  (select count(*) from public.mezclas z join public.tropas a on a.id = z.a join public.tropas b on b.id = z.b where 'Momia' in (a.nombre, b.nombre) and (a.nombre in ('Esqueleto', 'Caballero de la alianza') or b.nombre in ('Esqueleto', 'Caballero de la alianza'))) as momia;
