-- Borra los correos guardados de quienes entraron con Discord (2026-12-26). No se puede deshacer. Se puede volver a pegar.
-- No toca cuentas, nombres, aportes ni bloqueos. Una cuenta que no sea de Discord queda igual.
begin;

-- Por si alguien entró a último momento con el ingreso viejo: que siga con su misma cuenta.
insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  select provider_id, user_id, identity_data - 'email' - 'email_verified', 'custom:discord', last_sign_in_at, now(), now()
  from auth.identities where provider = 'discord'
  on conflict (provider_id, provider) do nothing;

update auth.users u set email = null, raw_user_meta_data = raw_user_meta_data - 'email'
  where (email is not null or raw_user_meta_data ? 'email')
    and exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'custom:discord')
    and not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider not in ('discord', 'custom:discord'));

update auth.identities i set identity_data = identity_data - 'email'
  where provider in ('discord', 'custom:discord') and identity_data ? 'email'
    and exists (select 1 from auth.users u where u.id = i.user_id and u.email is null);

-- El registro de entradas también anota el correo. Se saca el correo y queda el resto.
update auth.audit_log_entries a set payload = (a.payload::jsonb - 'actor_username' #- '{traits,user_email}' #- '{traits,email}')::json
  where exists (select 1 from auth.users u where u.id::text = a.payload ->> 'actor_id' and u.email is null)
    and (a.payload ->> 'actor_username' like '%@%' or a.payload -> 'traits' ->> 'user_email' is not null or a.payload -> 'traits' ->> 'email' is not null);

commit;

-- "correos" tiene que decir 0.
select (select count(distinct user_id) from auth.identities where provider = 'custom:discord') as cuentas,
  (select count(*) from auth.users u where (email is not null or raw_user_meta_data ? 'email')
    and exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'custom:discord'))
  + (select count(*) from auth.identities where provider in ('discord', 'custom:discord') and identity_data ? 'email') as correos;
