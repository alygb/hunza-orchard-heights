import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "../site/bookingApi";
import { DEPOSIT, HOTEL, ROOM_TYPES, addDays, bookableRooms, formatPKR, nightsBetween, roomTypeName, stayTotal } from "../site/data";

/* =====================================================
   ADMIN — shared helpers
===================================================== */

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: "hoh-admin-auth" },
});

/* ---------- rooms ---------- */

/* Room types shown in the dashboard (hidden ones are left out) — read live, since
   /admin → Rooms can change them while the dashboard is open */
export const activeTypes = () => ROOM_TYPES.filter((c) => c.active);

export const allRooms = () =>
  activeTypes().flatMap((c) =>
    c.rooms.map((number) => ({ number, categoryId: c.id, categoryName: c.name, outOfService: c.outOfService.includes(number) }))
  );

/* Rooms that can be sold (out-of-service rooms don't count) */
export const sellableRoomCount = () => activeTypes().reduce((n, c) => n + bookableRooms(c), 0);

export const categoryName = roomTypeName;

/* ---------- statuses ---------- */

export const STATUS = {
  new: { label: "New request", tone: "amber" },
  confirmed: { label: "Confirmed", tone: "blue" },
  deposit_paid: { label: "Deposit paid", tone: "green" },
  checked_in: { label: "Checked in", tone: "pine" },
  checked_out: { label: "Checked out", tone: "grey" },
  cancelled: { label: "Cancelled", tone: "red" },
  declined: { label: "Rejected", tone: "red" },
};
export const STATUS_KEYS = Object.keys(STATUS);

/* Bookings that hold a room (new requests hold one tentatively) */
export const OCCUPYING = new Set(["confirmed", "deposit_paid", "checked_in"]);
export const HOLDING = new Set(["new", ...OCCUPYING]);

export const SOURCES = {
  website: "Website",
  phone: "Phone",
  whatsapp: "WhatsApp",
  walk_in: "Walk-in",
  email: "Email",
  ota: "Booking site (OTA)",
};

/* ---------- dates ---------- */

/* Today's date in Pakistan (UTC+5), as YYYY-MM-DD */
export const todayPK = () => new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);

export { addDays, nightsBetween };

export const shortDate = (iso) =>
  iso
    ? new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
    : "—";

export const dayLabel = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });

export const dateTime = (ts) =>
  new Date(ts).toLocaleString("en-GB", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi",
  });

/* Do two stays overlap? (check-out day is free for the next guest) */
export const overlaps = (a, b) => a.check_in < b.check_out && b.check_in < a.check_out;

/* Is the booking in the hotel on the night of `date`? */
export const coversNight = (b, date) => b.check_in <= date && date < b.check_out;

/* ---------- money ---------- */

export const pkr = formatPKR;
/* Prices and deposit % follow what's set in Website → Prices */
export const depositPercent = () => DEPOSIT.percent;
/* Total for a stay, including seasonal offers — same rules as the website and booking server */
export const priceFor = (roomId, checkIn, checkOut, rooms) =>
  stayTotal(ROOM_TYPES.find((c) => c.id === roomId), checkIn, checkOut, rooms);
export const depositFor = (total) => Math.round((total * DEPOSIT.percent) / 100);
export const balanceDue = (b) => Math.max(0, (b.total_pkr ?? 0) - (b.paid_pkr ?? 0));

/* ---------- references ---------- */

export const newRef = () => {
  const time = Date.now().toString(36).slice(-6);
  const rand = Math.random().toString(36).slice(2, 4).padEnd(2, "0");
  return `HOH-${time}${rand}`.toUpperCase();
};

/* ---------- room conflicts ---------- */

/* Other active bookings that already use one of these rooms on overlapping dates */
export function roomConflicts(booking, roomNumbers, all) {
  const out = [];
  for (const room of roomNumbers) {
    for (const other of all) {
      if (other.id === booking.id || !HOLDING.has(other.status)) continue;
      if (other.room_numbers?.includes(room) && overlaps(other, booking)) out.push({ room, other });
    }
  }
  return out;
}

/* ---------- room status for a date range ---------- */

/* Bookings (other than `excludeId`) that already have this room on overlapping dates */
export function roomBusyWith(number, checkIn, checkOut, bookings, excludeId) {
  if (!checkIn || !checkOut || checkOut <= checkIn) return [];
  const stay = { check_in: checkIn, check_out: checkOut };
  return bookings.filter(
    (b) => b.id !== excludeId && HOLDING.has(b.status) && b.room_numbers?.includes(number) && overlaps(b, stay)
  );
}

export function roomState(room, checkIn, checkOut, bookings, excludeId) {
  if (room.outOfService) return { kind: "oos", label: "Out of service" };
  const busy = roomBusyWith(room.number, checkIn, checkOut, bookings, excludeId);
  if (busy.length) {
    const b = busy[0];
    return { kind: "busy", label: `${b.guest_name.split(" ")[0]} · ${shortDate(b.check_in)}–${shortDate(b.check_out)}`, booking: b };
  }
  return { kind: "free", label: "Free" };
}

/* ---------- contacting guests ---------- */

export function waNumber(phone = "") {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = `92${d.slice(1)}`;
  return d;
}

export const guestWhatsApp = (phone, text = "") =>
  `https://wa.me/${waNumber(phone)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

const firstName = (name = "") => name.trim().split(/\s+/)[0] || "there";

export function guestMessages(b) {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const payLink = `${origin}/pay?ref=${encodeURIComponent(b.ref)}&total=${b.total_pkr}`;
  const stay = `${categoryName(b.room_id)} × ${b.rooms}, ${shortDate(b.check_in)} – ${shortDate(b.check_out)} (${b.nights} night${b.nights > 1 ? "s" : ""})`;
  return [
    {
      id: "confirm",
      label: "Room available · ask for deposit",
      text:
        `Assalam-o-Alaikum ${firstName(b.guest_name)}, thank you for choosing ${HOTEL.name}.\n\n` +
        `Good news — your room is available:\n${stay}\nTotal: ${pkr(b.total_pkr)} (breakfast & taxes included)\n\n` +
        `To confirm, please pay the ${DEPOSIT.percent}% deposit of ${pkr(b.deposit_pkr)} with reference ${b.ref}:\n${payLink}\n\n` +
        `Then send us a screenshot here. Thank you!`,
    },
    {
      id: "reminder",
      label: "Deposit reminder",
      text:
        `Assalam-o-Alaikum ${firstName(b.guest_name)}, a gentle reminder about your booking ${b.ref} (${stay}). ` +
        `We're holding the room for you — please pay the deposit of ${pkr(Math.max(0, b.deposit_pkr - b.paid_pkr))} to confirm it:\n${payLink}`,
    },
    {
      id: "confirmed",
      label: "Booking confirmed",
      text:
        `Assalam-o-Alaikum ${firstName(b.guest_name)}, we've received your payment — your booking ${b.ref} is confirmed!\n\n` +
        `${stay}\nCheck-in from 2:00 PM, check-out by 12:00 noon.\nBalance due on arrival: ${pkr(balanceDue(b))}\n\n` +
        `We look forward to welcoming you to Hunza.`,
    },
    {
      id: "unavailable",
      label: "Sorry, not available",
      text:
        `Assalam-o-Alaikum ${firstName(b.guest_name)}, thank you for your request ${b.ref}. ` +
        `Unfortunately ${categoryName(b.room_id)} isn't available for ${shortDate(b.check_in)} – ${shortDate(b.check_out)}. ` +
        `Would you like us to suggest another room or different dates?`,
    },
  ];
}
