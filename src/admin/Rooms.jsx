import { useEffect, useMemo, useState } from "react";
import { Icon } from "../site/ui";
import { ROOM_TYPES, applyContent, currentContent } from "../site/data";
import { rowsToContent } from "../site/content";
import { dateTime, pkr, supabase } from "./lib";

/* =====================================================
   /admin/rooms — room types, room numbers, photos
===================================================== */

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

/* Shrink a photo in the browser before upload (max 1600px, WebP) */
async function compress(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not process the photo"))), "image/webp", 0.82)
  );
}

async function uploadPhoto(typeId, file) {
  const blob = await compress(file);
  const path = `rooms/${typeId || "new"}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.webp`;
  const { error } = await supabase.storage.from("site-images").upload(path, blob, { contentType: "image/webp", cacheControl: "31536000" });
  if (error) throw error;
  return supabase.storage.from("site-images").getPublicUrl(path).data.publicUrl;
}

/* ---------- one room type ---------- */

function RoomTypeEditor({ t, price, onChange, onPrice, onRemove, bookingsCount, takenElsewhere }) {
  const [newNumber, setNewNumber] = useState("");
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState("");
  const set = (k, v) => onChange({ ...t, [k]: v });

  const addNumber = () => {
    const n = newNumber.trim().toUpperCase();
    if (!n) return;
    if (t.rooms.includes(n) || takenElsewhere.has(n)) return setErr(`Room ${n} already exists.`);
    set("rooms", [...t.rooms, n].sort());
    setNewNumber("");
    setErr("");
  };

  const toggleOos = (n) =>
    set("outOfService", t.outOfService.includes(n) ? t.outOfService.filter((x) => x !== n) : [...t.outOfService, n]);

  async function onFiles(files, asMain) {
    setErr("");
    setUploading(true);
    try {
      const urls = [];
      for (const f of files) urls.push(await uploadPhoto(t.id, f));
      if (asMain) onChange({ ...t, image: urls[0], photos: [...t.photos, ...urls.slice(1).map((src) => ({ src, alt: t.name }))] });
      else onChange({ ...t, photos: [...t.photos, ...urls.map((src) => ({ src, alt: t.name }))] });
    } catch (e) {
      setErr(`Upload failed: ${e.message}`);
    }
    setUploading(false);
  }

  const sellable = t.rooms.filter((n) => !t.outOfService.includes(n)).length;

  return (
    <article className={`adm-card adm-roomtype ${t.active ? "" : "is-hidden"}`}>
      <header className="adm-roomtype-head">
        <div>
          <h2>{t.name || "New room type"}</h2>
          <p className="adm-muted">
            {t.rooms.length} room{t.rooms.length === 1 ? "" : "s"}{t.outOfService.length ? ` · ${t.outOfService.length} out of service` : ""}
            {" · "}{price > 0 ? `${pkr(price)} / night` : "no price yet"} · {bookingsCount} booking{bookingsCount === 1 ? "" : "s"}
          </p>
        </div>
        <label className="adm-check adm-switch">
          <input type="checkbox" checked={t.active} onChange={(e) => set("active", e.target.checked)} /> Show on website
        </label>
      </header>

      {t.active && (!(price > 0) || sellable === 0) && (
        <p className="adm-warn">Hidden from the website until it has {!(price > 0) ? "a price" : "at least one room in service"}.</p>
      )}

      <div className="adm-roomtype-body">
        {/* photos */}
        <div className="adm-photos">
          <div className="adm-photo-main">
            {t.image ? <img src={t.image} alt="" /> : <span>No photo</span>}
            <label className="adm-btn adm-upload">
              {uploading ? "Uploading…" : "Change main photo"}
              <input type="file" accept="image/*" disabled={uploading} onChange={(e) => e.target.files.length && onFiles([...e.target.files], true)} />
            </label>
          </div>
          <div className="adm-photo-grid">
            {t.photos.map((p, i) => (
              <figure key={p.src}>
                <img src={p.src} alt="" />
                <div>
                  <button type="button" title="Use as main photo" onClick={() => onChange({ ...t, image: p.src, photos: [...t.photos.filter((_, j) => j !== i), ...(t.image ? [{ src: t.image, alt: t.name }] : [])] })}>★</button>
                  <button type="button" title="Remove photo" onClick={() => set("photos", t.photos.filter((_, j) => j !== i))}>✕</button>
                </div>
              </figure>
            ))}
            <label className="adm-photo-add">
              <Icon name="plus" size={20} />
              <span>{uploading ? "Uploading…" : "Add photos"}</span>
              <input type="file" accept="image/*" multiple disabled={uploading} onChange={(e) => e.target.files.length && onFiles([...e.target.files], false)} />
            </label>
          </div>
          <p className="adm-muted adm-help">Bed, bathroom, the view from the window, the balcony… 4–6 photos is ideal.</p>
        </div>

        {/* details */}
        <div className="adm-grid">
          <label>Name
            <input value={t.name} onChange={(e) => set("name", e.target.value)} />
          </label>
          <label>Price per night (PKR)
            <input type="number" min={0} step={500} value={price || ""} onChange={(e) => onPrice(Number(e.target.value))} placeholder="e.g. 25000" />
          </label>
          <label className="adm-wide">Short tagline
            <input value={t.tagline} onChange={(e) => set("tagline", e.target.value)} placeholder="Rakaposhi at eye level." />
          </label>
          <label className="adm-wide">Description
            <textarea rows={3} value={t.description} onChange={(e) => set("description", e.target.value)} />
          </label>
          <label>Max guests per room
            <input type="number" min={1} max={8} value={t.guests} onChange={(e) => set("guests", Number(e.target.value))} />
          </label>
          <label>Floor
            <input value={t.floorLabel} onChange={(e) => set("floorLabel", e.target.value)} placeholder="4th Floor" />
          </label>
          <label className="adm-wide">Views (separate with commas)
            <input value={t.views.join(", ")} onChange={(e) => set("views", e.target.value.split(",").map((v) => v.trim()).filter(Boolean))} placeholder="Rakaposhi View, Golden Peak View" />
          </label>
        </div>

        {/* room numbers */}
        <div>
          <p className="adm-label">Room numbers — tap a room to mark it out of service (repairs, renovation)</p>
          <div className="adm-chips">
            {t.rooms.map((n) => (
              <span key={n} className={`adm-chip adm-chip-room ${t.outOfService.includes(n) ? "is-oos" : ""}`}>
                <button type="button" onClick={() => toggleOos(n)} title={t.outOfService.includes(n) ? "Back in service" : "Mark out of service"}>{n}</button>
                <button type="button" className="adm-chip-x" aria-label={`Remove room ${n}`} onClick={() => set("rooms", t.rooms.filter((x) => x !== n))}>✕</button>
              </span>
            ))}
            <span className="adm-add-number">
              <input value={newNumber} onChange={(e) => setNewNumber(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addNumber())} placeholder="e.g. 404" aria-label="New room number" />
              <button type="button" className="adm-btn" onClick={addNumber}>Add</button>
            </span>
          </div>
        </div>

        {err && <p className="adm-error">{err}</p>}

        <div className="adm-list-actions">
          <button type="button" className="adm-btn adm-btn-ghost" onClick={onRemove}>
            {bookingsCount ? "Hide room type" : "Delete room type"}
          </button>
        </div>
      </div>
    </article>
  );
}

