-- Mezclas sacadas de capturas del dueño desde el 2026-12-25. Se publican como un aporte del admin (se puede deshacer desde
-- la página de admin). Volver a pegarlo no cambia nada: las mezclas iguales a las publicadas se cuentan como "iguales".
do $$
declare v bigint; r jsonb;
begin
  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Capturas del dueño', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, '{"tropas": [], "mezclas": [{"a": "Espadachín poderoso", "b": "Esqueleto", "res": [{"t": "Espadachín real", "p": 54.76}, {"t": "Caballero poderoso", "p": 43.24}, {"t": "Guerrero azteca", "p": 0.39}, {"t": "Guerrero elfo", "p": 0.35}, {"t": "Guerrero atlante", "p": 0.35}, {"t": "Guerrero egipcio", "p": 0.25}, {"t": "Princesa guerrera", "p": 0.13}, {"t": "Trol de guerra", "p": 0.13}, {"t": "Esbirro de Lythos", "p": 0.13}, {"t": "Espíritu ent", "p": 0.13}, {"t": "Esbirro escarabajo", "p": 0.13}]}, {"a": "Mago blanco", "b": "Arquero elfo", "res": [{"t": "Jinete de camello", "p": 57.88}, {"t": "Espadachín de Hermes", "p": 39.12}, {"t": "Mago rojo", "p": 1.15}, {"t": "Draggy punk oscuro", "p": 0.92}, {"t": "Draggy relámpago", "p": 0.92}]}, {"a": "Mini Anubis", "b": "Esqueleto", "res": [{"t": "Elfo real", "p": 33.47}, {"t": "Avatar de Anubis", "p": 31.87}, {"t": "Caballero cangrejo", "p": 31.66}, {"t": "Trol amable", "p": 1.5}, {"t": "Príncipe Arturo", "p": 1.5}]}, {"a": "Caballero real", "b": "Esqueleto", "res": [{"t": "Soldado celestial", "p": 95}, {"t": "Valkyr", "p": 3.13}, {"t": "Rey Arthur", "p": 0.63}, {"t": "Jinete de camello", "p": 0.52}, {"t": "Jinete de rinoceronte", "p": 0.37}, {"t": "Espadachín de Hermes", "p": 0.35}]}, {"a": "Espadachín real", "b": "Vikingo con hacha", "res": [{"t": "Caballero real", "p": 98}, {"t": "Vikingo", "p": 0.3}, {"t": "Elfo real", "p": 0.27}, {"t": "Avatar de Anubis", "p": 0.26}, {"t": "Hacha guardián", "p": 0.18}, {"t": "Gladiador lancero", "p": 0.18}, {"t": "Caballero maestro de élite", "p": 0.15}, {"t": "Rey Arthur", "p": 0.13}, {"t": "Trol amable", "p": 0.13}, {"t": "Príncipe Arturo", "p": 0.13}, {"t": "Mago de tierra", "p": 0.13}, {"t": "Mini Anubis", "p": 0.13}]}]}'::jsonb);
  update public.aportes set resumen = r where id = v;
end $$;

-- Tiene que dar 5.
select count(*) as mezclas_cargadas from public.mezclas z join public.tropas a on a.id = z.a join public.tropas b on b.id = z.b
where (a.nombre in ('Espadachín poderoso', 'Esqueleto') and b.nombre in ('Espadachín poderoso', 'Esqueleto') and a.id <> b.id) or (a.nombre in ('Mago blanco', 'Arquero elfo') and b.nombre in ('Mago blanco', 'Arquero elfo') and a.id <> b.id) or (a.nombre in ('Mini Anubis', 'Esqueleto') and b.nombre in ('Mini Anubis', 'Esqueleto') and a.id <> b.id) or (a.nombre in ('Caballero real', 'Esqueleto') and b.nombre in ('Caballero real', 'Esqueleto') and a.id <> b.id) or (a.nombre in ('Espadachín real', 'Vikingo con hacha') and b.nombre in ('Espadachín real', 'Vikingo con hacha') and a.id <> b.id);
