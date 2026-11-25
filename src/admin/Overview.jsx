import { useMemo } from "react";
import { HOLDING, OCCUPYING, TOTAL_ROOMS, addDays, balanceDue, coversNight, pkr, todayPK } from "./lib";
import { BookingLine, Empty, Stat } from "./ui";

export default function Overview({ bookings, onOpen, go }) {
  const today = todayPK();

  const d = useMemo(() => {
    const active = bookings.filter((b) => OCCUPYING.has(b.status));
    const in30 = addDays(today, 30);
    const tonight = active.filter((b) => coversNight(b, today));
    const roomsTonight = tonight.reduce((n, b) => n + b.rooms, 0);
    return {
      newRequests: bookings.filter((b) => b.status === "new").sort((a, b) => a.created_at.localeCompare(b.created_at)),
      arrivals: bookings.filter((b) => b.check_in === today && HOLDING.has(b.status) && b.status !== "checked_in"),
      departures: bookings.filter((b) => b.check_out === today && b.status === "checked_in"),
      inHouse: bookings.filter((b) => b.status === "checked_in"),
      roomsTonight,
      depositsDue: bookings
        .filter((b) => b.status === "confirmed" && (b.paid_pkr ?? 0) < (b.deposit_pkr ?? 0))
        .sort((a, b) => a.check_in.localeCompare(b.check_in)),
      needsRoom: active
        .filter((b) => b.check_out > today && (b.room_numbers?.length ?? 0) < b.rooms)
        .sort((a, b) => a.check_in.localeCompare(b.check_in)),
      revenue30: active.filter((b) => b.check_in >= today && b.check_in < in30).reduce((n, b) => n + b.total_pkr, 0),
      balanceInHouse: bookings.filter((b) => b.status === "checked_in").reduce((n, b) => n + balanceDue(b), 0),
    };
  }, [bookings, today]);

  const occupancy = Math.round((d.roomsTonight / TOTAL_ROOMS) * 100);

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <h1>Today</h1>
        <p className="adm-muted">
          {new Date(`${today}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}
        </p>
      </header>

      <div className="adm-stats">
        <Stat label="New requests" value={d.newRequests.length} tone={d.newRequests.length ? "amber" : undefined} hint="Waiting for a reply" onClick={() => go("/admin/bookings?f=new")} />
        <Stat label="Arriving today" value={d.arrivals.length} hint={`${d.departures.length} leaving today`} />
        <Stat label="Occupied tonight" value={`${d.roomsTonight} / ${TOTAL_ROOMS}`} hint={`${occupancy}% occupancy`} onClick={() => go("/admin/calendar")} />
        <Stat label="Deposits pending" value={d.depositsDue.length} tone={d.depositsDue.length ? "amber" : undefined} hint="Confirmed, not yet paid" />
        <Stat label="Next 30 days" value={pkr(d.revenue30)} hint="Confirmed bookings arriving" />
        <Stat label="To collect in-house" value={pkr(d.balanceInHouse)} hint="Balance from checked-in guests" />
      </div>

      <div className="adm-columns">
        <section className="adm-card">
          <h2>New requests</h2>
          {d.newRequests.length ? d.newRequests.map((b) => <BookingLine key={b.id} b={b} onOpen={onOpen} />) : <Empty>No new requests. 🎉</Empty>}
        </section>

        <section className="adm-card">
          <h2>Arriving today</h2>
          {d.arrivals.length ? d.arrivals.map((b) => <BookingLine key={b.id} b={b} onOpen={onOpen} />) : <Empty>No arrivals today.</Empty>}
          <h2 className="adm-card-sub">Leaving today</h2>
          {d.departures.length ? d.departures.map((b) => <BookingLine key={b.id} b={b} onOpen={onOpen} />) : <Empty>No departures today.</Empty>}
        </section>

        <section className="adm-card">
          <h2>Deposits pending</h2>
          {d.depositsDue.length
            ? d.depositsDue.map((b) => (
                <BookingLine key={b.id} b={b} onOpen={onOpen} meta={<span className="adm-badge tone-amber">{pkr(b.deposit_pkr - (b.paid_pkr ?? 0))} due</span>} />
              ))
            : <Empty>All confirmed bookings have paid their deposit.</Empty>}
        </section>

        <section className="adm-card">
          <h2>Needs a room number</h2>
          {d.needsRoom.length
            ? d.needsRoom.map((b) => <BookingLine key={b.id} b={b} onOpen={onOpen} />)
            : <Empty>Every confirmed booking has a room.</Empty>}
        </section>

        <section className="adm-card">
          <h2>In the hotel now</h2>
          {d.inHouse.length
            ? d.inHouse.map((b) => (
                <BookingLine key={b.id} b={b} onOpen={onOpen} meta={balanceDue(b) ? <span className="adm-badge tone-amber">{pkr(balanceDue(b))} due</span> : <span className="adm-badge tone-green">Paid</span>} />
              ))
            : <Empty>No guests checked in.</Empty>}
        </section>
      </div>
    </div>
  );
}
