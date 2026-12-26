-- Refuerzo de seguridad (2026-12-26). Se puede volver a pegar: no borra datos.
begin;

-- ¿Entró con Discord? Una cuenta hecha con correo no alcanza: se pueden hacer muchas, y así se esquivaría un bloqueo.
-- app_metadata lo escribe solo Supabase; user_metadata lo puede cambiar cada uno, por eso no se mira.
create or replace function public._con_discord() returns boolean
  language sql stable set search_path = ''
  as $$ select auth.uid() is not null and coalesce((auth.jwt() -> 'app_metadata' -> 'providers') ? 'discord', false) $$;
revoke all on function public._con_discord() from public, anon, authenticated;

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
    values (v_yo, left(auth.jwt() -> 'user_metadata' ->> 'full_name', 80), case when v_admin then 'publicado' else 'pendiente' end)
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

create or replace function public.predictor() returns jsonb
  language plpgsql stable security definer set search_path = ''
  as $$ begin
  if not public._con_discord() then raise exception 'Entra con Discord para usar el predictor.'; end if;
  if public.estoy_bloqueado() then raise exception 'Tu cuenta está bloqueada.'; end if;
  return (select jsonb_build_object('reglas', reglas, 'datos', datos) from public.predictor_privado);
end $$;

-- Imágenes que suben los jugadores: bucket público "imagenes" (máx. 2 MB, solo imágenes).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('imagenes', 'imagenes', true, 2097152, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Quién puede subir: el admin siempre; los demás, si entraron con Discord, no están bloqueados y no pasaron de 100 imágenes
-- en 24 horas (cada una pesa hasta 2 MB y el espacio es limitado).
create or replace function public.puedo_subir_imagen() returns boolean
  language sql stable security definer set search_path = ''
  as $$ select public.es_admin() or (public._con_discord() and not public.estoy_bloqueado()
    and (select count(*) from storage.objects where bucket_id = 'imagenes' and owner_id = auth.uid()::text
         and created_at > now() - interval '24 hours') < 100) $$;
revoke all on function public.puedo_subir_imagen() from public, anon;
grant execute on function public.puedo_subir_imagen() to authenticated;

drop policy if exists "subir imagenes" on storage.objects;
create policy "subir imagenes" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'imagenes'
    and name ~ '^[a-z0-9-]+\.(png|jpe?g|webp|gif)$'
    and public.puedo_subir_imagen()
  );

commit;

-- Tiene que dar: 0 permisos de más, 1 regla para imágenes, true.
select
  (select count(*) from information_schema.role_table_grants where table_schema = 'public' and grantee in ('anon', 'authenticated', 'PUBLIC')
     and not (table_name in ('tropas', 'mezclas') and privilege_type = 'SELECT')) as permisos_de_mas,
  (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects') as reglas_de_imagenes,
  (select bool_and(relrowsecurity) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r') as tablas_cerradas;
