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
import { type Booking, str, validate } from "../_shared/booking.ts";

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
    <div style="font-family:Arial,sans-serif;max-width:560px;color:#1b2620">
      <h2 style="margin:0 0 4px">New booking request</h2>
      <p style="margin:0 0 18px;color:#66706a">Check availability, then reply to the guest on WhatsApp.</p>
      <table style="border-collapse:collapse;width:100%">
        ${rows.map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;border-bottom:1px solid #eee;color:#66706a;white-space:nowrap">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #eee"><b>${esc(v)}</b></td></tr>`).join("")}
      </table>
      <p style="margin:22px 0">
        <a href="https://wa.me/${waNumber}" style="background:#1f3329;color:#fff;padding:12px 18px;border-radius:999px;text-decoration:none">Reply on WhatsApp</a>
      </p>
      <p style="color:#66706a;font-size:13px">Update the status in Supabase → Table Editor → bookings.</p>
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
  const { data: rows } = await db.from("site_content").select("key,value").in("key", ["rates", "rooms", "seasons"]);
  const content = Object.fromEntries((rows ?? []).map((r: { key: string; value: unknown }) => [r.key, r.value]));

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

  const { error: insertError } = await db.from("bookings").insert(booking);
  if (insertError) {
    if (insertError.code === "23505") return json({ error: "Duplicate reference." }, 409);
    console.error("Insert failed", insertError);
    return json({ error: "Could not save the booking." }, 500);
  }

  const emailed = await sendAlert(booking);
  if (emailed) await db.from("bookings").update({ email_sent: true }).eq("ref", booking.ref);

  return json({ ok: true, ref: booking.ref, total: booking.total_pkr, deposit: booking.deposit_pkr });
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
