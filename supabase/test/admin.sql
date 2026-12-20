-- Funciones del admin: pendientes, aprobar/rechazar, historial, deshacer y bloquear.
create or replace function pg_temp.como(uid text, nombre text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated', 'user_metadata', json_build_object('full_name', nombre))::text, false)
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

insert into admins(uid) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
set role anon;
do $$ begin assert not es_admin(), 'anon no es admin'; end $$;

set role authenticated;
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'Ana');
do $$ declare r jsonb; begin
  assert not es_admin(), 'Ana no es admin';
  -- Aporte 1: tropa nueva X y mezcla Lancero + X.
  r := aportar('{"tropas":[{"nombre":"X"}],"mezclas":[{"a":"Lancero","b":"X","res":[{"t":"X","p":100}]}]}');
  -- Aporte 2: mezcla X + X (usa la tropa del aporte 1) y otra % para Lancero + X → pendiente.
  r := aportar('{"tropas":[],"mezclas":[{"a":"X","b":"X","res":[{"t":"Lancero","p":100}]},
                                       {"a":"Lancero","b":"X","res":[{"t":"X","p":50},{"t":"Lancero","p":50}]}]}');
  assert (r->>'pendientes')::int = 1, 'debía quedar un pendiente';
  -- Aporte 3: tropa sin imagen.
  r := aportar('{"tropas":[{"nombre":"Sin Foto"}],"mezclas":[]}');
end $$;
select pg_temp.falla($$select aprobar(1)$$, 'Solo el admin puede hacer esto');
select pg_temp.falla($$select admin_pendientes()$$, 'Solo el admin puede hacer esto');
select pg_temp.falla($$select deshacer_aporte(1)$$, 'Solo el admin puede hacer esto');
select pg_temp.falla($$select bloquear('11111111-1111-1111-1111-111111111111', true)$$, 'Solo el admin puede hacer esto');

-- Aporte 4 de Beto: le pone imagen a "Sin Foto" y propone otro % para X + X.
select pg_temp.como('22222222-2222-2222-2222-222222222222', 'Beto');
do $$ begin perform aportar('{"tropas":[{"nombre":"sin foto","img":"subidas/foto.png"}],
                              "mezclas":[{"a":"X","b":"X","res":[{"t":"X","p":100}]}]}'); end $$;

select pg_temp.como('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Admin');
do $$
declare p jsonb; ap jsonb; pid bigint; pid2 bigint;
begin
  assert es_admin(), 'el admin es admin';
  p := admin_pendientes();
  assert jsonb_array_length(p) = 2, 'dos pendientes: ' || p;
  select (e->>'id')::bigint into pid from jsonb_array_elements(p) e where e->>'clave' = pg_temp.clave('Lancero', 'X');
  select (e->>'id')::bigint into pid2 from jsonb_array_elements(p) e where e->>'clave' = pg_temp.clave('X', 'X');
  assert (select e->>'autor_nombre' from jsonb_array_elements(p) e where (e->>'id')::bigint = pid) = 'Ana', 'autor del pendiente';
  assert (select e->'actual'->0->>'p' from jsonb_array_elements(p) e where (e->>'id')::bigint = pid) = '100.00', 'actual del pendiente';

  -- Aprobar reemplaza la mezcla pública; rechazar no la toca.
  perform aprobar(pid);
  assert (select jsonb_array_length(res) from mezclas where clave = pg_temp.clave('Lancero', 'X')) = 2, 'aprobar no cambió la mezcla';
  perform rechazar(pid2);
  assert (select res->0->>'t' from mezclas where clave = pg_temp.clave('X', 'X')) = pg_temp.id('Lancero'), 'rechazar cambió la mezcla';
  assert jsonb_array_length(admin_pendientes()) = 0, 'quedaron pendientes';

  -- Historial: más nuevo primero.
  ap := admin_aportes();
  assert jsonb_array_length(ap) = 4 and ap->0->>'autor_nombre' = 'Beto' and (ap->0->>'bloqueado')::bool = false, 'historial: ' || ap;

  -- Deshacer el aporte de Beto: "Sin Foto" vuelve a no tener imagen, pero la tropa sigue.
  perform deshacer_aporte((ap->0->>'id')::bigint);
  assert (select img from tropas where nombre = 'Sin Foto') is null, 'no se devolvió la imagen';
  -- Deshacer el aporte 1: se va Lancero + X; X sigue porque X + X la usa.
  perform deshacer_aporte((ap->3->>'id')::bigint);
  assert not exists (select 1 from mezclas where clave = pg_temp.clave('Lancero', 'X')), 'no se borró la mezcla del aporte 1';
  assert pg_temp.id('X') is not null, 'se borró X aunque X + X la usa';
  -- Deshacer el aporte 2: se va X + X y ahora también X (la creó un aporte deshecho y nadie la usa).
  perform deshacer_aporte((ap->2->>'id')::bigint);
  perform deshacer_aporte((ap->2->>'id')::bigint);  -- dos veces: sin efecto
  assert pg_temp.id('X') is null, 'X quedó huérfana';
  assert (select count(*) from mezclas) = 266, 'mezclas base: ' || (select count(*) from mezclas);
  assert (select count(*) from tropas) = 561, 'tropas: base + Sin Foto';
  assert (select count(*) from jsonb_array_elements(admin_aportes()) e where (e->>'deshecho')::bool) = 3, 'marcados como deshechos';

  -- Bloquear y desbloquear.
  perform bloquear('11111111-1111-1111-1111-111111111111', true);
  assert (select (e->>'bloqueado')::bool from jsonb_array_elements(admin_aportes()) e where e->>'autor_nombre' = 'Ana' limit 1), 'no figura bloqueada';
end $$;
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'Ana');
select pg_temp.falla($$select aportar('{"tropas":[{"nombre":"Y"}],"mezclas":[]}')$$, 'Tu cuenta está bloqueada');
select pg_temp.como('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Admin');
do $$ begin perform bloquear('11111111-1111-1111-1111-111111111111', false); end $$;
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'Ana');
do $$ begin perform aportar('{"tropas":[{"nombre":"Y"}],"mezclas":[]}'); end $$;
reset role;

-- Deshacer devuelve la imagen gris y saca el poder que puso el aporte.
set role authenticated;
select pg_temp.como('22222222-2222-2222-2222-222222222222', 'Beto');
do $$ begin perform aportar('{"tropas":[{"nombre":"Mishy","img":"subidas/m-2.png","poder":5}],"mezclas":[]}'); end $$;
select pg_temp.como('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Admin');
do $$ declare antes text; begin
  assert (select img from tropas where nombre = 'Mishy') = 'subidas/m-2.png', 'Mishy no cambió';
  perform deshacer_aporte((admin_aportes()->0->>'id')::bigint);
  assert (select img like 'img/e%' and gris and poder is null from tropas where nombre = 'Mishy'), 'Mishy no volvió a gris sin poder: ' ||
    (select img || ' ' || gris || ' ' || coalesce(poder::text, 'null') from tropas where nombre = 'Mishy');
end $$;
reset role;
