// create-booking — saves a booking request from the website and emails the hotel.
//
// Called by the booking page (src/site/bookingApi.js) with the project's
// publishable key. Prices are recalculated here from _shared/rates.json, so a
// visitor can't change what gets stored.
//
// Secrets (set with `npx supabase secrets set NAME=value`, see BACKEND.md):
//   RESEND_API_KEY   — from resend.com, for the alert email (optional; booking is still saved without it)
//   NOTIFY_EMAIL     — where booking alerts go (comma-separate several addresses)
//   EMAIL_FROM       — optional, e.g. "Hunza Orchard Heights <bookings@yourdomain.com>" once your domain is verified in Resend
//   ALLOWED_ORIGINS  — optional, comma-separated, e.g. "https://hunzaorchardheights.com,https://hoh.vercel.app"

import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { type Booking, effectiveRates, freeTypes, type RoomRequest, str, validate, validateRequest } from "../_shared/booking.ts";

/* ---------------- CORS ---------------- */

const allowed = (Deno.env.get("ALLOWED_ORIGINS") ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  const allowOrigin = allowed.length === 0 ? "*" : allowed.includes(origin) ? origin : allowed[0];
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

const json = (body: unknown, status = 200) => Response.json(body, { status });

/* ---------------- email ---------------- */

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pkr = (n: number) => `PKR ${n.toLocaleString("en-US")}`;
const pretty = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });

async function sendAlert(b: Booking): Promise<boolean> {
  const key = Deno.env.get("RESEND_API_KEY");
  const to = (Deno.env.get("NOTIFY_EMAIL") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!key || to.length === 0) return false;

  const waNumber = b.guest_phone.replace(/\D/g, "").replace(/^0/, "92");
  const rows: [string, string][] = [
    ["Reference", b.ref],
    ["Room", `${b.room_name} × ${b.rooms}`],
    ["Check-in", pretty(b.check_in)],
    ["Check-out", `${pretty(b.check_out)} (${b.nights} night${b.nights > 1 ? "s" : ""})`],
    ["Guests", `${b.adults} adult${b.adults > 1 ? "s" : ""}${b.children ? `, ${b.children} child${b.children > 1 ? "ren" : ""}` : ""}`],
    ["Estimated total", pkr(b.total_pkr)],
    [`Deposit (${b.total_pkr ? Math.round((b.deposit_pkr / b.total_pkr) * 100) : 0}%)`, pkr(b.deposit_pkr)],
    ["Name", b.guest_name],
    ["Phone", b.guest_phone],
    ["Email", b.guest_email],
    ["Special requests", b.special_request ?? "—"],
  ];

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;color:#222222">
      <h2 style="margin:0 0 4px">New booking request</h2>
      <p style="margin:0 0 18px;color:#6b6462">Check availability, then reply to the guest on WhatsApp.</p>
      <table style="border-collapse:collapse;width:100%">
        ${rows.map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;border-bottom:1px solid #eee;color:#6b6462;white-space:nowrap">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #eee"><b>${esc(v)}</b></td></tr>`).join("")}
      </table>
      <p style="margin:22px 0">
        <a href="https://wa.me/${waNumber}" style="background:#221e1f;color:#fff;padding:12px 18px;border-radius:999px;text-decoration:none">Reply on WhatsApp</a>
      </p>
      <p style="color:#6b6462;font-size:13px">Update the status in Supabase → Table Editor → bookings.</p>
    </div>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: Deno.env.get("EMAIL_FROM") || "Hunza Orchard Heights <onboarding@resend.dev>",
        to,
        reply_to: b.guest_email,
        subject: `New booking ${b.ref} · ${b.room_name} · ${pretty(b.check_in)}`,
        html,
      }),
    });
    if (!res.ok) console.error("Resend error", res.status, await res.text());
    return res.ok;
  } catch (err) {
    console.error("Resend request failed", err);
    return false;
  }
}

/* ---------------- email to the guest ---------------- */

// deno-lint-ignore no-explicit-any
type Obj = Record<string, any>;
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");

const HOTEL_NAME = "Hunza Orchard Heights";

/* Sends the guest a copy of everything they booked.
   Needs RESEND_API_KEY, and EMAIL_FROM on a domain verified in Resend — Resend's
   test sender (onboarding@resend.dev) can only email the Resend account owner. */
