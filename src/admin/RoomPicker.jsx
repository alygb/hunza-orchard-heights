import { useState } from "react";
import { Icon } from "../site/ui";
import { HOLDING, allRooms, categoryName, overlaps, roomState, shortDate } from "./lib";

/* =====================================================
   Room numbers with their status for the chosen dates:
   Free / Busy (who, when) / Out of service.
===================================================== */

export default function RoomPicker({ roomTypeId, checkIn, checkOut, needed, selected, onChange, bookings, excludeId }) {
  const [showAll, setShowAll] = useState(false);
  const rooms = allRooms().filter((r) => showAll || r.categoryId === roomTypeId);
  const states = Object.fromEntries(rooms.map((r) => [r.number, roomState(r, checkIn, checkOut, bookings, excludeId)]));
  const free = rooms.filter((r) => r.categoryId === roomTypeId && states[r.number].kind === "free");
  const datesOk = checkIn && checkOut && checkOut > checkIn;

  // Other bookings of this type, same dates, still without a room — they need some of the free rooms too
  const stay = { check_in: checkIn, check_out: checkOut };
  const waiting = datesOk
    ? bookings.filter((b) => b.id !== excludeId && HOLDING.has(b.status) && b.room_id === roomTypeId && overlaps(b, stay) && (b.room_numbers?.length ?? 0) < b.rooms)
    : [];

  const toggle = (n) => onChange(selected.includes(n) ? selected.filter((x) => x !== n) : [...selected, n].sort());
  const autoAssign = () => {
    const keep = selected.filter((n) => states[n]?.kind === "free" || !states[n]);
    const pick = free.map((r) => r.number).filter((n) => !keep.includes(n)).slice(0, Math.max(0, needed - keep.length));
    onChange([...keep, ...pick].sort());
  };

  const busyChosen = selected.filter((n) => states[n]?.kind === "busy");
  const oosChosen = selected.filter((n) => states[n]?.kind === "oos");

  return (
    <div className="adm-picker">
      <div className="adm-section-row">
        <p className="adm-picker-sum">
          {datesOk ? (
            <><strong>{free.length}</strong> of {allRooms().filter((r) => r.categoryId === roomTypeId).length} {categoryName(roomTypeId)} rooms free for {shortDate(checkIn)} – {shortDate(checkOut)}</>
          ) : "Choose dates to see which rooms are free"}
        </p>
        <div className="adm-picker-actions">
          {datesOk && free.length > 0 && selected.length < needed && (
            <button type="button" className="adm-btn adm-btn-sm adm-btn-primary" onClick={autoAssign}>
              <Icon name="check" size={14} /> Assign free room{needed - selected.length > 1 ? "s" : ""}
            </button>
          )}
          <label className="adm-check">
            <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> All room types
          </label>
        </div>
      </div>

      <div className="adm-roompick">
        {rooms.map((r) => {
          const st = states[r.number];
          const on = selected.includes(r.number);
          return (
            <button
              type="button"
              key={r.number}
              className={`adm-roompick-item is-${st.kind} ${on ? "is-on" : ""}`}
              aria-pressed={on}
              title={st.kind === "busy" ? `Booked by ${st.booking.guest_name}, ${shortDate(st.booking.check_in)} – ${shortDate(st.booking.check_out)}` : `${r.categoryName} — ${st.label}`}
              onClick={() => toggle(r.number)}
            >
              <strong>{r.number}</strong>
              <small><i aria-hidden="true" />{on && st.kind === "free" ? "Assigned" : st.label}</small>
              {on && <span className="rp-check" aria-hidden="true"><Icon name="check" size={12} stroke={2.6} /></span>}
              {showAll && r.categoryId !== roomTypeId && <em>{r.categoryName}</em>}
            </button>
          );
        })}
      </div>

      {datesOk && free.length === 0 && !showAll && (
        <p className="adm-warn">
          No free {categoryName(roomTypeId)} rooms for these dates. Tick <strong>All room types</strong> to offer the guest a different room (an upgrade), or change the dates.
        </p>
      )}
      {selected.length > 0 && selected.length !== needed && (
        <p className="adm-warn">{selected.length} room number{selected.length > 1 ? "s" : ""} assigned for {needed} room{needed > 1 ? "s" : ""}.</p>
      )}
      {busyChosen.map((n) => (
        <p className="adm-warn" key={n}>
          Room {n} is already booked by {states[n].booking.guest_name} ({shortDate(states[n].booking.check_in)} – {shortDate(states[n].booking.check_out)}).
        </p>
      ))}
      {oosChosen.length > 0 && <p className="adm-warn">Room {oosChosen.join(", ")} is out of service.</p>}
      {datesOk && waiting.length > 0 && (
        <p className="adm-muted adm-help">
          Note: {waiting.length} other {categoryName(roomTypeId)} booking{waiting.length > 1 ? "s" : ""} on these dates still need{waiting.length > 1 ? "" : "s"} a room ({waiting.map((b) => b.guest_name).join(", ")}).
        </p>
      )}
    </div>
  );
}
