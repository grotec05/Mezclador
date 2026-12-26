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
-- Revisión: lo que sube alguien que no es el admin queda 'pendiente' (con el aporte entero en datos) hasta que el admin
-- lo aprueba o lo rechaza. Lo del admin, y todo lo de antes de la revisión, es 'publicado'.
alter table public.aportes add column if not exists estado text not null default 'publicado'
  check (estado in ('publicado', 'pendiente', 'aprobado', 'rechazado'));
alter table public.aportes add column if not exists datos jsonb;
alter table public.aportes add column if not exists revisado timestamptz;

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
create index if not exists aportes_pendientes on public.aportes(autor) where estado = 'pendiente';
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

-- ¿Entró con Discord? Una cuenta hecha con correo no alcanza: se pueden hacer muchas, y así se esquivaría un bloqueo.
-- app_metadata lo escribe solo Supabase; user_metadata lo puede cambiar cada uno, por eso no se mira.
-- 'custom:discord' es el ingreso que no pide el correo; 'discord', el de antes.
create or replace function public._con_discord() returns boolean
  language sql stable set search_path = ''
  as $$ select auth.uid() is not null and coalesce((auth.jwt() -> 'app_metadata' -> 'providers') ?| array['discord', 'custom:discord'], false) $$;
revoke all on function public._con_discord() from public, anon, authenticated;

-- El ingreso sin correo no trae full_name: trae el nombre visible (nickname) y el usuario (preferred_username).
create or replace function public._mi_nombre() returns text
  language sql stable set search_path = ''
  as $$ select coalesce(nullif(m ->> 'full_name', ''), nullif(m ->> 'name', ''), nullif(m ->> 'nickname', ''), nullif(m ->> 'preferred_username', ''))
        from (select auth.jwt() -> 'user_metadata' as m) x $$;
revoke all on function public._mi_nombre() from public, anon, authenticated;