async function sendGuestEmail(b: Booking, contactRow: unknown): Promise<boolean> {
  const key = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("EMAIL_FROM");
  if (!key || !from) return false;

  const contact = obj(contactRow);
  const hotelPhone = clean(contact.phone);
  const hotelWa = clean(contact.whatsapp).replace(/\D/g, "");
  const hotelEmail = clean(contact.email);

  // The website puts "From: City, Country" and "Preferred contact: X" before the guest's own requests
  const lines = (b.special_request ?? "").split("\n");
  const take = (label: string) => {
    if (!lines[0]?.startsWith(`${label}:`)) return "";
    return lines.shift()!.slice(label.length + 1).trim();
  };
  const fromPlace = take("From");
  const preferred = take("Preferred contact");
  const requests = lines.join("\n").trim();
  const [city, ...countryParts] = fromPlace.split(",");
  const country = countryParts.join(",").trim();

  const section = (title: string, rows: [string, string][]) => `
    <h3 style="margin:26px 0 6px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#8a7049">${esc(title)}</h3>
    <table style="border-collapse:collapse;width:100%">
      ${rows.map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;border-bottom:1px solid #eee;color:#6b6462;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;white-space:pre-line"><b>${esc(v)}</b></td></tr>`).join("")}
    </table>`;


  const html = `
    <div style="font-family:Arial,sans-serif;max-width:580px;margin:0 auto;color:#222222;line-height:1.5">
      <p style="margin:0 0 4px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#8a7049">${HOTEL_NAME}</p>
      <h2 style="margin:0 0 10px;font-size:26px">Reservation received — thank you, ${esc(b.guest_name.split(" ")[0])}</h2>
      <p style="margin:0 0 18px;color:#4f4947">
        We have received your reservation. Our team will check availability and contact you${preferred ? ` by ${esc(preferred.toLowerCase())}` : ""} to confirm it.
        Please keep your booking reference.
      </p>
      <div style="background:#221e1f;color:#fff;border-radius:10px;padding:16px 20px">
        <span style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;opacity:.75">Booking reference</span><br>
        <b style="font-size:24px;letter-spacing:.06em">${esc(b.ref)}</b>
      </div>
      ${section("Room", [
        ["Room", `${b.room_name}${b.rooms > 1 ? ` × ${b.rooms}` : ""}`],
        ["Check-in", `${pretty(b.check_in)} (from 2:00 PM)`],
        ["Check-out", `${pretty(b.check_out)} (by 12:00 noon)`],
        ["Nights", String(b.nights)],
        ["Guests", `${b.adults} adult${b.adults > 1 ? "s" : ""}${b.children ? `, ${b.children} child${b.children > 1 ? "ren" : ""}` : ""}`],
        ["Rooms", String(b.rooms)],
      ])}
      ${section("Guest information", [
        ["Name", b.guest_name],
        ...(country ? [["Country / Region", country] as [string, string]] : []),
        ...(city.trim() ? [["City", city.trim()] as [string, string]] : []),
        ...(requests ? [["Special requests", requests] as [string, string]] : []),
      ])}
      ${section("Contact info", [
        ["Mobile number", b.guest_phone],
        ["Email", b.guest_email],
        ...(preferred ? [["Contact me by", preferred] as [string, string]] : []),
      ])}
      ${section("Price", [
        ["Estimated total", `${pkr(b.total_pkr)} (breakfast & taxes included)`],
      ])}
      <p style="margin-top:22px;color:#6b6462;font-size:14px">No payment is needed now. Our team will contact you to confirm your reservation.</p>
      <h3 style="margin:26px 0 6px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#8a7049">Questions?</h3>
      <p style="margin:0;color:#4f4947">
        ${hotelPhone ? `Call us: <b>${esc(hotelPhone)}</b><br>` : ""}
        ${hotelWa ? `WhatsApp: <a href="https://wa.me/${hotelWa}" style="color:#8a7049">chat with us</a><br>` : ""}
        ${hotelEmail ? `Email: <a href="mailto:${esc(hotelEmail)}" style="color:#8a7049">${esc(hotelEmail)}</a>` : "Or simply reply to this email."}
      </p>
      <p style="margin-top:26px;color:#948d8a;font-size:12px">Free cancellation up to 7 days before arrival. ${HOTEL_NAME}, Hunza, Gilgit-Baltistan, Pakistan.</p>
    </div>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [b.guest_email],
        ...(hotelEmail ? { reply_to: hotelEmail } : {}),
        subject: `Your reservation ${b.ref} · ${b.room_name} · ${pretty(b.check_in)}`,
        html,
      }),
    });
    if (!res.ok) console.error("Guest email error", res.status, await res.text());
    return res.ok;
  } catch (err) {
    console.error("Guest email failed", err);
    return false;
  }
}

