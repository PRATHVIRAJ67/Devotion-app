-- Storage buckets.
--   kuladevata      private; each user reads/writes only objects under "<their uid>/".
--   card-templates  public read (share-card backgrounds); written only with the service role.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('kuladevata', 'kuladevata', false, 5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'image/heic']),
  ('card-templates', 'card-templates', true, 2097152,
    array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])
on conflict (id) do nothing;

create policy "kuladevata: users read their own photos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'kuladevata'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "kuladevata: users upload into their own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'kuladevata'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "kuladevata: users replace their own photos"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'kuladevata'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'kuladevata'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "kuladevata: users delete their own photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'kuladevata'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
