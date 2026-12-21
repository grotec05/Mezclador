-- Mezclas sacadas de capturas del dueño (2026-12-21). Se publican como un aporte del admin (se puede deshacer desde
-- la página de admin). Volver a pegarlo no cambia nada: las mezclas iguales a las publicadas se cuentan como "iguales".
do $$
declare v bigint; r jsonb;
begin
  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Capturas del dueño', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, '{"tropas": [], "mezclas": [{"a": "Parca", "b": "Tigre élfico", "res": [{"t": "Jinete de dragón II", "p": 55.56}, {"t": "Draggy galaxia", "p": 44.44}]}, {"a": "Parca", "b": "Espadachín guardián", "res": [{"t": "Campeón espartano", "p": 50}, {"t": "Jinete de dragón II", "p": 50}]}, {"a": "Parca", "b": "Momia", "res": [{"t": "Bárbaro", "p": 33.33}, {"t": "Campeón espartano", "p": 33.33}, {"t": "Jinete de dragón II", "p": 33.33}]}, {"a": "Parca", "b": "Thor", "res": [{"t": "Bárbaro", "p": 33.33}, {"t": "Campeón espartano", "p": 33.33}, {"t": "Jinete de dragón II", "p": 33.33}]}, {"a": "Jinete de dragón I", "b": "Tigre élfico", "res": [{"t": "Parca", "p": 20}, {"t": "Draggy sacromuerte de 2 cabezas", "p": 16}, {"t": "Draggy dinastía eléctrico", "p": 16}, {"t": "Draggy escarcha y fuego", "p": 16}, {"t": "Draggy solar", "p": 16}, {"t": "Draggy dinastía", "p": 16}]}, {"a": "Jinete de dragón I", "b": "Espadachín de Hermes", "res": [{"t": "Parca", "p": 20}, {"t": "Draggy sacromuerte de 2 cabezas", "p": 16}, {"t": "Draggy dinastía eléctrico", "p": 16}, {"t": "Draggy escarcha y fuego", "p": 16}, {"t": "Draggy solar", "p": 16}, {"t": "Draggy dinastía", "p": 16}]}, {"a": "Parca", "b": "Guerrero infernal", "res": [{"t": "Campeón espartano", "p": 50}, {"t": "Jinete de dragón II", "p": 50}]}]}'::jsonb);
  update public.aportes set resumen = r where id = v;
  raise notice 'Listo: %', r;
end $$;
