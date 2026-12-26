-- Mezclas sacadas de capturas del dueño desde el 2026-12-25. Se publican como un aporte del admin (se puede deshacer desde
-- la página de admin). Volver a pegarlo no cambia nada: las mezclas iguales a las publicadas se cuentan como "iguales".
do $$
declare v bigint; r jsonb;
begin
  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Capturas del dueño', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, '{"tropas": [], "mezclas": [{"a": "Jinete de Dragón angelical", "b": "Jinete de Dragón Bahamut faraón", "res": [{"t": "Dragón dinastía", "p": 50}, {"t": "Dragón dinastía eléctrico", "p": 50}]}, {"a": "Jinete de Dragón angelical", "b": "Dragón tormentoso", "res": [{"t": "Dragón Bahamut rojo", "p": 33.33}, {"t": "Dragón Bahamut verde", "p": 33.33}, {"t": "Dragón Vulcano", "p": 33.33}]}, {"a": "Jinete de Dragón angelical", "b": "Cazadragones", "res": [{"t": "Dragón Bahamut verde", "p": 50}, {"t": "Dragón Vulcano", "p": 50}]}, {"a": "Jinete de Dragón angelical", "b": "Gladiador sacerdote", "res": [{"t": "Guerrero león espadachín", "p": 17.91}, {"t": "T-Rex metálico", "p": 17.91}, {"t": "Gólem Vulcano", "p": 17.91}, {"t": "Gladiador en cuadriga", "p": 17.62}, {"t": "Dragón Bahamut verde", "p": 14.33}, {"t": "Dragón Vulcano", "p": 14.33}]}, {"a": "Jinete de Dragón angelical", "b": "Jinete de jabalí con hacha", "res": [{"t": "Orco de 2 cabezas", "p": 15.19}, {"t": "Guerrero león espadachín", "p": 15.19}, {"t": "T-Rex metálico", "p": 15.19}, {"t": "Gólem Vulcano", "p": 15.19}, {"t": "Gladiador en cuadriga", "p": 14.95}, {"t": "Dragón Bahamut verde", "p": 12.15}, {"t": "Dragón Vulcano", "p": 12.15}]}]}'::jsonb);
  update public.aportes set resumen = r where id = v;
end $$;

-- Tiene que dar 5.
select count(*) as mezclas_cargadas from public.mezclas z join public.tropas a on a.id = z.a join public.tropas b on b.id = z.b
where (a.nombre in ('Jinete de Dragón angelical', 'Jinete de Dragón Bahamut faraón') and b.nombre in ('Jinete de Dragón angelical', 'Jinete de Dragón Bahamut faraón') and a.id <> b.id) or (a.nombre in ('Jinete de Dragón angelical', 'Dragón tormentoso') and b.nombre in ('Jinete de Dragón angelical', 'Dragón tormentoso') and a.id <> b.id) or (a.nombre in ('Jinete de Dragón angelical', 'Cazadragones') and b.nombre in ('Jinete de Dragón angelical', 'Cazadragones') and a.id <> b.id) or (a.nombre in ('Jinete de Dragón angelical', 'Gladiador sacerdote') and b.nombre in ('Jinete de Dragón angelical', 'Gladiador sacerdote') and a.id <> b.id) or (a.nombre in ('Jinete de Dragón angelical', 'Jinete de jabalí con hacha') and b.nombre in ('Jinete de Dragón angelical', 'Jinete de jabalí con hacha') and a.id <> b.id);
