-- Contador de visitas: cualquiera suma la suya, solo el admin ve los números, y nadie lee ni toca la tabla.
create or replace function pg_temp.como(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', case when uid = '' then '' else json_build_object('sub', uid, 'role', 'authenticated')::text end, false)
$$;
create or replace function pg_temp.falla(sql text, esperado text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'debía fallar con "%": %', esperado, sql;
exception when others then
  if sqlerrm not like esperado || '%' then raise exception 'falló con "%" en vez de "%"', sqlerrm, esperado; end if;
end $$;
insert into admins(uid) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');

-- Sin sesión: suma, pero no ve nada.
set role anon;
select public.registrar_visita('00000000-0000-4000-8000-000000000001');
select public.registrar_visita('00000000-0000-4000-8000-000000000001');
select public.registrar_visita('00000000-0000-4000-8000-000000000002');
select public.registrar_visita(null);
select pg_temp.falla('select * from public.visitas', 'permission denied');
select pg_temp.falla('insert into public.visitas(dia, visitante) values (current_date, gen_random_uuid())', 'permission denied');
select pg_temp.falla('select public.admin_visitas()', 'permission denied');

-- Con sesión común: suma, y tampoco ve.
set role authenticated;
select pg_temp.como('11111111-1111-1111-1111-111111111111');
select public.registrar_visita('00000000-0000-4000-8000-000000000003');
select pg_temp.falla('select * from public.visitas', 'permission denied');
select pg_temp.falla('select public.admin_visitas()', 'Solo el admin');

-- Días anteriores: el 1 volvió hoy; el 4 vino hace 6 días; el 5 hace 7; el 6 hace 29; el 7 hace 30.
reset role;
insert into public.visitas(dia, visitante, entradas)
  select (now() at time zone 'America/Argentina/Buenos_Aires')::date - d, ('00000000-0000-4000-8000-00000000000' || v)::uuid, e
  from (values (1, 1, 4), (6, 4, 1), (7, 5, 1), (29, 6, 1), (30, 7, 1)) as x(d, v, e);

set role authenticated;
select pg_temp.como('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
do $$ declare r jsonb := public.admin_visitas(); begin
  assert (r ->> 'hoy')::int = 3, 'hoy: ' || r;
  assert (r ->> 'semana')::int = 4, '7 días (el 1 cuenta una vez): ' || r;
  assert (r ->> 'mes')::int = 6, '30 días: ' || r;
  assert (r ->> 'total')::int = 7, 'total: ' || r;
  assert jsonb_array_length(r -> 'dias') = 7, 'siete días: ' || r;
  assert (r #>> '{dias,0,personas}') = '3' and (r #>> '{dias,0,entradas}') = '4', 'hoy primero, 3 personas y 4 entradas: ' || r;
  assert (r #>> '{dias,1,personas}') = '1' and (r #>> '{dias,1,entradas}') = '4', 'ayer: ' || r;
  assert (r #>> '{dias,2,personas}') = '0' and (r #>> '{dias,2,entradas}') = '0', 'un día sin nadie da 0: ' || r;
end $$;

-- El admin no suma, y el navegador que usó sin entrar deja de contar.
select public.registrar_visita('00000000-0000-4000-8000-000000000002');
select public.registrar_visita('00000000-0000-4000-8000-000000000009');
do $$ declare r jsonb := public.admin_visitas(); begin
  assert (r ->> 'hoy')::int = 2 and (r ->> 'total')::int = 6, 'el navegador del admin no cuenta: ' || r;
end $$;

-- Tope por día: con 2000 ya anotadas no entran personas nuevas, pero las que estaban siguen sumando.
reset role;
insert into public.visitas(dia, visitante) select (now() at time zone 'America/Argentina/Buenos_Aires')::date, gen_random_uuid() from generate_series(1, 1998);
set role anon;
select pg_temp.como('');
select public.registrar_visita('00000000-0000-4000-8000-00000000000a');
select public.registrar_visita('00000000-0000-4000-8000-000000000001');
reset role;
do $$ begin
  assert not exists (select 1 from public.visitas where visitante = '00000000-0000-4000-8000-00000000000a'), 'tope de personas por día';
  assert (select entradas from public.visitas where visitante = '00000000-0000-4000-8000-000000000001' order by dia desc limit 1) = 3, 'la que estaba sigue sumando';
end $$;
