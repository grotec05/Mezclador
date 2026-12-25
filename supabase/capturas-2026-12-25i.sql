-- Mezclas sacadas de capturas del dueño desde el 2026-12-25. Se publican como un aporte del admin (se puede deshacer desde
-- la página de admin). Volver a pegarlo no cambia nada: las mezclas iguales a las publicadas se cuentan como "iguales".
do $$
declare v bigint; r jsonb;
begin
  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Capturas del dueño', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, '{"tropas": [], "mezclas": [{"a": "Draggy genio de fuego azul", "b": "Orco lancero", "res": [{"t": "Sacerdote elfo", "p": 17.43}, {"t": "Elfo imperial con hacha", "p": 17.02}, {"t": "Cíclope", "p": 16.36}, {"t": "Jinete de jabalí con hacha", "p": 15.7}, {"t": "Orco sacerdote", "p": 15.6}, {"t": "Gladiador sacerdote", "p": 14.88}, {"t": "Mago límite", "p": 0.5}, {"t": "Jinete turco", "p": 0.5}, {"t": "Kong nevado", "p": 0.5}, {"t": "Cría de la reina bestia", "p": 0.5}, {"t": "Balrog", "p": 0.5}, {"t": "Zombi aterrador", "p": 0.5}]}, {"a": "Draggy genio de fuego azul", "b": "Jinete de dragón III", "res": [{"t": "T-Rex de fuego", "p": 27.78}, {"t": "Topo monstruo", "p": 27.78}, {"t": "Draggy épico nebulosa", "p": 22.22}, {"t": "Draggy épico del trueno", "p": 22.22}]}, {"a": "Caballero infernal", "b": "Esqueleto", "res": [{"t": "Esbirro del asesino", "p": 18.52}, {"t": "Espadachín espartano", "p": 18.52}, {"t": "Mago solar", "p": 18.52}, {"t": "Draggy Bahamut", "p": 14.81}, {"t": "Draggy Bahamut rojo", "p": 14.81}, {"t": "Draggy Bahamut eléctrico", "p": 14.81}]}, {"a": "Caballero arquero pesado", "b": "Arquero chino", "res": [{"t": "Caballero arquero poderoso", "p": 50}, {"t": "Escarabajo", "p": 50}]}, {"a": "Arquero poderoso", "b": "Caballero arquero pesado", "res": [{"t": "Arquero real", "p": 98}, {"t": "Caballero arquero poderoso", "p": 0.67}, {"t": "Arquero real elfo", "p": 0.4}, {"t": "Arquero infernal", "p": 0.37}, {"t": "Hermes", "p": 0.3}, {"t": "Arquero elfo", "p": 0.26}]}]}'::jsonb);
  update public.aportes set resumen = r where id = v;
end $$;

-- Tiene que dar 5.
select count(*) as mezclas_cargadas from public.mezclas z join public.tropas a on a.id = z.a join public.tropas b on b.id = z.b
where (a.nombre in ('Draggy genio de fuego azul', 'Orco lancero') and b.nombre in ('Draggy genio de fuego azul', 'Orco lancero') and a.id <> b.id) or (a.nombre in ('Draggy genio de fuego azul', 'Jinete de dragón III') and b.nombre in ('Draggy genio de fuego azul', 'Jinete de dragón III') and a.id <> b.id) or (a.nombre in ('Caballero infernal', 'Esqueleto') and b.nombre in ('Caballero infernal', 'Esqueleto') and a.id <> b.id) or (a.nombre in ('Caballero arquero pesado', 'Arquero chino') and b.nombre in ('Caballero arquero pesado', 'Arquero chino') and a.id <> b.id) or (a.nombre in ('Arquero poderoso', 'Caballero arquero pesado') and b.nombre in ('Arquero poderoso', 'Caballero arquero pesado') and a.id <> b.id);
