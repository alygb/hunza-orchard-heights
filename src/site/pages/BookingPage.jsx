import { useState } from "react";
import {
  CATEGORIES, DEPOSIT, HOTEL, PRICE_INCLUDES, addDays, stayTotal, depositAmount, findCategory, formatPKR, formatUSD, nightsBetween, prettyDate, todayISO, whatsappLink,
} from "../data";
import { Img, Icon, RoomCard, SiteNav } from "../ui";
import { scrollBehavior, useReveal } from "../hooks";
import NotFound from "./NotFound";
import { track } from "../analytics";
import { DepositBox } from "../widgets";
import { bookingApiEnabled, saveBooking } from "../bookingApi";

const STEPS = ["Your stay", "Choose room", "Guest details"];

const newBookingRef = () => {
  const time = Date.now().toString(36).slice(-6);
  const rand = Math.random().toString(36).slice(2, 4).padEnd(2, "0");
  return `HOH-${time}${rand}`.toUpperCase();
};

export default function BookingPage({ categoryId }) {
  const params = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
  const preset = categoryId ? findCategory(categoryId) : null;
  const hasDates = Boolean(params.get("checkIn") && params.get("checkOut"));

  const [step, setStep] = useState(hasDates ? (preset ? 2 : 1) : 0);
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
  const [guest, setGuest] = useState({ name: "", phone: "", email: "", request: "", website: "" });
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(null);
  const [saveState, setSaveState] = useState(bookingApiEnabled ? "saving" : "off");
  useReveal([step, confirmed]);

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

  const go = (n) => {
    setError("");
    setStep(n);
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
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
    if (need > rooms) setRooms(Math.min(need, r.rooms.length));
    setRoomId(id);
  };

  const submitGuest = (e) => {
    e.preventDefault();
    if (!guest.name.trim() || !guest.phone.trim() || !guest.email.trim())
      return setError("Please fill in your name, phone and email.");
    if (!/^\S+@\S+\.\S+$/.test(guest.email)) return setError("Please enter a valid email address.");
    const ref = newBookingRef();
    const link = whatsappLink(bookingMessage(ref));
    // Opened directly from the submit click so browsers don't block it.
    window.open(link, "_blank", "noopener");
    track("Booking request", { room: room.name, nights, rooms });
    setConfirmed({ ref, link });

    // Save the request on our server too, so it reaches the team even if WhatsApp isn't sent.
    if (bookingApiEnabled) {
      setSaveState("saving");
      saveBooking({
        ref, roomId: room.id, checkIn, checkOut, adults, children, rooms,
        name: guest.name, phone: guest.phone, email: guest.email, request: guest.request,
        website: guest.website,
      }).then((r) => setSaveState(r.ok ? "saved" : "failed"));
    }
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
      `Deposit to confirm (${DEPOSIT.percent}%): ${formatPKR(depositAmount(total))}`,
      ``,
      `Name: ${guest.name.trim()}`,
      `Phone: ${guest.phone.trim()}`,
      `Email: ${guest.email.trim()}`,
      guest.request.trim() ? `Special requests: ${guest.request.trim()}` : null,
    ]
      .filter((line) => line !== null)
      .join("\n");

  const field = (key) => ({
    value: guest[key],
    onChange: (e) => { setError(""); setGuest((g) => ({ ...g, [key]: e.target.value })); },
  });

  /* ---------------- CONFIRMATION ---------------- */
  if (confirmed && room) {
    return (
      <div className="site booking-site">
        <SiteNav />
        <main className="confirm">
          <span className="confirm-badge"><Icon name="check" size={30} stroke={2} /></span>
          <p className="eyebrow">One last step</p>
          <h1>Thank you, <em>{guest.name.trim().split(" ")[0]}.</em></h1>
          <p className="muted">
            We've opened WhatsApp with your request for <strong>{room.name}</strong> already written.
            Please press <strong>Send</strong> in WhatsApp — your booking reaches us only once the message is sent.
            Our team will reply on WhatsApp to confirm availability.
          </p>
          {saveState !== "off" && (
            <p className={`save-status is-${saveState}`} role="status">
              {saveState === "saving" && "Saving your request…"}
              {saveState === "saved" && <><Icon name="check" size={16} stroke={2} /> Your request is saved and our team has been notified.</>}
              {saveState === "failed" && "We couldn't save your request online — please make sure you send it in WhatsApp."}
            </p>
          )}

          <div className="confirm-card">
            <div className="confirm-ref"><small>Request reference</small><strong>{confirmed.ref}</strong></div>
            <dl>
              <div><dt>Room</dt><dd>{room.name} × {rooms}</dd></div>
              <div><dt>Check-in</dt><dd>{prettyDate(checkIn)}</dd></div>
              <div><dt>Check-out</dt><dd>{prettyDate(checkOut)}</dd></div>
              <div><dt>Guests</dt><dd>{adults} adults{children ? `, ${children} children` : ""}</dd></div>
              <div className="is-total"><dt>Estimated total</dt><dd>{formatPKR(total)} <small>{formatUSD(total)} · {PRICE_INCLUDES}</small></dd></div>
            </dl>
          </div>

          <DepositBox total={total} reference={confirmed.ref} />

          <div className="btn-group">
            <a href={confirmed.link} target="_blank" rel="noopener noreferrer" className="btn btn-accent">
              WhatsApp didn't open? Send request <Icon name="arrow" />
            </a>
            <a href="/" className="btn btn-outline">Back to home</a>
          </div>
        </main>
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
            const reachable = i === 0 || (i === 1 && nights > 0) || (i === 2 && nights > 0 && room);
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
                  {prettyDate(checkIn)} → {prettyDate(checkOut)} · Edit
                </button>
              </div>
              <div className="card-grid card-grid-2">
                {CATEGORIES.map((r) => {
                  const need = roomsNeeded(r);
                  const fits = need <= r.rooms.length && need <= 3;
                  return (
                    <div key={r.id} className={`pick ${fits ? "" : "is-disabled"}`}>
                      <RoomCard room={r} nights={nights} stay={stayTotal(r, checkIn, checkOut, 1)} selected={roomId === r.id} onSelect={fits ? selectRoom : undefined} />
                      {fits && need > 1 && <p className="pick-note">Your group needs {need} rooms in this category.</p>}
                      {!fits && <p className="pick-note">Too small for {totalGuests} guests — try a Family Room.</p>}
                    </div>
                  );
                })}
              </div>
              <div className="panel-actions">
                <button type="button" className="btn btn-outline" onClick={() => go(0)}><Icon name="back" /> Back</button>
                <button type="button" className="btn btn-primary" disabled={!room} onClick={() => go(2)}>
                  Continue <Icon name="arrow" />
                </button>
              </div>
            </section>
          )}

          {/* STEP 3 */}
          {step === 2 && room && (
            <form className="panel" onSubmit={submitGuest} noValidate>
              <h2>Your <em>details.</em></h2>
              <p className="muted">We'll use these to contact you and confirm your reservation.</p>
              <div className="form-grid">
                <label className="input input-wide">
                  <span>Full name *</span>
                  <input type="text" autoComplete="name" placeholder="Your full name" {...field("name")} />
                </label>
                <label className="input">
                  <span>Phone *</span>
                  <input type="tel" autoComplete="tel" placeholder="+92 3XX XXXXXXX" {...field("phone")} />
                </label>
                <label className="input">
                  <span>Email *</span>
                  <input type="email" autoComplete="email" placeholder="you@example.com" {...field("email")} />
                </label>
                <label className="input input-wide">
                  <span>Special requests</span>
                  <textarea rows={3} placeholder="Arrival time, dietary needs, anniversaries…" {...field("request")} />
                </label>
                {/* Spam trap: hidden from people, often filled in by bots */}
                <label className="hp-field" aria-hidden="true">
                  Website
                  <input type="text" tabIndex={-1} autoComplete="off" {...field("website")} />
                </label>
              </div>
              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="panel-actions">
                <button type="button" className="btn btn-outline" onClick={() => go(1)}><Icon name="back" /> Back</button>
                <button type="submit" className="btn btn-accent">Send request on WhatsApp <Icon name="arrow" /></button>
              </div>
              <p className="fine">This opens WhatsApp with your booking details. No payment is taken now — once our team confirms your room, a {DEPOSIT.percent}% deposit secures it. Please read our <a href="/#policies" target="_blank" rel="noopener noreferrer">hotel policies</a> and <a href="/privacy" target="_blank" rel="noopener noreferrer">privacy policy</a>.</p>
            </form>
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
    </div>
  );
}
