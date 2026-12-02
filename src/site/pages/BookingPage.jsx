import { useEffect, useState } from "react";
import {
  CATEGORIES, HOTEL, PRICE_INCLUDES, addDays, bookableRooms, stayTotal, findCategory, formatPKR, formatUSD, nightsBetween, prettyDate, todayISO, whatsappLink,
} from "../data";
import { Img, Icon, RoomCard, SiteFooter, SiteNav } from "../ui";
import { scrollBehavior, useReveal } from "../hooks";
import NotFound from "./NotFound";
import { track } from "../analytics";
import { bookingApiEnabled, fetchTaken, saveBooking, sendRoomRequest } from "../bookingApi";

const STEPS = ["Your stay", "Choose room", "Your details", "Confirm"];

/* Countries for the Country / Region list — names come from the browser in English */
const COUNTRY_CODES = "AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI KH CM CA CV CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG KP MK NO OM PK PW PS PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW".split(" ");
const COUNTRIES = (() => {
  let names = null;
  try { names = new Intl.DisplayNames(["en"], { type: "region" }); } catch { /* very old browser: show codes */ }
  const list = COUNTRY_CODES.map((c) => names?.of(c) || c).sort((a, b) => a.localeCompare(b));
  return ["Pakistan", ...list.filter((n) => n !== "Pakistan")];
})();

const CONTACT_WAYS = [
  { id: "phone", label: "Phone call" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "email", label: "Email" },
];

const newBookingRef = () => {
  const time = Date.now().toString(36).slice(-6);
  const rand = Math.random().toString(36).slice(2, 4).padEnd(2, "0");
  return `HOH-${time}${rand}`.toUpperCase();
};

