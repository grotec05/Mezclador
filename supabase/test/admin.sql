-- Revisión del admin: lo que sube una persona común queda pendiente entero hasta que el admin lo aprueba.
-- También: historial, deshacer, bloquear y los pendientes viejos (mezclas con % distintos de antes).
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
create or replace function pg_temp.id(n text) returns text language sql as $$ select id from public.tropas where nombre = n $$;
create or replace function pg_temp.clave(x text, y text) returns text language sql as $$
  select least(pg_temp.id(x), pg_temp.id(y)) || '+' || greatest(pg_temp.id(x), pg_temp.id(y)) collate "C" $$;
-- Arquero poderoso + Arquero poderoso es una mezcla de la semilla: Caballero de la alianza 44,73 %, Esqueleto 27,75 %, ...
create or replace function pg_temp.arquero() returns jsonb language sql as $$
  select res from public.mezclas where clave = pg_temp.clave('Arquero poderoso', 'Arquero poderoso') $$;

insert into admins(uid) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
set role anon;
do $$ begin assert not es_admin(), 'anon no es admin'; end $$;

-- ───── Ana sube: nada se publica ─────
set role authenticated;
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'Ana');
do $$ declare r jsonb; antes jsonb := pg_temp.arquero(); begin
  assert not es_admin(), 'Ana no es admin';
  -- Aporte 1: tropa nueva X (con imagen y poder), imagen y poder para Mishy (gris), dos mezclas nuevas y otro % para una que está.
  r := aportar('{"tropas":[{"nombre":"X","img":"subidas/x-1.png","poder":3},{"nombre":"Mishy","img":"subidas/m-1.png","poder":5}],
     "mezclas":[{"a":"Lancero","b":"X","res":[{"t":"X","p":100}]},
                {"a":"X","b":"X","res":[{"t":"Lancero","p":100}]},
                {"a":"Arquero poderoso","b":"Arquero poderoso","res":[{"t":"Esqueleto","p":100}]}]}');
  assert (r->>'pendiente')::bool and (r->>'aporte') is not null, 'debía quedar pendiente: ' || r::text;
  assert (r->>'nuevas')::int = 2 and (r->>'reemplazadas')::int = 1 and (r->>'tropas_nuevas')::int = 1
     and (r->>'tropas_cambiadas')::int = 1, 'lo que cambiaría: ' || r::text;
  assert pg_temp.id('X') is null, 'se creó X antes de aprobar';
  assert (select gris and poder is null from tropas where nombre = 'Mishy'), 'se cambió Mishy antes de aprobar';
  assert pg_temp.arquero() = antes, 'se cambió la mezcla pública antes de aprobar';
  assert (select count(*) from mezclas) = 266, 'se publicó una mezcla antes de aprobar';
  -- Aporte con lo mismo que ya hay: no queda nada para revisar.
  r := aportar(jsonb_build_object('tropas', '[{"nombre":"Lancero"}]'::jsonb, 'mezclas', jsonb_build_array(jsonb_build_object(
         'a', 'Arquero poderoso', 'b', 'Arquero poderoso', 'res', (select jsonb_agg(jsonb_build_object('t', t.nombre, 'p', e->'p'))
           from jsonb_array_elements(antes) e join tropas t on t.id = e->>'t')))));
  assert (r->>'nada')::bool and not (r->>'pendiente')::bool and (r->>'iguales')::int = 1, 'nada nuevo: ' || r::text;
  -- Aporte 2: una tropa sin imagen.
  r := aportar('{"tropas":[{"nombre":"Sin Foto"}],"mezclas":[]}');
  assert (r->>'pendiente')::bool, 'Sin Foto pendiente';
end $$;
-- Los datos inválidos se rechazan al subir, aunque no se publiquen todavía.
select pg_temp.falla($$select aportar('{"tropas":[],"mezclas":[{"a":"X","b":"Lancero","res":[{"t":"X","p":101}]}]}')$$,
  'Hay un porcentaje que no está entre 0 y 100');
select pg_temp.falla($$select admin_revisar()$$, 'Solo el admin puede hacer esto');
select pg_temp.falla($$select aprobar_aporte(1, '{0}', '{}')$$, 'Solo el admin puede hacer esto');
select pg_temp.falla($$select rechazar_aporte(1)$$, 'Solo el admin puede hacer esto');
select pg_temp.falla($$select aprobar(1)$$, 'Solo el admin puede hacer esto');
select pg_temp.falla($$select deshacer_aporte(1)$$, 'Solo el admin puede hacer esto');
select pg_temp.falla($$select bloquear('11111111-1111-1111-1111-111111111111', true)$$, 'Solo el admin puede hacer esto');
reset role;
do $$ begin
  assert (select count(*) from aportes) = 2, 'aportes guardados: ' || (select count(*) from aportes);
  assert not exists (select 1 from cambios), 'un aporte pendiente dejó cambios';