-- Resultados sin repetir (gana el último de cada tropa), redondeados a 2 decimales, ordenados por % desc.
-- Un resultado puede traer "o": la otra tropa que podría ser (cuando dos tropas tienen la misma carta).
create or replace function public._canon(res jsonb) returns jsonb
  language sql immutable set search_path = ''
  as $$
  select coalesce(jsonb_agg(case when o is null then jsonb_build_object('t', t, 'p', p)
                                 else jsonb_build_object('t', t, 'p', p, 'o', o) end
                            order by p desc, t collate "C"), '[]'::jsonb)
  from (select distinct on (x.e ->> 't') x.e ->> 't' as t, round((x.e ->> 'p')::numeric, 2) as p,
               nullif(x.e ->> 'o', x.e ->> 't') as o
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

-- Aplica un aporte ya revisado (o del admin). Entrada: {tropas:[{nombre, img?, poder?}], mezclas:[{a:nombre, b:nombre, res:[{t:nombre, p, o?:nombre|null}]}]}.
-- Mezcla nueva → se publica. Igual a la que hay → no cambia. Distinta → reemplaza a la que hay (y se anota la anterior).
create or replace function public._aplicar(p_aporte bigint, datos jsonb) returns jsonb
  language plpgsql security definer set search_path = ''
  as $$
declare
  v_t jsonb; v_m jsonb; v_r jsonb; v_fila record; v_actual record;
  v_a text; v_b text; v_x text; v_o text; v_res jsonb;
  v_vistas jsonb := '{}'::jsonb;
  v_nuevas int := 0; v_iguales int := 0; v_reemp int := 0;
begin
  for v_t in select * from jsonb_array_elements(datos -> 'tropas') loop
    if v_t ? 'poder' and jsonb_typeof(v_t -> 'poder') <> 'null'
       and (jsonb_typeof(v_t -> 'poder') <> 'number' or (v_t ->> 'poder') !~ '^[0-9]{1,8}$') then
      raise exception 'El poder de "%" no es válido.', v_t ->> 'nombre';
    end if;
    perform public._tropa(p_aporte, v_t ->> 'nombre', v_t ->> 'img', (v_t ->> 'poder')::int);
  end loop;

  for v_m in select * from jsonb_array_elements(datos -> 'mezclas') loop
    if jsonb_typeof(v_m -> 'res') is distinct from 'array' or jsonb_array_length(v_m -> 'res') not between 1 and 60 then
      raise exception 'Cada mezcla tiene que tener entre 1 y 60 resultados (mezcla % + %).', v_m ->> 'a', v_m ->> 'b';
    end if;
    v_a := public._tropa(p_aporte, v_m ->> 'a', null);
    v_b := public._tropa(p_aporte, v_m ->> 'b', null);
    if v_a collate "C" > v_b collate "C" then v_x := v_a; v_a := v_b; v_b := v_x; end if;
    v_res := '[]'::jsonb;
    for v_r in select * from jsonb_array_elements(v_m -> 'res') loop
      if jsonb_typeof(v_r -> 'p') is distinct from 'number' or (v_r ->> 'p')::numeric not between 0 and 100 then
        raise exception 'Hay un porcentaje que no está entre 0 y 100 (mezcla % + %).', v_m ->> 'a', v_m ->> 'b';
      end if;
      v_x := public._tropa(p_aporte, v_r ->> 't', null);
      if jsonb_typeof(v_r -> 'o') = 'string' then
        v_o := public._tropa(p_aporte, v_r ->> 'o', null);
        if v_o = v_x then
          raise exception 'En la mezcla % + %, "%" no puede ser "o" de sí misma.', v_m ->> 'a', v_m ->> 'b', v_r ->> 't';
        end if;
        v_res := v_res || jsonb_build_array(jsonb_build_object('t', v_x, 'p', v_r -> 'p', 'o', v_o));
      elsif v_r ? 'o' and jsonb_typeof(v_r -> 'o') <> 'null' then
        raise exception 'Hay un resultado con una segunda tropa que no es un nombre (mezcla % + %).', v_m ->> 'a', v_m ->> 'b';
      elsif not (v_r ? 'o') then
        -- Sin "o" (por ejemplo, desde la app, que no la conoce): se mantiene la que ya está publicada. "o": null la borra.
        v_o := (select e ->> 'o' from public.mezclas m, jsonb_array_elements(m.res) e
                where m.clave = v_a || '+' || v_b and e ->> 't' = v_x and e ? 'o' limit 1);
        v_res := v_res || jsonb_build_array(jsonb_build_object('t', v_x, 'p', v_r -> 'p')
                                       || case when v_o is null then '{}'::jsonb else jsonb_build_object('o', v_o) end);
      else
        v_res := v_res || jsonb_build_array(jsonb_build_object('t', v_x, 'p', v_r -> 'p'));
      end if;
    end loop;
    v_vistas := v_vistas || jsonb_build_object(v_a || '+' || v_b, jsonb_build_object('a', v_a, 'b', v_b, 'res', public._canon(v_res)));
  end loop;

  for v_fila in select key as clave, value as m from jsonb_each(v_vistas) loop
    select res, aporte into v_actual from public.mezclas where clave = v_fila.clave;
    if not found then
      insert into public.mezclas(clave, a, b, res, aporte)
        values (v_fila.clave, v_fila.m ->> 'a', v_fila.m ->> 'b', v_fila.m -> 'res', p_aporte);
      insert into public.cambios(aporte, tabla, clave, antes) values (p_aporte, 'mezclas', v_fila.clave, null);
      v_nuevas := v_nuevas + 1;
    elsif public._canon(v_actual.res) = v_fila.m -> 'res' then
      v_iguales := v_iguales + 1;
    else
      insert into public.cambios(aporte, tabla, clave, antes)
        values (p_aporte, 'mezclas', v_fila.clave, jsonb_build_object('res', v_actual.res, 'aporte', v_actual.aporte));
      update public.mezclas set res = v_fila.m -> 'res', aporte = p_aporte where clave = v_fila.clave;
      v_reemp := v_reemp + 1;
    end if;
  end loop;

  return jsonb_build_object(
    'tropas_nuevas', (select count(*) from public.cambios where aporte = p_aporte and tabla = 'tropas' and antes is null),
    'tropas_cambiadas', (select count(distinct clave) from public.cambios where aporte = p_aporte and tabla = 'tropas' and antes is not null),
    'nuevas', v_nuevas, 'iguales', v_iguales, 'reemplazadas', v_reemp);
end $$;

-- Lo del admin se publica al instante. Lo de los demás queda pendiente entero hasta que el admin lo revise: se prueba
-- aplicarlo (para rechazar ya los datos inválidos y contar qué cambiaría) y se deshace la prueba. Si no cambia nada, no se guarda.
create or replace function public.aportar(datos jsonb) returns jsonb
  language plpgsql security definer set search_path = ''
  as $$
declare
  v_yo uuid := auth.uid();
  v_admin boolean;
  v_aporte bigint;
  v_resumen jsonb;
begin
  if v_yo is null or not public._con_discord() then raise exception 'Tienes que entrar con Discord para aportar.'; end if;
  if exists (select 1 from public.bloqueados where uid = v_yo) then raise exception 'Tu cuenta está bloqueada.'; end if;
  if jsonb_typeof(datos -> 'tropas') is distinct from 'array' or jsonb_typeof(datos -> 'mezclas') is distinct from 'array' then
    raise exception 'El aporte no tiene el formato esperado.';
  end if;
  -- El catálogo entero ocupa unos 200 KB: 2 MB sobra, y nadie puede llenar la base con textos enormes.
  if octet_length(datos::text) > 2 * 1024 * 1024 then raise exception 'El aporte es demasiado grande.'; end if;
  if jsonb_array_length(datos -> 'tropas') > 1000 then raise exception 'Demasiadas tropas en un aporte (máximo 1000).'; end if;
  if jsonb_array_length(datos -> 'mezclas') > 2000 then raise exception 'Demasiadas mezclas en un aporte (máximo 2000).'; end if;
  v_admin := public.es_admin();
  if not v_admin and (select count(*) from public.aportes where autor = v_yo and estado = 'pendiente') >= 20 then
    raise exception 'Ya tienes 20 aportes esperando revisión. Espera a que el admin los revise.';
  end if;

  insert into public.aportes(autor, autor_nombre, estado)
    values (v_yo, left(public._mi_nombre(), 80), case when v_admin then 'publicado' else 'pendiente' end)
    returning id into v_aporte;

  if v_admin then
    v_resumen := public._aplicar(v_aporte, datos);
    update public.aportes set resumen = v_resumen where id = v_aporte;
    return v_resumen || jsonb_build_object('aporte', v_aporte, 'pendiente', false);
  end if;

  begin
    v_resumen := public._aplicar(v_aporte, datos);
    raise exception using errcode = 'MZ001';  -- deshace la prueba
  exception when sqlstate 'MZ001' then null;
  end;
  if (v_resumen ->> 'nuevas')::int + (v_resumen ->> 'reemplazadas')::int
     + (v_resumen ->> 'tropas_nuevas')::int + (v_resumen ->> 'tropas_cambiadas')::int = 0 then
    delete from public.aportes where id = v_aporte;
    return v_resumen || jsonb_build_object('nada', true, 'pendiente', false);
  end if;
  update public.aportes set resumen = v_resumen, datos = jsonb_build_object('tropas', aportar.datos -> 'tropas', 'mezclas', aportar.datos -> 'mezclas')
    where id = v_aporte;
  return v_resumen || jsonb_build_object('aporte', v_aporte, 'pendiente', true);
end $$;

revoke all on function public._canon(jsonb), public._tropa(bigint, text, text, int), public._aplicar(bigint, jsonb) from public, anon, authenticated;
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
      'resumen', a.resumen, 'deshecho', a.deshecho, 'estado', a.estado,
      'bloqueado', exists (select 1 from public.bloqueados b where b.uid = a.autor)) order by a.id desc)
    from (select * from public.aportes order by id desc limit least(greatest(limite, 1), 500)) a), '[]'::jsonb);
