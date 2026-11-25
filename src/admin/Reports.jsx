import { useMemo, useState } from "react";
import { Icon } from "../site/ui";
import { OCCUPYING, SOURCES, addDays, categoryName, pkr, sellableRoomCount, todayPK } from "./lib";

/* =====================================================
   /admin/reports — monthly revenue & booking statistics

   Revenue and nights are counted on the nights actually stayed:
   a booking from 30 Jan to 2 Feb counts 2 nights in January and
   1 in February, with its price split the same way.
   "Booked" = confirmed, deposit paid, checked in or checked out.
===================================================== */

const BOOKED = new Set([...OCCUPYING, "checked_out"]);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const daysInMonth = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
const compact = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(Math.round(n)));
const pct = (n) => `${Math.round(n)}%`;

function buildReport(bookings, year) {
  const months = MONTHS.map((label, m) => ({ label, m, revenue: 0, roomNights: 0, bookings: 0, cancelled: 0, capacity: sellableRoomCount() * daysInMonth(year, m) }));
  const sources = {};
  const types = {};
  let collected = 0;

  for (const b of bookings) {
    const inYear = b.check_in.slice(0, 4) === String(year);
    if (["cancelled", "declined"].includes(b.status)) {
      if (inYear) months[Number(b.check_in.slice(5, 7)) - 1].cancelled++;
      continue;
    }
    if (!BOOKED.has(b.status)) continue;

    if (inYear) {
      months[Number(b.check_in.slice(5, 7)) - 1].bookings++;
      collected += b.paid_pkr ?? 0;
      const s = (sources[b.source] ??= { bookings: 0, revenue: 0 });
      s.bookings++;
      s.revenue += b.total_pkr;
    }

    // split nights and money across the months they fall in
    const perRoomNight = b.total_pkr / Math.max(1, b.nights * b.rooms);
    for (let d = b.check_in; d < b.check_out; d = addDays(d, 1)) {
      if (d.slice(0, 4) !== String(year)) continue;
      const mo = months[Number(d.slice(5, 7)) - 1];
      mo.roomNights += b.rooms;
      mo.revenue += perRoomNight * b.rooms;
      const t = (types[b.room_id] ??= { nights: 0, revenue: 0 });
      t.nights += b.rooms;
      t.revenue += perRoomNight * b.rooms;
    }
  }

  for (const mo of months) {
    mo.revenue = Math.round(mo.revenue);
    mo.occupancy = mo.capacity ? (mo.roomNights / mo.capacity) * 100 : 0;
    mo.adr = mo.roomNights ? Math.round(mo.revenue / mo.roomNights) : 0;
  }

  const total = (k) => months.reduce((n, mo) => n + mo[k], 0);
  const revenue = total("revenue");
  const roomNights = total("roomNights");
  const capacity = total("capacity");
  const bookingsCount = total("bookings");
  const cancelled = total("cancelled");

  return {
    months,
    totals: {
      revenue, roomNights, bookings: bookingsCount, cancelled, collected,
      occupancy: capacity ? (roomNights / capacity) * 100 : 0,
      adr: roomNights ? Math.round(revenue / roomNights) : 0,
      cancelRate: bookingsCount + cancelled ? (cancelled / (bookingsCount + cancelled)) * 100 : 0,
    },
    sources: Object.entries(sources).map(([k, v]) => ({ label: SOURCES[k] ?? k, ...v })).sort((a, b) => b.revenue - a.revenue),
    types: Object.entries(types).map(([k, v]) => ({ label: categoryName(k), ...v, revenue: Math.round(v.revenue) })).sort((a, b) => b.revenue - a.revenue),
  };
}

/* ---------- charts (single series, one hue) ---------- */

function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v);
}

/* Monthly columns with gridlines, a tooltip on each column, and only the peak labelled */
function ColumnChart({ data, value, format, axisFormat, title, highlight }) {
  const [hover, setHover] = useState(null);
  const max = niceMax(Math.max(...data.map(value), 0));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const peak = data.reduce((best, d, i) => (value(d) > value(data[best]) ? i : best), 0);

  return (
    <figure className="adm-chart">
      <figcaption>{title}</figcaption>
      <div className="adm-colchart">
        <div className="adm-colchart-axis" aria-hidden="true">
          {ticks.slice().reverse().map((t) => <span key={t}>{axisFormat(t)}</span>)}
        </div>
        <div className="adm-colchart-plot">
          {ticks.map((t) => <i key={t} className="adm-grid-line" style={{ bottom: `${(t / max) * 100}%` }} />)}
          {data.map((d, i) => {
            const v = value(d);
            const h = (v / max) * 100;
            return (
              <div
                key={d.label}
                className={`adm-col ${highlight === i ? "is-current" : ""}`}
                tabIndex={0}
                role="img"
                aria-label={`${d.label}: ${format(v)}`}
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
              >
                {v > 0 && i === peak && hover === null && <span className="adm-col-label" style={{ bottom: `${h}%` }}>{format(v)}</span>}
                <span className="adm-col-bar" style={{ height: `${h}%` }} />
                {hover === i && (
                  <span className="adm-tip" style={{ bottom: `${Math.min(h, 80)}%` }}>
                    <strong>{format(v)}</strong> {d.label}
                  </span>
                )}
                <small>{d.label}</small>
              </div>
            );
          })}
        </div>
      </div>
    </figure>
  );
}

