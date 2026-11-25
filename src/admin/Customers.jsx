import { useMemo, useState } from "react";
import { Icon } from "../site/ui";
import { OCCUPYING, SOURCES, categoryName, guestWhatsApp, pkr, shortDate, waNumber } from "./lib";
import { Empty, StatusBadge } from "./ui";

/* =====================================================
   /admin/customers — guests built from their bookings
===================================================== */

const STAYED = new Set([...OCCUPYING, "checked_out"]);

/* Same guest = same phone number (or same email when there's no usable phone) */
const guestKey = (b) => {
  const phone = waNumber(b.guest_phone);
  if (phone.length >= 9) return `p:${phone}`;
  if (b.guest_email) return `e:${b.guest_email.toLowerCase()}`;
  return `b:${b.id}`;
};

function buildCustomers(bookings) {
  const map = new Map();
  for (const b of bookings) {
    const k = guestKey(b);
    if (!map.has(k)) map.set(k, { key: k, bookings: [] });
    map.get(k).bookings.push(b);
  }
  return [...map.values()].map((c) => {
    const list = c.bookings.sort((a, b) => b.check_in.localeCompare(a.check_in));
    const latest = [...list].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    const stays = list.filter((b) => STAYED.has(b.status));
    return {
      ...c,
      name: latest.guest_name,
      phone: latest.guest_phone,
      email: list.find((b) => b.guest_email)?.guest_email ?? "",
      stays: stays.length,
      nights: stays.reduce((n, b) => n + b.nights * b.rooms, 0),
      spent: stays.reduce((n, b) => n + b.total_pkr, 0),
      paid: list.reduce((n, b) => n + (b.paid_pkr ?? 0), 0),
      lastStay: stays[0]?.check_in ?? null,
      cancelled: list.filter((b) => ["cancelled", "declined"].includes(b.status)).length,
      firstSeen: list.reduce((m, b) => (b.created_at < m ? b.created_at : m), latest.created_at),
      requests: list.map((b) => b.special_request).filter(Boolean),
      notes: list.map((b) => b.staff_notes).filter(Boolean),
    };
  });
}

const SORTS = {
  recent: { label: "Most recent", fn: (a, b) => (b.lastStay ?? b.firstSeen).localeCompare(a.lastStay ?? a.firstSeen) },
  spent: { label: "Highest spend", fn: (a, b) => b.spent - a.spent },
  stays: { label: "Most stays", fn: (a, b) => b.stays - a.stays },
  name: { label: "Name A–Z", fn: (a, b) => a.name.localeCompare(b.name) },
};

export default function Customers({ bookings, onOpen }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("recent");
  const [openKey, setOpenKey] = useState(null);

  const customers = useMemo(() => buildCustomers(bookings), [bookings]);
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return customers
      .filter((c) => !n || [c.name, c.phone, c.email].join(" ").toLowerCase().includes(n))
      .sort(SORTS[sort].fn);
  }, [customers, q, sort]);

  const returning = customers.filter((c) => c.stays > 1).length;
  const open = customers.find((c) => c.key === openKey);

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <h1>Customers</h1>
        <p className="adm-muted">{customers.length} guests · {returning} returning guest{returning === 1 ? "" : "s"}</p>
      </header>

      <div className="adm-toolbar">
        <input type="search" className="adm-search" placeholder="Search name, phone or email…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers" />
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort" className="adm-select-auto">
          {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
        </select>
      </div>

      {list.length === 0 ? <Empty>No guests match.</Empty> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>Guest</th><th>Contact</th><th className="num">Stays</th><th className="num">Nights</th><th className="num">Total spent</th><th>Last stay</th></tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.key} onClick={() => setOpenKey(c.key)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setOpenKey(c.key)}>
                  <td data-label="Guest">
                    <strong>{c.name}</strong>
                    <small>{c.stays > 1 ? "Returning guest · " : ""}{c.bookings.length} booking{c.bookings.length === 1 ? "" : "s"}{c.cancelled ? ` · ${c.cancelled} cancelled` : ""}</small>
                  </td>
                  <td data-label="Contact">{c.phone}<small>{c.email || "—"}</small></td>
                  <td data-label="Stays" className="num">{c.stays}</td>
                  <td data-label="Nights" className="num">{c.nights}</td>
                  <td data-label="Total spent" className="num">{c.spent ? pkr(c.spent) : "—"}</td>
                  <td data-label="Last stay">{c.lastStay ? shortDate(c.lastStay) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {open && (
        <div className="adm-drawer-wrap" onClick={() => setOpenKey(null)}>
          <aside className="adm-drawer" role="dialog" aria-modal="true" aria-label={open.name} onClick={(e) => e.stopPropagation()}>
            <header className="adm-drawer-head">
              <div>
                <p className="adm-muted">Guest since {shortDate(open.firstSeen.slice(0, 10))}</p>
                <h2>{open.name}</h2>
                {open.stays > 1 && <span className="adm-badge tone-green">Returning guest</span>}
              </div>
              <button type="button" className="adm-icon-btn" onClick={() => setOpenKey(null)} aria-label="Close"><Icon name="close" size={20} /></button>
            </header>

            <section className="adm-section">
              <div className="adm-contact">
                <a className="adm-btn adm-btn-wa" href={guestWhatsApp(open.phone)} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                <a className="adm-btn" href={`tel:${open.phone.replace(/\s/g, "")}`}><Icon name="phone" size={15} /> Call</a>
                {open.email && <a className="adm-btn" href={`mailto:${open.email}`}><Icon name="mail" size={15} /> Email</a>}
              </div>
              <p className="adm-muted adm-contact-line">{open.phone}{open.email ? ` · ${open.email}` : ""}</p>
            </section>

            <section className="adm-section">
              <div className="adm-mini-stats">
                <div><small>Stays</small><strong>{open.stays}</strong></div>
                <div><small>Nights</small><strong>{open.nights}</strong></div>
                <div><small>Total spent</small><strong>{pkr(open.spent)}</strong></div>
                <div><small>Paid so far</small><strong>{pkr(open.paid)}</strong></div>
              </div>
            </section>

            {(open.requests.length > 0 || open.notes.length > 0) && (
              <section className="adm-section">
                <h3>Preferences & notes</h3>
                {open.requests.map((r, i) => <p key={`r${i}`} className="adm-request"><strong>Guest asked:</strong> {r}</p>)}
                {open.notes.map((n, i) => <p key={`n${i}`} className="adm-request"><strong>Staff note:</strong> {n}</p>)}
              </section>
            )}

            <section className="adm-section">
              <h3>Booking history</h3>
              {open.bookings.map((b) => (
                <button type="button" key={b.id} className="adm-line" onClick={() => { setOpenKey(null); onOpen(b.id); }}>
                  <span className="adm-line-main">
                    <strong>{shortDate(b.check_in)} → {shortDate(b.check_out)}</strong>
                    <small>{categoryName(b.room_id)}{b.rooms > 1 ? ` × ${b.rooms}` : ""} · {b.nights} night{b.nights > 1 ? "s" : ""} · {b.ref} · {SOURCES[b.source] ?? b.source}</small>
                  </span>
                  <span className="adm-line-side"><StatusBadge status={b.status} /><small>{pkr(b.total_pkr)}</small></span>
                </button>
              ))}
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}
