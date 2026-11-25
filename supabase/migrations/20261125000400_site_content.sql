-- =====================================================
-- WEBSITE CONTENT edited from /admin → Website.
-- One row per section; value is JSON. The public website reads it
-- (it's what visitors see anyway); only staff can change it.
-- =====================================================

create table public.site_content (
  key        text primary key
             check (key in ('contact', 'rates', 'roads', 'services', 'packages', 'reviews', 'rating', 'payment')),
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);

comment on table public.site_content is 'Website content edited in /admin → Website. Missing rows fall back to the defaults in the code.';

alter table public.site_content enable row level security;

grant select on table public.site_content to anon, authenticated, service_role;
grant insert, update on table public.site_content to authenticated;

create policy "anyone can read website content"
  on public.site_content for select to anon, authenticated
  using (true);

create policy "staff can add website content"
  on public.site_content for insert to authenticated
  with check (public.is_staff());

create policy "staff can change website content"
  on public.site_content for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create or replace function public.site_content_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(auth.jwt() ->> 'email', new.updated_by);
  return new;
end;
$$;

create trigger site_content_touch
  before insert or update on public.site_content
  for each row execute function public.site_content_touch();
