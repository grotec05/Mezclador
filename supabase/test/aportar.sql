-- aportar(): quién puede, cómo se aplica un aporte (como admin, que publica directo) y qué se rechaza.
-- Lo que sube una persona común y la revisión del admin están en admin.sql.
create or replace function pg_temp.como(uid text, nombre text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated', 'app_metadata', json_build_object('providers', json_build_array('discord')), 'user_metadata', json_build_object('full_name', nombre))::text, false)
$$;
create or replace function pg_temp.falla(sql text, esperado text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'debía fallar con "%": %', esperado, sql;
exception when others then
  if sqlerrm not like esperado || '%' then raise exception 'falló con "%" en vez de "%"', sqlerrm, esperado; end if;
end $$;

-- anon no puede ni llamarla.
set role anon;
do $$ begin
  begin perform aportar('{"tropas":[],"mezclas":[]}'); raise exception 'anon pudo llamar a aportar';
  exception when insufficient_privilege then null; end;
end $$;

-- authenticated sin usuario.
set role authenticated;
select pg_temp.falla($$select aportar('{"tropas":[],"mezclas":[]}')$$, 'Tienes que entrar con Discord');

reset role;
insert into admins(uid) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
set role authenticated;
select pg_temp.como('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Admin');
do $$
declare r jsonb; lan text; nueva text;
begin
  -- Mezcla nueva entre una tropa existente y una nueva.
  r := aportar('{"tropas":[{"nombre":"Tropa Prueba","img":"subidas/abc-1.png"}],
                 "mezclas":[{"a":"Lancero","b":"Tropa Prueba","res":[{"t":"Lancero","p":60},{"t":"Tropa Prueba","p":40}]}]}');
  assert (r->>'nuevas')::int = 1 and (r->>'tropas_nuevas')::int = 1 and (r->>'reemplazadas')::int = 0, 'nueva: ' || r::text;
  assert not (r->>'pendiente')::bool, 'lo del admin no queda pendiente';
  assert (r->>'aporte') is not null, 'sin id de aporte';
  select id into lan from tropas where nombre = 'Lancero';
  select id into nueva from tropas where nombre = 'Tropa Prueba';
  assert nueva ~ '^w[0-9a-f]{10}$', 'id de tropa nueva: ' || coalesce(nueva, 'null');
  assert (select img from tropas where id = nueva) = 'subidas/abc-1.png', 'img de tropa nueva';
  assert exists (select 1 from mezclas where clave = least(lan, nueva) || '+' || greatest(lan, nueva) collate "C"), 'mezcla no guardada';

  -- Misma tropa escrita distinto: se une, no se crea otra.
  r := aportar('{"tropas":[],"mezclas":[{"a":"espadachin ","b":"Tropa Prueba","res":[{"t":"ESPADACHIN","p":100}]}]}');
  assert (r->>'tropas_nuevas')::int = 0 and (r->>'nuevas')::int = 1, 'espadachin: ' || r::text;
  assert (select count(*) from tropas where nombre_norm = 'espadachin') = 1, 'se duplicó Espadachín';

  -- El mismo aporte otra vez: no cambia nada.
  r := aportar('{"tropas":[{"nombre":"Tropa Prueba"}],
                 "mezclas":[{"a":"Tropa Prueba","b":"Lancero","res":[{"t":"Tropa Prueba","p":40},{"t":"Lancero","p":60.0}]}]}');
  assert (r->>'nuevas')::int = 0 and (r->>'iguales')::int = 1 and (r->>'reemplazadas')::int = 0 and (r->>'tropas_nuevas')::int = 0, 'repetido: ' || r::text;

  -- Otro % del admin: reemplaza a la mezcla pública y anota la anterior.
  r := aportar('{"tropas":[],"mezclas":[{"a":"Lancero","b":"Tropa Prueba","res":[{"t":"Lancero","p":50},{"t":"Tropa Prueba","p":45}]}]}');
  assert (r->>'reemplazadas')::int = 1 and (r->>'nuevas')::int = 0, 'distinto: ' || r::text;
  assert (select (res->0->>'p')::numeric from mezclas where clave = least(lan, nueva) || '+' || greatest(lan, nueva) collate "C") = 50, 'no se reemplazó';

  -- Repetida dentro del mismo archivo (y al revés): cuenta una vez, gana la última; tropa que solo aparece en res se crea.
  r := aportar('{"tropas":[],"mezclas":[
      {"a":"Tropa Prueba","b":"Tropa Prueba","res":[{"t":"Lancero","p":10}]},
      {"a":"Tropa Prueba","b":"Tropa Prueba","res":[{"t":"Solo En Res","p":99.999}]}]}');
  assert (r->>'nuevas')::int = 1 and (r->>'tropas_nuevas')::int = 1, 'repetida en archivo: ' || r::text;
  assert (select res from mezclas where clave = nueva || '+' || nueva) =
         jsonb_build_array(jsonb_build_object('t', (select id from tropas where nombre = 'Solo En Res'), 'p', 100.00)), 'gana la última, redondeada';
end $$;

-- Datos inválidos (de una persona común): error claro y no se guarda nada del aporte.
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'Ana');
select pg_temp.falla($$select aportar('{"tropas":[{"nombre":"Otra"}],"mezclas":[{"a":"Lancero","b":"Otra","res":[{"t":"Otra","p":101}]}]}')$$,
  'Hay un porcentaje que no está entre 0 y 100');
