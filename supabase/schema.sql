-- Mezclador de tropas: esquema de la web pública.
-- Pegar entero en el editor SQL de Supabase. Se puede volver a correr: no borra datos.
-- Toda escritura pasa por funciones "security definer"; el navegador solo puede leer tropas y mezclas.

create extension if not exists unaccent with schema extensions;

-- Sin tildes, sin espacios a los lados, en minúsculas (igual que L.norm en la app).
create or replace function public.norm(s text) returns text
  language sql immutable parallel safe
  set search_path = ''
  as $$ select lower(trim(extensions.unaccent('extensions.unaccent'::regdictionary, s))) $$;

create table if not exists public.tropas (
  id text collate "C" primary key check (id ~ '^[rw][0-9a-f]{10}$'),
  nombre text not null check (char_length(nombre) between 1 and 80),
  nombre_norm text generated always as (public.norm(nombre)) stored unique,
  img text check (img ~ '^(img|subidas)/[a-z0-9-]+\.(png|jpe?g|webp|gif)$'),
  creado timestamptz not null default now()
);
-- Datos de la enciclopedia del juego. gris: la imagen es la de una unidad que el dueño no tiene (se puede reemplazar).
alter table public.tropas add column if not exists poder int check (poder between 0 and 10000000);
alter table public.tropas add column if not exists grupo text check (char_length(grupo) between 1 and 80);
alter table public.tropas add column if not exists orden int;
alter table public.tropas add column if not exists gris boolean not null default false;

create table if not exists public.aportes (
  id bigserial primary key,
  autor uuid not null,
  autor_nombre text,
  creado timestamptz not null default now(),
  resumen jsonb not null default '{}',
  deshecho boolean not null default false
);

create table if not exists public.mezclas (
  clave text collate "C" primary key,
  a text collate "C" not null references public.tropas(id),
  b text collate "C" not null references public.tropas(id),
  res jsonb not null check (jsonb_typeof(res) = 'array'),
  aporte bigint references public.aportes(id),
  creado timestamptz not null default now(),
  check (a <= b and clave = a || '+' || b)
);

-- Qué cambió cada aporte, para poder deshacerlo. antes = null: la fila no existía.
create table if not exists public.cambios (
  id bigserial primary key,
  aporte bigint not null references public.aportes(id),
  tabla text not null check (tabla in ('tropas', 'mezclas')),
  clave text not null,
  antes jsonb
);

create table if not exists public.pendientes (
  id bigserial primary key,
  aporte bigint not null references public.aportes(id),
  clave text collate "C" not null,
  a text collate "C" not null,
  b text collate "C" not null,
  res jsonb not null,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aprobada', 'rechazada')),
  creado timestamptz not null default now()
);

create table if not exists public.admins (uid uuid primary key);
create table if not exists public.bloqueados (uid uuid primary key, creado timestamptz not null default now());

create index if not exists mezclas_a on public.mezclas(a);
create index if not exists mezclas_b on public.mezclas(b);
create index if not exists cambios_aporte on public.cambios(aporte);
create index if not exists pendientes_estado on public.pendientes(estado);

-- Permisos: lectura pública de tropas y mezclas; nada más es accesible directo.
alter table public.tropas enable row level security;
alter table public.mezclas enable row level security;
alter table public.aportes enable row level security;
alter table public.cambios enable row level security;
alter table public.pendientes enable row level security;
alter table public.admins enable row level security;
alter table public.bloqueados enable row level security;

revoke all on public.tropas, public.mezclas, public.aportes, public.cambios,
  public.pendientes, public.admins, public.bloqueados from anon, authenticated;
grant select on public.tropas, public.mezclas to anon, authenticated;

drop policy if exists lectura on public.tropas;
create policy lectura on public.tropas for select to anon, authenticated using (true);
drop policy if exists lectura on public.mezclas;
create policy lectura on public.mezclas for select to anon, authenticated using (true);

-- ───────────── Aportes ─────────────

create or replace function public.estoy_bloqueado() returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (select 1 from public.bloqueados where uid = auth.uid()) $$;

-- Resultados sin repetir (gana el último de cada tropa), redondeados a 2 decimales, ordenados por % desc.
create or replace function public._canon(res jsonb) returns jsonb
  language sql immutable set search_path = ''
  as $$
  select coalesce(jsonb_agg(jsonb_build_object('t', t, 'p', p) order by p desc, t collate "C"), '[]'::jsonb)
  from (select distinct on (x.e ->> 't') x.e ->> 't' as t, round((x.e ->> 'p')::numeric, 2) as p
        from jsonb_array_elements(res) with ordinality as x(e, i)
        order by x.e ->> 't', x.i desc) s
  $$;

