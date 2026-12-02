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

/* =====================================================
   Live prices from /admin (site_content):
     rates   { depositPercent, rooms: { id: price } }
     rooms   [{ id, name, guests, rooms: ["501"], outOfService: ["502"], active }]
     seasons [{ name, start: "YYYY-MM-DD", end: "YYYY-MM-DD", percent: -25, rooms: [] }]
   Anything missing or malformed falls back to rates.json.
===================================================== */
export type Season = { name: string; start: string; end: string; percent: number; rooms: string[] };
export type SiteContent = { rates?: unknown; rooms?: unknown; seasons?: unknown } | null | undefined;
export type LiveRates = { rooms: Record<string, Rate>; depositPercent: number; seasons: Season[] };

// deno-lint-ignore no-explicit-any
const isObj = (v: unknown): v is Record<string, any> => !!v && typeof v === "object" && !Array.isArray(v);

export function effectiveRates(content: SiteContent): LiveRates {
  const c = isObj(content) ? content : {};
  const rates = isObj(c.rates) ? c.rates : {};
  const prices = isObj(rates.rooms) ? rates.rooms : {};

  // Room types: the dashboard list replaces the defaults when it exists
  let types: Record<string, Rate> = { ...ROOMS };
  if (Array.isArray(c.rooms)) {
    types = {};
    for (const r of c.rooms) {
      if (!isObj(r) || typeof r.id !== "string" || r.active === false) continue;
      const numbers: string[] = Array.isArray(r.rooms) ? r.rooms.filter((x: unknown) => typeof x === "string") : [];
      const out: string[] = Array.isArray(r.outOfService) ? r.outOfService : [];
      const guests = Number(r.guests);
      types[r.id] = {
        name: str(r.name, 80) || ROOMS[r.id]?.name || r.id,
        guests: Number.isInteger(guests) && guests > 0 ? guests : (ROOMS[r.id]?.guests ?? 2),
        units: numbers.filter((n) => !out.includes(n)).length,
        price: ROOMS[r.id]?.price ?? 0,
      };
    }
  }

  const live: Record<string, Rate> = {};
  for (const [id, rate] of Object.entries(types)) {
    const p = Number(prices[id]);
    const price = Number.isInteger(p) && p > 0 ? p : rate.price;
    if (price > 0 && rate.units > 0) live[id] = { ...rate, price };
  }

  const seasons: Season[] = Array.isArray(c.seasons)
    ? c.seasons
      .filter((x: unknown) => isObj(x) && DATE_RE.test(String(x.start)) && DATE_RE.test(String(x.end)))
      .map((x: Record<string, unknown>) => ({
        name: str(x.name, 80),
        start: String(x.start),
        end: String(x.end),
        percent: Math.max(-90, Math.min(300, Number(x.percent) || 0)),
        rooms: Array.isArray(x.rooms) ? x.rooms.filter((r) => typeof r === "string") as string[] : [],
      }))
      .filter((x: Season) => x.start <= x.end && x.percent !== 0)
    : [];

  const pct = Number(rates.depositPercent);
  return {
    rooms: live,
    depositPercent: Number.isInteger(pct) && pct >= 0 && pct <= 100 ? pct : DEPOSIT_PERCENT,
    seasons,
  };
}

const addDay = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/* Price for one room on one night: the first matching seasonal offer applies */
export function nightlyPrice(base: number, roomId: string, date: string, seasons: Season[]): number {
  const s = seasons.find((x) => x.start <= date && date <= x.end && (x.rooms.length === 0 || x.rooms.includes(roomId)));
  return s ? Math.round(base * (1 + s.percent / 100)) : base;
}

export function stayTotal(base: number, roomId: string, checkIn: string, nights: number, rooms: number, seasons: Season[]): number {
  let sum = 0;
  for (let i = 0; i < nights; i++) sum += nightlyPrice(base, roomId, addDay(checkIn, i), seasons);
  return sum * rooms;
}

export function validate(
  input: Record<string, unknown>,
  today: string = todayInPakistan(),
  content?: SiteContent,
): { booking?: Booking; error?: string } {
  const live = effectiveRates(content);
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

  const total = stayTotal(rate.price, roomId, checkIn, nights, rooms, live.seasons);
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

/* =====================================================
   Room requests — a guest asks about a room type that is fully booked.
   Same stay details as a booking; email is optional, no price is stored.
===================================================== */
export type RoomRequest = {
  room_id: string;
  room_name: string;
  rooms: number;
  check_in: string;
  check_out: string;
  adults: number;
  children: number;
  guest_name: string;
  guest_phone: string;
  guest_email: string | null;
  message: string | null;
  reason: "asked" | "sold_out";
  available: string[];
};

export function validateRequest(
  input: Record<string, unknown>,
  today: string = todayInPakistan(),
  content?: SiteContent,
): { request?: Omit<RoomRequest, "available">; error?: string } {
  const live = effectiveRates(content);
  const roomId = str(input.roomId, 60);
  const checkIn = str(input.checkIn, 10);
  const checkOut = str(input.checkOut, 10);
  const adults = int(input.adults);
  const children = int(input.children ?? 0);
  const rooms = int(input.rooms ?? 1);
  const name = str(input.name, 120);
  const phone = str(input.phone, 30);
  const email = str(input.email, 160);
  const message = str(input.message, 1000);

  const rate = live.rooms[roomId];
  if (!rate) return { error: "Unknown room." };
  if (!DATE_RE.test(checkIn) || !DATE_RE.test(checkOut)) return { error: "Invalid dates." };
  if (checkIn < today) return { error: "Check-in date is in the past." };
  const nights = nightsBetween(checkIn, checkOut);
  if (!(nights >= 1 && nights <= 60)) return { error: "Stays must be 1 to 60 nights." };
  if (!(adults >= 1 && adults <= 12) || !(children >= 0 && children <= 8)) return { error: "Invalid number of guests." };
  if (!(rooms >= 1 && rooms <= 3)) return { error: "Invalid number of rooms." };
  if (!name) return { error: "Name is required." };
  if (phone.replace(/\D/g, "").length < 7) return { error: "A valid phone number is required." };
  if (email && !EMAIL_RE.test(email)) return { error: "Please check your email address." };

  return {
    request: {
      room_id: roomId,
      room_name: rate.name,
      rooms,
      check_in: checkIn,
      check_out: checkOut,
      adults,
      children,
      guest_name: name,
      guest_phone: phone,
      guest_email: email || null,
      message: message || null,
      reason: "asked",
    },
  };
}

/* Room types with enough free rooms for this many rooms, given rooms_taken() */
export function freeTypes(live: LiveRates, taken: Record<string, number>, rooms = 1): string[] {
  return Object.entries(live.rooms)
    .filter(([id, r]) => r.units - (taken[id] ?? 0) >= rooms)
    .map(([, r]) => r.name);
}
