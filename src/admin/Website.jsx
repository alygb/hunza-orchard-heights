import { useEffect, useState } from "react";
import { Icon } from "../site/ui";
import { CATEGORIES, ROADS, applyContent, currentContent } from "../site/data";
import { dateTime, supabase, todayPK, waNumber } from "./lib";
import { rowsToContent } from "../site/content";

/* =====================================================
   /admin/website — edit what visitors see on the site
===================================================== */

const TABS = [
  { id: "contact", label: "Contact" },
  { id: "roads", label: "Road status" },
  { id: "services", label: "Services & packages" },
  { id: "reviews", label: "Reviews" },
  { id: "payment", label: "Payment details" },
];

const ICONS = [
  ["pin", "Map pin"], ["car", "Car"], ["flame", "Fire"], ["mountain", "Mountain"],
  ["leaf", "Leaf"], ["dish", "Food"], ["sun", "Sun"], ["users", "People"], ["gift", "Gift"],
];

const thisMonth = () => new Date(Date.now() + 5 * 3600_000).getUTCMonth();

const prettyToday = () =>
  new Date(`${todayPK()}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/* ---------- save bar shared by every section ---------- */

function SaveBar({ onSave, saving, status, meta }) {
  return (
    <div className="adm-savebar">
      <span className="adm-muted">
        {status === "saved" ? <strong className="adm-saved"><Icon name="check" size={14} /> Saved — live on the website now</strong>
          : meta ? `Last changed by ${meta.updated_by ?? "—"} · ${dateTime(meta.updated_at)}` : "Not changed yet — showing the original website text"}
      </span>
      {status && status !== "saved" && <span className="adm-error">{status}</span>}
      <button type="button" className="adm-btn adm-btn-primary" onClick={onSave} disabled={saving}>
        {saving ? "Saving…" : "Save & publish"}
      </button>
    </div>
  );
}

/* ---------- list editor (services, packages, reviews) ---------- */

function ListEditor({ items, onChange, fields, addLabel, empty }) {
  const update = (i, k, v) => onChange(items.map((it, j) => (j === i ? { ...it, [k]: v } : it)));
  const move = (i, d) => {
    const next = items.slice();
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <div className="adm-list">
      {items.length === 0 && <p className="adm-empty">{empty}</p>}
      {items.map((it, i) => (
        <div className="adm-list-item" key={i}>
          <div className="adm-grid">
            {fields.map((f) => (
              <label key={f.key} className={f.wide ? "adm-wide" : ""}>{f.label}
                {f.type === "textarea" ? (
                  <textarea rows={f.rows ?? 2} value={it[f.key] ?? ""} onChange={(e) => update(i, f.key, e.target.value)} placeholder={f.placeholder} />
                ) : f.type === "icon" ? (
                  <select value={it[f.key] ?? "leaf"} onChange={(e) => update(i, f.key, e.target.value)}>
                    {ICONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                ) : (
                  <input value={it[f.key] ?? ""} onChange={(e) => update(i, f.key, e.target.value)} placeholder={f.placeholder} />
                )}
              </label>
            ))}
          </div>
          <div className="adm-list-actions">
            <button type="button" className="adm-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
            <button type="button" className="adm-btn" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
            <button type="button" className="adm-btn adm-btn-ghost" onClick={() => onChange(items.filter((_, j) => j !== i))}>Remove</button>
          </div>
        </div>
      ))}
      <button type="button" className="adm-btn" onClick={() => onChange([...items, {}])}>
        <Icon name="plus" size={15} /> {addLabel}
      </button>
    </div>
  );
}

/* ---------- the page ---------- */

export default function Website() {
  const [tab, setTab] = useState("contact");
  const [draft, setDraft] = useState(currentContent);
  const [meta, setMeta] = useState({});
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({});
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");

  /* Load the latest saved content first, so the forms never start from an old copy */
  useEffect(() => {
    let alive = true;
    supabase.from("site_content").select("key,value,updated_at,updated_by").then(({ data, error }) => {
      if (!alive) return;
      if (error) return setLoadError(error.message);
      applyContent(rowsToContent(data));
      setDraft(currentContent());
      setMeta(Object.fromEntries(data.map((r) => [r.key, r])));
      setReady(true);
    });
    return () => { alive = false; };
  }, []);

  const set = (key, value) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setStatus((s) => ({ ...s, [key]: "" }));
  };

  /* clean up a section before saving; returns [value, error] */
  function prepare(keys, src = draft) {
    const out = {};
    for (const key of keys) {
      let v = src[key];
      if (key === "contact") {
        const wa = waNumber(v.whatsapp ?? "");
        if (v.whatsapp && !/^\d{8,15}$/.test(wa)) return [null, "WhatsApp number doesn't look right — e.g. 0300 1234567."];
        v = { phone: (v.phone ?? "").trim(), whatsapp: wa, email: (v.email ?? "").trim() };
      }
      if (key === "rates") {
        const rooms = {};
        for (const c of CATEGORIES) {
          const p = Number(v.rooms[c.id]);
          if (!Number.isInteger(p) || p <= 0) return [null, `Enter a price for ${c.name}.`];
          rooms[c.id] = p;
        }
        const pct = Number(v.depositPercent);
        if (!Number.isInteger(pct) || pct < 0 || pct > 100) return [null, "Deposit must be between 0 and 100%."];
        v = { depositPercent: pct, rooms };
      }
      if (key === "roads") {
        v = v.map((r) => ({
          id: r.id,
          status: r.status,
          note: r.status ? (r.note ?? "").trim() : "",
          updated: r.status ? (r.updated || prettyToday()) : "",
        }));
      }
      if (["services", "packages", "reviews"].includes(key)) {
        v = v.map((x) => Object.fromEntries(Object.entries(x).map(([k, val]) => [k, String(val ?? "").trim()])))
          .filter((x) => x.title || x.name || x.text);
        if (key === "reviews" && v.some((r) => !r.name || !r.text)) return [null, "Each review needs a name and the review text."];
        if (key !== "reviews" && v.some((s) => !s.title)) return [null, "Each item needs a title."];
      }
      if (key === "rating") {
        const value = v.value === "" || v.value == null ? null : Number(v.value);
        const count = v.count === "" || v.count == null ? null : Number(v.count);
        if (value !== null && !(value >= 1 && value <= 5)) return [null, "Rating must be between 1 and 5."];
        if (v.url && !/^https:\/\//.test(v.url)) return [null, "The reviews link must start with https://"];
        v = { value, count, source: (v.source ?? "Google").trim() || "Google", url: (v.url ?? "").trim() };
      }
      if (key === "payment") {
        if (v.cardLink && !/^https:\/\//.test(v.cardLink.trim())) return [null, "The card payment link must start with https://"];
        v = { ...v, cardLink: (v.cardLink ?? "").trim() };
      }
      out[key] = v;
    }
    return [out, null];
  }

  async function save(keys, statusKey = keys[0], src = draft) {
    const [values, err] = prepare(keys, src);
    if (err) {
      setStatus((s) => ({ ...s, [statusKey]: err }));
      return false;
    }
    setSaving(true);
    const rows = keys.map((key) => ({ key, value: values[key] }));
    const { data, error } = await supabase.from("site_content").upsert(rows).select("key,updated_at,updated_by");
    setSaving(false);
    if (error) {
      setStatus((s) => ({ ...s, [statusKey]: error.message }));
      return false;
    }
    applyContent(values); // the dashboard uses the new prices right away too
    setDraft(currentContent());
    setMeta((m) => ({ ...m, ...Object.fromEntries(data.map((r) => [r.key, r])) }));
    setStatus((s) => ({ ...s, [statusKey]: "saved" }));
    return true;
  }

  /* ---------- reviews sent by guests from the website ---------- */
  const [sent, setSent] = useState(null); // null = loading
  const [sentError, setSentError] = useState("");

  useEffect(() => {
    let alive = true;
    supabase.from("review_submissions").select("*").order("created_at", { ascending: false }).then(({ data, error }) => {
      if (!alive) return;
      if (error) setSentError(error.message);
      setSent(data ?? []);
    });
    return () => { alive = false; };
  }, []);

  async function removeSent(id) {
    const { error } = await supabase.from("review_submissions").delete().eq("id", id);
    if (error) return setSentError(error.message);
    setSent((list) => list.filter((r) => r.id !== id));
  }

  async function publishSent(r) {
    setSentError("");
    const review = {
      name: r.name,
      from: r.from_place ?? "",
      date: new Date(r.created_at).toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
      source: "Website",
      stars: String(r.stars),
      text: r.text,
    };
    const ok = await save(["rating", "reviews"], "reviews", { ...draft, reviews: [review, ...draft.reviews] });
    if (ok) await removeSent(r.id);
  }

  const d = draft;

  if (loadError) return <div className="adm-page"><p className="adm-error">Couldn't load website content: {loadError}</p></div>;
  if (!ready) return <div className="adm-loading">Loading website content…</div>;

  return (
    <div className="adm-page">
      <header className="adm-page-head">
        <h1>Website</h1>
        <p className="adm-muted">Changes go live for visitors as soon as you save. Room types and photos are under <strong>Rooms</strong>; prices and offers under <strong>Pricing</strong>.</p>
      </header>

      <div className="adm-tabs" role="tablist" aria-label="Website sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? "is-active" : ""} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ---------------- CONTACT ---------------- */}
      {tab === "contact" && (
        <section className="adm-card adm-form">
          <div className="adm-section">
            <h3>Contact details</h3>
            <p className="adm-muted adm-help">Shown in the footer, booking pages and every WhatsApp button on the site.</p>
            <div className="adm-grid">
              <label>Phone number (shown on the site)
                <input value={d.contact.phone} onChange={(e) => set("contact", { ...d.contact, phone: e.target.value })} placeholder="+92 300 1234567" />
              </label>
              <label>WhatsApp number (receives bookings)
                <input value={d.contact.whatsapp} onChange={(e) => set("contact", { ...d.contact, whatsapp: e.target.value })} placeholder="0300 1234567" />
              </label>
              <label className="adm-wide">Email
                <input type="email" value={d.contact.email} onChange={(e) => set("contact", { ...d.contact, email: e.target.value })} />
              </label>
            </div>
            {/^\d{8,15}$/.test(waNumber(d.contact.whatsapp)) && (
              <p className="adm-muted adm-help">
                Test it: <a className="adm-link" href={`https://wa.me/${waNumber(d.contact.whatsapp)}`} target="_blank" rel="noopener noreferrer">open a WhatsApp chat with {waNumber(d.contact.whatsapp)}</a>
              </p>
            )}
          </div>
          <SaveBar onSave={() => save(["contact"])} saving={saving} status={status.contact} meta={meta.contact} />
        </section>
      )}

      {/* ---------------- ROADS ---------------- */}
      {tab === "roads" && (
        <section className="adm-card adm-form">
          <div className="adm-section">
            <h3>Road & flight status</h3>
            <p className="adm-muted adm-help">
              Leave a road on <strong>Automatic</strong> to show its usual status for the month. When you know the real
              situation (a closure, landslide, flights cancelled), set it here — and switch back to Automatic when it's normal again.
            </p>
            {d.roads.map((r, i) => {
              const usual = ROADS.find((x) => x.id === r.id).usual(thisMonth());
              const upd = (patch) => set("roads", d.roads.map((x, j) => (j === i ? { ...x, ...patch, updated: "" } : x)));
              return (
                <div className="adm-list-item" key={r.id}>
                  <div className="adm-grid">
                    <label>{r.name}
                      <select value={r.status} onChange={(e) => upd({ status: e.target.value })}>
                        <option value="">Automatic (usually {usual.status === "caution" ? "weather dependent" : usual.status})</option>
                        <option value="open">Open</option>
                        <option value="caution">Check first / delays</option>
                        <option value="closed">Closed</option>
                      </select>
                    </label>
                    {r.status ? (
                      <label>Note for travellers
                        <textarea rows={2} value={r.note} onChange={(e) => upd({ note: e.target.value })} placeholder="e.g. Closed near Chilas after a landslide — expected to reopen tomorrow." />
                      </label>
                    ) : (
                      <p className="adm-muted adm-help">Showing: “{usual.note}”</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <SaveBar onSave={() => save(["roads"])} saving={saving} status={status.roads} meta={meta.roads} />
        </section>
      )}

      {/* ---------------- SERVICES & PACKAGES ---------------- */}
      {tab === "services" && (
        <>
          <section className="adm-card adm-form">
            <div className="adm-section">
              <h3>Services</h3>
              <p className="adm-muted adm-help">Shown in “More than a room” on the home page. Each has an “Ask on WhatsApp” button.</p>
              <ListEditor
                items={d.services}
                onChange={(v) => set("services", v)}
                addLabel="Add a service"
                empty="No services — the section will show only packages."
                fields={[
                  { key: "title", label: "Title", placeholder: "Guided valley tours" },
                  { key: "icon", label: "Icon", type: "icon" },
                  { key: "text", label: "Description", type: "textarea", wide: true },
                ]}
              />
            </div>
            <SaveBar onSave={() => save(["services"])} saving={saving} status={status.services} meta={meta.services} />
          </section>
          <section className="adm-card adm-form">
            <div className="adm-section">
              <h3>Packages</h3>
              <ListEditor
                items={d.packages}
                onChange={(v) => set("packages", v)}
                addLabel="Add a package"
                empty="No packages."
                fields={[
                  { key: "title", label: "Name", placeholder: "Honeymoon" },
                  { key: "season", label: "When", placeholder: "March – April / All year" },
                  { key: "text", label: "Description", type: "textarea", wide: true },
                ]}
              />
            </div>
            <SaveBar onSave={() => save(["packages"])} saving={saving} status={status.packages} meta={meta.packages} />
          </section>
        </>
      )}

      {/* ---------------- REVIEWS ---------------- */}
      {tab === "reviews" && (
        <section className="adm-card adm-form">
          <div className="adm-section">
            <h3>Overall rating</h3>
            <p className="adm-muted adm-help">Copy these from your Google Business Profile. Leave empty to hide the rating.</p>
            <div className="adm-grid">
              <label>Rating (1–5)
                <input type="number" min={1} max={5} step={0.1} value={d.rating.value ?? ""} onChange={(e) => set("rating", { ...d.rating, value: e.target.value })} placeholder="4.8" />
              </label>
              <label>Number of reviews
                <input type="number" min={1} value={d.rating.count ?? ""} onChange={(e) => set("rating", { ...d.rating, count: e.target.value })} placeholder="37" />
              </label>
              <label>Where
                <input value={d.rating.source ?? ""} onChange={(e) => set("rating", { ...d.rating, source: e.target.value })} placeholder="Google" />
              </label>
              <label>Link to your reviews
                <input value={d.rating.url ?? ""} onChange={(e) => set("rating", { ...d.rating, url: e.target.value })} placeholder="https://g.page/…" />
              </label>
            </div>
          </div>
          <div className="adm-section">
            <h3>Sent from the website{sent?.length ? ` (${sent.length})` : ""}</h3>
            <p className="adm-muted adm-help">
              Reviews guests write on the website wait here. <strong>Publish</strong> puts one on the home page; <strong>Delete</strong> throws it away.
            </p>
            {sentError && <p className="adm-error">{sentError}</p>}
            {sent === null ? <p className="adm-muted">Loading…</p>
              : sent.length === 0 ? <p className="adm-empty">No new reviews waiting.</p>
              : sent.map((r) => (
                <div className="adm-list-item adm-sent-review" key={r.id}>
                  <p>
                    <strong>{r.name}</strong>{r.from_place ? ` · ${r.from_place}` : ""}
                    {" · "}<span className="adm-stars" aria-label={`${r.stars} out of 5`}>{"★".repeat(r.stars)}{"☆".repeat(5 - r.stars)}</span>
                    <span className="adm-muted"> · {dateTime(r.created_at)}</span>
                  </p>
                  <p className="adm-sent-text">{r.text}</p>
                  <div className="adm-list-actions">
                    <button type="button" className="adm-btn adm-btn-primary" disabled={saving} onClick={() => publishSent(r)}>Publish</button>
                    <button type="button" className="adm-btn adm-btn-ghost" disabled={saving} onClick={() => { if (window.confirm(`Delete the review from ${r.name}?`)) removeSent(r.id); }}>Delete</button>
                  </div>
                </div>
              ))}
          </div>
          <div className="adm-section">
            <h3>Guest reviews</h3>
            <p className="adm-muted adm-help">
              Reviews shown on the home page — published ones from the website, or real reviews you copy from Google or TripAdvisor.
            </p>
            <ListEditor
              items={d.reviews}
              onChange={(v) => set("reviews", v)}
              addLabel="Add a review"
              empty="No reviews on the website yet — guests can still send one from the home page."
              fields={[
                { key: "name", label: "Guest first name", placeholder: "Sara" },
                { key: "from", label: "From", placeholder: "Lahore" },
                { key: "date", label: "When", placeholder: "October 2026" },
                { key: "source", label: "Source", placeholder: "Google" },
                { key: "stars", label: "Stars (1–5)", placeholder: "5" },
                { key: "text", label: "Review", type: "textarea", rows: 3, wide: true },
              ]}
            />
          </div>
          <SaveBar
            onSave={() => save(["rating", "reviews"], "reviews")}
            saving={saving}
            status={status.reviews}
            meta={meta.reviews ?? meta.rating}
          />
        </section>
      )}

      {/* ---------------- PAYMENT ---------------- */}
      {tab === "payment" && (
        <section className="adm-card adm-form">
          <div className="adm-section">
            <p className="adm-muted adm-help">
              Shown to guests on the “Pay your deposit” box and the /pay page. Leave a method empty to hide it.
            </p>
            {[
              ["bank", "Bank transfer", [["bank", "Bank name"], ["accountTitle", "Account title"], ["accountNumber", "Account number"], ["iban", "IBAN"]]],
              ["jazzcash", "JazzCash", [["accountTitle", "Account title"], ["number", "JazzCash number"]]],
              ["easypaisa", "Easypaisa", [["accountTitle", "Account title"], ["number", "Easypaisa number"]]],
            ].map(([k, title, fields]) => (
              <div key={k} className="adm-list-item">
                <h3>{title}</h3>
                <div className="adm-grid">
                  {fields.map(([f, label]) => (
                    <label key={f}>{label}
                      <input value={d.payment[k][f] ?? ""} onChange={(e) => set("payment", { ...d.payment, [k]: { ...d.payment[k], [f]: e.target.value } })} />
                    </label>
                  ))}
                </div>
              </div>
            ))}
            <div className="adm-list-item">
              <h3>Card payment link</h3>
              <label className="adm-wide">Safepay or PayFast payment link
                <input value={d.payment.cardLink ?? ""} onChange={(e) => set("payment", { ...d.payment, cardLink: e.target.value })} placeholder="https://…" />
              </label>
            </div>
          </div>
          <SaveBar onSave={() => save(["payment"])} saving={saving} status={status.payment} meta={meta.payment} />
        </section>
      )}
    </div>
  );
}