/* ---------- page ---------- */

export default function Rooms({ bookings }) {
  const [types, setTypes] = useState(() => currentContent().rooms);
  const [prices, setPrices] = useState(() => currentContent().rates.rooms);
  const [meta, setMeta] = useState(null);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let alive = true;
    supabase.from("site_content").select("key,value,updated_at,updated_by").then(({ data }) => {
      if (!alive || !data) return;
      applyContent(rowsToContent(data));
      const c = currentContent();
      setTypes(c.rooms);
      setPrices(c.rates.rooms);
      setMeta(data.find((r) => r.key === "rooms") ?? null);
      setReady(true);
    });
    return () => { alive = false; };
  }, []);

  const bookingCounts = useMemo(() => {
    const m = {};
    for (const b of bookings) m[b.room_id] = (m[b.room_id] ?? 0) + 1;
    return m;
  }, [bookings]);

  const update = (i, t) => { setTypes((ts) => ts.map((x, j) => (j === i ? t : x))); setStatus(""); };

  const addType = () => {
    setTypes((ts) => [...ts, { id: "", name: "", tagline: "", description: "", guests: 2, floorLabel: "", views: [], rooms: [], outOfService: [], image: "", photos: [], active: true }]);
    setStatus("");
  };

  const remove = (i) => {
    const t = types[i];
    if (bookingCounts[t.id]) update(i, { ...t, active: false });
    else if (window.confirm(`Delete “${t.name || "this room type"}”? This can't be undone.`)) setTypes((ts) => ts.filter((_, j) => j !== i));
  };

  async function save() {
    setStatus("");
    // give new room types an id from their name
    const used = new Set(types.filter((t) => t.id).map((t) => t.id));
    const ready = types.map((t) => {
      if (t.id) return t;
      let id = slug(t.name) || "room";
      while (used.has(id)) id += "-2";
      used.add(id);
      return { ...t, id };
    });
    for (const t of ready) {
      if (!t.name.trim()) return setStatus("Every room type needs a name.");
      if (t.active && !t.image) return setStatus(`Add a main photo for ${t.name}.`);
    }
    const all = ready.flatMap((t) => t.rooms);
    const dup = all.find((n, i) => all.indexOf(n) !== i);
    if (dup) return setStatus(`Room ${dup} appears in two room types.`);

    const priceKey = (i) => types[i].id || `new-${i}`;
    const ratesRow = { ...currentContent().rates, rooms: Object.fromEntries(ready.map((t, i) => [t.id, Number(prices[priceKey(i)]) || 0])) };
    setSaving(true);
    const { error } = await supabase.from("site_content").upsert([
      { key: "rooms", value: ready },
      { key: "rates", value: ratesRow },
    ]);
    setSaving(false);
    if (error) return setStatus(error.message);
    applyContent({ rooms: ready, rates: ratesRow });
    const c = currentContent();
    setTypes(c.rooms);
    setPrices(c.rates.rooms);
    setStatus("saved");
  }

  if (!ready) return <div className="adm-loading">Loading rooms…</div>;

  const totalRooms = types.filter((t) => t.active).reduce((n, t) => n + t.rooms.length, 0);
  const oos = types.filter((t) => t.active).reduce((n, t) => n + t.outOfService.length, 0);

  return (
    <div className="adm-page">
      <header className="adm-page-head adm-page-head-row">
        <div>
          <h1>Rooms</h1>
          <p className="adm-muted">{types.filter((t) => t.active).length} room types · {totalRooms} rooms{oos ? ` · ${oos} out of service` : ""}</p>
        </div>
        <button type="button" className="adm-btn" onClick={addType}><Icon name="plus" size={16} /> Add room type</button>
      </header>

      {types.map((t, i) => (
        <RoomTypeEditor
          key={t.id || `new-${i}`}
          t={t}
          price={Number(prices[t.id || `new-${i}`]) || 0}
          onChange={(nt) => update(i, nt)}
          onPrice={(p) => { setPrices((ps) => ({ ...ps, [t.id || `new-${i}`]: p })); setStatus(""); }}
          onRemove={() => remove(i)}
          bookingsCount={bookingCounts[t.id] ?? 0}
          takenElsewhere={new Set(types.filter((_, j) => j !== i).flatMap((x) => x.rooms))}
        />
      ))}

      <div className="adm-card adm-savebar adm-savebar-float">
        <span className="adm-muted">
          {status === "saved" ? <strong className="adm-saved"><Icon name="check" size={14} /> Saved — live on the website now</strong>
            : meta ? `Last changed by ${meta.updated_by ?? "—"} · ${dateTime(meta.updated_at)}` : "Showing the original rooms — not changed yet"}
        </span>
        {status && status !== "saved" && <span className="adm-error">{status}</span>}
        <button type="button" className="adm-btn adm-btn-primary" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save & publish"}</button>
      </div>

      <p className="adm-muted adm-help">
        Room types with bookings can only be hidden, not deleted, so old bookings keep their details. There are {ROOM_TYPES.length} types on the website today.
      </p>
    </div>
  );
}
