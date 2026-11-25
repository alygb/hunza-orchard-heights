// Booking validation + server-side pricing. Shared so it can be unit-tested
// (supabase/functions/_shared/booking.test.ts) without a database.
import rates from "./rates.json" with { type: "json" };

export type Rate = { name: string; price: number; guests: number; units: number };
export const ROOMS = rates.rooms as Record<string, Rate>;
export const DEPOSIT_PERCENT: number = rates.depositPercent;


const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REF_RE = /^HOH-[A-Z0-9]{4,12}$/;

export const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const int = (v: unknown) => (Number.isInteger(Number(v)) ? Number(v) : NaN);

export function todayInPakistan(): string {
  return new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);
}

function nightsBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

export type Booking = {
  ref: string;
  room_id: string;
  room_name: string;
  rooms: number;
  check_in: string;
  check_out: string;
  nights: number;
  adults: number;
  children: number;
  total_pkr: number;
  deposit_pkr: number;
  guest_name: string;
  guest_phone: string;
  guest_email: string;
  special_request: string | null;
};

/* Prices / deposit % edited in /admin → Website (site_content key "rates") */
export type RatesOverride = { depositPercent?: unknown; rooms?: Record<string, unknown> } | null | undefined;

export function effectiveRates(override: RatesOverride): { rooms: Record<string, Rate>; depositPercent: number } {
  const rooms: Record<string, Rate> = {};
  for (const [id, rate] of Object.entries(ROOMS)) {
    const p = Number(override?.rooms?.[id]);
    rooms[id] = Number.isInteger(p) && p > 0 ? { ...rate, price: p } : rate;
  }
  const pct = Number(override?.depositPercent);
  return { rooms, depositPercent: Number.isInteger(pct) && pct >= 0 && pct <= 100 ? pct : DEPOSIT_PERCENT };
}

export function validate(
  input: Record<string, unknown>,
  today: string = todayInPakistan(),
  override?: RatesOverride,
): { booking?: Booking; error?: string } {
  const live = effectiveRates(override);
  const ref = str(input.ref, 20).toUpperCase();
  const roomId = str(input.roomId, 60);
  const checkIn = str(input.checkIn, 10);
  const checkOut = str(input.checkOut, 10);
  const adults = int(input.adults);
  const children = int(input.children ?? 0);
  const rooms = int(input.rooms ?? 1);
  const name = str(input.name, 120);
  const phone = str(input.phone, 30);
  const email = str(input.email, 160);
  const request = str(input.request, 1000);

  if (!REF_RE.test(ref)) return { error: "Invalid reference." };
  const rate = live.rooms[roomId];
  if (!rate) return { error: "Unknown room." };
  if (!DATE_RE.test(checkIn) || !DATE_RE.test(checkOut)) return { error: "Invalid dates." };
  if (checkIn < today) return { error: "Check-in date is in the past." };
  const nights = nightsBetween(checkIn, checkOut);
  if (!(nights >= 1 && nights <= 60)) return { error: "Stays must be 1 to 60 nights." };
  if (!(adults >= 1 && adults <= 12) || !(children >= 0 && children <= 8)) return { error: "Invalid number of guests." };
  if (!(rooms >= 1 && rooms <= Math.min(3, rate.units))) return { error: "Invalid number of rooms." };
  if (Math.ceil((adults + children) / rate.guests) > rooms) return { error: "Not enough rooms for this many guests." };
  if (!name) return { error: "Name is required." };
  if (phone.replace(/\D/g, "").length < 7) return { error: "A valid phone number is required." };
  if (!EMAIL_RE.test(email)) return { error: "A valid email is required." };

  const total = rate.price * nights * rooms;
  return {
    booking: {
      ref,
      room_id: roomId,
      room_name: rate.name,
      rooms,
      check_in: checkIn,
      check_out: checkOut,
      nights,
      adults,
      children,
      total_pkr: total,
      deposit_pkr: Math.round((total * live.depositPercent) / 100),
      guest_name: name,
      guest_phone: phone,
      guest_email: email,
      special_request: request || null,
    },
  };
}