-- Busca la tropa por nombre (sin tildes ni mayúsculas); si no está la crea. Anota en cambios lo que hizo.
-- A una tropa que ya está le pone la imagen si no tiene o si es gris, y el poder si no tiene; nunca pisa lo demás.
drop function if exists public._tropa(bigint, text, text);
create or replace function public._tropa(p_aporte bigint, p_nombre text, p_img text, p_poder int default null) returns text
  language plpgsql security definer set search_path = ''
  as $$
declare
  v_fila public.tropas;
  v_id text;
begin
  p_nombre := trim(p_nombre);
  if p_nombre is null or char_length(p_nombre) not between 1 and 80 then
    raise exception 'Hay una tropa con nombre vacío o de más de 80 letras.';
  end if;
  p_img := nullif(p_img, '');
  if p_img is not null and p_img !~ '^subidas/[a-z0-9-]+\.(png|jpe?g|webp|gif)$' then
    raise exception 'La imagen de "%" no es válida.', p_nombre;
  end if;
  if p_poder is not null and p_poder not between 0 and 10000000 then
    raise exception 'El poder de "%" no es válido.', p_nombre;
  end if;
  select * into v_fila from public.tropas where nombre_norm = public.norm(p_nombre);
  if found then
    if p_img is not null and (v_fila.img is null or v_fila.gris) then
      insert into public.cambios(aporte, tabla, clave, antes)
        values (p_aporte, 'tropas', v_fila.id, jsonb_build_object('img', v_fila.img, 'gris', v_fila.gris));
      update public.tropas set img = p_img, gris = false where id = v_fila.id;
    end if;
    if p_poder is not null and v_fila.poder is null then
      insert into public.cambios(aporte, tabla, clave, antes) values (p_aporte, 'tropas', v_fila.id, jsonb_build_object('poder', null));
      update public.tropas set poder = p_poder where id = v_fila.id;
    end if;
    return v_fila.id;
  end if;
  loop
    v_id := 'w' || substr(md5(gen_random_uuid()::text), 1, 10);
    exit when not exists (select 1 from public.tropas where id = v_id);
  end loop;
  insert into public.tropas(id, nombre, img, poder) values (v_id, p_nombre, p_img, p_poder);
  insert into public.cambios(aporte, tabla, clave, antes) values (p_aporte, 'tropas', v_id, null);
  return v_id;
end $$;

-- Entrada: {tropas:[{nombre, img?, poder?}], mezclas:[{a:nombre, b:nombre, res:[{t:nombre, p}]}]}.
-- Mezcla nueva → se publica. Igual a la que hay → no cambia. Distinta → queda pendiente para el admin.
create or replace function public.aportar(datos jsonb) returns jsonb
  language plpgsql security definer set search_path = ''
  as $$
declare
  v_yo uuid := auth.uid();
  v_aporte bigint;
  v_t jsonb; v_m jsonb; v_r jsonb; v_fila record;
  v_a text; v_b text; v_x text; v_res jsonb; v_actual jsonb;
  v_vistas jsonb := '{}'::jsonb;
  v_nuevas int := 0; v_iguales int := 0; v_pend int := 0;
  v_resumen jsonb;
