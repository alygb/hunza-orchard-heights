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
    return res.ok ? { ok: true, ...data } : { ok: false, error: data.error || `Error ${res.status}` };
  } catch {
    return { ok: false, error: "network" };
  }
}

/* Sends a guest review from the website form. It is stored in
   review_submissions and only shown once it is added to the published reviews.
   Returns { ok: true } or { ok: false, error } — never throws. */
export async function sendReview({ name, from, stars, text }) {
  if (!bookingApiEnabled) return { ok: false, error: "disabled" };
  try {
    const res = await fetch(`${URL.replace(/\/+$/, "")}/rest/v1/review_submissions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: KEY, Prefer: "return=minimal" },
      body: JSON.stringify({ name, from_place: from || null, stars, text }),
    });
    if (res.ok) return { ok: true };
    const data = await res.json().catch(() => ({}));
    return { ok: false, error: data.message || `Error ${res.status}` };
  } catch {
    return { ok: false, error: "network" };
  }
}
