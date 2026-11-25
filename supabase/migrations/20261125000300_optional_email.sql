-- Walk-in and phone guests may not have an email address. The website
-- booking function still requires one; staff-entered bookings don't.
alter table public.bookings drop constraint if exists bookings_guest_email_check;
alter table public.bookings add constraint bookings_guest_email_check
  check (char_length(guest_email) <= 160);
