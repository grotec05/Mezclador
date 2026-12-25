-- Mezclas sacadas de capturas del dueño desde el 2026-12-25. Se publican como un aporte del admin (se puede deshacer desde
-- la página de admin). Volver a pegarlo no cambia nada: las mezclas iguales a las publicadas se cuentan como "iguales".
do $$
declare v bigint; r jsonb;
begin
  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Capturas del dueño', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, '{"tropas": [], "mezclas": [{"a": "Jinete de dragón II", "b": "Neptuno", "res": [{"t": "Bárbaro", "p": 50}, {"t": "Campeón espartano", "p": 50}]}]}'::jsonb);
  update public.aportes set resumen = r where id = v;
end $$;

-- Tiene que dar 1.
select count(*) as mezclas_cargadas from public.mezclas z join public.tropas a on a.id = z.a join public.tropas b on b.id = z.b
where (a.nombre in ('Jinete de dragón II', 'Neptuno') and b.nombre in ('Jinete de dragón II', 'Neptuno') and a.id <> b.id);
