-- Imágenes que suben los jugadores: bucket público "imagenes" (máx. 2 MB, solo imágenes).
-- Pegar en el editor SQL de Supabase después de schema.sql.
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
