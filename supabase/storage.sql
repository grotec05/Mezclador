-- Imágenes que suben los jugadores: bucket público "imagenes" (máx. 2 MB, solo imágenes).
-- Pegar en el editor SQL de Supabase después de schema.sql.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('imagenes', 'imagenes', true, 2097152, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "subir imagenes" on storage.objects;
create policy "subir imagenes" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'imagenes'
    and name ~ '^[a-z0-9-]+\.(png|jpe?g|webp|gif)$'
    and not public.estoy_bloqueado()
  );
