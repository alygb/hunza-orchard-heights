/* =====================================================
   BOOKING API — saves each booking request to Supabase
   (supabase/functions/create-booking) so nothing is lost,
   even if the guest never presses Send in WhatsApp.

   Set these at build time (Vercel → Settings → Environment
   Variables, or a .env.production file for other hosts):
     VITE_SUPABASE_URL              e.g. https://abcdefgh.supabase.co
     VITE_SUPABASE_PUBLISHABLE_KEY  e.g. sb_publishable_...   (safe to be public)
   If they're missing, the site still works through WhatsApp only.
===================================================== */

const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const bookingApiEnabled = Boolean(URL && KEY);

/* Returns { ok: true } or { ok: false, error } — never throws */
export async function saveBooking(payload) {
  if (!bookingApiEnabled) return { ok: false, error: "disabled" };
  try {
    const res = await fetch(`${URL.replace(/\/+$/, "")}/functions/v1/create-booking`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: KEY },
      body: JSON.stringify(payload),
      keepalive: true, // finish sending even if the guest switches to WhatsApp
    });
    const data = await res.json().catch(() => ({}));
    return res.ok ? { ok: true, ...data } : { ok: false, error: data.error || `Error ${res.status}` };
  } catch {
    return { ok: false, error: "network" };
  }
}
