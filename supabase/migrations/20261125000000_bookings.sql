-- Booking requests sent from the website.
-- Row Level Security is ON with no policies, so the public (browser) can
-- neither read nor write this table directly. Only the create-booking
-- Edge Function (admin access) inserts rows; staff view them in the
-- Supabase dashboard (Table Editor → bookings).

create table public.bookings (
  id              bigint generated always as identity primary key,
  ref             text        not null unique check (ref ~ '^HOH-[A-Z0-9]{4,12}$'),
  created_at      timestamptz not null default now(),
  status          text        not null default 'new'
                  check (status in ('new', 'confirmed', 'deposit_paid', 'cancelled', 'declined')),

  room_id         text        not null,
  room_name       text        not null,
  rooms           smallint    not null check (rooms between 1 and 3),
  check_in        date        not null,
  check_out       date        not null,
  nights          smallint    not null check (nights between 1 and 60),
  adults          smallint    not null check (adults between 1 and 12),
  children        smallint    not null default 0 check (children between 0 and 8),

  total_pkr       integer     not null check (total_pkr >= 0),
  deposit_pkr     integer     not null check (deposit_pkr >= 0),

  guest_name      text        not null check (char_length(guest_name) between 1 and 120),
  guest_phone     text        not null check (char_length(guest_phone) between 5 and 30),
  guest_email     text        not null check (char_length(guest_email) between 5 and 160),
  special_request text                 check (char_length(special_request) <= 1000),

  staff_notes     text,
  email_sent      boolean     not null default false,

  constraint check_out_after_check_in check (check_out > check_in)
);

comment on table public.bookings is 'Booking requests from the website. Update status as you confirm and receive deposits.';
comment on column public.bookings.status is 'new → confirmed → deposit_paid, or cancelled / declined';
comment on column public.bookings.staff_notes is 'Free text for the team, e.g. payment method, arrival time.';

alter table public.bookings enable row level security;

create index bookings_created_at_idx on public.bookings (created_at desc);
create index bookings_check_in_idx   on public.bookings (check_in);
create index bookings_phone_recent_idx on public.bookings (guest_phone, created_at desc);
