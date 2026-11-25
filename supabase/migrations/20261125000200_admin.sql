-- =====================================================
-- ADMIN DASHBOARD
-- Staff sign in with Supabase Auth (email + password). Only people whose
-- email is in public.staff (and whose email is confirmed) can read or
-- change bookings. Everyone else — including signed-in non-staff — gets
-- nothing.
-- =====================================================

-- ---------- staff allow-list ----------
create table public.staff (
  email      text primary key check (email = lower(email) and position('@' in email) > 1),
  name       text not null default '',
  role       text not null default 'staff' check (role in ('owner', 'staff')),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

comment on table public.staff is
  'Who may use /admin. To add someone: add their email here, then create their login in Authentication → Users.';

insert into public.staff (email, name, role)
values ('alimujtabagb04@gmail.com', 'Owner', 'owner');

alter table public.staff enable row level security;

-- Is the signed-in user an active staff member with a confirmed email?
-- security definer so it can read auth.users and staff regardless of RLS.
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff s
    join auth.users u on lower(u.email) = s.email
    where u.id = auth.uid()
      and u.email_confirmed_at is not null
      and s.active
  );
$$;

revoke all on function public.is_staff() from public, anon;
grant execute on function public.is_staff() to authenticated;

-- Staff can see the staff list (to show names); only the owner changes it,
-- through the Supabase dashboard.
grant select on table public.staff to authenticated;
create policy "staff can read staff list"
  on public.staff for select to authenticated
  using (public.is_staff());

-- ---------- bookings: fields the front desk needs ----------
alter table public.bookings
  add column room_numbers text[] not null default '{}',
  add column source       text   not null default 'website'
             check (source in ('website', 'phone', 'whatsapp', 'walk_in', 'email', 'ota')),
  add column paid_pkr     integer not null default 0 check (paid_pkr >= 0),
  add column updated_at   timestamptz not null default now(),
  add column updated_by   text;

alter table public.bookings drop constraint bookings_status_check;
alter table public.bookings add constraint bookings_status_check
  check (status in ('new', 'confirmed', 'deposit_paid', 'checked_in', 'checked_out', 'cancelled', 'declined'));

comment on column public.bookings.status is
  'new → confirmed → deposit_paid → checked_in → checked_out, or cancelled / declined';
comment on column public.bookings.room_numbers is 'Room numbers assigned by the front desk, e.g. {401,402}';
comment on column public.bookings.paid_pkr is 'Amount received so far (deposit and/or balance)';

-- Keep updated_at / updated_by current on every change
create or replace function public.bookings_touch()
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

create trigger bookings_touch
  before update on public.bookings
  for each row execute function public.bookings_touch();

-- ---------- bookings: staff access ----------
grant select, insert, update on table public.bookings to authenticated;
grant usage, select on sequence public.bookings_id_seq to authenticated;

create policy "staff can read bookings"
  on public.bookings for select to authenticated
  using (public.is_staff());

create policy "staff can add bookings"
  on public.bookings for insert to authenticated
  with check (public.is_staff());

create policy "staff can update bookings"
  on public.bookings for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- No delete policy: bookings are cancelled, never deleted, so there's a history.

create index bookings_status_idx on public.bookings (status);

-- ---------- live updates in the dashboard ----------
-- Realtime respects the policies above, so only staff receive changes.
alter publication supabase_realtime add table public.bookings;