export default function BookingPage({ categoryId }) {
  const params = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
  const preset = categoryId ? findCategory(categoryId) : null;
  const hasDates = Boolean(params.get("checkIn") && params.get("checkOut"));

  const [stepWanted, setStep] = useState(hasDates ? (preset ? 2 : 1) : 0);
  const [checkIn, setCheckIn] = useState(params.get("checkIn") || "");
  const [checkOut, setCheckOut] = useState(params.get("checkOut") || "");
  const [adults, setAdults] = useState(Number(params.get("adults")) || 2);
  const [children, setChildren] = useState(Number(params.get("children")) || 0);
  const [rooms, setRooms] = useState(() => {
    if (!preset) return 1;
    const total = (Number(params.get("adults")) || 2) + (Number(params.get("children")) || 0);
    return Math.max(1, Math.min(Math.ceil(total / preset.guests), preset.rooms.length, 3));
  });
  const [roomId, setRoomId] = useState(preset?.id || "");
  const [guest, setGuest] = useState({ firstName: "", lastName: "", country: "Pakistan", city: "", phone: "", email: "", contact: "phone", request: "", website: "", agree: false });
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(null);
  const [sending, setSending] = useState(false);

  /* Rooms already taken for the chosen dates: { key: "in|out", taken: { roomId: n } | null } */
  const availKey = checkIn && checkOut && checkOut > checkIn ? `${checkIn}|${checkOut}` : "";
  const [avail, setAvail] = useState({ key: "", taken: null });
  const [availTick, setAvailTick] = useState(0);
  useEffect(() => {
    if (!availKey) return;
    let alive = true;
    const [a, b] = availKey.split("|");
    fetchTaken(a, b).then((taken) => { if (alive) setAvail({ key: availKey, taken }); });
    return () => { alive = false; };
  }, [availKey, availTick]);
  const taken = avail.key === availKey ? avail.taken : null;
  const checkingAvail = Boolean(availKey) && avail.key !== availKey;
  /* Free rooms of a type for these dates (all bookable rooms while unknown) */
  const freeOf = (r) => Math.max(0, bookableRooms(r) - (taken?.[r.id] ?? 0));

  /* "Ask us about this room" form, shown when a room type is full */
  const [ask, setAsk] = useState(null); // { roomId, message } while open
  const [askState, setAskState] = useState({ sending: false, error: "", sentFor: "" });
  const [soldOut, setSoldOut] = useState(""); // room id that filled up while the guest was booking

  useReveal([stepWanted, confirmed, avail.key, Boolean(ask)]);

  if (categoryId && !preset) {
    return (
      <NotFound
        title={<>Room <em>not found.</em></>}
        text="We couldn't find the room you selected. You can choose from all our rooms instead."
        href="/booking"
        cta="View all rooms"
      />
    );
  }

  const room = findCategory(roomId);
  const nights = nightsBetween(checkIn, checkOut);
  const totalGuests = adults + children;
  const total = room && nights > 0 ? stayTotal(room, checkIn, checkOut, rooms) : 0;
  const roomsNeeded = (r) => Math.ceil(totalGuests / r.guests);

  /* The chosen room no longer has enough free rooms for these dates → back to "Choose room" */
  const blocked = Boolean(room && taken && rooms > freeOf(room));
  const step = stepWanted >= 2 && blocked ? 1 : stepWanted;
  const stayText = `${prettyDate(checkIn)} → ${prettyDate(checkOut)}`;
  const freeNames = (need = 1) => CATEGORIES.filter((r) => r.id !== roomId && freeOf(r) >= Math.max(need, roomsNeeded(r))).map((r) => r.name);

  const go = (n) => {
    setError("");
    setStep(n);
    if (n === 1) setAvailTick((t) => t + 1); // fresh numbers each time the room list opens
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  };

  const openAsk = (id) => {
    setAsk({ roomId: id, message: "" });
    setAskState((s) => ({ ...s, error: "" }));
    requestAnimationFrame(() => document.getElementById("ask-room")?.scrollIntoView({ behavior: scrollBehavior(), block: "center" }));
  };

  const submitAsk = async (e) => {
    e.preventDefault();
    if (askState.sending) return;
    const fail = (msg) => setAskState((s) => ({ ...s, error: msg }));
    if (!fullName) return fail("Please enter your name.");
    if (guest.phone.replace(/\D/g, "").length < 7) return fail("Please enter a valid mobile number.");
    if (guest.email.trim() && !/^\S+@\S+\.\S+$/.test(guest.email.trim())) return fail("Please check your email address.");
    const wanted = findCategory(ask.roomId);
    setAskState({ sending: true, error: "", sentFor: "" });
    const r = await sendRoomRequest({
      roomId: ask.roomId, checkIn, checkOut, adults, children,
      rooms: Math.min(3, Math.max(rooms, roomsNeeded(wanted))),
      name: fullName, phone: guest.phone.trim(), email: guest.email.trim(), message: ask.message.trim(),
      website: guest.website,
    });
    if (!r.ok) {
      return setAskState({
        sending: false, sentFor: "",
        error: r.error === "network"
          ? "We couldn't send your request. Please check your internet and try again, or message us on WhatsApp."
          : `We couldn't send your request: ${r.error}`,
      });
    }
    track("Room request", { room: wanted.name });
    setAskState({ sending: false, error: "", sentFor: ask.roomId });
    setAsk(null);
  };

  const submitStay = (e) => {
    e.preventDefault();
    if (!checkIn || !checkOut) return setError("Please choose your check-in and check-out dates.");
    if (checkOut <= checkIn) return setError("Check-out must be after check-in.");
    go(roomId ? 2 : 1);
  };

  const selectRoom = (id) => {
    const r = findCategory(id);
    const need = roomsNeeded(r);
    setRooms(Math.max(need, Math.min(rooms, freeOf(r), 3)));
    setRoomId(id);
    setSoldOut("");
  };

  const submitGuest = (e) => {
    e.preventDefault();
    if (!guest.firstName.trim()) return setError("Please enter your first name.");
    if (!guest.lastName.trim()) return setError("Please enter your last name.");
    if (!guest.country) return setError("Please choose your country or region.");
    if (!guest.city.trim()) return setError("Please enter your city.");
    if (guest.phone.replace(/\D/g, "").length < 7) return setError("Please enter a valid mobile number.");
    if (!/^\S+@\S+\.\S+$/.test(guest.email.trim())) return setError("Please enter a valid email address.");
    if (!guest.agree) return setError("Please accept the hotel policies to continue.");
    go(3);
  };

  const fullName = `${guest.firstName.trim()} ${guest.lastName.trim()}`.trim();
  const fromPlace = [guest.city.trim(), guest.country].filter(Boolean).join(", ");

  const contactWay = CONTACT_WAYS.find((c) => c.id === guest.contact)?.label ?? "Phone call";

  const confirmReservation = async () => {
    if (sending) return;
    if (!bookingApiEnabled) return setError("Online booking is unavailable right now. Please send your request on WhatsApp instead.");
    setError("");
    setSending(true);
    const ref = newBookingRef();
    const request = [`From: ${fromPlace}`, `Preferred contact: ${contactWay}`, guest.request.trim()].filter(Boolean).join("\n");
    const r = await saveBooking({
      ref, roomId: room.id, checkIn, checkOut, adults, children, rooms,
      name: fullName, phone: guest.phone.trim(), email: guest.email.trim(), request,
      website: guest.website,
    });
    setSending(false);
    if (r.code === "sold_out") {
      // Another guest took the last room. The server has passed this guest's details to the team.
      track("Room sold out", { room: room.name });
      setAvail({ key: availKey, taken: r.taken || {} });
      setSoldOut(room.id);
      setAskState({ sending: false, error: "", sentFor: room.id });
      setStep(1);
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
      return;
    }
    if (!r.ok) {
      return setError(
        r.error === "network"
          ? "We couldn't reach our booking system. Please check your internet and try again, or send your request on WhatsApp."
          : `We couldn't confirm your reservation: ${r.error} Please try again, or send your request on WhatsApp.`
      );
    }
    track("Booking request", { room: room.name, nights, rooms });
    setConfirmed({ ref, emailed: Boolean(r.guestEmailed) });
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  };

  const bookingMessage = (ref) =>
    [
      `Hello ${HOTEL.name}, I'd like to book a stay.`,
      ``,
      `Reference: ${ref}`,
      `Room: ${room.name} × ${rooms}`,
      `Check-in: ${prettyDate(checkIn)}`,
      `Check-out: ${prettyDate(checkOut)} (${nights} night${nights > 1 ? "s" : ""})`,
      `Guests: ${adults} adult${adults > 1 ? "s" : ""}${children ? `, ${children} child${children > 1 ? "ren" : ""}` : ""}`,
      `Estimated total: ${formatPKR(total)} (${PRICE_INCLUDES.toLowerCase()})`,
      ``,
      `Name: ${fullName}`,
      `From: ${fromPlace}`,
      `Mobile: ${guest.phone.trim()}`,
      `Email: ${guest.email.trim()}`,
      `Preferred contact: ${contactWay}`,
      guest.request.trim() ? `Special requests: ${guest.request.trim()}` : null,
    ]
      .filter((line) => line !== null)
      .join("\n");

  const field = (key) => ({
    value: guest[key],
    onChange: (e) => { setError(""); setGuest((g) => ({ ...g, [key]: e.target.value })); },
  });

  const guestsText = `${adults} adult${adults > 1 ? "s" : ""}${children ? `, ${children} child${children > 1 ? "ren" : ""}` : ""}`;

  /* Everything the guest entered — shown before and after confirming */
  const details = (reference) => (
    <div className="confirm-card">
      {reference && <div className="confirm-ref"><small>Booking reference</small><strong>{reference}</strong></div>}
      <div className="confirm-room">
        <Img src={room.image} alt="" sizes="160px" />
        <div>
          <small>Room</small>
          <strong>{room.name}{rooms > 1 ? ` × ${rooms}` : ""}</strong>
          <span>Up to {room.guests} guests per room</span>
        </div>
      </div>
      <h3 className="confirm-sub">
        Your stay
        {!reference && <button type="button" className="link" onClick={() => go(0)}>Edit</button>}
      </h3>
      <dl>
        <div><dt>Check-in</dt><dd>{prettyDate(checkIn)}</dd></div>
        <div><dt>Check-out</dt><dd>{prettyDate(checkOut)}</dd></div>
        <div><dt>Nights</dt><dd>{nights}</dd></div>
        <div><dt>Guests</dt><dd>{guestsText}</dd></div>
        <div><dt>Rooms</dt><dd>{rooms}</dd></div>
      </dl>
      <h3 className="confirm-sub">
        Guest information
        {!reference && <button type="button" className="link" onClick={() => go(2)}>Edit</button>}
      </h3>
      <dl>
        <div><dt>First name</dt><dd>{guest.firstName.trim()}</dd></div>
        <div><dt>Last name</dt><dd>{guest.lastName.trim()}</dd></div>
        <div><dt>Country / Region</dt><dd>{guest.country}</dd></div>
        <div><dt>City</dt><dd>{guest.city.trim()}</dd></div>
        {guest.request.trim() && <div><dt>Special requests</dt><dd className="confirm-note">{guest.request.trim()}</dd></div>}
      </dl>
      <h3 className="confirm-sub">
        Contact info
        {!reference && <button type="button" className="link" onClick={() => go(2)}>Edit</button>}
      </h3>
      <dl>
        <div><dt>Mobile number</dt><dd>{guest.phone.trim()}</dd></div>
        <div><dt>Email</dt><dd>{guest.email.trim()}</dd></div>
        <div><dt>Contact me by</dt><dd>{contactWay}</dd></div>
      </dl>
      <h3 className="confirm-sub">Price</h3>
      <dl>
        <div><dt>{nights} night{nights > 1 ? "s" : ""}{rooms > 1 ? ` × ${rooms} rooms` : ""}</dt><dd>{formatPKR(total)}</dd></div>
        <div className="is-total"><dt>Estimated total</dt><dd>{formatPKR(total)} <small>{formatUSD(total)} · {PRICE_INCLUDES}</small></dd></div>
      </dl>
    </div>
  );

  /* ---------------- CONFIRMATION ---------------- */
  if (confirmed && room) {
    return (
      <div className="site booking-site">
        <SiteNav />
        <main className="confirm">
          <span className="confirm-badge"><Icon name="check" size={30} stroke={2} /></span>
          <p className="eyebrow">Reservation received</p>
          <h1>Thank you, <em>{guest.firstName.trim()}.</em></h1>
          <p className="muted">
            Your reservation for <strong>{room.name}</strong> has reached our team. We'll contact you
            by <strong>{contactWay.toLowerCase()}</strong> at {guest.contact === "email" ? guest.email.trim() : guest.phone.trim()} to
            confirm availability. Please keep your booking reference.
          </p>
          {confirmed.emailed && (
            <p className="save-status is-saved" role="status">
              <Icon name="mail" size={16} /> We've emailed these details to {guest.email.trim()}
            </p>
          )}

          {details(confirmed.ref)}

          <div className="btn-group">
            <a href="/" className="btn btn-primary">Back to home</a>
            <a href={whatsappLink(bookingMessage(confirmed.ref))} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
              Message us on WhatsApp
            </a>
          </div>
        </main>
        <SiteFooter cta={false} />
      </div>
    );
  }

  /* ---------------- FLOW ---------------- */
  return (
    <div className="site booking-site">
      <SiteNav />

      <header className="booking-head">
        <p className="eyebrow">Reservations</p>
        <h1>Book your <em>stay.</em></h1>
        <ol className="stepper" aria-label="Booking progress">
          {STEPS.map((s, i) => {
            const reachable = i === 0 || (i === 1 && nights > 0) || (i === 2 && nights > 0 && room && !blocked) || (i === 3 && step === 3);
            return (
              <li key={s} className={`${step === i ? "is-current" : ""} ${step > i ? "is-done" : ""}`}>
                <button type="button" disabled={!reachable} onClick={() => go(i)} aria-current={step === i ? "step" : undefined}>
                  <span className="stepper-dot">{step > i ? <Icon name="check" size={14} stroke={2.2} /> : i + 1}</span>
                  <span className="stepper-label">{s}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </header>

      <div className="booking-layout">
        <main className="booking-main">
          {/* STEP 1 */}
          {step === 0 && (
            <form className="panel" onSubmit={submitStay} noValidate>
              <h2>When are you <em>coming?</em></h2>
              <div className="form-grid">
                <label className="input">
                  <span>Check-in</span>
                  <input type="date" min={todayISO()} value={checkIn} onChange={(e) => {
                    const v = e.target.value;
                    setError(""); setCheckIn(v);
                    if (v && (!checkOut || checkOut <= v)) setCheckOut(addDays(v, 1));
                  }} />
                </label>
                <label className="input">
                  <span>Check-out</span>
                  <input type="date" min={checkIn ? addDays(checkIn, 1) : todayISO()} value={checkOut}
                    onChange={(e) => { setError(""); setCheckOut(e.target.value); }} />
                </label>
              </div>

              <div className="counters">
                {[
                  { label: "Adults", sub: "Ages 13+", value: adults, set: setAdults, min: 1, max: 12 },
                  { label: "Children", sub: "Ages 0–12", value: children, set: setChildren, min: 0, max: 8 },
                  { label: "Rooms", sub: "Up to 3 per request", value: rooms, set: setRooms, min: 1, max: 3 },
                ].map((c) => (
                  <div className="counter" key={c.label}>
                    <div><strong>{c.label}</strong><small>{c.sub}</small></div>
                    <div className="counter-ctrl">
                      <button type="button" aria-label={`Fewer ${c.label.toLowerCase()}`} disabled={c.value <= c.min} onClick={() => c.set(c.value - 1)}>−</button>
                      <output aria-live="polite">{c.value}</output>
                      <button type="button" aria-label={`More ${c.label.toLowerCase()}`} disabled={c.value >= c.max} onClick={() => c.set(c.value + 1)}>+</button>
                    </div>
                  </div>
                ))}
              </div>

              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="panel-actions">
                <span className="muted">{nights > 0 ? `${nights} night${nights > 1 ? "s" : ""}` : "Select your dates"}</span>
                <button type="submit" className="btn btn-primary">Continue <Icon name="arrow" /></button>
              </div>
            </form>
          )}

          {/* STEP 2 */}
          {step === 1 && (
            <section className="panel panel-plain">
              <div className="panel-title-row">
                <h2>Choose your <em>room.</em></h2>
                <button type="button" className="link" onClick={() => go(0)}>
                  {stayText} · Edit
                </button>
              </div>

              {checkingAvail && <p className="avail-checking muted" role="status">Checking which rooms are free for your dates…</p>}

              {/* The room the guest wanted is full: say so and point to what's free */}
              {room && blocked && (() => {
                const left = freeOf(room);
                const others = freeNames(1);
                const sent = askState.sentFor === room.id;
                return (
                  <div className="avail-alert" role="alert">
                    <Icon name="calendar" size={22} />
                    <div>
                      {soldOut === room.id ? (
                        <>
                          <strong>Sorry, {room.name} has just been fully booked for {stayText}.</strong>
                          <p>Another guest booked the last room while you were completing your details. We've passed your request to our team and they'll contact you to help.</p>
                        </>
                      ) : left > 0 ? (
                        <>
                          <strong>Only {left} {room.name}{left > 1 ? "s" : ""} left for {stayText}.</strong>
                          <p>You asked for {rooms} rooms. Select it again to book the {left} that {left > 1 ? "are" : "is"} free, or add another room type.</p>
                        </>
                      ) : (
                        <strong>{room.name} is fully booked for {stayText}.</strong>
                      )}
                      <p>
                        {others.length
                          ? <>Still free for your dates: <b>{others.join(", ")}</b>. Choose one below.</>
                          : <>All our rooms are fully booked for these dates. Try other dates, or ask us and we'll contact you.</>}
                      </p>
                      {sent ? (
                        <p className="avail-sent"><Icon name="check" size={15} stroke={2} /> Our team has your request and will contact you.</p>
                      ) : (
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => openAsk(room.id)}>Ask us to find you a room</button>
                      )}
                    </div>
                  </div>
                );
              })()}

              {!blocked && taken && CATEGORIES.every((r) => freeOf(r) < roomsNeeded(r)) && (
                <div className="avail-alert" role="alert">
                  <Icon name="calendar" size={22} />
                  <div>
                    <strong>We're fully booked for {stayText}.</strong>
                    <p>Please try other dates, or ask us about a room and our team will contact you if one becomes free.</p>
                    {!ask && !askState.sentFor && (
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openAsk(roomId || CATEGORIES[0].id)}>Ask us about a room</button>
                    )}
                  </div>
                </div>
              )}

              {askState.sentFor && !ask && !(room && blocked && askState.sentFor === room.id) && (
                <p className="save-status is-saved" role="status">
                  <Icon name="check" size={16} /> Request sent for {findCategory(askState.sentFor)?.name}. Our team will contact you at {guest.phone.trim()}.
                </p>
              )}

              {ask && (
                <form id="ask-room" className="ask-room" onSubmit={submitAsk} noValidate>
                  <h3>Ask us about this room</h3>
                  <p className="muted">
                    Leave your number and our team will contact you, by phone, WhatsApp or email, if a room becomes free or to suggest another room for {stayText}.
                  </p>
                  <div className="form-grid">
                    <label className="input input-wide">
                      <span>Room you'd like</span>
                      <select value={ask.roomId} onChange={(e) => setAsk((a) => ({ ...a, roomId: e.target.value }))}>
                        {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </label>
                    <label className="input">
                      <span>First name *</span>
                      <input type="text" autoComplete="given-name" maxLength={60} {...field("firstName")} />
                    </label>
                    <label className="input">
                      <span>Last name</span>
                      <input type="text" autoComplete="family-name" maxLength={60} {...field("lastName")} />
                    </label>
                    <label className="input">
                      <span>Mobile number *</span>
                      <input type="tel" inputMode="tel" autoComplete="tel" maxLength={30} placeholder="+92 3XX XXXXXXX" {...field("phone")} />
                    </label>
                    <label className="input">
                      <span>Email (optional)</span>
                      <input type="email" autoComplete="email" maxLength={160} placeholder="you@example.com" {...field("email")} />
                    </label>
                    <label className="input input-wide">
                      <span>Message (optional)</span>
                      <textarea rows={2} maxLength={800} placeholder="e.g. Any room type is fine, or my dates can move a day"
                        value={ask.message} onChange={(e) => setAsk((a) => ({ ...a, message: e.target.value }))} />
                    </label>
                    <label className="hp-field" aria-hidden="true">
                      Website
                      <input type="text" tabIndex={-1} autoComplete="off" {...field("website")} />
                    </label>
                  </div>
                  {askState.error && <p className="form-error" role="alert">{askState.error}</p>}
                  <div className="panel-actions">
                    <button type="button" className="btn btn-outline" onClick={() => setAsk(null)} disabled={askState.sending}>Cancel</button>
                    <button type="submit" className="btn btn-primary" disabled={askState.sending}>
                      {askState.sending ? "Sending…" : <>Send request <Icon name="arrow" /></>}
                    </button>
                  </div>
                </form>
              )}

              <div className="card-grid card-grid-2">
                {[...CATEGORIES]
                  // free rooms first, so guests see what they can book
                  .sort((a, b) => Number(freeOf(b) >= roomsNeeded(b)) - Number(freeOf(a) >= roomsNeeded(a)))
                  .map((r) => {
                  const need = roomsNeeded(r);
                  const fits = need <= bookableRooms(r) && need <= 3;
                  const free = freeOf(r);
                  const full = fits && Boolean(taken) && free === 0;
                  const short = fits && Boolean(taken) && free > 0 && free < need;
                  const ok = fits && !full && !short;
                  return (
                    <div key={r.id} className={`pick ${ok ? "" : "is-disabled"}`}>
                      {full && <span className="pick-flag">Fully booked</span>}
                      <RoomCard room={r} nights={nights} stay={stayTotal(r, checkIn, checkOut, 1)} selected={ok && roomId === r.id} onSelect={ok ? selectRoom : undefined} />
                      {ok && need > 1 && <p className="pick-note">Your group needs {need} rooms in this category.</p>}
                      {ok && taken && free <= 2 && <p className="pick-note is-low">Only {free} left for your dates</p>}
                      {!fits && <p className="pick-note">Too small for {totalGuests} guests — try a Family Room.</p>}
                      {(full || short) && (
                        <p className="pick-note is-full">
                          {full ? `Fully booked for ${stayText}.` : `Only ${free} left for your dates — your group needs ${need}.`}{" "}
                          {askState.sentFor === r.id
                            ? "Request sent."
                            : <button type="button" className="link" onClick={() => openAsk(r.id)}>Ask us about this room</button>}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="panel-actions">
                <button type="button" className="btn btn-outline" onClick={() => go(0)}><Icon name="back" /> Back</button>
                <button type="button" className="btn btn-primary" disabled={!room || blocked} onClick={() => go(2)}>
                  Continue <Icon name="arrow" />
                </button>
              </div>
            </section>
          )}

          {/* STEP 3 */}
          {step === 2 && room && (
            <form className="panel" onSubmit={submitGuest} noValidate>
              <h2>Your <em>details.</em></h2>
              <p className="muted">Fields marked * are required. We'll email you a copy of your booking details.</p>

              <h3 className="form-section">Guest information</h3>
              <div className="form-grid">
                <label className="input">
                  <span>First name *</span>
                  <input type="text" autoComplete="given-name" maxLength={60} placeholder="First name" {...field("firstName")} />
                </label>
                <label className="input">
                  <span>Last name *</span>
                  <input type="text" autoComplete="family-name" maxLength={60} placeholder="Last name" {...field("lastName")} />
                </label>
                <label className="input">
                  <span>Country / Region *</span>
                  <select autoComplete="country-name" {...field("country")}>
                    {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                <label className="input">
                  <span>City *</span>
                  <input type="text" autoComplete="address-level2" maxLength={60} placeholder="e.g. Lahore" {...field("city")} />
                </label>
                <label className="input input-wide">
                  <span>Special requests (optional)</span>
                  <textarea rows={3} maxLength={800} placeholder="Arrival time, dietary needs, anniversaries…" {...field("request")} />
                </label>
              </div>

              <h3 className="form-section">Contact info</h3>
              <div className="form-grid">
                <label className="input">
                  <span>Mobile number *</span>
                  <input type="tel" inputMode="tel" autoComplete="tel" maxLength={30} placeholder="+92 3XX XXXXXXX" {...field("phone")} />
                </label>
                <label className="input">
                  <span>Email *</span>
                  <input type="email" autoComplete="email" maxLength={160} placeholder="you@example.com" {...field("email")} />
                </label>
                <fieldset className="input input-wide contact-pick">
                  <span>How should we contact you?</span>
                  <div>
                    {CONTACT_WAYS.map((c) => (
                      <label key={c.id} className={guest.contact === c.id ? "is-on" : ""}>
                        <input type="radio" name="contact" value={c.id} checked={guest.contact === c.id} onChange={field("contact").onChange} />
                        {c.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                {/* Spam trap: hidden from people, often filled in by bots */}
                <label className="hp-field" aria-hidden="true">
                  Website
                  <input type="text" tabIndex={-1} autoComplete="off" {...field("website")} />
                </label>
              </div>

              <label className="agree">
                <input
                  type="checkbox"
                  checked={guest.agree}
                  onChange={(e) => { setError(""); setGuest((g) => ({ ...g, agree: e.target.checked })); }}
                />
                <span>
                  I have read and accept the <a href="/#policies" target="_blank" rel="noopener noreferrer">hotel policies</a> (check-in and
                  check-out times and cancellation) and the <a href="/privacy" target="_blank" rel="noopener noreferrer">privacy policy</a>. *
                </span>
              </label>
              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="panel-actions">
                <button type="button" className="btn btn-outline" onClick={() => go(1)}><Icon name="back" /> Back</button>
                <button type="submit" className="btn btn-primary">Review booking <Icon name="arrow" /></button>
              </div>
            </form>
          )}

          {/* STEP 4 */}
          {step === 3 && room && (
            <section className="panel">
              <h2>Check &amp; <em>confirm.</em></h2>
              <p className="muted">Please check everything below before confirming your reservation.</p>
              {details(null)}
              {error && (
                <p className="form-error" role="alert">
                  {error}{" "}
                  <a href={whatsappLink(bookingMessage(newBookingRef()))} target="_blank" rel="noopener noreferrer">Send on WhatsApp</a>
                </p>
              )}
              <div className="panel-actions">
                <button type="button" className="btn btn-outline" onClick={() => go(2)} disabled={sending}><Icon name="back" /> Back</button>
                <button type="button" className="btn btn-accent" onClick={confirmReservation} disabled={sending}>
                  {sending ? "Confirming…" : <>Confirm reservation <Icon name="check" /></>}
                </button>
              </div>
              <p className="fine">No payment is taken now. You have accepted our <a href="/#policies" target="_blank" rel="noopener noreferrer">hotel policies</a> and <a href="/privacy" target="_blank" rel="noopener noreferrer">privacy policy</a>.</p>
            </section>
          )}
        </main>

        {/* SUMMARY */}
        <aside className="summary">
          <div className="summary-card">
            {room ? (
              <Img src={room.image} alt="" className="summary-img" sizes="400px" />
            ) : (
              <div className="summary-img summary-img-empty"><Icon name="mountain" size={34} stroke={1.2} /></div>
            )}
            <div className="summary-body">
              <p className="eyebrow">Your stay</p>
              <h3>{room ? room.name : "No room selected yet"}</h3>
              <dl>
                <div><dt>Check-in</dt><dd>{prettyDate(checkIn)}</dd></div>
                <div><dt>Check-out</dt><dd>{prettyDate(checkOut)}</dd></div>
                <div><dt>Guests</dt><dd>{adults} adult{adults > 1 ? "s" : ""}{children ? `, ${children} child${children > 1 ? "ren" : ""}` : ""}</dd></div>
                <div><dt>Rooms</dt><dd>{rooms}</dd></div>
                {room && nights > 0 && (
                  <div><dt>{nights} night{nights > 1 ? "s" : ""}{rooms > 1 ? ` × ${rooms} rooms` : ""}</dt><dd>{formatPKR(total)}</dd></div>
                )}
              </dl>
              <div className="summary-total">
                <span>Estimated total</span>
                <strong>{room && nights ? formatPKR(total) : "—"}</strong>
              </div>
              {room && nights > 0 && <p className="summary-note">{formatUSD(total)} · {PRICE_INCLUDES}</p>}
            </div>
          </div>
          <div className="summary-help">
            <p>Need help booking?</p>
            <a href={whatsappLink(`Hello ${HOTEL.name}, I have a question about booking.`)} target="_blank" rel="noopener noreferrer">
              <Icon name="phone" size={16} /> Chat on WhatsApp
            </a>
            <a href={`tel:${HOTEL.phone.replace(/\s/g, "")}`}><Icon name="phone" size={16} /> {HOTEL.phone}</a>
            <a href={`mailto:${HOTEL.email}`}><Icon name="mail" size={16} /> {HOTEL.email}</a>
          </div>
        </aside>
      </div>
      <SiteFooter cta={false} />
    </div>
  );
}
