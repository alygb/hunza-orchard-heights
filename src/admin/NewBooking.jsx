import { useMemo, useState } from "react";
import { CATEGORIES } from "../site/data";
import {
  SOURCES, STATUS, allRooms,
  addDays, categoryName, depositFor, depositPercent, newRef, nightsBetween, pkr, priceFor, roomConflicts, todayPK,
} from "./lib";

export default function NewBooking({ bookings, onCreate, go }) {
  const today = todayPK();
  const [f, setF] = useState({
    source: "phone",
    status: "confirmed",
    room_id: CATEGORIES[0].id,
    rooms: 1,
    check_in: today,
    check_out: addDays(today, 1),
    adults: 2,
    children: 0,
    guest_name: "",
    guest_phone: "",
    guest_email: "",
    special_request: "",
    staff_notes: "",
    room_numbers: [],
    paid_pkr: 0,
    total_override: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const nights = nightsBetween(f.check_in, f.check_out);
  const autoTotal = nights > 0 ? priceFor(f.room_id, f.check_in, f.check_out, f.rooms) : 0;
  const total = f.total_override === "" ? autoTotal : Number(f.total_override);
  const conflicts = useMemo(
    () => roomConflicts({ id: -1, check_in: f.check_in, check_out: f.check_out }, f.room_numbers, bookings),
    [f.check_in, f.check_out, f.room_numbers, bookings]
  );
  const catRooms = allRooms().filter((r) => r.categoryId === f.room_id && !r.outOfService);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!f.guest_name.trim()) return setError("Guest name is required.");
    if (f.guest_phone.replace(/\D/g, "").length < 7) return setError("A phone number is required.");
    if (nights < 1 || nights > 60) return setError("Check-out must be 1 to 60 nights after check-in.");
    setSaving(true);
    const row = {
      ref: newRef(),
      source: f.source,
      status: f.status,
      room_id: f.room_id,
      room_name: categoryName(f.room_id),
      rooms: f.rooms,
      check_in: f.check_in,
      check_out: f.check_out,
      nights,
      adults: f.adults,
      children: f.children,
      total_pkr: total,
      deposit_pkr: depositFor(total),
      paid_pkr: f.paid_pkr,
      guest_name: f.guest_name.trim(),
      guest_phone: f.guest_phone.trim(),
      guest_email: f.guest_email.trim(),
      special_request: f.special_request.trim() || null,
      staff_notes: f.staff_notes.trim() || null,
      room_numbers: f.room_numbers,
    };
    const res = await onCreate(row);
    setSaving(false);
    if (res.error) setError(res.error);
  }

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <h1>Add a booking</h1>
        <p className="adm-muted">For guests who book by phone, WhatsApp, email or at the desk.</p>
      </header>

      <form className="adm-card adm-form" onSubmit={submit} noValidate>
        <section className="adm-section">
          <h3>Guest</h3>
          <div className="adm-grid">
            <label className="adm-wide">Full name *
              <input value={f.guest_name} onChange={(e) => set("guest_name", e.target.value)} autoComplete="off" />
            </label>
            <label>Phone / WhatsApp *
              <input type="tel" value={f.guest_phone} onChange={(e) => set("guest_phone", e.target.value)} placeholder="0300 1234567" />
            </label>
            <label>Email
              <input type="email" value={f.guest_email} onChange={(e) => set("guest_email", e.target.value)} />
            </label>
            <label>Booked via
              <select value={f.source} onChange={(e) => set("source", e.target.value)}>
                {Object.entries(SOURCES).filter(([k]) => k !== "website").map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label>Status
              <select value={f.status} onChange={(e) => set("status", e.target.value)}>
                {["new", "confirmed", "deposit_paid", "checked_in"].map((k) => <option key={k} value={k}>{STATUS[k].label}</option>)}
              </select>
            </label>
          </div>
        </section>

        <section className="adm-section">
          <h3>Stay</h3>
          <div className="adm-grid">
            <label>Room type
              <select value={f.room_id} onChange={(e) => setF((x) => ({ ...x, room_id: e.target.value, room_numbers: [] }))}>
                {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name} · {pkr(c.price)}</option>)}
              </select>
            </label>
            <label>Rooms
              <input type="number" min={1} max={3} value={f.rooms} onChange={(e) => set("rooms", Number(e.target.value))} />
            </label>
            <label>Check-in
              <input type="date" value={f.check_in} onChange={(e) => {
                const v = e.target.value;
                setF((x) => ({ ...x, check_in: v, check_out: x.check_out > v ? x.check_out : addDays(v, 1) }));
              }} />
            </label>
            <label>Check-out
              <input type="date" value={f.check_out} min={addDays(f.check_in, 1)} onChange={(e) => set("check_out", e.target.value)} />
            </label>
            <label>Adults
              <input type="number" min={1} max={12} value={f.adults} onChange={(e) => set("adults", Number(e.target.value))} />
            </label>
            <label>Children
              <input type="number" min={0} max={8} value={f.children} onChange={(e) => set("children", Number(e.target.value))} />
            </label>
          </div>

          <p className="adm-label">Room numbers (optional)</p>
          <div className="adm-chips">
            {catRooms.map((r) => {
              const on = f.room_numbers.includes(r.number);
              return (
                <button
                  type="button"
                  key={r.number}
                  aria-pressed={on}
                  className={`adm-chip ${on ? "is-on" : ""} ${conflicts.some((c) => c.room === r.number) ? "is-clash" : ""}`}
                  onClick={() => set("room_numbers", on ? f.room_numbers.filter((n) => n !== r.number) : [...f.room_numbers, r.number].sort())}
                >
                  {r.number}
                </button>
              );
            })}
          </div>
          {conflicts.map((c) => (
            <p className="adm-warn" key={c.room + c.other.id}>Room {c.room} is already booked by {c.other.guest_name} for overlapping dates.</p>
          ))}
        </section>

        <section className="adm-section">
          <h3>Payment</h3>
          <div className="adm-grid">
            <label>Total (PKR)
              <input
                type="number"
                min={0}
                value={f.total_override === "" ? autoTotal : f.total_override}
                onChange={(e) => set("total_override", e.target.value)}
              />
            </label>
            <label>Received so far (PKR)
              <input type="number" min={0} value={f.paid_pkr} onChange={(e) => set("paid_pkr", Number(e.target.value))} />
            </label>
          </div>
          <p className="adm-muted">
            {nights > 0 ? `${nights} night${nights > 1 ? "s" : ""} · ` : ""}Deposit ({depositPercent()}%): {pkr(depositFor(total))}
            {f.total_override !== "" && (
              <> · <button type="button" className="adm-link" onClick={() => set("total_override", "")}>use standard price ({pkr(autoTotal)})</button></>
            )}
          </p>
        </section>

        <section className="adm-section">
          <h3>Notes</h3>
          <label className="adm-wide">Guest requests
            <textarea rows={2} value={f.special_request} onChange={(e) => set("special_request", e.target.value)} />
          </label>
          <label className="adm-wide">Staff notes
            <textarea rows={2} value={f.staff_notes} onChange={(e) => set("staff_notes", e.target.value)} />
          </label>
        </section>

        {error && <p className="adm-error" role="alert">{error}</p>}
        <div className="adm-foot-actions">
          <button type="button" className="adm-btn adm-btn-ghost" onClick={() => go("/admin/bookings")}>Cancel</button>
          <button type="submit" className="adm-btn adm-btn-primary" disabled={saving}>{saving ? "Saving…" : "Save booking"}</button>
        </div>
      </form>
    </div>
  );
}
