import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../site/ui";
import {
  SOURCES, STATUS, STATUS_KEYS, activeTypes, allRooms,
  balanceDue, categoryName, dateTime, depositFor, depositPercent, guestMessages, guestWhatsApp,
  nightsBetween, pkr, priceFor, roomConflicts, shortDate,
} from "./lib";
import { StatusBadge } from "./ui";

/* Fields staff can edit in this panel */
const FIELDS = [
  "status", "check_in", "check_out", "room_id", "rooms", "adults", "children", "total_pkr", "deposit_pkr",
  "paid_pkr", "room_numbers", "staff_notes", "source",
];

/* The next step for a booking, shown as the main button */
function nextStep(b) {
  switch (b.status) {
    case "new":
      return { label: "Accept booking", patch: { status: "confirmed" } };
    case "confirmed":
      return {
        label: "Deposit received",
        patch: { status: "deposit_paid", paid_pkr: Math.max(b.paid_pkr ?? 0, b.deposit_pkr ?? 0) },
      };
    case "deposit_paid":
      return { label: "Check in", patch: { status: "checked_in" }, needsRoom: true };
    case "checked_in":
      return { label: "Check out", patch: { status: "checked_out", paid_pkr: Math.max(b.paid_pkr ?? 0, b.total_pkr ?? 0) } };
    default:
      return null;
  }
}

