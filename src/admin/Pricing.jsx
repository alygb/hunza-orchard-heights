import { useEffect, useState } from "react";
import { Icon } from "../site/ui";
import { applyContent, currentContent, formatUSD } from "../site/data";
import { rowsToContent } from "../site/content";
import { activeTypes, dateTime, pkr, shortDate, supabase, todayPK } from "./lib";

/* =====================================================
   /admin/pricing — base prices, deposit, seasonal offers
===================================================== */

const blankOffer = () => ({ name: "", start: todayPK(), end: todayPK(), percent: -10, rooms: [], show: true });

export default function Pricing() {
  const [rates, setRates] = useState(() => currentContent().rates);
  const [offers, setOffers] = useState(() => currentContent().seasons);
  const [meta, setMeta] = useState({});
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let alive = true;
    supabase.from("site_content").select("key,value,updated_at,updated_by").then(({ data }) => {
      if (!alive || !data) return;
      applyContent(rowsToContent(data));
      const c = currentContent();
      setRates(c.rates);
      setOffers(c.seasons);
      setMeta(Object.fromEntries(data.map((r) => [r.key, r])));
      setReady(true);
    });
    return () => { alive = false; };
  }, []);

  const types = activeTypes();
  const today = todayPK();
  const setPrice = (id, v) => { setRates((r) => ({ ...r, rooms: { ...r.rooms, [id]: v } })); setStatus(""); };
  const setOffer = (i, patch) => { setOffers((os) => os.map((o, j) => (j === i ? { ...o, ...patch } : o))); setStatus(""); };
  const move = (i, d) => setOffers((os) => { const n = os.slice(); [n[i], n[i + d]] = [n[i + d], n[i]]; return n; });

  async function save() {
    setStatus("");
    const rooms = {};
    for (const t of types) {
      const p = Number(rates.rooms[t.id]);
      if (!Number.isInteger(p) || p <= 0) return setStatus(`Enter a price for ${t.name}.`);
      rooms[t.id] = p;
    }
    for (const [id, p] of Object.entries(rates.rooms)) if (!(id in rooms) && Number(p) > 0) rooms[id] = Number(p); // hidden types keep theirs
    const pct = Number(rates.depositPercent);
    if (!Number.isInteger(pct) || pct < 0 || pct > 100) return setStatus("Deposit must be between 0 and 100%.");

    const seasons = [];
    for (const o of offers) {
      const percent = Number(o.percent);
      if (!o.name.trim()) return setStatus("Give every offer a name.");
      if (!o.start || !o.end || o.end < o.start) return setStatus(`Check the dates of “${o.name}”.`);
      if (!Number.isFinite(percent) || percent === 0 || percent < -90 || percent > 300) return setStatus(`“${o.name}”: change must be between −90% and +300% (not 0).`);
      seasons.push({ name: o.name.trim(), start: o.start, end: o.end, percent: Math.round(percent), rooms: o.rooms, show: o.show !== false });
    }

    const value = { depositPercent: pct, rooms };
    setSaving(true);
    const { data, error } = await supabase.from("site_content")
      .upsert([{ key: "rates", value }, { key: "seasons", value: seasons }])
      .select("key,updated_at,updated_by");
    setSaving(false);
    if (error) return setStatus(error.message);
    applyContent({ rates: value, seasons });
    setMeta((m) => ({ ...m, ...Object.fromEntries(data.map((r) => [r.key, r])) }));
    setStatus("saved");
  }

  if (!ready) return <div className="adm-loading">Loading prices…</div>;

  const lastChange = [meta.rates, meta.seasons].filter(Boolean).sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0];

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <h1>Pricing</h1>
        <p className="adm-muted">Prices include breakfast and taxes. Changes apply to new bookings straight away; existing bookings keep their price.</p>
      </header>

      <section className="adm-card adm-form">
        <div className="adm-section">
          <h3>Base price per room, per night</h3>
          <div className="adm-price-rows">
            {types.map((t) => {
              const live = offers.find((o) => o.start <= today && today <= o.end && (o.rooms.length === 0 || o.rooms.includes(t.id)));
              const base = Number(rates.rooms[t.id]) || 0;
              return (
                <label key={t.id} className="adm-price-row">
                  <span>{t.name}<small>{t.rooms.length} rooms · up to {t.guests} guests{live ? ` · today ${pkr(Math.round(base * (1 + live.percent / 100)))} (${live.name})` : ""}</small></span>
                  <input type="number" min={1} step={500} value={rates.rooms[t.id] ?? ""} onChange={(e) => setPrice(t.id, e.target.value)} />
                  <small>{base > 0 ? formatUSD(base) : ""}</small>
                </label>
              );
            })}
          </div>
        </div>

        <div className="adm-section">
          <h3>Deposit</h3>
          <div className="adm-grid">
            <label>Deposit to confirm a booking (%)
              <input type="number" min={0} max={100} value={rates.depositPercent} onChange={(e) => { setRates((r) => ({ ...r, depositPercent: e.target.value })); setStatus(""); }} />
            </label>
          </div>
        </div>

        <div className="adm-section">
          <h3>Seasonal offers & peak prices</h3>
          <p className="adm-muted adm-help">
            Use a <strong>minus</strong> number for a discount (−25 = 25% off) and a <strong>plus</strong> number for a peak-season price (+20).
            Each night is priced on its own, so a stay that runs into an offer only gets it on those nights. If two offers overlap, the one higher in the list wins.
          </p>

          <div className="adm-list">
            {offers.length === 0 && <p className="adm-empty">No seasonal prices — every night uses the base price.</p>}
            {offers.map((o, i) => {
              const pct = Number(o.percent) || 0;
              const state = o.end < today ? "Ended" : o.start <= today ? "On now" : "Upcoming";
              return (
                <div className="adm-list-item" key={i}>
                  <div className="adm-offer-head">
                    <strong>{o.name || "New offer"}</strong>
                    <span className={`adm-badge ${state === "On now" ? "tone-green" : state === "Ended" ? "tone-grey" : "tone-blue"}`}>{state}</span>
                  </div>
                  <div className="adm-grid">
                    <label>Name (shown to guests)
                      <input value={o.name} onChange={(e) => setOffer(i, { name: e.target.value })} placeholder="Winter offer" />
                    </label>
                    <label>Price change (%)
                      <input type="number" min={-90} max={300} value={o.percent} onChange={(e) => setOffer(i, { percent: e.target.value })} />
                    </label>
                    <label>From
                      <input type="date" value={o.start} onChange={(e) => setOffer(i, { start: e.target.value })} />
                    </label>
                    <label>To (last night included)
                      <input type="date" value={o.end} min={o.start} onChange={(e) => setOffer(i, { end: e.target.value })} />
                    </label>
                  </div>
                  <div>
                    <p className="adm-label">Applies to</p>
                    <div className="adm-chips">
                      <button type="button" className={`adm-chip ${o.rooms.length === 0 ? "is-on" : ""}`} onClick={() => setOffer(i, { rooms: [] })}>All rooms</button>
                      {types.map((t) => {
                        const on = o.rooms.includes(t.id);
                        return (
                          <button type="button" key={t.id} className={`adm-chip ${on ? "is-on" : ""}`} aria-pressed={on}
                            onClick={() => setOffer(i, { rooms: on ? o.rooms.filter((x) => x !== t.id) : [...o.rooms, t.id] })}>
                            {t.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {pct < 0 && (
                    <label className="adm-check">
                      <input type="checkbox" checked={o.show !== false} onChange={(e) => setOffer(i, { show: e.target.checked })} /> Advertise on the website (shows the normal price crossed out)
                    </label>
                  )}
                  {pct !== 0 && (
                    <p className="adm-muted adm-help">
                      {shortDate(o.start)} – {shortDate(o.end)}:{" "}
                      {types.filter((t) => o.rooms.length === 0 || o.rooms.includes(t.id)).slice(0, 3).map((t) => {
                        const base = Number(rates.rooms[t.id]) || 0;
                        return `${t.name} ${pkr(base)} → ${pkr(Math.round(base * (1 + pct / 100)))}`;
                      }).join(" · ")}
                    </p>
                  )}
                  <div className="adm-list-actions">
                    <button type="button" className="adm-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
                    <button type="button" className="adm-btn" disabled={i === offers.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
                    <button type="button" className="adm-btn adm-btn-ghost" onClick={() => setOffers((os) => os.filter((_, j) => j !== i))}>Remove</button>
                  </div>
                </div>
              );
            })}
            <button type="button" className="adm-btn" onClick={() => setOffers((os) => [...os, blankOffer()])}>
              <Icon name="plus" size={15} /> Add seasonal price
            </button>
          </div>
        </div>

        <div className="adm-savebar">
          <span className="adm-muted">
            {status === "saved" ? <strong className="adm-saved"><Icon name="check" size={14} /> Saved — live on the website now</strong>
              : lastChange ? `Last changed by ${lastChange.updated_by ?? "—"} · ${dateTime(lastChange.updated_at)}` : "Showing the original prices — not changed yet"}
          </span>
          {status && status !== "saved" && <span className="adm-error">{status}</span>}
          <button type="button" className="adm-btn adm-btn-primary" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save & publish"}</button>
        </div>
      </section>
    </div>
  );
}
