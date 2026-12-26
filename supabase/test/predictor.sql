-- Predictor: la base lo entrega solo a quien entró con Discord.
create or replace function pg_temp.como(claims jsonb) returns void language sql as $$
  select set_config('request.jwt.claims', claims::text, false)
$$;
create or replace function pg_temp.falla(sql text, esperado text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'debía fallar con "%": %', esperado, sql;
exception when others then
  if sqlerrm not like esperado || '%' then raise exception 'falló con "%" en vez de "%"', sqlerrm, esperado; end if;
end $$;
insert into public.predictor_privado(reglas, datos) values ('reglas de prueba', '{"tropas": {}}');

set role anon;
select pg_temp.falla('select public.predictor()', 'permission denied');
select pg_temp.falla('select * from public.predictor_privado', 'permission denied');

set role authenticated;
select pg_temp.como('{}');
select pg_temp.falla('select public.predictor()', 'Entra con Discord');
-- Cuenta hecha con correo, aunque diga "discord" en los datos que cada uno puede editar.
select pg_temp.como('{"sub": "11111111-1111-1111-1111-111111111111", "app_metadata": {"provider": "email", "providers": ["email"]}, "user_metadata": {"providers": ["discord"]}}');
select pg_temp.falla('select public.predictor()', 'Entra con Discord');
select pg_temp.falla('select * from public.predictor_privado', 'permission denied');
select pg_temp.falla('update public.predictor_privado set reglas = ''x''', 'permission denied');

select pg_temp.como('{"sub": "11111111-1111-1111-1111-111111111111", "app_metadata": {"provider": "discord", "providers": ["discord"]}}');
do $$ begin
  if public.predictor() ->> 'reglas' is distinct from 'reglas de prueba' then raise exception 'con Discord tenía que entregarlo'; end if;
end $$;
select pg_temp.falla('select * from public.predictor_privado', 'permission denied');
