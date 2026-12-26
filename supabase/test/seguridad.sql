-- Cuentas de correo, aportes enormes, bloqueados e imágenes de más.
create or replace function pg_temp.como(uid text, proveedor text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated',
    'app_metadata', json_build_object('providers', json_build_array(proveedor)),
    'user_metadata', json_build_object('providers', json_build_array('discord')))::text, false)
$$;
create or replace function pg_temp.falla(sql text, esperado text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'debía fallar con "%": %', esperado, sql;
exception when others then
  if sqlerrm not like esperado || '%' then raise exception 'falló con "%" en vez de "%"', sqlerrm, esperado; end if;
end $$;
create or replace function pg_temp.foto(n text) returns text language sql as $$
  select format('insert into storage.objects(bucket_id, name, owner_id) values (''imagenes'', %L, auth.uid()::text)', n)
$$;
-- Lo mínimo del almacén de Supabase.
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (bucket_id text, name text, owner_id text, created_at timestamptz not null default now());
alter table storage.objects enable row level security;
grant usage on schema storage to anon, authenticated;
grant all on storage.objects to anon, authenticated;
\ir ../storage.sql
\ir ../storage.sql
insert into admins(uid) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
insert into bloqueados(uid) values ('22222222-2222-2222-2222-222222222222');

set role anon;
select pg_temp.falla(pg_temp.foto('a.png'), 'new row violates');
select pg_temp.falla('select public.puedo_subir_imagen()', 'permission denied');
set role authenticated;
select pg_temp.falla('select public._con_discord()', 'permission denied');

-- Cuenta de correo: ni aporta ni sube imágenes.
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'email');
select pg_temp.falla($$select public.aportar('{"tropas": [], "mezclas": []}')$$, 'Tienes que entrar con Discord');
select pg_temp.falla(pg_temp.foto('a.png'), 'new row violates');

-- Con Discord: sí, hasta 100 en un día, y no puede leer ni borrar las de nadie.
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'discord');
select public.aportar('{"tropas": [{"nombre": "Tropa de prueba"}], "mezclas": []}');
select pg_temp.falla($$select public.aportar(jsonb_build_object('mezclas', '[]'::jsonb, 'tropas', jsonb_build_array(jsonb_build_object('nombre', 'x', 'relleno', repeat('x', 2200000)))))$$, 'El aporte es demasiado grande');
do $$ begin for i in 1..100 loop execute pg_temp.foto('f' || i || '.png'); end loop; end $$;
select pg_temp.falla(pg_temp.foto('f101.png'), 'new row violates');
do $$ declare n int; begin
  if (select count(*) from storage.objects) <> 0 then raise exception 'no tenía que ver las imágenes'; end if;
  delete from storage.objects; get diagnostics n = row_count;
  if n <> 0 then raise exception 'no tenía que borrar'; end if;
end $$;

-- Bloqueado: nada.
select pg_temp.como('22222222-2222-2222-2222-222222222222', 'discord');
select pg_temp.falla(pg_temp.foto('b.png'), 'new row violates');
select pg_temp.falla('select public.predictor()', 'Tu cuenta está bloqueada');

-- El admin no tiene tope de imágenes.
select pg_temp.como('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'discord');
do $$ begin for i in 1..101 loop execute pg_temp.foto('g' || i || '.png'); end loop; end $$;
reset role;
update storage.objects set created_at = now() - interval '2 days';
set role authenticated;
select pg_temp.como('11111111-1111-1111-1111-111111111111', 'discord');
select pg_temp.foto('h.png') \gexec
