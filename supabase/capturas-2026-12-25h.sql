-- Draggy + Espadachín real y Ballestero élfico + Heraldo de Horus son capturas. Espadachín real + Guerrero atlante está CALCULADA con la regla (la captura vieja es de cuando Soldado celestial y Valkyr eran 4★).
-- Mezclas sacadas de capturas del dueño desde el 2026-12-25. Se publican como un aporte del admin (se puede deshacer desde
-- la página de admin). Volver a pegarlo no cambia nada: las mezclas iguales a las publicadas se cuentan como "iguales".
do $$
declare v bigint; r jsonb;
begin
  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Capturas del dueño', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, '{"tropas": [], "mezclas": [{"a": "Draggy", "b": "Espadachín real", "res": [{"t": "Soldado celestial", "p": 59.26}, {"t": "Caballero real", "p": 35.74}, {"t": "Valkyr", "p": 3.13}, {"t": "Vikingo", "p": 0.25}, {"t": "Jinete de camello", "p": 0.25}, {"t": "Elfo real", "p": 0.23}, {"t": "Avatar de Anubis", "p": 0.22}, {"t": "Espadachín de Hermes", "p": 0.17}, {"t": "Caballero maestro de élite", "p": 0.13}, {"t": "Mini Anubis", "p": 0.11}, {"t": "Príncipe Arturo", "p": 0.11}, {"t": "Rey Arthur", "p": 0.11}, {"t": "Trol amable", "p": 0.11}, {"t": "Draggy punk oscuro", "p": 0.09}, {"t": "Draggy relámpago", "p": 0.09}]}, {"a": "Guerrero atlante", "b": "Espadachín real", "res": [{"t": "Soldado celestial", "p": 59.26}, {"t": "Caballero real", "p": 35.74}, {"t": "Valkyr", "p": 3.13}, {"t": "Vikingo", "p": 0.29}, {"t": "Jinete de camello", "p": 0.29}, {"t": "Elfo real", "p": 0.26}, {"t": "Avatar de Anubis", "p": 0.25}, {"t": "Mini Anubis", "p": 0.16}, {"t": "Príncipe Arturo", "p": 0.16}, {"t": "Rey Arthur", "p": 0.16}, {"t": "Trol amable", "p": 0.16}, {"t": "Caballero maestro de élite", "p": 0.15}]}, {"a": "Ballestero élfico", "b": "Heraldo de Horus", "res": [{"t": "Caballero elfo imperial", "p": 49.46}, {"t": "Orco lancero", "p": 47.54}, {"t": "Topo monstruo", "p": 0.3}, {"t": "Araña tigre", "p": 0.3}, {"t": "Draggy épico nebulosa", "p": 0.24}, {"t": "Draggy épico del trueno", "p": 0.24}, {"t": "Draggy épico Enel", "p": 0.24}, {"t": "Draggy genio rojo", "p": 0.24}, {"t": "Draggy genio de fuego azul", "p": 0.24}, {"t": "Draggy Bahamut supremo", "p": 0.24}, {"t": "Draggy épico neón", "p": 0.24}, {"t": "Draggy épico calavera", "p": 0.24}, {"t": "Draggy épico shogun", "p": 0.24}, {"t": "Draggy épico taiji", "p": 0.24}]}]}'::jsonb);
  update public.aportes set resumen = r where id = v;
end $$;

-- Tiene que dar 3.
select count(*) as mezclas_cargadas from public.mezclas z join public.tropas a on a.id = z.a join public.tropas b on b.id = z.b
where (a.nombre in ('Draggy', 'Espadachín real') and b.nombre in ('Draggy', 'Espadachín real') and a.id <> b.id) or (a.nombre in ('Guerrero atlante', 'Espadachín real') and b.nombre in ('Guerrero atlante', 'Espadachín real') and a.id <> b.id) or (a.nombre in ('Ballestero élfico', 'Heraldo de Horus') and b.nombre in ('Ballestero élfico', 'Heraldo de Horus') and a.id <> b.id);
