import { useMemo } from "react";
import { HOLDING, OCCUPYING, activeTypes, addDays, sellableRoomCount, balanceDue, coversNight, pkr, todayPK } from "./lib";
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
      // revenue for the nights stayed this month (same rule as Reports)
      revenueMonth: [...active, ...bookings.filter((b) => b.status === "checked_out")].reduce((sum, b) => {
        const perNight = b.total_pkr / Math.max(1, b.nights);
        let n = 0;
        for (let x = b.check_in; x < b.check_out; x = addDays(x, 1)) if (x.slice(0, 7) === today.slice(0, 7)) n++;
        return sum + perNight * n;
      }, 0),
      bookingsTotal: bookings.filter((b) => !["cancelled", "declined"].includes(b.status)).length,
      bookingsMonth: bookings.filter((b) => b.created_at.slice(0, 7) === today.slice(0, 7)).length,
      balanceInHouse: bookings.filter((b) => b.status === "checked_in").reduce((n, b) => n + balanceDue(b), 0),
    };
  }, [bookings, today]);

  const totalRooms = sellableRoomCount();
  const oosCount = activeTypes().reduce((n, c) => n + c.outOfService.length, 0);
  const occupancy = totalRooms ? Math.round((d.roomsTonight / totalRooms) * 100) : 0;

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <h1>Overview</h1>
        <p className="adm-muted">
          {new Date(`${today}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}
        </p>
      </header>

      <div className="adm-stats">
        <Stat label="Total rooms" value={totalRooms} hint={oosCount ? `${oosCount} out of service` : "All in service"} onClick={() => go("/admin/rooms")} />
        <Stat label="Available tonight" value={Math.max(0, totalRooms - d.roomsTonight)} hint={`${d.roomsTonight} occupied`} onClick={() => go("/admin/calendar")} />
        <Stat label="Total bookings" value={d.bookingsTotal} hint={`${d.bookingsMonth} received this month`} onClick={() => go("/admin/bookings")} />
        <Stat label="Revenue this month" value={pkr(Math.round(d.revenueMonth))} hint="Nights stayed this month" onClick={() => go("/admin/reports")} />
      </div>

      <div className="adm-stats">
        <Stat label="New requests" value={d.newRequests.length} tone={d.newRequests.length ? "amber" : undefined} hint="Waiting for a reply" onClick={() => go("/admin/bookings?f=new")} />
        <Stat label="Arriving today" value={d.arrivals.length} hint={`${d.departures.length} leaving today`} />
        <Stat label="Occupancy tonight" value={`${occupancy}%`} hint={`${d.roomsTonight} of ${totalRooms} rooms`} onClick={() => go("/admin/calendar")} />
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
