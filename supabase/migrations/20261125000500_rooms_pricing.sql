-- =====================================================
-- Rooms + seasonal pricing managed from /admin
-- =====================================================

-- Two more website-content sections:
--   rooms   — room types (name, description, guests, views, photos, room numbers, out of service)
--   seasons — seasonal offers / surcharges on top of the base prices
alter table public.site_content drop constraint if exists site_content_key_check;
alter table public.site_content add constraint site_content_key_check
  check (key in ('contact', 'rates', 'roads', 'services', 'packages', 'reviews', 'rating', 'payment', 'rooms', 'seasons'));

-- ---------- room photos ----------
-- Public bucket: photos are shown on the website. Only staff can upload,
-- replace or delete them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-images', 'site-images', true, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "staff can upload site images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'site-images' and public.is_staff());

create policy "staff can replace site images"
  on storage.objects for update to authenticated
  using (bucket_id = 'site-images' and public.is_staff())
  with check (bucket_id = 'site-images' and public.is_staff());

create policy "staff can delete site images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'site-images' and public.is_staff());
