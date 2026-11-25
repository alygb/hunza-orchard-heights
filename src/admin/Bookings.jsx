import { useMemo, useState } from "react";
import { Icon } from "../site/ui";
import { HOLDING, SOURCES, balanceDue, categoryName, dateTime, pkr, shortDate, todayPK } from "./lib";
import { Empty, StatusBadge } from "./ui";

const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "new", label: "New", test: (b) => b.status === "new" },
  { id: "upcoming", label: "Upcoming", test: (b, t) => ["confirmed", "deposit_paid"].includes(b.status) && b.check_out > t },
  { id: "inhouse", label: "In hotel", test: (b) => b.status === "checked_in" },
  { id: "past", label: "Past", test: (b, t) => b.status === "checked_out" || (HOLDING.has(b.status) && b.check_out <= t) },
  { id: "cancelled", label: "Cancelled / rejected", test: (b) => ["cancelled", "declined"].includes(b.status) },
];

const SORTS = {
  received: { label: "Newest first", fn: (a, b) => b.created_at.localeCompare(a.created_at) },
  arrival: { label: "Arrival date", fn: (a, b) => a.check_in.localeCompare(b.check_in) },
};

export default function Bookings({ bookings, onOpen, go, initialFilter = "all", onQuick }) {
  const [busy, setBusy] = useState(null);
  const quick = async (e, b, status) => {
    e.stopPropagation();
    if (status === "declined" && !window.confirm(`Reject the request from ${b.guest_name}?`)) return;
    setBusy(b.id);
    await onQuick(b.id, { status });
    setBusy(null);
  };
  const [filter, setFilter] = useState(FILTERS.some((f) => f.id === initialFilter) ? initialFilter : "all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState(initialFilter === "upcoming" ? "arrival" : "received");
  const today = todayPK();

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.id, bookings.filter((b) => f.test(b, today)).length])),
    [bookings, today]
  );

  const list = useMemo(() => {
    const f = FILTERS.find((x) => x.id === filter);
    const needle = q.trim().toLowerCase();
    return bookings
      .filter((b) => f.test(b, today))
      .filter(
        (b) =>
          !needle ||
          [b.ref, b.guest_name, b.guest_phone, b.guest_email, b.room_name, ...(b.room_numbers ?? [])]
            .join(" ")
            .toLowerCase()
            .includes(needle)
      )
      .sort(SORTS[sort].fn);
  }, [bookings, filter, q, sort, today]);

  return (
    <div className="adm-page">
      <header className="adm-page-head adm-page-head-row">
        <h1>Bookings</h1>
        <button type="button" className="adm-btn adm-btn-primary" onClick={() => go("/admin/new")}>
          <Icon name="plus" size={16} /> Add booking
        </button>
      </header>

      <div className="adm-toolbar">
        <div className="adm-tabs" role="tablist" aria-label="Filter bookings">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              className={filter === f.id ? "is-active" : ""}
              onClick={() => setFilter(f.id)}
            >
              {f.label} <span>{counts[f.id]}</span>
            </button>
          ))}
        </div>
        <div className="adm-toolbar-right">
          <input
            type="search"
            className="adm-search"
            placeholder="Search name, phone, reference, room…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search bookings"
          />
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
          </select>
        </div>
      </div>

      {list.length === 0 ? (
        <Empty>No bookings match.</Empty>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Guest</th>
                <th>Room</th>
                <th>Dates</th>
                <th>Status</th>
                <th className="num">Total</th>
                <th className="num">Due</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {list.map((b) => (
                <tr key={b.id} onClick={() => onOpen(b.id)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onOpen(b.id)}>
                  <td data-label="Guest">
                    <strong>{b.guest_name}</strong>
                    <small>{b.ref} · {SOURCES[b.source] ?? b.source} · {dateTime(b.created_at)}</small>
                  </td>
                  <td data-label="Room">
                    {categoryName(b.room_id)}{b.rooms > 1 ? ` × ${b.rooms}` : ""}
                    <small>{b.room_numbers?.length ? `Room ${b.room_numbers.join(", ")}` : "No room yet"}</small>
                  </td>
                  <td data-label="Dates">
                    {shortDate(b.check_in)} → {shortDate(b.check_out)}
                    <small>{b.nights} night{b.nights > 1 ? "s" : ""} · {b.adults + b.children} guest{b.adults + b.children > 1 ? "s" : ""}</small>
                  </td>
                  <td data-label="Status"><StatusBadge status={b.status} /></td>
                  <td data-label="Total" className="num">{pkr(b.total_pkr)}</td>
                  <td data-label="Due" className="num">{balanceDue(b) ? pkr(balanceDue(b)) : "—"}</td>
                  <td className="adm-row-actions">
                    {b.status === "new" && (
                      <>
                        <button type="button" className="adm-btn adm-btn-primary adm-btn-sm" disabled={busy === b.id} onClick={(e) => quick(e, b, "confirmed")}>Accept</button>
                        <button type="button" className="adm-btn adm-btn-sm" disabled={busy === b.id} onClick={(e) => quick(e, b, "declined")}>Reject</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