/* ---------------- room request alert ---------------- */

async function sendRequestAlert(r: RoomRequest): Promise<boolean> {
  const key = Deno.env.get("RESEND_API_KEY");
  const to = (Deno.env.get("NOTIFY_EMAIL") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!key || to.length === 0) return false;

  const waNumber = r.guest_phone.replace(/\D/g, "").replace(/^0/, "92");
  const rows: [string, string][] = [
    ["Wanted", `${r.room_name} × ${r.rooms}`],
    ["Check-in", pretty(r.check_in)],
    ["Check-out", pretty(r.check_out)],
    ["Guests", `${r.adults} adult${r.adults > 1 ? "s" : ""}${r.children ? `, ${r.children} child${r.children > 1 ? "ren" : ""}` : ""}`],
    ["Name", r.guest_name],
    ["Phone", r.guest_phone],
    ["Email", r.guest_email ?? "—"],
    ["Message", r.message ?? "—"],
    ["Still free for these dates", r.available.length ? r.available.join(", ") : "Nothing — the hotel is full"],
  ];
  const intro = r.reason === "sold_out"
    ? "This guest tried to book, but the room type filled up before they finished. Their booking was not saved."
    : "This guest asked about a room type that is fully booked for their dates.";

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;color:#222222">
      <h2 style="margin:0 0 4px">Room request: ${esc(r.room_name)} is fully booked</h2>
      <p style="margin:0 0 18px;color:#6b6462">${intro} Contact them and offer another room or other dates.</p>
      <table style="border-collapse:collapse;width:100%">
        ${rows.map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;border-bottom:1px solid #eee;color:#6b6462;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #eee;white-space:pre-line"><b>${esc(v)}</b></td></tr>`).join("")}
      </table>
      <p style="margin:22px 0">
        <a href="https://wa.me/${waNumber}" style="background:#221e1f;color:#fff;padding:12px 18px;border-radius:999px;text-decoration:none">Reply on WhatsApp</a>
      </p>
      <p style="color:#6b6462;font-size:13px">Also listed in the hotel panel under Reservation → Room Requests.</p>
    </div>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: Deno.env.get("EMAIL_FROM") || "Hunza Orchard Heights <onboarding@resend.dev>",
        to,
        ...(r.guest_email ? { reply_to: r.guest_email } : {}),
        subject: `Room request · ${r.room_name} full · ${pretty(r.check_in)} · ${r.guest_name}`,
        html,
      }),
    });
    if (!res.ok) console.error("Resend error", res.status, await res.text());
    return res.ok;
  } catch (err) {
    console.error("Resend request failed", err);
    return false;
  }
}

/* ---------------- handler ---------------- */

