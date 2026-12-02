-- =====================================================
-- ROOM AVAILABILITY + ROOM REQUESTS
--
-- 1. rooms_taken(check_in, check_out): for each room type, the most rooms
--    taken on any one night of the stay. The website uses it to show
--    "Fully booked" / "Only 1 left". It returns counts only — no guest data.
--    A booking holds rooms while it is new, confirmed, deposit_paid or
--    checked_in (the same rule as the hotel panel's Rooms View).
--
-- 2. reserve_booking(booking, units): saves a website booking only if the
--    room type still has enough free rooms. A lock per room type stops two
--    guests from taking the last room at the same moment.
--
-- 3. room_requests: guests who wanted a room type that was full. Staff see
--    them live in the hotel panel and contact the guest.
-- =====================================================

create or replace function public.rooms_taken(p_check_in date, p_check_out date)
returns table (type_id text, taken integer)
language sql
stable
security definer
set search_path = ''
as $$
  with numbers as (
    -- room number -> room type, from the room settings (site_content 'rooms')
    select distinct on (n.number) t.value ->> 'id' as type_id, n.number
    from public.site_content c
    cross join lateral jsonb_array_elements(case when jsonb_typeof(c.value) = 'array' then c.value else '[]'::jsonb end) t(value)
    cross join lateral jsonb_array_elements_text(case when jsonb_typeof(t.value -> 'rooms') = 'array' then t.value -> 'rooms' else '[]'::jsonb end) n(number)
    where c.key = 'rooms'
  ),
  nights as (
    select d::date as night
    from generate_series(p_check_in, p_check_out - 1, interval '1 day') d
    where p_check_out > p_check_in and p_check_out - p_check_in <= 62
  ),
  live as (
    select b.room_id, b.rooms, b.room_numbers, b.check_in, b.check_out
    from public.bookings b
    where b.status in ('new', 'confirmed', 'deposit_paid', 'checked_in')
      and b.check_in < p_check_out and p_check_in < b.check_out
  ),
  used as (
    -- rooms with a number assigned count under the type that number belongs to
    select coalesce(m.type_id, l.room_id) as type_id, n.night, count(distinct rn.number)::integer as cnt
    from nights n
    join live l on l.check_in <= n.night and n.night < l.check_out
    cross join lateral unnest(l.room_numbers) rn(number)
    left join numbers m on m.number = rn.number
    group by 1, 2
    union all
    -- rooms not given a number yet count under the booked type
    select l.room_id, n.night, sum(greatest(0, l.rooms - coalesce(cardinality(l.room_numbers), 0)))::integer
    from nights n
    join live l on l.check_in <= n.night and n.night < l.check_out
    group by 1, 2
  )
  select u.type_id, max(u.total)::integer
  from (select type_id, night, sum(cnt) as total from used group by 1, 2) u
  where u.total > 0
  group by u.type_id;
$$;

revoke all on function public.rooms_taken(date, date) from public;
grant execute on function public.rooms_taken(date, date) to anon, authenticated, service_role;

-- ---------- safe save for website bookings ----------
create or replace function public.reserve_booking(p_booking jsonb, p_units integer)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.bookings;
  v_taken integer;
begin
  b := jsonb_populate_record(null::public.bookings, p_booking);

  -- one booking at a time per room type
  perform pg_advisory_xact_lock(hashtext('reserve:' || b.room_id));

  select coalesce(max(t.taken), 0) into v_taken
  from public.rooms_taken(b.check_in, b.check_out) t
  where t.type_id = b.room_id;

  if v_taken + b.rooms > p_units then
    return 'sold_out';
  end if;

  insert into public.bookings (
    ref, room_id, room_name, rooms, check_in, check_out, nights, adults, children,
    total_pkr, deposit_pkr, guest_name, guest_phone, guest_email, special_request
  ) values (
    b.ref, b.room_id, b.room_name, b.rooms, b.check_in, b.check_out, b.nights, b.adults, b.children,
    b.total_pkr, b.deposit_pkr, b.guest_name, b.guest_phone, b.guest_email, b.special_request
  );
  return 'ok';
end;
$$;

revoke all on function public.reserve_booking(jsonb, integer) from public, anon, authenticated;
grant execute on function public.reserve_booking(jsonb, integer) to service_role;

-- ---------- room requests ----------
create table public.room_requests (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  status      text not null default 'new' check (status in ('new', 'contacted', 'booked', 'closed')),
  -- 'asked': guest pressed "Ask us about this room"; 'sold_out': the room filled up while they were booking
  reason      text not null default 'asked' check (reason in ('asked', 'sold_out')),

  room_id     text not null,
  room_name   text not null,
  rooms       smallint not null check (rooms between 1 and 3),
  check_in    date not null,
  check_out   date not null,
  adults      smallint not null check (adults between 1 and 12),
  children    smallint not null default 0 check (children between 0 and 8),

  guest_name  text not null check (char_length(guest_name) between 1 and 120),
  guest_phone text not null check (char_length(guest_phone) between 5 and 30),
  guest_email text check (guest_email is null or char_length(guest_email) <= 160),
  message     text check (message is null or char_length(message) <= 1000),
  -- room types that were still free for these dates when the guest asked
  available   text[] not null default '{}',

  staff_notes text,
  updated_at  timestamptz not null default now(),
  updated_by  text,

  constraint room_requests_dates check (check_out > check_in)
);

comment on table public.room_requests is 'Guests who wanted a room type that was fully booked. Contact them and offer another room or dates.';
comment on column public.room_requests.status is 'new → contacted → booked, or closed';

alter table public.room_requests enable row level security;

create index room_requests_created_at_idx on public.room_requests (created_at desc);
create index room_requests_phone_recent_idx on public.room_requests (guest_phone, created_at desc);

grant select, insert, update on table public.room_requests to service_role;
grant select, update, delete on table public.room_requests to authenticated;
revoke all on table public.room_requests from anon;

create policy "staff can read room requests"
  on public.room_requests for select to authenticated
  using (public.is_staff());

create policy "staff can update room requests"
  on public.room_requests for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "staff can delete room requests"
  on public.room_requests for delete to authenticated
  using (public.is_staff());

create or replace function public.room_requests_touch()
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

create trigger room_requests_touch
  before update on public.room_requests
  for each row execute function public.room_requests_touch();

alter publication supabase_realtime add table public.room_requests;
