import { Fragment, useMemo, useState } from "react";
import { Icon } from "../site/ui";
import { bookableRooms } from "../site/data";
import { HOLDING, activeTypes, addDays, coversNight, dayLabel, shortDate, todayPK } from "./lib";
import { Empty, StatusBadge } from "./ui";

const DAYS = 21;

export default function Calendar({ bookings, onOpen }) {
  const today = todayPK();
  const [start, setStart] = useState(today);
  const days = useMemo(() => Array.from({ length: DAYS }, (_, i) => addDays(start, i)), [start]);
  const end = days[days.length - 1];

  const holding = useMemo(
    () => bookings.filter((b) => HOLDING.has(b.status) && b.check_in <= end && b.check_out > start),
    [bookings, start, end]
  );

  /* Bars for one room: each booking clipped to the visible window */
  const barsFor = (room) =>
    holding
      .filter((b) => b.room_numbers?.includes(room))
      .map((b) => {
        const from = b.check_in < start ? 0 : days.indexOf(b.check_in);
        const lastNight = addDays(b.check_out, -1);
        const to = lastNight > end ? DAYS - 1 : days.indexOf(lastNight);
        return { b, from, to };
      })
      .filter((x) => x.from >= 0 && x.to >= x.from);

  /* Rooms of a category still free each night (counting unassigned bookings too) */
  const freeFor = (cat, date) => {
    const used = holding.filter((b) => b.room_id === cat.id && coversNight(b, date)).reduce((n, b) => n + b.rooms, 0);
    return bookableRooms(cat) - used;
  };

  const unassigned = holding
    .filter((b) => (b.room_numbers?.length ?? 0) < b.rooms)
    .sort((a, b) => a.check_in.localeCompare(b.check_in));

  const cols = { gridTemplateColumns: `92px repeat(${DAYS}, minmax(34px, 1fr))` };

  return (
    <div className="adm-page">
      <header className="adm-page-head adm-page-head-row">
        <div>
          <h1>Room calendar</h1>
          <p className="adm-muted">{shortDate(start)} – {shortDate(end)}</p>
        </div>
        <div className="adm-cal-nav">
          <button type="button" className="adm-btn" onClick={() => setStart(addDays(start, -7))} aria-label="Previous week"><Icon name="back" size={16} /></button>
          <button type="button" className="adm-btn" onClick={() => setStart(today)}>Today</button>
          <button type="button" className="adm-btn" onClick={() => setStart(addDays(start, 7))} aria-label="Next week"><Icon name="arrow" size={16} /></button>
          <input type="date" value={start} onChange={(e) => e.target.value && setStart(e.target.value)} aria-label="Start date" />
        </div>
      </header>

      <div className="adm-legend">
        <span className="tone-amber">New request</span>
        <span className="tone-blue">Confirmed</span>
        <span className="tone-green">Deposit paid</span>
        <span className="tone-pine">Checked in</span>
      </div>

      <div className="adm-cal-scroll">
        <div className="adm-cal">
          <div className="adm-cal-row adm-cal-days" style={cols}>
            <span />
            {days.map((d) => (
              <span key={d} className={`${d === today ? "is-today" : ""} ${["Sat", "Sun"].includes(dayLabel(d)) ? "is-weekend" : ""}`}>
                <small>{dayLabel(d)}</small>
                {Number(d.slice(8))}
              </span>
            ))}
          </div>

          {activeTypes().map((cat) => (
            <Fragment key={cat.id}>
              <div className="adm-cal-row adm-cal-cat" style={cols}>
                <strong title={cat.name}>{cat.name}</strong>
                {days.map((d) => {
                  const free = freeFor(cat, d);
                  return (
                    <span key={d} className={free <= 0 ? "is-full" : ""} title={`${free} of ${bookableRooms(cat)} free on ${shortDate(d)}`}>
                      {free <= 0 ? "Full" : `${free} free`}
                    </span>
                  );
                })}
              </div>
              {cat.rooms.map((room) => (
                <div key={room} className={`adm-cal-row adm-cal-room ${cat.outOfService.includes(room) ? "is-oos" : ""}`} style={cols}>
                  <span className="adm-cal-label">{room}{cat.outOfService.includes(room) && <small>out of service</small>}</span>
                  {days.map((d, i) => (
                    <span key={d} className={`adm-cal-cell ${d === today ? "is-today" : ""}`} style={{ gridColumn: i + 2 }} />
                  ))}
                  {barsFor(room).map(({ b, from, to }) => (
                    <button
                      type="button"
                      key={b.id}
                      className={`adm-cal-bar tone-${b.status === "new" ? "amber" : b.status === "confirmed" ? "blue" : b.status === "deposit_paid" ? "green" : "pine"}`}
                      style={{ gridColumn: `${from + 2} / ${to + 3}` }}
                      onClick={() => onOpen(b.id)}
                      title={`${b.guest_name} · ${shortDate(b.check_in)} – ${shortDate(b.check_out)}`}
                    >
                      {b.guest_name}
                    </button>
                  ))}
                </div>
              ))}
            </Fragment>
          ))}
        </div>
      </div>

      <section className="adm-card adm-unassigned">
        <h2>Bookings without a room number ({unassigned.length})</h2>
        <p className="adm-muted">They count towards “free” above but don't appear on a room row until you assign one.</p>
        {unassigned.length === 0 ? (
          <Empty>Every booking in this period has a room.</Empty>
        ) : (
          unassigned.map((b) => (
            <button type="button" key={b.id} className="adm-line" onClick={() => onOpen(b.id)}>
              <span className="adm-line-main">
                <strong>{b.guest_name}</strong>
                <small>{b.room_name}{b.rooms > 1 ? ` × ${b.rooms}` : ""} · {shortDate(b.check_in)} → {shortDate(b.check_out)}</small>
              </span>
              <span className="adm-line-side"><StatusBadge status={b.status} /><small>Assign room →</small></span>
            </button>
          ))
        )}
      </section>
    </div>
  );
}