end $$;

-- ───── El admin revisa ─────
set role authenticated;
select pg_temp.como('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Admin');
do $$ declare rv jsonb; r jsonb; ap1 bigint; ap2 bigint; antes jsonb := pg_temp.arquero(); begin
  rv := admin_revisar();
  assert jsonb_array_length(rv) = 2, 'dos para revisar: ' || rv::text;
  ap1 := (rv->0->>'id')::bigint; ap2 := (rv->1->>'id')::bigint;
  assert ap1 < ap2, 'el más viejo primero';
  assert rv->0->>'autor_nombre' = 'Ana' and jsonb_array_length(rv->0->'datos'->'mezclas') = 3
     and (rv->0->'resumen'->>'nuevas')::int = 2 and not (rv->0->>'bloqueado')::bool, 'qué muestra: ' || (rv->0)::text;

  -- Aprueba Lancero + X y el nuevo % del Arquero, y la imagen de Mishy; no marca la tropa X ni X + X.
  r := aprobar_aporte(ap1, '{0,2}', '{1}');
  assert (r->>'nuevas')::int = 1 and (r->>'reemplazadas')::int = 1, 'aprobado: ' || r::text;
  assert pg_temp.id('X') is not null, 'X se crea porque la usa una mezcla aprobada';
  assert (select img is null and poder is null from tropas where nombre = 'X'), 'X sin la imagen ni el poder que no se aprobaron';
  assert exists (select 1 from mezclas where clave = pg_temp.clave('Lancero', 'X')), 'Lancero + X no se publicó';
  assert not exists (select 1 from mezclas where clave = pg_temp.clave('X', 'X')), 'X + X se publicó sin aprobarla';
  assert pg_temp.arquero() = jsonb_build_array(jsonb_build_object('t', pg_temp.id('Esqueleto'), 'p', 100.00)), 'no se reemplazó el Arquero';
  assert (select img || ' ' || gris || ' ' || poder from tropas where nombre = 'Mishy') = 'subidas/m-1.png false 5', 'Mishy';
  perform pg_temp.falla(format('select aprobar_aporte(%s, %L, %L)', ap1, '{0}', '{}'), 'Ese aporte ya se revisó');

  -- Rechazar: no se publica nada.
  perform rechazar_aporte(ap2);
  assert pg_temp.id('Sin Foto') is null, 'se publicó Sin Foto';
  assert jsonb_array_length(admin_revisar()) = 0, 'quedó algo para revisar';
  perform pg_temp.falla(format('select aprobar_aporte(%s, %L, %L)', ap2, '{}', '{0}'), 'Ese aporte ya se revisó');

  -- Lo del admin se publica directo; otro % reemplaza.
  r := aportar('{"tropas":[{"nombre":"Del Admin","poder":9}],"mezclas":[{"a":"Del Admin","b":"Lancero","res":[{"t":"Lancero","p":100}]}]}');
  assert not (r->>'pendiente')::bool and (r->>'nuevas')::int = 1, 'admin: ' || r::text;
  assert (select poder from tropas where nombre = 'Del Admin') = 9, 'Del Admin no se publicó';

  -- Historial con estados, más nuevo primero.
  rv := admin_aportes();
  assert jsonb_array_length(rv) = 3, 'historial: ' || rv::text;
  assert rv->0->>'estado' = 'publicado' and rv->1->>'estado' = 'rechazado' and rv->2->>'estado' = 'aprobado', 'estados: ' || rv::text;

  -- Deshacer un rechazado no hace nada.
  perform deshacer_aporte(ap2);
  assert not (select (e->>'deshecho')::bool from jsonb_array_elements(admin_aportes()) e where (e->>'id')::bigint = ap2),
    'se marcó como deshecho un rechazado';
  -- Deshacer el aprobado: se va Lancero + X, se va X (nadie la usa), vuelve el Arquero y Mishy vuelve a gris sin poder.
  perform deshacer_aporte(ap1);
  perform deshacer_aporte(ap1);  -- dos veces: sin efecto
  assert not exists (select 1 from mezclas where clave = pg_temp.clave('Lancero', 'X')), 'no se borró Lancero + X';
  assert pg_temp.id('X') is null, 'X quedó huérfana';
  assert pg_temp.arquero() = antes, 'no volvió el % anterior del Arquero';
  assert (select img like 'img/e%' and gris and poder is null from tropas where nombre = 'Mishy'), 'Mishy no volvió a gris sin poder';
  assert (select count(*) from mezclas) = 267, 'mezclas: base + la del admin';
