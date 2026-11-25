import { useMemo, useState } from "react";
import { Icon } from "../site/ui";
import { HOLDING, activeTypes, addDays, allRooms, nightsBetween, overlaps, roomBusyWith, shortDate, todayPK } from "./lib";
import { Empty, StatusBadge } from "./ui";

/* =====================================================
   /admin/room-status — every room number, free or busy
   for the dates you choose (tonight by default)
===================================================== */

/* What a busy room is busy with, in front-desk words */
function busyKind(b, from) {
  if (b.status === "checked_in") return { kind: "occupied", label: "Occupied" };
  if (b.status === "new") return { kind: "request", label: "Request" };
  return { kind: "booked", label: b.check_in === from ? "Arriving" : "Booked" };
}

export default function RoomStatus({ bookings, onOpen, go }) {
  const today = todayPK();
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(addDays(today, 1));
  const [type, setType] = useState("all");
  const [show, setShow] = useState("all");

  const nights = nightsBetween(from, to);
  const types = activeTypes();

  const rooms = useMemo(() => {
    if (nights < 1) return [];
    return allRooms().map((r) => {
      if (r.outOfService) return { ...r, kind: "oos", label: "Out of service" };
      const busy = roomBusyWith(r.number, from, to, bookings).sort((a, b) => a.check_in.localeCompare(b.check_in));
      if (!busy.length) return { ...r, kind: "free", label: "Free" };
      const main = busy.find((b) => b.status === "checked_in") ?? busy[0];
      // free for part of the range? (e.g. guest leaves tomorrow)
      const coveredNights = new Set();
      for (const b of busy) for (let d = b.check_in; d < b.check_out; d = addDays(d, 1)) if (d >= from && d < to) coveredNights.add(d);
      return { ...r, ...busyKind(main, from), booking: main, others: busy.length - 1, partial: coveredNights.size < nights };
    });
  }, [bookings, from, to, nights]);

  const visible = rooms.filter((r) => (type === "all" || r.categoryId === type) && (show === "all" || (show === "free" ? r.kind === "free" : r.kind !== "free" && r.kind !== "oos")));

  const unassigned = useMemo(() => {
    if (nights < 1) return [];
    const stay = { check_in: from, check_out: to };
    return bookings
      .filter((b) => HOLDING.has(b.status) && overlaps(b, stay) && (b.room_numbers?.length ?? 0) < b.rooms)
      .sort((a, b) => a.check_in.localeCompare(b.check_in));
  }, [bookings, from, to, nights]);

  const setNights = (n) => setTo(addDays(from, n));

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <h1>Room status</h1>
        <p className="adm-muted">See which rooms are free or busy for any dates. Tap a free room to book it, or a busy one to open its booking.</p>
      </header>

      <div className="adm-card adm-status-controls">
        <label>From
          <input type="date" value={from} onChange={(e) => { const v = e.target.value; if (!v) return; setFrom(v); if (to <= v) setTo(addDays(v, 1)); }} />
        </label>
        <label>To
          <input type="date" value={to} min={addDays(from, 1)} onChange={(e) => e.target.value && setTo(e.target.value)} />
        </label>
        <div className="adm-quick-dates">
          <button type="button" className="adm-btn adm-btn-sm" onClick={() => { setFrom(today); setTo(addDays(today, 1)); }}>Tonight</button>
          <button type="button" className="adm-btn adm-btn-sm" onClick={() => { setFrom(addDays(today, 1)); setTo(addDays(today, 2)); }}>Tomorrow</button>
          <button type="button" className="adm-btn adm-btn-sm" onClick={() => setNights(2)}>2 nights</button>
          <button type="button" className="adm-btn adm-btn-sm" onClick={() => setNights(3)}>3 nights</button>
          <button type="button" className="adm-btn adm-btn-sm" onClick={() => setNights(7)}>1 week</button>
        </div>
        <p className="adm-muted">{nights > 0 ? `${nights} night${nights > 1 ? "s" : ""}: ${shortDate(from)} → ${shortDate(to)} (check-out day)` : "Check the dates"}</p>
      </div>

      {/* summary per room type */}
      <div className="adm-type-summary">
        <button type="button" className={`adm-type-pill ${type === "all" ? "is-active" : ""}`} onClick={() => setType("all")}>
          <strong>All rooms</strong>
          <span>{rooms.filter((r) => r.kind === "free").length} of {rooms.filter((r) => r.kind !== "oos").length} free</span>
        </button>
        {types.map((t) => {
          const mine = rooms.filter((r) => r.categoryId === t.id);
          const free = mine.filter((r) => r.kind === "free").length;
          const waiting = unassigned.filter((b) => b.room_id === t.id).reduce((n, b) => n + b.rooms - (b.room_numbers?.length ?? 0), 0);
          return (
            <button type="button" key={t.id} className={`adm-type-pill ${type === t.id ? "is-active" : ""} ${free - waiting <= 0 ? "is-full" : ""}`} onClick={() => setType(t.id)}>
              <strong>{t.name}</strong>
              <span>{free} of {mine.filter((r) => r.kind !== "oos").length} free{waiting ? ` · ${waiting} waiting for a room` : ""}</span>
            </button>
          );
        })}
      </div>

      <div className="adm-toolbar">
        <div className="adm-tabs" role="tablist" aria-label="Show">
          {[["all", "All"], ["free", "Free only"], ["busy", "Busy only"]].map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={show === k} className={show === k ? "is-active" : ""} onClick={() => setShow(k)}>{l}</button>
          ))}
        </div>
        <div className="adm-legend">
          <span className="rs-free">Free</span>
          <span className="rs-booked">Booked</span>
          <span className="rs-occupied">Occupied</span>
          <span className="rs-request">Request</span>
          <span className="rs-oos">Out of service</span>
        </div>
      </div>

      {nights < 1 ? <Empty>Choose a check-out date after the check-in date.</Empty> : (
        types.filter((t) => type === "all" || t.id === type).map((t) => {
          const list = visible.filter((r) => r.categoryId === t.id);
          if (!list.length) return null;
          return (
            <section key={t.id} className="adm-status-group">
              <h2>{t.name}</h2>
              <div className="adm-room-grid">
                {list.map((r) => (
                  <button
                    type="button"
                    key={r.number}
                    className={`adm-room-card rs-${r.kind}`}
                    onClick={() =>
                      r.kind === "free"
                        ? go(`/admin/new?type=${encodeURIComponent(r.categoryId)}&room=${encodeURIComponent(r.number)}&in=${from}&out=${to}`)
                        : r.booking && onOpen(r.booking.id)
                    }
                    disabled={r.kind === "oos"}
                  >
                    <span className="adm-room-no">{r.number}</span>
                    <span className="adm-room-state">{r.label}</span>
                    {r.booking ? (
                      <>
                        <span className="adm-room-guest">{r.booking.guest_name}</span>
                        <span className="adm-room-dates">
                          {shortDate(r.booking.check_in)} → {shortDate(r.booking.check_out)}
                          {r.partial ? " · free part of the time" : ""}
                          {r.others ? ` · +${r.others} more` : ""}
                        </span>
                      </>
                    ) : r.kind === "free" ? (
                      <span className="adm-room-dates"><Icon name="plus" size={12} /> Book this room</span>
                    ) : null}
                  </button>
                ))}
              </div>
            </section>
          );
        })
      )}

      <section className="adm-card">
        <h2>Bookings on these dates without a room ({unassigned.length})</h2>
        <p className="adm-muted adm-help">Open one and use “Assign free rooms” — it only picks rooms that are free for that guest's dates.</p>
        {unassigned.length === 0 ? <Empty>Every booking on these dates has a room.</Empty> : unassigned.map((b) => (
          <button type="button" key={b.id} className="adm-line" onClick={() => onOpen(b.id)}>
            <span className="adm-line-main">
              <strong>{b.guest_name}</strong>
              <small>{b.room_name}{b.rooms > 1 ? ` × ${b.rooms}` : ""} · {shortDate(b.check_in)} → {shortDate(b.check_out)}</small>
            </span>
            <span className="adm-line-side"><StatusBadge status={b.status} /><small>Assign room →</small></span>
          </button>
        ))}
      </section>
    </div>
  );
}
