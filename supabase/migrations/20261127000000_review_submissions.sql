-- =====================================================
-- GUEST REVIEWS sent from the website's "Share your experience" form.
-- Visitors can only add a review (never read, change or delete one).
-- Nothing appears on the website until staff press Publish in
-- /admin → Website → Reviews, which copies it into site_content 'reviews'.
-- =====================================================

create table public.review_submissions (
  id          bigint generated always as identity primary key,
  name        text not null check (char_length(btrim(name)) between 1 and 60),
  from_place  text check (from_place is null or char_length(from_place) <= 60),
  stars       smallint not null check (stars between 1 and 5),
  text        text not null check (char_length(btrim(text)) between 10 and 1200),
  created_at  timestamptz not null default now()
);

comment on table public.review_submissions is 'Reviews sent by guests from the website, waiting for staff to publish or delete.';

alter table public.review_submissions enable row level security;

grant insert on table public.review_submissions to anon, authenticated;
grant select, delete on table public.review_submissions to authenticated;

create policy "anyone can send a review"
  on public.review_submissions for insert to anon, authenticated
  with check (true);

create policy "staff can read reviews"
  on public.review_submissions for select to authenticated
  using (public.is_staff());

create policy "staff can delete reviews"
  on public.review_submissions for delete to authenticated
  using (public.is_staff());

-- Simple flood protection: at most 30 new reviews per hour across the whole site.
create or replace function public.review_submissions_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.review_submissions where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Too many reviews right now. Please try again later.';
  end if;
  new.created_at := now();
  return new;
end;
$$;

revoke all on function public.review_submissions_limit() from public, anon, authenticated;

create trigger review_submissions_limit
  before insert on public.review_submissions
  for each row execute function public.review_submissions_limit();
