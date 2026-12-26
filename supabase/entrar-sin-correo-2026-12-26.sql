-- Entrar con Discord sin pedir el correo (2026-12-26). Se puede volver a pegar: no borra datos.
-- Antes hay que crear en Supabase el ingreso custom:discord.
begin;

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

-- Cada persona que ya entró sigue con su misma cuenta: se la reconoce por su número de Discord. El correo no se copia.
insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  select provider_id, user_id, identity_data - 'email' - 'email_verified', 'custom:discord', last_sign_in_at, now(), now()
  from auth.identities where provider = 'discord'
  on conflict (provider_id, provider) do nothing;

commit;

-- Las dos cantidades tienen que ser iguales.
select count(*) as cuentas,
  count(*) filter (where exists (select 1 from auth.identities n
    where n.provider = 'custom:discord' and n.provider_id = d.provider_id and n.user_id = d.user_id)) as listas
from auth.identities d where d.provider = 'discord';