/* Horizontal bars, value at the tip */
function BarList({ rows, value, format, sub, title, empty }) {
  const max = Math.max(...rows.map(value), 0) || 1;
  return (
    <figure className="adm-chart">
      <figcaption>{title}</figcaption>
      {rows.length === 0 ? <p className="adm-empty">{empty}</p> : (
        <div className="adm-barlist">
          {rows.map((r) => (
            <div key={r.label} className="adm-barlist-row" title={`${r.label}: ${format(value(r))}`}>
              <span className="adm-barlist-label">{r.label}<small>{sub(r)}</small></span>
              <span className="adm-barlist-track">
                <span className="adm-barlist-bar" style={{ width: `${(value(r) / max) * 100}%` }} />
                <span className="adm-barlist-value">{format(value(r))}</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </figure>
  );
}

/* ---------- page ---------- */

export default function Reports({ bookings }) {
  const today = todayPK();
  const thisYear = Number(today.slice(0, 4));
  const years = useMemo(() => {
    const ys = new Set([thisYear, ...bookings.map((b) => Number(b.check_in.slice(0, 4)))]);
    return [...ys].sort((a, b) => b - a);
  }, [bookings, thisYear]);
  const [year, setYear] = useState(thisYear);
  const r = useMemo(() => buildReport(bookings, year), [bookings, year]);
  const currentMonth = year === thisYear ? Number(today.slice(5, 7)) - 1 : null;

  const downloadCsv = () => {
    const head = ["Month", "Revenue (PKR)", "Room-nights", "Occupancy %", "Avg rate (PKR)", "Bookings", "Cancelled"];
    const rows = r.months.map((m) => [`${m.label} ${year}`, m.revenue, m.roomNights, m.occupancy.toFixed(1), m.adr, m.bookings, m.cancelled]);
    const csv = [head, ...rows].map((row) => row.join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `hunza-orchard-heights-report-${year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const t = r.totals;

  return (
    <div className="adm-page">
      <header className="adm-page-head adm-page-head-row">
        <div>
          <h1>Reports</h1>
          <p className="adm-muted">Confirmed stays only. Revenue is counted on the nights stayed, including breakfast and taxes.</p>
        </div>
        <div className="adm-cal-nav">
          <select value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Year" className="adm-select-auto">
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <button type="button" className="adm-btn" onClick={downloadCsv}><Icon name="arrow" size={15} /> Download CSV</button>
        </div>
      </header>

      <div className="adm-stats">
        <div className="adm-stat"><small>Revenue {year}</small><strong>{pkr(t.revenue)}</strong><span>{pkr(t.collected)} collected so far</span></div>
        <div className="adm-stat"><small>Occupancy</small><strong>{pct(t.occupancy)}</strong><span>{t.roomNights} room-nights sold</span></div>
        <div className="adm-stat"><small>Average room rate</small><strong>{pkr(t.adr)}</strong><span>per room, per night</span></div>
        <div className="adm-stat"><small>Bookings</small><strong>{t.bookings}</strong><span>{t.cancelled} cancelled · {pct(t.cancelRate)} cancellation rate</span></div>
      </div>

      <div className="adm-columns adm-columns-2">
        <section className="adm-card">
          <ColumnChart title={`Revenue by month, ${year} (PKR)`} data={r.months} value={(m) => m.revenue} format={pkr} axisFormat={compact} highlight={currentMonth} />
        </section>
        <section className="adm-card">
          <ColumnChart title={`Occupancy by month, ${year}`} data={r.months} value={(m) => m.occupancy} format={pct} axisFormat={pct} highlight={currentMonth} />
        </section>
        <section className="adm-card">
          <BarList
            title={`Revenue by room type, ${year}`}
            rows={r.types}
            value={(x) => x.revenue}
            format={pkr}
            sub={(x) => `${x.nights} room-nights`}
            empty="No stays this year yet."
          />
        </section>
        <section className="adm-card">
          <BarList
            title={`Where bookings come from, ${year}`}
            rows={r.sources}
            value={(x) => x.bookings}
            format={(n) => `${n} booking${n === 1 ? "" : "s"}`}
            sub={(x) => pkr(x.revenue)}
            empty="No bookings this year yet."
          />
        </section>
      </div>

      <section className="adm-card">
        <h2>Month by month</h2>
        <div className="adm-table-wrap adm-table-flat">
          <table className="adm-table adm-table-static">
            <thead>
              <tr><th>Month</th><th className="num">Revenue</th><th className="num">Room-nights</th><th className="num">Occupancy</th><th className="num">Avg rate</th><th className="num">Bookings</th><th className="num">Cancelled</th></tr>
            </thead>
            <tbody>
              {r.months.map((m) => (
                <tr key={m.label} className={currentMonth === m.m ? "is-current" : ""}>
                  <td data-label="Month"><strong>{m.label} {year}</strong></td>
                  <td data-label="Revenue" className="num">{m.revenue ? pkr(m.revenue) : "—"}</td>
                  <td data-label="Room-nights" className="num">{m.roomNights || "—"}</td>
                  <td data-label="Occupancy" className="num">{m.roomNights ? pct(m.occupancy) : "—"}</td>
                  <td data-label="Avg rate" className="num">{m.adr ? pkr(m.adr) : "—"}</td>
                  <td data-label="Bookings" className="num">{m.bookings || "—"}</td>
                  <td data-label="Cancelled" className="num">{m.cancelled || "—"}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td><strong>Total</strong></td>
                <td className="num"><strong>{pkr(t.revenue)}</strong></td>
                <td className="num">{t.roomNights}</td>
                <td className="num">{pct(t.occupancy)}</td>
                <td className="num">{t.adr ? pkr(t.adr) : "—"}</td>
                <td className="num">{t.bookings}</td>
                <td className="num">{t.cancelled}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