end $$;

-- Los aportes que esperan revisión, del más viejo al más nuevo, con todo lo que trae cada uno.
create or replace function public.admin_revisar() returns jsonb
  language plpgsql security definer set search_path = ''
  as $$ begin
  perform public._solo_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', a.id, 'autor', a.autor, 'autor_nombre', a.autor_nombre, 'creado', a.creado,
      'resumen', a.resumen, 'datos', a.datos,
      'bloqueado', exists (select 1 from public.bloqueados b where b.uid = a.autor)) order by a.id)
    from (select * from public.aportes where estado = 'pendiente' order by id limit 50) a), '[]'::jsonb);
end $$;

-- Publica lo que el admin marcó de un aporte pendiente (índices desde 0 en datos.tropas y datos.mezclas) y descarta el resto.
-- Una tropa que usa una mezcla aprobada se crea aunque no esté marcada (sin su imagen ni su poder). Sin nada marcado es rechazar.
create or replace function public.aprobar_aporte(p_id bigint, p_mezclas int[], p_tropas int[]) returns jsonb
  language plpgsql security definer set search_path = ''
  as $$
declare
  v_ap public.aportes;
  v_datos jsonb;
  v_resumen jsonb;
begin
  perform public._solo_admin();
  select * into v_ap from public.aportes where id = p_id for update;
  if not found or v_ap.estado <> 'pendiente' then raise exception 'Ese aporte ya se revisó o ya no existe.'; end if;
  v_datos := jsonb_build_object(
    'tropas', coalesce((select jsonb_agg(x.e order by x.i) from jsonb_array_elements(v_ap.datos -> 'tropas') with ordinality x(e, i)
                        where (x.i - 1) = any(coalesce(p_tropas, '{}'))), '[]'::jsonb),
    'mezclas', coalesce((select jsonb_agg(x.e order by x.i) from jsonb_array_elements(v_ap.datos -> 'mezclas') with ordinality x(e, i)
                         where (x.i - 1) = any(coalesce(p_mezclas, '{}'))), '[]'::jsonb));
  if jsonb_array_length(v_datos -> 'tropas') + jsonb_array_length(v_datos -> 'mezclas') = 0 then
    update public.aportes set estado = 'rechazado', revisado = now() where id = p_id;
    return jsonb_build_object('rechazado', true);
  end if;
  v_resumen := public._aplicar(p_id, v_datos);
  update public.aportes set estado = 'aprobado', revisado = now(), resumen = v_resumen where id = p_id;
  return v_resumen;