end $$;

-- Si alguien cambia la mezcla después, deshacer no le pisa el cambio.
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'Ana');
do $$ begin perform aportar('{"tropas":[],"mezclas":[{"a":"Arquero poderoso","b":"Arquero poderoso","res":[{"t":"Lancero","p":100}]}]}'); end $$;
select pg_temp.como('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Admin');
do $$ declare ap bigint := (admin_revisar()->0->>'id')::bigint; begin
  perform aprobar_aporte(ap, '{0}', '{}');
  perform aportar('{"tropas":[],"mezclas":[{"a":"Arquero poderoso","b":"Arquero poderoso","res":[{"t":"Esqueleto","p":100}]}]}');
  perform deshacer_aporte(ap);
  assert pg_temp.arquero() = jsonb_build_array(jsonb_build_object('t', pg_temp.id('Esqueleto'), 'p', 100.00)), 'deshacer pisó un cambio posterior';
end $$;
-- Aprobar sin nada marcado es rechazar.
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'Ana');
do $$ begin perform aportar('{"tropas":[{"nombre":"Nada Marcado"}],"mezclas":[]}'); end $$;
select pg_temp.como('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Admin');
do $$ declare ap bigint := (admin_revisar()->0->>'id')::bigint; begin
  perform aprobar_aporte(ap, '{}', '{}');
  assert (select e->>'estado' from jsonb_array_elements(admin_aportes()) e where (e->>'id')::bigint = ap) = 'rechazado',
    'sin nada marcado debía quedar rechazado';
  assert pg_temp.id('Nada Marcado') is null, 'se publicó Nada Marcado';
end $$;

-- Pendientes viejos (de antes de este cambio): se siguen pudiendo aprobar y rechazar.
reset role;
insert into pendientes(aporte, clave, a, b, res)
  select (select min(id) from aportes), pg_temp.clave('Lancero', 'Lancero'), pg_temp.id('Lancero'), pg_temp.id('Lancero'),
         jsonb_build_array(jsonb_build_object('t', pg_temp.id('Lancero'), 'p', 100));
set role authenticated;
do $$ declare p jsonb; begin
  p := admin_pendientes();
  assert jsonb_array_length(p) = 1, 'un pendiente viejo: ' || p::text;
  perform aprobar((p->0->>'id')::bigint);
  assert exists (select 1 from mezclas where clave = pg_temp.clave('Lancero', 'Lancero')), 'aprobar un pendiente viejo';
  assert jsonb_array_length(admin_pendientes()) = 0, 'quedaron pendientes viejos';
end $$;

-- Bloquear y desbloquear.
do $$ begin
  perform bloquear('11111111-1111-1111-1111-111111111111', true);
  assert (select (e->>'bloqueado')::bool from jsonb_array_elements(admin_aportes()) e where e->>'autor_nombre' = 'Ana' limit 1), 'no figura bloqueada';
end $$;
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'Ana');
select pg_temp.falla($$select aportar('{"tropas":[{"nombre":"Y"}],"mezclas":[]}')$$, 'Tu cuenta está bloqueada');
select pg_temp.como('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Admin');
do $$ begin perform bloquear('11111111-1111-1111-1111-111111111111', false); end $$;
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'Ana');
do $$ begin assert (aportar('{"tropas":[{"nombre":"Y"}],"mezclas":[]}')->>'pendiente')::bool, 'Ana desbloqueada'; end $$;

-- Tope: 20 aportes esperando por persona.
select pg_temp.como('33333333-3333-3333-3333-333333333333', 'Caro');
do $$ begin
  for i in 1..20 loop perform aportar(jsonb_build_object('tropas', jsonb_build_array(jsonb_build_object('nombre', 'Caro ' || i)), 'mezclas', '[]'::jsonb)); end loop;
end $$;
select pg_temp.falla($$select aportar('{"tropas":[{"nombre":"Caro 21"}],"mezclas":[]}')$$, 'Ya tienes 20 aportes esperando revisión');
reset role;