select pg_temp.falla($$select aportar('{"tropas":[{"nombre":"Otra","img":"https://mal.com/x.png"}],"mezclas":[]}')$$, 'La imagen de "Otra" no es válida');
select pg_temp.falla($$select aportar('{"tropas":[{"nombre":""}],"mezclas":[]}')$$, 'Hay una tropa con nombre vacío');
select pg_temp.falla($$select aportar('{"tropas":"x"}')$$, 'El aporte no tiene el formato esperado');
select pg_temp.falla($$select aportar(jsonb_build_object('tropas', (select jsonb_agg(jsonb_build_object('nombre', 't' || i)) from generate_series(1, 1001) i), 'mezclas', '[]'::jsonb))$$,
  'Demasiadas tropas');
do $$ begin assert not exists (select 1 from tropas where nombre = 'Otra'), 'quedó guardada una tropa de un aporte con error'; end $$;

-- Usuario bloqueado.
reset role;
insert into bloqueados(uid) values ('22222222-2222-2222-2222-222222222222');
set role authenticated;
select pg_temp.como('22222222-2222-2222-2222-222222222222', 'Beto');
select pg_temp.falla($$select aportar('{"tropas":[{"nombre":"De Beto"}],"mezclas":[]}')$$, 'Tu cuenta está bloqueada');
do $$ begin assert estoy_bloqueado(), 'estoy_bloqueado() debería dar true'; end $$;
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'Ana');
do $$ begin assert not estoy_bloqueado(), 'Ana no está bloqueada'; end $$;

-- authenticated tampoco puede tocar las tablas internas ni los helpers.
do $$ begin
  begin perform count(*) from pendientes; raise exception 'authenticated leyó pendientes';
  exception when insufficient_privilege then null; end;
  begin perform _tropa(1, 'x', null); raise exception 'authenticated llamó a _tropa';
  exception when insufficient_privilege then null; end;
  begin perform _aplicar(1, '{"tropas":[],"mezclas":[]}'); raise exception 'authenticated llamó a _aplicar';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
  assert (select autor_nombre from aportes order by id limit 1) = 'Admin', 'autor_nombre';
  assert (select count(*) from aportes where autor = '11111111-1111-1111-1111-111111111111') = 0, 'quedó un aporte de Ana con error';
  assert (select count(*) from aportes where autor = '22222222-2222-2222-2222-222222222222') = 0, 'Beto aportó';
end $$;

-- Poder e imágenes grises.
set role authenticated;
select pg_temp.como('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Admin');
do $$
declare r jsonb; gris_img text;
begin
  select img into gris_img from tropas where nombre = 'Mishy';
  assert (select gris from tropas where nombre = 'Mishy') and gris_img like 'img/e%', 'Mishy empieza gris';
  -- Mishy es gris y no tiene poder: la imagen aportada la reemplaza y el poder se llena.
  r := aportar('{"tropas":[{"nombre":"Mishy","img":"subidas/m-1.png","poder":5}],"mezclas":[]}');
  assert (select img || ' ' || gris || ' ' || poder from tropas where nombre = 'Mishy') = 'subidas/m-1.png false 5', 'Mishy: ' ||
    (select img || ' ' || gris || ' ' || coalesce(poder::text, 'null') from tropas where nombre = 'Mishy');
  -- Un poder que ya está no se pisa; una imagen en color tampoco.
  r := aportar('{"tropas":[{"nombre":"Lancero","img":"subidas/x-1.png","poder":999}],"mezclas":[]}');
  assert (select poder from tropas where nombre = 'Lancero') = 32, 'se pisó el poder de Lancero';
  assert (select img from tropas where nombre = 'Lancero') = 'img/67ea399f3b2f7ead.png', 'se pisó la imagen de Lancero';
  -- Tropa nueva con poder.
  r := aportar('{"tropas":[{"nombre":"Con Poder","poder":7}],"mezclas":[]}');
  assert (select poder from tropas where nombre = 'Con Poder') = 7, 'tropa nueva con poder';
