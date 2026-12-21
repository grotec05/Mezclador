-- Mezclas sacadas de capturas del dueño (2026-12-21). Se publican como un aporte del admin (se puede deshacer desde
-- la página de admin). Volver a pegarlo no cambia nada: las mezclas iguales a las publicadas se cuentan como "iguales".
do $$
declare v bigint; r jsonb;
begin
  insert into public.aportes(autor, autor_nombre, estado)
    select uid, 'Capturas del dueño', 'publicado' from public.admins order by uid limit 1
    returning id into v;
  if v is null then raise exception 'No hay admin.'; end if;
  r := public._aplicar(v, '{"tropas": [], "mezclas": [{"a": "Jinete de dragón II", "b": "Tigre élfico", "res": [{"t": "Campeón espartano", "p": 33.33}, {"t": "Gólem invocado", "p": 33.33}, {"t": "Yeti invocado", "p": 33.33}]}, {"a": "Jinete de dragón II", "b": "Espadachín de Hermes", "res": [{"t": "Campeón espartano", "p": 38.46}, {"t": "Draggy estelar", "p": 30.77}, {"t": "Draggy galaxia", "p": 30.77}]}, {"a": "Draggy Bahamut negro", "b": "Tigre élfico", "res": [{"t": "Escorpión (mitológico)", "p": 58.81}, {"t": "Gladiador con maza", "p": 38.19}, {"t": "Samurái rojo", "p": 0.44}, {"t": "Jinete de dragón I", "p": 0.44}, {"t": "Esbirro de Vulcano", "p": 0.35}, {"t": "Esbirro elemental del bosque", "p": 0.35}, {"t": "Esbirro elemental del agua", "p": 0.35}, {"t": "Esbirro elemental del alma", "p": 0.35}, {"t": "Esbirro elemental de la luz", "p": 0.35}, {"t": "Draggy Bahamut paladín", "p": 0.35}]}, {"a": "Thor", "b": "Tigre élfico", "res": [{"t": "Aquiles", "p": 51.28}, {"t": "Mecha celestial", "p": 45.72}, {"t": "Mascota del gladiador sacerdote", "p": 0.6}, {"t": "Draggy Bahamut paladín", "p": 0.48}, {"t": "Draggy Bahamut negro", "p": 0.48}, {"t": "Esbirro del pantano", "p": 0.48}, {"t": "Draggy faraón", "p": 0.48}, {"t": "Draggy Bahamut dorado", "p": 0.48}]}]}'::jsonb);
  update public.aportes set resumen = r where id = v;
  raise notice 'Listo: %', r;
end $$;
