-- Mago + Mago de nuevo: el juego les cambió las estrellas a Soldado celestial, Lancero celestial y Valkyr, y ya no salen.
-- Mezclas sacadas de capturas del dueño desde el 2026-12-25. Se publican como un aporte del admin (se puede deshacer desde
-- la página de admin). Volver a pegarlo no cambia nada: las mezclas iguales a las publicadas se cuentan como "iguales".
do $$
declare v bigint; r jsonb;
begin
  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Capturas del dueño', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, '{"tropas": [], "mezclas": [{"a": "Mago", "b": "Mago", "res": [{"t": "Jinete de camello", "p": 8.33}, {"t": "Alabardero infernal", "p": 7.79}, {"t": "Guerrero infernal", "p": 7.15}, {"t": "Momia", "p": 6.9}, {"t": "Tigre élfico", "p": 6.82}, {"t": "Neptuno", "p": 6.63}, {"t": "Sacerdote celestial", "p": 6.5}, {"t": "Demonio infernal", "p": 6.36}, {"t": "Segador celestial", "p": 6.25}, {"t": "Ícaro", "p": 5.92}, {"t": "Espadachín de Hermes", "p": 5.63}, {"t": "Lancero de Hermes", "p": 5.37}, {"t": "Espadachín guardián", "p": 5.24}, {"t": "Gladiador lancero", "p": 4.99}, {"t": "Caballero maestro de élite", "p": 4.24}, {"t": "Caballero alado", "p": 2.9}, {"t": "Arquero turco", "p": 0.43}, {"t": "Mago de antimateria", "p": 0.43}, {"t": "Mago de agua", "p": 0.43}, {"t": "Mago negro", "p": 0.43}, {"t": "Mago rojo", "p": 0.43}, {"t": "Mago blanco", "p": 0.43}, {"t": "Alto elfo", "p": 0.43}]}]}'::jsonb);
  update public.aportes set resumen = r where id = v;
end $$;

-- Tiene que dar 23 (antes eran 26).
select jsonb_array_length(z.res) as tropas_de_mago_mas_mago from public.mezclas z join public.tropas a on a.id = z.a join public.tropas b on b.id = z.b
where a.nombre = 'Mago' and b.nombre = 'Mago';