end $$;
-- Un resultado con dos tropas posibles (misma carta): se guarda la otra en "o".
select pg_temp.como('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Admin');
do $$
declare r jsonb; res jsonb; jefe text; negro text;
begin
  r := aportar('{"tropas":[],"mezclas":[{"a":"Lancero","b":"Arquero","res":[
                 {"t":"Lancero","p":89.74},{"t":"Jefe Dragón mortal","p":10.26,"o":"Dragón negro"}]}]}');
  assert (r->>'nuevas')::int = 1, 'mezcla con o: ' || r::text;
  select id into jefe from tropas where nombre = 'Jefe Dragón mortal';
  select id into negro from tropas where nombre = 'Dragón negro';
  select m.res into res from mezclas m join tropas a on a.id = m.a join tropas b on b.id = m.b
    where (a.nombre, b.nombre) in (('Lancero', 'Arquero'), ('Arquero', 'Lancero'));
  assert res -> 1 = jsonb_build_object('t', jefe, 'p', 10.26, 'o', negro), 'res con o: ' || res::text;
  assert not (res -> 0 ? 'o'), 'o donde no había';
  -- Lo mismo otra vez es igual; sin la "o" es distinto.
  r := aportar('{"tropas":[],"mezclas":[{"a":"Arquero","b":"Lancero","res":[
                 {"t":"Jefe Dragón mortal","p":10.26,"o":"dragon negro"},{"t":"Lancero","p":89.74}]}]}');
  assert (r->>'iguales')::int = 1, 'repetida con o: ' || r::text;
  -- Sin decir nada de "o" (como manda la app): se mantiene la que está, aunque cambie el %.
  r := aportar('{"tropas":[],"mezclas":[{"a":"Arquero","b":"Lancero","res":[
                 {"t":"Jefe Dragón mortal","p":10.26},{"t":"Lancero","p":89.74}]}]}');
  assert (r->>'iguales')::int = 1, 'sin o, igual: ' || r::text;
  r := aportar('{"tropas":[],"mezclas":[{"a":"Arquero","b":"Lancero","res":[
                 {"t":"Jefe Dragón mortal","p":10.25},{"t":"Lancero","p":89.75}]}]}');
  assert (r->>'reemplazadas')::int = 1, 'sin o, otro %: ' || r::text;
  select m.res into res from mezclas m where m.res @> jsonb_build_array(jsonb_build_object('t', jefe));
  assert res -> 1 = jsonb_build_object('t', jefe, 'p', 10.25, 'o', negro), 'se perdió la o: ' || res::text;
  -- "o": null la borra.
  r := aportar('{"tropas":[],"mezclas":[{"a":"Arquero","b":"Lancero","res":[
                 {"t":"Jefe Dragón mortal","p":10.25,"o":null},{"t":"Lancero","p":89.75}]}]}');
  assert (r->>'reemplazadas')::int = 1, 'o null: ' || r::text;
  select m.res into res from mezclas m where m.res @> jsonb_build_array(jsonb_build_object('t', jefe));
  assert not (res -> 1 ? 'o'), 'o null no la borró: ' || res::text;
end $$;
select pg_temp.falla($$select aportar('{"tropas":[],"mezclas":[{"a":"Lancero","b":"Arquero","res":[{"t":"Lancero","p":100,"o":"lancero"}]}]}')$$,
  'En la mezcla Lancero + Arquero, "Lancero" no puede ser "o" de sí misma');
select pg_temp.falla($$select aportar('{"tropas":[],"mezclas":[{"a":"Lancero","b":"Arquero","res":[{"t":"Lancero","p":100,"o":5}]}]}')$$,
  'Hay un resultado con una segunda tropa que no es un nombre');
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'Ana');
select pg_temp.falla($$select aportar('{"tropas":[{"nombre":"P1","poder":-1}],"mezclas":[]}')$$, 'El poder de "P1" no es válido');
select pg_temp.falla($$select aportar('{"tropas":[{"nombre":"P2","poder":10000001}],"mezclas":[]}')$$, 'El poder de "P2" no es válido');
select pg_temp.falla($$select aportar('{"tropas":[{"nombre":"P3","poder":"abc"}],"mezclas":[]}')$$, 'El poder de "P3" no es válido');
select pg_temp.falla($$select aportar('{"tropas":[{"nombre":"P4","poder":1.5}],"mezclas":[]}')$$, 'El poder de "P4" no es válido');
reset role;

-- Volver a pegar la semilla no pisa lo que aportaron los usuarios.
\ir ../semilla.sql
do $$ begin
  assert (select img || ' ' || gris || ' ' || poder from tropas where nombre = 'Mishy') = 'subidas/m-1.png false 5', 'la semilla pisó a Mishy';
  assert (select img from tropas where nombre = 'Tropa Prueba') = 'subidas/abc-1.png', 'la semilla pisó una tropa aportada';
  assert (select count(*) from tropas where nombre in ('Con Poder', 'Solo En Res')) = 2, 'la semilla borró tropas aportadas';
  assert (select poder from tropas where nombre = 'Lancero') = 32, 'Lancero';
end $$;