end $$;

create or replace function public.rechazar_aporte(p_id bigint) returns void
  language plpgsql security definer set search_path = ''
  as $$ begin
  perform public._solo_admin();
  update public.aportes set estado = 'rechazado', revisado = now() where id = p_id and estado = 'pendiente';
end $$;

-- Borra lo que el aporte agregó y devuelve las imágenes, el poder y los % que había antes. Las tropas que crearon aportes
-- deshechos se borran cuando ya nada las usa. Hacerlo dos veces no tiene efecto.
create or replace function public.deshacer_aporte(p_id bigint) returns void
  language plpgsql security definer set search_path = ''
  as $$
declare v_c public.cambios;
begin
  perform public._solo_admin();
  if not exists (select 1 from public.aportes where id = p_id and not deshecho and estado in ('publicado', 'aprobado')) then
    return;
  end if;
  delete from public.mezclas m using public.cambios c
    where c.aporte = p_id and c.tabla = 'mezclas' and c.antes is null and m.clave = c.clave;
  -- Una mezcla que el aporte reemplazó vuelve a sus % de antes, si nadie la cambió después.
  update public.mezclas m set res = c.antes -> 'res', aporte = (c.antes ->> 'aporte')::bigint
    from public.cambios c
    where c.aporte = p_id and c.tabla = 'mezclas' and c.antes ? 'res' and m.clave = c.clave and m.aporte = p_id;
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
                      where m.a = t.id or m.b = t.id or m.res @> jsonb_build_array(jsonb_build_object('t', t.id))
                         or m.res @> jsonb_build_array(jsonb_build_object('o', t.id)))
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
  public.admin_aportes(int), public.deshacer_aporte(bigint), public.bloquear(uuid, boolean),
  public.admin_revisar(), public.aprobar_aporte(bigint, int[], int[]), public.rechazar_aporte(bigint) from public, anon;
grant execute on function public.admin_pendientes(), public.aprobar(bigint), public.rechazar(bigint),
  public.admin_aportes(int), public.deshacer_aporte(bigint), public.bloquear(uuid, boolean),
  public.admin_revisar(), public.aprobar_aporte(bigint, int[], int[]), public.rechazar_aporte(bigint) to authenticated;