begin
  if v_yo is null then raise exception 'Tienes que entrar con Discord para aportar.'; end if;
  if exists (select 1 from public.bloqueados where uid = v_yo) then raise exception 'Tu cuenta está bloqueada.'; end if;
  if jsonb_typeof(datos -> 'tropas') is distinct from 'array' or jsonb_typeof(datos -> 'mezclas') is distinct from 'array' then
    raise exception 'El aporte no tiene el formato esperado.';
  end if;
  if jsonb_array_length(datos -> 'tropas') > 1000 then raise exception 'Demasiadas tropas en un aporte (máximo 1000).'; end if;
  if jsonb_array_length(datos -> 'mezclas') > 2000 then raise exception 'Demasiadas mezclas en un aporte (máximo 2000).'; end if;

  insert into public.aportes(autor, autor_nombre)
    values (v_yo, left(auth.jwt() -> 'user_metadata' ->> 'full_name', 80)) returning id into v_aporte;

  for v_t in select * from jsonb_array_elements(datos -> 'tropas') loop
    if v_t ? 'poder' and jsonb_typeof(v_t -> 'poder') <> 'null'
       and (jsonb_typeof(v_t -> 'poder') <> 'number' or (v_t ->> 'poder') !~ '^[0-9]{1,8}$') then
      raise exception 'El poder de "%" no es válido.', v_t ->> 'nombre';
    end if;
    perform public._tropa(v_aporte, v_t ->> 'nombre', v_t ->> 'img', (v_t ->> 'poder')::int);
  end loop;

  for v_m in select * from jsonb_array_elements(datos -> 'mezclas') loop
    if jsonb_typeof(v_m -> 'res') is distinct from 'array' or jsonb_array_length(v_m -> 'res') not between 1 and 60 then
      raise exception 'Cada mezcla tiene que tener entre 1 y 60 resultados (mezcla % + %).', v_m ->> 'a', v_m ->> 'b';
    end if;
    v_a := public._tropa(v_aporte, v_m ->> 'a', null);
    v_b := public._tropa(v_aporte, v_m ->> 'b', null);
    if v_a collate "C" > v_b collate "C" then v_x := v_a; v_a := v_b; v_b := v_x; end if;
    v_res := '[]'::jsonb;
    for v_r in select * from jsonb_array_elements(v_m -> 'res') loop
      if jsonb_typeof(v_r -> 'p') is distinct from 'number' or (v_r ->> 'p')::numeric not between 0 and 100 then
        raise exception 'Hay un porcentaje que no está entre 0 y 100 (mezcla % + %).', v_m ->> 'a', v_m ->> 'b';
      end if;
      v_res := v_res || jsonb_build_array(jsonb_build_object('t', public._tropa(v_aporte, v_r ->> 't', null), 'p', v_r -> 'p'));
    end loop;
    v_vistas := v_vistas || jsonb_build_object(v_a || '+' || v_b, jsonb_build_object('a', v_a, 'b', v_b, 'res', public._canon(v_res)));
  end loop;

  for v_fila in select key as clave, value as m from jsonb_each(v_vistas) loop
    select res into v_actual from public.mezclas where clave = v_fila.clave;
    if not found then
      insert into public.mezclas(clave, a, b, res, aporte)
        values (v_fila.clave, v_fila.m ->> 'a', v_fila.m ->> 'b', v_fila.m -> 'res', v_aporte);
      insert into public.cambios(aporte, tabla, clave, antes) values (v_aporte, 'mezclas', v_fila.clave, null);
      v_nuevas := v_nuevas + 1;
    elsif public._canon(v_actual) = v_fila.m -> 'res' then
      v_iguales := v_iguales + 1;
    else
      if not exists (select 1 from public.pendientes
                     where clave = v_fila.clave and estado = 'pendiente' and res = v_fila.m -> 'res') then
        insert into public.pendientes(aporte, clave, a, b, res)
          values (v_aporte, v_fila.clave, v_fila.m ->> 'a', v_fila.m ->> 'b', v_fila.m -> 'res');
      end if;
      v_pend := v_pend + 1;
    end if;
  end loop;

  v_resumen := jsonb_build_object(
    'tropas_nuevas', (select count(*) from public.cambios where aporte = v_aporte and tabla = 'tropas' and antes is null),
    'nuevas', v_nuevas, 'iguales', v_iguales, 'pendientes', v_pend);
  update public.aportes set resumen = v_resumen where id = v_aporte;
  return v_resumen || jsonb_build_object('aporte', v_aporte);
end $$;

revoke all on function public._canon(jsonb), public._tropa(bigint, text, text, int) from public, anon, authenticated;
revoke all on function public.aportar(jsonb), public.estoy_bloqueado() from public, anon;
grant execute on function public.aportar(jsonb), public.estoy_bloqueado() to authenticated;

-- ───────────── Admin ─────────────
-- Para darte de alta como admin (una sola vez, con tu id que muestra la página Admin):
--   insert into public.admins(uid) values ('TU-ID');

create or replace function public.es_admin() returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (select 1 from public.admins where uid = auth.uid()) $$;

create or replace function public._solo_admin() returns void
  language plpgsql stable security definer set search_path = ''
  as $$ begin
    if not public.es_admin() then raise exception 'Solo el admin puede hacer esto.'; end if;
  end $$;

create or replace function public.admin_pendientes() returns jsonb
  language plpgsql security definer set search_path = ''
  as $$ begin
  perform public._solo_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id, 'clave', p.clave, 'a', p.a, 'b', p.b, 'res', p.res,
      'actual', (select m.res from public.mezclas m where m.clave = p.clave),
      'autor', ap.autor, 'autor_nombre', ap.autor_nombre, 'creado', p.creado) order by p.id)
    from public.pendientes p join public.aportes ap on ap.id = p.aporte
    where p.estado = 'pendiente'), '[]'::jsonb);
end $$;

create or replace function public.aprobar(p_id bigint) returns void
  language plpgsql security definer set search_path = ''
  as $$
