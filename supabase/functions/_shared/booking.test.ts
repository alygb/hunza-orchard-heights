// Run: npx deno@2 test supabase/functions/_shared/booking.test.ts
import { assertEquals } from "jsr:@std/assert@1";
import { effectiveRates, freeTypes, validate, validateRequest } from "./booking.ts";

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
  const { booking } = validate(base, TODAY, { rates: { depositPercent: 30, rooms: { "deluxe-plus": 28000 } } });
  assertEquals(booking?.total_pkr, 28000 * 2);
  assertEquals(booking?.deposit_pkr, Math.round(28000 * 2 * 0.3));
});

Deno.test("bad dashboard values fall back to defaults", () => {
  const { booking } = validate(base, TODAY, { rates: { depositPercent: "lots", rooms: { "deluxe-plus": -5 } } });
  assertEquals(booking?.total_pkr, 26000 * 2);
  assertEquals(booking?.deposit_pkr, 26000);
});

Deno.test("long text is trimmed, not rejected", () => {
  const { booking } = validate({ ...base, request: "x".repeat(5000) }, TODAY);
  assertEquals(booking?.special_request?.length, 1000);
});

Deno.test("seasonal offer applies only to the nights it covers", () => {
  // stay: Dec 1 + Dec 2; offer covers Dec 2 only, -25%
  const seasons = [{ name: "Winter", start: "2026-12-02", end: "2027-02-28", percent: -25, rooms: [] }];
  const { booking } = validate(base, TODAY, { seasons });
  assertEquals(booking?.total_pkr, 26000 + 19500);
});

Deno.test("offer limited to other room types doesn't apply", () => {
  const seasons = [{ name: "Suite deal", start: "2026-12-01", end: "2026-12-31", percent: -50, rooms: ["royal-suite"] }];
  assertEquals(validate(base, TODAY, { seasons }).booking?.total_pkr, 26000 * 2);
});

Deno.test("room types from the dashboard: inactive rejected, out-of-service reduces rooms, new type bookable", () => {
  const rooms = [
    { id: "deluxe-plus", name: "Deluxe Plus", guests: 2, rooms: ["401", "402"], outOfService: ["402"], active: true },
    { id: "deluxe-mountain-view", name: "Deluxe Mountain View", guests: 2, rooms: ["501"], active: false },
    { id: "garden-cottage", name: "Garden Cottage", guests: 3, rooms: ["G1"], active: true },
  ];
  const rates = { rooms: { "garden-cottage": 35000 } };
  assertEquals(validate({ ...base, rooms: 2, adults: 4 }, TODAY, { rooms, rates }).error, "Invalid number of rooms.");
  assertEquals(validate({ ...base, roomId: "deluxe-mountain-view" }, TODAY, { rooms, rates }).error, "Unknown room.");
  const { booking } = validate({ ...base, roomId: "garden-cottage", adults: 3 }, TODAY, { rooms, rates });
  assertEquals(booking?.room_name, "Garden Cottage");
  assertEquals(booking?.total_pkr, 35000 * 2);
});

Deno.test("new room type without a price can't be booked", () => {
  const rooms = [{ id: "new-type", name: "New", guests: 2, rooms: ["N1"], active: true }];
  assertEquals(validate({ ...base, roomId: "new-type" }, TODAY, { rooms }).error, "Unknown room.");
});

Deno.test("room request: email optional, phone required", () => {
  const { request, error } = validateRequest({ ...base, email: "", message: "Any room is fine" }, TODAY);
  assertEquals(error, undefined);
  assertEquals(request?.guest_email, null);
  assertEquals(request?.room_name, "Deluxe Plus");
  assertEquals(request?.message, "Any room is fine");
  assertEquals(validateRequest({ ...base, phone: "1" }, TODAY).error, "A valid phone number is required.");
  assertEquals(validateRequest({ ...base, email: "nope" }, TODAY).error, "Please check your email address.");
  assertEquals(validateRequest({ ...base, roomId: "penthouse" }, TODAY).error, "Unknown room.");
});

Deno.test("free room types leave out full ones", () => {
  const live = effectiveRates({
    rooms: [
      { id: "family", name: "Family Room", guests: 4, rooms: ["401", "402", "403"] },
      { id: "deluxe", name: "Deluxe", guests: 2, rooms: ["501", "502"], outOfService: ["502"] },
    ],
    rates: { rooms: { family: 30000, deluxe: 20000 } },
  });
  assertEquals(freeTypes(live, { family: 3 }), ["Deluxe"]);
  assertEquals(freeTypes(live, { family: 2 }), ["Family Room", "Deluxe"]);
  assertEquals(freeTypes(live, { family: 2 }, 2), []);
});
