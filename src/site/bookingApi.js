/* =====================================================
   BOOKING API — saves each booking request to Supabase
   (supabase/functions/create-booking) so nothing is lost,
   and the hotel team is emailed about it.

   The project URL and PUBLISHABLE key below are designed to be
   public (they only allow what the create-booking function allows),
   so they live in the code and the site works on any host with no
   settings. Never put the secret key here.
   To point a build at a different Supabase project, set
   VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY at build time.
===================================================== */

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://vpzwzzwpwhpabbttzsbw.supabase.co";
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_YKI8S2UaNNyDvPU9fyEXqw_Fi-UFbwW";

const URL = SUPABASE_URL;
const KEY = SUPABASE_KEY;

export const bookingApiEnabled = Boolean(URL && KEY);

/* Returns { ok: true } or { ok: false, error } — never throws */
export async function saveBooking(payload) {
  if (!bookingApiEnabled) return { ok: false, error: "disabled" };
  try {
    const res = await fetch(`${URL.replace(/\/+$/, "")}/functions/v1/create-booking`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: KEY },
      body: JSON.stringify(payload),
      keepalive: true, // finish sending even if the guest leaves the page
    });
    const data = await res.json().catch(() => ({}));
    return res.ok ? { ok: true, ...data } : { ...data, ok: false, error: data.error || `Error ${res.status}` };
  } catch {
    return { ok: false, error: "network" };
  }
}


/* Rooms already taken per room type for these dates (busiest night).
   Returns { roomId: count } or null when it can't be checked — the booking
   server checks again before saving, so null is never a reason to block. */
export async function fetchTaken(checkIn, checkOut) {
  if (!bookingApiEnabled || !checkIn || !checkOut) return null;
  try {
    const res = await fetch(`${URL.replace(/\/+$/, "")}/rest/v1/rpc/rooms_taken`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: KEY },
      body: JSON.stringify({ p_check_in: checkIn, p_check_out: checkOut }),
    });
    if (!res.ok) return null;
    const rows = await res.json();
    return Object.fromEntries(rows.map((r) => [r.type_id, r.taken]));
  } catch {
    return null;
  }
}

/* A guest asks the team about a fully booked room. Same reply shape as saveBooking. */
export const sendRoomRequest = (payload) => saveBooking({ ...payload, kind: "room-request" });
