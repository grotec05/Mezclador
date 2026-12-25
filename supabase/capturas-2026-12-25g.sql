-- Mezclas sacadas de capturas del dueño desde el 2026-12-25. Se publican como un aporte del admin (se puede deshacer desde
-- la página de admin). Volver a pegarlo no cambia nada: las mezclas iguales a las publicadas se cuentan como "iguales".
do $$
declare v bigint; r jsonb;
begin
  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Capturas del dueño', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, '{"tropas": [], "mezclas": [{"a": "Draggy", "b": "Caballero real", "res": [{"t": "Soldado celestial", "p": 95}, {"t": "Lancero celestial", "p": 1.56}, {"t": "Valkyr", "p": 1.56}, {"t": "Jinete de camello", "p": 0.14}, {"t": "Alabardero infernal", "p": 0.13}, {"t": "Guerrero infernal", "p": 0.12}, {"t": "Tigre élfico", "p": 0.11}, {"t": "Sacerdote celestial", "p": 0.11}, {"t": "Demonio infernal", "p": 0.11}, {"t": "Segador celestial", "p": 0.11}, {"t": "Ícaro", "p": 0.1}, {"t": "Espadachín de Hermes", "p": 0.09}, {"t": "Lancero de Hermes", "p": 0.09}, {"t": "Espadachín guardián", "p": 0.09}, {"t": "Valquiria", "p": 0.06}, {"t": "Rey Arthur", "p": 0.06}, {"t": "Caballero alado", "p": 0.05}, {"t": "Draggy de la muerte", "p": 0.05}, {"t": "Draggy de cristal", "p": 0.05}, {"t": "Draggy de rubíes", "p": 0.05}, {"t": "Draggy celestial", "p": 0.05}, {"t": "Draggy negro", "p": 0.05}, {"t": "Draggy dorado", "p": 0.05}, {"t": "Draggy verde", "p": 0.05}, {"t": "Draggy pesado", "p": 0.05}, {"t": "Draggy cornudo", "p": 0.05}, {"t": "Draggy punk oscuro", "p": 0.05}, {"t": "Draggy relámpago", "p": 0.05}]}]}'::jsonb);
  update public.aportes set resumen = r where id = v;
end $$;

-- Tiene que dar 1.
select count(*) as mezclas_cargadas from public.mezclas z join public.tropas a on a.id = z.a join public.tropas b on b.id = z.b
where (a.nombre in ('Draggy', 'Caballero real') and b.nombre in ('Draggy', 'Caballero real') and a.id <> b.id);