grant execute on function public.es_admin() to anon, authenticated;

-- ───────────── Visitas ─────────────
-- Cuánta gente entra a la web. Cada navegador manda un número al azar; no se guarda nada más de nadie.
-- Solo el admin ve los números. Volver a pegarlo no borra lo contado.
create table if not exists public.visitas (
  dia date not null,
  visitante uuid not null,
  entradas int not null default 1 check (entradas > 0),
  primary key (dia, visitante)
);
create index if not exists visitas_visitante on public.visitas(visitante);
alter table public.visitas enable row level security;
revoke all on public.visitas from anon, authenticated;

-- El día de la web corta a la medianoche de Argentina.
create or replace function public._hoy() returns date
  language sql stable set search_path = ''
  as $$ select (now() at time zone 'America/Argentina/Buenos_Aires')::date $$;

-- Suma una entrada. La del admin no cuenta (y borra lo que ese navegador haya sumado antes de entrar con su cuenta).
-- Hasta 2000 personas por día, para que nadie llene la base a propósito.
create or replace function public.registrar_visita(p_visitante uuid) returns void
  language plpgsql security definer set search_path = ''
  as $$ begin
  if p_visitante is null then return; end if;
  if public.es_admin() then
    delete from public.visitas where visitante = p_visitante;
    return;
  end if;
  update public.visitas set entradas = least(entradas + 1, 10000) where dia = public._hoy() and visitante = p_visitante;
  if found or (select count(*) from public.visitas where dia = public._hoy()) >= 2000 then return; end if;
  insert into public.visitas(dia, visitante) values (public._hoy(), p_visitante)
    on conflict (dia, visitante) do update set entradas = least(public.visitas.entradas + 1, 10000);
end $$;

create or replace function public.admin_visitas() returns jsonb
  language plpgsql stable security definer set search_path = ''
  as $$ begin
  perform public._solo_admin();
  return (select jsonb_build_object(
      'hoy', count(distinct visitante) filter (where dia = public._hoy()),
      'semana', count(distinct visitante) filter (where dia > public._hoy() - 7),
      'mes', count(distinct visitante) filter (where dia > public._hoy() - 30),
      'total', count(distinct visitante))
    from public.visitas)
    || jsonb_build_object('dias', (
      select jsonb_agg(jsonb_build_object('dia', d.dia, 'personas', d.personas, 'entradas', d.entradas) order by d.dia desc)
      from (select public._hoy() - n as dia, count(v.visitante) as personas, coalesce(sum(v.entradas), 0) as entradas
            from generate_series(0, 6) n left join public.visitas v on v.dia = public._hoy() - n group by n) d));
end $$;

revoke all on function public._hoy() from public, anon, authenticated;
revoke all on function public.registrar_visita(uuid), public.admin_visitas() from public, anon;
grant execute on function public.registrar_visita(uuid) to anon, authenticated;
grant execute on function public.admin_visitas() to authenticated;

-- ───────────── Predictor ─────────────
-- Las reglas y los datos del predictor no están en la web ni en el repositorio: se cargan con un archivo aparte, que tiene el dueño.
-- La base los entrega solo a quien entró con Discord. Una cuenta hecha con correo no alcanza.
create table if not exists public.predictor_privado (
  uno boolean primary key default true check (uno),
  reglas text not null,
  datos jsonb not null,
  cambiado timestamptz not null default now()
);
alter table public.predictor_privado enable row level security;
revoke all on public.predictor_privado from anon, authenticated;

create or replace function public.predictor() returns jsonb
  language plpgsql stable security definer set search_path = ''
  as $$ begin
  if not public._con_discord() then raise exception 'Entra con Discord para usar el predictor.'; end if;
  if public.estoy_bloqueado() then raise exception 'Tu cuenta está bloqueada.'; end if;
  return (select jsonb_build_object('reglas', reglas, 'datos', datos) from public.predictor_privado);
end $$;
revoke all on function public.predictor() from public, anon;
grant execute on function public.predictor() to authenticated;
