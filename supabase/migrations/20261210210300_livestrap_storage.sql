-- livestrap_ Storage: public Logo image bucket.
--
-- Why a bucket: the overlay re-reads its output on a timer for as long as it is
-- open in OBS. Image bytes embedded in `payload.imageUrl` would be re-sent on
-- every read. Logo images are uploaded here and `payload.imageUrl` only ever
-- holds a short URL (or an app path for built-in assets). Never a data: URL.
--
-- Uploads are for members only (core_product_access 'livestrap'). Guests use built-in
-- assets. There is no UPDATE or DELETE policy: files are immutable.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'livestrap-logo',
  'livestrap-logo',
  true,
  1500000,
  array['image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public URL reads work without a SELECT policy. Keep one so the Storage API
-- and the overlay <img> both stay readable if that changes.
create policy "livestrap-logo select public"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'livestrap-logo');

create policy "livestrap-logo insert member"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'livestrap-logo'
    and public.core_has_product('livestrap')
  );
