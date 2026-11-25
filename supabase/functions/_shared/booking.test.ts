// Run: npx deno@2 test supabase/functions/_shared/booking.test.ts
import { assertEquals } from "jsr:@std/assert@1";
import { validate } from "./booking.ts";

const TODAY = "2026-11-25";
const base = {
  ref: "HOH-AB12CD",
  roomId: "deluxe-plus",
  checkIn: "2026-12-01",
  checkOut: "2026-12-03",
  adults: 2,
  children: 0,
  rooms: 1,
  name: "Test Guest",
  phone: "+92 300 1234567",
  email: "guest@example.com",
  request: "",
};

Deno.test("valid booking is priced on the server", () => {
  const { booking, error } = validate({ ...base, total: 1 /* ignored */ }, TODAY);
  assertEquals(error, undefined);
  assertEquals(booking?.nights, 2);
  assertEquals(booking?.total_pkr, 26000 * 2);
  assertEquals(booking?.deposit_pkr, 26000);
  assertEquals(booking?.room_name, "Deluxe Plus");
  assertEquals(booking?.special_request, null);
});

Deno.test("multiple rooms multiply the price", () => {
  const { booking } = validate({ ...base, adults: 4, rooms: 2 }, TODAY);
  assertEquals(booking?.total_pkr, 26000 * 2 * 2);
});

Deno.test("rejects bad input", () => {
  const bad: [Record<string, unknown>, string][] = [
    [{ roomId: "penthouse" }, "Unknown room."],
    [{ ref: "<script>" }, "Invalid reference."],
    [{ checkIn: "2026-11-20" }, "Check-in date is in the past."],
    [{ checkOut: "2026-12-01" }, "Stays must be 1 to 60 nights."],
    [{ adults: 4, rooms: 1 }, "Not enough rooms for this many guests."],
    [{ rooms: 4 }, "Invalid number of rooms."],
    [{ email: "nope" }, "A valid email is required."],
    [{ phone: "12" }, "A valid phone number is required."],
    [{ name: "   " }, "Name is required."],
  ];
  for (const [change, message] of bad) {
    assertEquals(validate({ ...base, ...change }, TODAY).error, message, JSON.stringify(change));
  }
});

Deno.test("prices and deposit set in the dashboard are used", () => {
  const { booking } = validate(base, TODAY, { depositPercent: 30, rooms: { "deluxe-plus": 28000 } });
  assertEquals(booking?.total_pkr, 28000 * 2);
  assertEquals(booking?.deposit_pkr, Math.round(28000 * 2 * 0.3));
});

Deno.test("bad dashboard values fall back to defaults", () => {
  const { booking } = validate(base, TODAY, { depositPercent: "lots", rooms: { "deluxe-plus": -5 } });
  assertEquals(booking?.total_pkr, 26000 * 2);
  assertEquals(booking?.deposit_pkr, 26000);
});

Deno.test("long text is trimmed, not rejected", () => {
  const { booking } = validate({ ...base, request: "x".repeat(5000) }, TODAY);
  assertEquals(booking?.special_request?.length, 1000);
});
