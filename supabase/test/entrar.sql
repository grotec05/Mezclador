-- Entrar con Discord sin pedir el correo: todos siguen con su cuenta.
insert into auth.identities(provider_id, user_id, identity_data, provider) values
  ('100', '11111111-1111-1111-1111-111111111111', '{"sub": "100", "full_name": "Ana", "email": "ana@prueba.test", "email_verified": true}', 'discord'),
  ('200', '22222222-2222-2222-2222-222222222222', '{"sub": "200", "full_name": "Beto", "email": "beto@prueba.test"}', 'discord'),
  ('300', '33333333-3333-3333-3333-333333333333', '{"sub": "300", "email": "c@prueba.test"}', 'email');
\ir ../entrar-sin-correo-2026-12-26.sql
\ir ../entrar-sin-correo-2026-12-26.sql
do $$ begin
  if (select count(*) from auth.identities where provider = 'custom:discord') <> 2 then raise exception 'tenían que quedar 2'; end if;
  if exists (select 1 from auth.identities n where provider = 'custom:discord' and (email is not null or identity_data ? 'email'
    or not exists (select 1 from auth.identities d where d.provider = 'discord' and d.provider_id = n.provider_id and d.user_id = n.user_id)))
    then raise exception 'copió el correo o cambió de cuenta'; end if;
  if (select count(*) from auth.identities) <> 5 then raise exception 'tocó otras filas'; end if;
end $$;
set role authenticated;
select set_config('request.jwt.claims', '{"sub": "44444444-4444-4444-4444-444444444444", "app_metadata": {"providers": ["custom:discord"]}, "user_metadata": {"preferred_username": "dani", "nickname": "Dani"}}', false);
select public.aportar('{"tropas": [{"nombre": "Tropa de prueba"}], "mezclas": []}');
reset role;
do $$ begin
  if (select autor_nombre from public.aportes order by id desc limit 1) is distinct from 'Dani' then raise exception 'no guardó el nombre'; end if;
end $$;
-- Otro ingreso propio cualquiera no alcanza.
set role authenticated;
select set_config('request.jwt.claims', '{"sub": "55555555-5555-5555-5555-555555555555", "app_metadata": {"providers": ["custom:otro", "email"]}, "user_metadata": {"providers": ["custom:discord"]}}', false);
do $$ begin
  perform public.aportar('{"tropas": [], "mezclas": []}');
  raise exception 'debía fallar';
exception when others then
  if sqlerrm not like 'Tienes que entrar con Discord%' then raise; end if;
end $$;
