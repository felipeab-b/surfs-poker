-- Bucket público de avatares dos jogadores. Leitura pública, escrita só admin.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Avatares: leitura pública" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'avatars');

create policy "Avatares: admin envia" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (select public.is_admin()));

create policy "Avatares: admin atualiza" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (select public.is_admin()))
  with check (bucket_id = 'avatars' and (select public.is_admin()));

create policy "Avatares: admin apaga" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (select public.is_admin()));
