-- This project doesn't expose new tables automatically, so grant access
-- explicitly. Only the server role (used by the create-booking function and
-- the dashboard) gets access; the public anon/authenticated roles get nothing.
grant select, insert, update on table public.bookings to service_role;
grant usage, select on sequence public.bookings_id_seq to service_role;
revoke all on table public.bookings from anon, authenticated;
