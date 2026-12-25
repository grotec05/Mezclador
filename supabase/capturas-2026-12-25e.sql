-- Mezclas sacadas de capturas del dueño desde el 2026-12-25. Se publican como un aporte del admin (se puede deshacer desde
-- la página de admin). Volver a pegarlo no cambia nada: las mezclas iguales a las publicadas se cuentan como "iguales".
do $$
declare v bigint; r jsonb;
begin
  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Capturas del dueño', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, '{"tropas": [], "mezclas": [{"a": "Ent", "b": "Mecha celestial", "res": [{"t": "Bárbaro", "p": 16.67}, {"t": "Víbora gigante", "p": 16.67}, {"t": "Esbirro del dios del mal oscuro", "p": 16.67}, {"t": "Campeón espartano", "p": 16.67}, {"t": "Jinete de dragón II", "p": 16.67}, {"t": "Parca", "p": 16.67}]}, {"a": "Ent", "b": "Ent", "res": [{"t": "Minotauro", "p": 35.58}, {"t": "Centauro", "p": 32.77}, {"t": "Supremo celestial", "p": 28.65}, {"t": "Víbora gigante", "p": 1.5}, {"t": "Esbirro del dios del mal oscuro", "p": 1.5}]}, {"a": "Mecha celestial", "b": "Mago rojo", "res": [{"t": "Mascota del gladiador sacerdote", "p": 23.81}, {"t": "Draggy Bahamut paladín", "p": 19.05}, {"t": "Draggy Bahamut negro", "p": 19.05}, {"t": "Esbirro del pantano", "p": 19.05}, {"t": "Draggy faraón", "p": 19.05}]}, {"a": "Arquero guardián", "b": "Arquero infernal", "res": [{"t": "Hacha guardián", "p": 36.43}, {"t": "Arquero elfo imperial", "p": 36.43}, {"t": "Ninja negro", "p": 24.13}, {"t": "Mago de tierra", "p": 0.54}, {"t": "Mini Anubis", "p": 0.54}, {"t": "Princesa guerrera", "p": 0.54}, {"t": "Esbirro de Lythos", "p": 0.54}, {"t": "Draggy", "p": 0.43}, {"t": "Insecto del bosque", "p": 0.43}]}, {"a": "Vikingo con hacha", "b": "Arquero infernal", "res": [{"t": "Arquero guardián", "p": 58.43}, {"t": "Ninja negro", "p": 38.57}, {"t": "Esbirro de Lythos", "p": 0.65}, {"t": "Espíritu ent", "p": 0.65}, {"t": "Esbirro escarabajo", "p": 0.65}, {"t": "Draggy", "p": 0.52}, {"t": "Insecto del bosque", "p": 0.52}]}, {"a": "Vikingo con hacha", "b": "Esqueleto", "res": [{"t": "Guerrero azteca", "p": 20.54}, {"t": "Guerrero elfo", "p": 18.74}, {"t": "Guerrero atlante", "p": 18.65}, {"t": "Caballero de élite", "p": 16.5}, {"t": "Arquero guardián", "p": 13.59}, {"t": "Ninja negro", "p": 8.97}, {"t": "Trol de guerra", "p": 0.75}, {"t": "Esbirro de Lythos", "p": 0.75}, {"t": "Espíritu ent", "p": 0.75}, {"t": "Esbirro escarabajo", "p": 0.75}]}]}'::jsonb);
  update public.aportes set resumen = r where id = v;
end $$;

-- El juego le da 520 de poder al Trol de guerra (dicho por el dueño); figuraba con 640.
update public.tropas set poder = 520 where nombre_norm = public.norm('Trol de guerra') and poder = 640;

-- Tiene que dar 6.
select count(*) as mezclas_cargadas from public.mezclas z join public.tropas a on a.id = z.a join public.tropas b on b.id = z.b
where (a.nombre in ('Ent', 'Mecha celestial') and b.nombre in ('Ent', 'Mecha celestial') and a.id <> b.id) or (a.nombre in ('Ent', 'Ent') and b.nombre in ('Ent', 'Ent') and a.id = b.id) or (a.nombre in ('Mecha celestial', 'Mago rojo') and b.nombre in ('Mecha celestial', 'Mago rojo') and a.id <> b.id) or (a.nombre in ('Arquero guardián', 'Arquero infernal') and b.nombre in ('Arquero guardián', 'Arquero infernal') and a.id <> b.id) or (a.nombre in ('Vikingo con hacha', 'Arquero infernal') and b.nombre in ('Vikingo con hacha', 'Arquero infernal') and a.id <> b.id) or (a.nombre in ('Vikingo con hacha', 'Esqueleto') and b.nombre in ('Vikingo con hacha', 'Esqueleto') and a.id <> b.id);