const handler = withSupabase({ auth: ["publishable"] }, async (req, ctx) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  let input: Record<string, unknown>;
  try {
    input = await req.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  // Honeypot: real visitors never see or fill this field; bots often do.
  if (str(input.website, 200)) return json({ ok: true, ref: str(input.ref, 20) });

  const db = ctx.supabaseAdmin;

  // Current room types, prices and seasonal offers from /admin (falls back to rates.json)
  const { data: rows } = await db.from("site_content").select("key,value").in("key", ["rates", "rooms", "seasons", "contact"]);
  const content = Object.fromEntries((rows ?? []).map((r: { key: string; value: unknown }) => [r.key, r.value]));

  const live = effectiveRates(content);

  // Rooms taken per room type on the busiest night of the stay
  const takenFor = async (checkIn: string, checkOut: string): Promise<Record<string, number>> => {
    const { data, error } = await db.rpc("rooms_taken", { p_check_in: checkIn, p_check_out: checkOut });
    if (error) console.error("rooms_taken failed", error);
    return Object.fromEntries(((data ?? []) as { type_id: string; taken: number }[]).map((r) => [r.type_id, r.taken]));
  };

  const saveRequest = async (r: RoomRequest) => {
    // Don't save the same request twice in a row
    const recent = new Date(Date.now() - 10 * 60_000).toISOString();
    const { count: same } = await db
      .from("room_requests")
      .select("id", { count: "exact", head: true })
      .eq("guest_phone", r.guest_phone)
      .eq("room_id", r.room_id)
      .eq("check_in", r.check_in)
      .gte("created_at", recent);
    if ((same ?? 0) > 0) return true;
    const { error: reqError } = await db.from("room_requests").insert(r);
    if (reqError) {
      console.error("Room request insert failed", reqError);
      return false;
    }
    await sendRequestAlert(r);
    return true;
  };

  /* ----- "Ask us about this room" (room type is full) ----- */
  if (input.kind === "room-request") {
    const { request, error: reqErr } = validateRequest(input, undefined, content);
    if (!request) return json({ error: reqErr }, 400);

    const since = new Date(Date.now() - 10 * 60_000).toISOString();
    const { count } = await db
      .from("room_requests")
      .select("id", { count: "exact", head: true })
      .eq("guest_phone", request.guest_phone)
      .gte("created_at", since);
    if ((count ?? 0) >= 3) return json({ error: "Too many requests. Please message us on WhatsApp." }, 429);

    const taken = await takenFor(request.check_in, request.check_out);
    const saved = await saveRequest({ ...request, available: freeTypes(live, taken, request.rooms) });
    return saved ? json({ ok: true }) : json({ error: "Could not send your request." }, 500);
  }

  /* ----- booking ----- */
  const { booking, error } = validate(input, undefined, content);
  if (!booking) return json({ error }, 400);

  // Simple flood protection: at most 3 requests per phone number in 10 minutes.
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const { count } = await db
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("guest_phone", booking.guest_phone)
    .gte("created_at", since);
  if ((count ?? 0) >= 3) return json({ error: "Too many requests. Please message us on WhatsApp." }, 429);

  // Saved only if the room type still has enough free rooms on every night
  const { data: result, error: insertError } = await db.rpc("reserve_booking", {
    p_booking: booking,
    p_units: live.rooms[booking.room_id].units,
  });
  if (insertError) {
    if (insertError.code === "23505") return json({ error: "Duplicate reference." }, 409);
    console.error("Insert failed", insertError);
    return json({ error: "Could not save the booking." }, 500);
  }

  if (result === "sold_out") {
    // Pass the guest on to the team so they can offer something else
    const taken = await takenFor(booking.check_in, booking.check_out);
    await saveRequest({
      room_id: booking.room_id,
      room_name: booking.room_name,
      rooms: booking.rooms,
      check_in: booking.check_in,
      check_out: booking.check_out,
      adults: booking.adults,
      children: booking.children,
      guest_name: booking.guest_name,
      guest_phone: booking.guest_phone,
      guest_email: booking.guest_email,
      message: booking.special_request,
      reason: "sold_out",
      available: freeTypes(live, taken, booking.rooms),
    });
    return json({ error: `${booking.room_name} is fully booked for these dates.`, code: "sold_out", taken }, 409);
  }

  const [emailed, guestEmailed] = await Promise.all([
    sendAlert(booking),
    sendGuestEmail(booking, content.contact),
  ]);
  if (emailed) await db.from("bookings").update({ email_sent: true }).eq("ref", booking.ref);

  return json({ ok: true, ref: booking.ref, total: booking.total_pkr, deposit: booking.deposit_pkr, guestEmailed });
});

export default {
  async fetch(req: Request, ...rest: unknown[]): Promise<Response> {
    const cors = corsHeaders(req);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    // deno-lint-ignore no-explicit-any
    const res: Response = await (handler as any)(req, ...rest);
    const headers = new Headers(res.headers);
    Object.entries(cors).forEach(([k, v]) => headers.set(k, v));
    return new Response(res.body, { status: res.status, headers });
  },
};