declare v_p public.pendientes;
begin
  perform public._solo_admin();
  select * into v_p from public.pendientes where id = p_id and estado = 'pendiente';
  if not found then raise exception 'Ese pendiente ya no existe o ya se revisó.'; end if;
  if (select count(*) from public.tropas where id in (v_p.a, v_p.b)) < (case when v_p.a = v_p.b then 1 else 2 end)
     or exists (select 1 from jsonb_array_elements(v_p.res) e where not exists (select 1 from public.tropas t where t.id = e ->> 't')) then
    raise exception 'Alguna tropa de esta mezcla ya no existe. Recházala.';
  end if;
  insert into public.mezclas(clave, a, b, res, aporte) values (v_p.clave, v_p.a, v_p.b, v_p.res, v_p.aporte)
    on conflict (clave) do update set res = excluded.res;
  update public.pendientes set estado = 'aprobada' where id = p_id;
end $$;

create or replace function public.rechazar(p_id bigint) returns void
  language plpgsql security definer set search_path = ''
  as $$ begin
  perform public._solo_admin();
  update public.pendientes set estado = 'rechazada' where id = p_id and estado = 'pendiente';
end $$;

create or replace function public.admin_aportes(limite int default 50) returns jsonb
  language plpgsql security definer set search_path = ''
  as $$ begin
  perform public._solo_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', a.id, 'autor', a.autor, 'autor_nombre', a.autor_nombre, 'creado', a.creado,
      'resumen', a.resumen, 'deshecho', a.deshecho,
      'bloqueado', exists (select 1 from public.bloqueados b where b.uid = a.autor)) order by a.id desc)
    from (select * from public.aportes order by id desc limit least(greatest(limite, 1), 500)) a), '[]'::jsonb);
end $$;

-- Borra lo que el aporte agregó y devuelve las imágenes y el poder que había antes. Las tropas que crearon aportes
-- deshechos se borran cuando ya nada las usa. Hacerlo dos veces no tiene efecto.
create or replace function public.deshacer_aporte(p_id bigint) returns void
  language plpgsql security definer set search_path = ''
  as $$
declare v_c public.cambios;
begin
  perform public._solo_admin();
  if not exists (select 1 from public.aportes where id = p_id and not deshecho) then return; end if;
  delete from public.mezclas m using public.cambios c
    where c.aporte = p_id and c.tabla = 'mezclas' and c.antes is null and m.clave = c.clave;
  -- Cada cambio guarda solo lo que tocó (img y gris, o poder). Uno por uno: una tropa puede tener dos.
  for v_c in select * from public.cambios where aporte = p_id and tabla = 'tropas' and antes is not null order by id desc loop
    update public.tropas t set
        img = case when v_c.antes ? 'img' then v_c.antes ->> 'img' else t.img end,
        gris = case when v_c.antes ? 'gris' then (v_c.antes ->> 'gris')::boolean else t.gris end,
        poder = case when v_c.antes ? 'poder' then (v_c.antes ->> 'poder')::int else t.poder end
      where t.id = v_c.clave;
  end loop;
  update public.pendientes set estado = 'rechazada' where aporte = p_id and estado = 'pendiente';
  update public.aportes set deshecho = true where id = p_id;
  -- Las unidades de la enciclopedia (con orden) nunca se borran, aunque las haya creado antes un aporte.
  delete from public.tropas t
    where t.id in (select c.clave from public.cambios c join public.aportes a on a.id = c.aporte
                   where a.deshecho and c.tabla = 'tropas' and c.antes is null)
      and t.orden is null
      and not exists (select 1 from public.mezclas m
                      where m.a = t.id or m.b = t.id or m.res @> jsonb_build_array(jsonb_build_object('t', t.id)))
      and not exists (select 1 from public.pendientes p where p.estado = 'pendiente'
                      and (p.a = t.id or p.b = t.id or p.res @> jsonb_build_array(jsonb_build_object('t', t.id))));
end $$;

create or replace function public.bloquear(p_uid uuid, si boolean) returns void
  language plpgsql security definer set search_path = ''
  as $$ begin
  perform public._solo_admin();
  if si then insert into public.bloqueados(uid) values (p_uid) on conflict do nothing;
  else delete from public.bloqueados where uid = p_uid; end if;
end $$;

revoke all on function public._solo_admin() from public, anon, authenticated;
revoke all on function public.admin_pendientes(), public.aprobar(bigint), public.rechazar(bigint),
  public.admin_aportes(int), public.deshacer_aporte(bigint), public.bloquear(uuid, boolean) from public, anon;
grant execute on function public.admin_pendientes(), public.aprobar(bigint), public.rechazar(bigint),
  public.admin_aportes(int), public.deshacer_aporte(bigint), public.bloquear(uuid, boolean) to authenticated;
grant execute on function public.es_admin() to anon, authenticated;