export default function BookingDrawer({ booking, all, onClose, onSave }) {
  const [form, setForm] = useState(() => ({ ...booking }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showAllRooms, setShowAllRooms] = useState(false);
  const panel = useRef(null);

  /* Esc closes; focus the panel when it opens */
  useEffect(() => {
    panel.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const nights = nightsBetween(form.check_in, form.check_out);
  const conflicts = useMemo(() => roomConflicts(form, form.room_numbers ?? [], all), [form, all]);
  const step = nextStep(booking);
  const changed = FIELDS.some((k) => JSON.stringify(form[k] ?? null) !== JSON.stringify(booking[k] ?? null));

  const roomsToShow = showAllRooms ? allRooms() : allRooms().filter((r) => r.categoryId === form.room_id);
  const toggleRoom = (n) =>
    set("room_numbers", form.room_numbers.includes(n) ? form.room_numbers.filter((x) => x !== n) : [...form.room_numbers, n].sort());

  const recalc = () => {
    const total = priceFor(form.room_id, form.check_in, form.check_out, form.rooms);
    setForm((f) => ({ ...f, total_pkr: total, deposit_pkr: depositFor(total) }));
  };

  async function save(patch) {
    setError("");
    let update = patch;
    if (!patch) {
      // Full save from the form: check the dates and send every editable field
      const n = nightsBetween(form.check_in, form.check_out);
      if (n < 1 || n > 60) return setError("Check-out must be 1 to 60 nights after check-in.");
      update = { nights: n, room_name: categoryName(form.room_id) };
      for (const f of FIELDS) update[f] = form[f];
    }
    setSaving(true);
    const res = await onSave(booking.id, update);
    setSaving(false);
    if (res.error) setError(res.error);
    else if (patch) setForm((f) => ({ ...f, ...patch }));
  }

  const runStep = () => {
    if (step.needsRoom && !(form.room_numbers?.length)) {
      return setError("Assign a room number before checking in.");
    }
    save(step.patch);
  };

  return (
    <div className="adm-drawer-wrap" onClick={onClose}>
      <aside
        className="adm-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={`Booking ${booking.ref}`}
        tabIndex={-1}
        ref={panel}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="adm-drawer-head">
          <div>
            <p className="adm-muted">{booking.ref} · {SOURCES[booking.source] ?? booking.source} · received {dateTime(booking.created_at)}</p>
            <h2>{booking.guest_name}</h2>
            <StatusBadge status={booking.status} />
          </div>
          <button type="button" className="adm-icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" size={20} /></button>
        </header>

        {/* ---- next step ---- */}
        <div className="adm-step">
          {step && (
            <button type="button" className="adm-btn adm-btn-primary" disabled={saving} onClick={runStep}>
              <Icon name="check" size={16} /> {step.label}
            </button>
          )}
          {["new", "confirmed", "deposit_paid"].includes(booking.status) && (
            <button
              type="button"
              className="adm-btn adm-btn-ghost"
              disabled={saving}
              onClick={() => save({ status: booking.status === "new" ? "declined" : "cancelled" })}
            >
              {booking.status === "new" ? "Reject" : "Cancel booking"}
            </button>
          )}
        </div>

        {/* ---- contact ---- */}
        <section className="adm-section">
          <h3>Contact guest</h3>
          <div className="adm-contact">
            <a className="adm-btn adm-btn-wa" href={guestWhatsApp(booking.guest_phone)} target="_blank" rel="noopener noreferrer">WhatsApp</a>
            <a className="adm-btn" href={`tel:${booking.guest_phone.replace(/\s/g, "")}`}><Icon name="phone" size={15} /> Call</a>
            {booking.guest_email && (
              <a className="adm-btn" href={`mailto:${booking.guest_email}?subject=${encodeURIComponent(`Your booking ${booking.ref}`)}`}>
                <Icon name="mail" size={15} /> Email
              </a>
            )}
          </div>
          <p className="adm-muted adm-contact-line">{booking.guest_phone}{booking.guest_email ? ` · ${booking.guest_email}` : ""}</p>
          <div className="adm-templates">
            {guestMessages(booking).map((m) => (
              <a key={m.id} href={guestWhatsApp(booking.guest_phone, m.text)} target="_blank" rel="noopener noreferrer">
                {m.label} <Icon name="arrow" size={14} />
              </a>
            ))}
          </div>
          {booking.special_request && <p className="adm-request"><strong>Guest request:</strong> {booking.special_request}</p>}
        </section>

        {/* ---- stay ---- */}
        <section className="adm-section">
          <h3>Stay</h3>
          <div className="adm-grid">
            <label>Room type
              <select value={form.room_id} onChange={(e) => set("room_id", e.target.value)}>
                {activeTypes().map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                {!activeTypes().some((c) => c.id === form.room_id) && <option value={form.room_id}>{categoryName(form.room_id)} (hidden)</option>}
              </select>
            </label>
            <label>Rooms
              <input type="number" min={1} max={3} value={form.rooms} onChange={(e) => set("rooms", Number(e.target.value))} />
            </label>
            <label>Check-in
              <input type="date" value={form.check_in} onChange={(e) => set("check_in", e.target.value)} />
            </label>
            <label>Check-out
              <input type="date" value={form.check_out} onChange={(e) => set("check_out", e.target.value)} />
            </label>
            <label>Adults
              <input type="number" min={1} max={12} value={form.adults} onChange={(e) => set("adults", Number(e.target.value))} />
            </label>
            <label>Children
              <input type="number" min={0} max={8} value={form.children} onChange={(e) => set("children", Number(e.target.value))} />
            </label>
          </div>
          <p className="adm-muted">{nights > 0 ? `${nights} night${nights > 1 ? "s" : ""} · ${shortDate(form.check_in)} → ${shortDate(form.check_out)}` : "Check the dates"}</p>
        </section>

        {/* ---- room numbers ---- */}
        <section className="adm-section">
          <div className="adm-section-row">
            <h3>Room numbers</h3>
            <label className="adm-check">
              <input type="checkbox" checked={showAllRooms} onChange={(e) => setShowAllRooms(e.target.checked)} /> Show all rooms
            </label>
          </div>
          <div className="adm-chips">
            {roomsToShow.map((r) => {
              const on = form.room_numbers.includes(r.number);
              const clash = conflicts.some((c) => c.room === r.number);
              return (
                <button
                  type="button"
                  key={r.number}
                  className={`adm-chip ${on ? "is-on" : ""} ${clash ? "is-clash" : ""} ${r.outOfService ? "is-oos" : ""}`}
                  aria-pressed={on}
                  title={r.outOfService ? `${r.categoryName} — out of service` : r.categoryName}
                  onClick={() => toggleRoom(r.number)}
                >
                  {r.number}
                </button>
              );
            })}
          </div>
          {form.room_numbers.length > 0 && form.room_numbers.length !== form.rooms && (
            <p className="adm-warn">{form.room_numbers.length} room number(s) assigned for {form.rooms} room(s).</p>
          )}
          {conflicts.map((c) => (
            <p className="adm-warn" key={c.room + c.other.id}>
              Room {c.room} is already booked by {c.other.guest_name} ({shortDate(c.other.check_in)} – {shortDate(c.other.check_out)}).
            </p>
          ))}
        </section>

        {/* ---- money ---- */}
        <section className="adm-section">
          <div className="adm-section-row">
            <h3>Payment</h3>
            <button type="button" className="adm-link" onClick={recalc}>Recalculate from prices</button>
          </div>
          <div className="adm-grid">
            <label>Total (PKR)
              <input type="number" min={0} value={form.total_pkr} onChange={(e) => set("total_pkr", Number(e.target.value))} />
            </label>
            <label>Deposit ({depositPercent()}%)
              <input type="number" min={0} value={form.deposit_pkr} onChange={(e) => set("deposit_pkr", Number(e.target.value))} />
            </label>
            <label>Received so far
              <input type="number" min={0} value={form.paid_pkr} onChange={(e) => set("paid_pkr", Number(e.target.value))} />
            </label>
            <div className="adm-balance">
              <span>Balance due</span>
              <strong>{pkr(balanceDue(form))}</strong>
            </div>
          </div>
        </section>

        {/* ---- status + notes ---- */}
        <section className="adm-section">
          <h3>Status & notes</h3>
          <div className="adm-grid">
            <label>Status
              <select value={form.status} onChange={(e) => set("status", e.target.value)}>
                {STATUS_KEYS.map((k) => <option key={k} value={k}>{STATUS[k].label}</option>)}
              </select>
            </label>
            <label>Source
              <select value={form.source} onChange={(e) => set("source", e.target.value)}>
                {Object.entries(SOURCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>
          <label className="adm-wide">Staff notes
            <textarea rows={3} value={form.staff_notes ?? ""} onChange={(e) => set("staff_notes", e.target.value)} placeholder="Payment method, arrival time, anything the team should know…" />
          </label>
        </section>

        <footer className="adm-drawer-foot">
          {error && <p className="adm-error" role="alert">{error}</p>}
          <p className="adm-muted">
            {booking.updated_by ? `Last updated by ${booking.updated_by} · ${dateTime(booking.updated_at)}` : ""}
          </p>
          <div className="adm-foot-actions">
            <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose}>Close</button>
            <button type="button" className="adm-btn adm-btn-primary" disabled={!changed || saving} onClick={() => save()}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </footer>
      </aside>
    </div>
  );
}
