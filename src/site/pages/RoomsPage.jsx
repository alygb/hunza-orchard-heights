import { useMemo, useState } from "react";
import { AMENITIES, CATEGORIES, PRICE_INCLUDES, formatPKR, formatUSD } from "../data";
import { Img, Icon, MobileBookBar, PageHeader, SiteFooter, SiteNav, StaySearch } from "../ui";
import { useReveal } from "../hooks";

const FILTERS = [
  { id: "all", label: "All rooms", test: () => true },
  { id: "rakaposhi", label: "Rakaposhi view", test: (r) => r.views.some((v) => v.includes("Rakaposhi")) },
  { id: "golden", label: "Golden Peak view", test: (r) => r.views.some((v) => v.includes("Golden Peak")) },
  { id: "family", label: "Families (4 guests)", test: (r) => r.guests >= 4 },
];

const SORTS = {
  featured: { label: "Featured", fn: () => 0 },
  low: { label: "Price: low to high", fn: (a, b) => a.price - b.price },
  high: { label: "Price: high to low", fn: (a, b) => b.price - a.price },
};

export default function RoomsPage() {
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("featured");

  const list = useMemo(() => {
    const f = FILTERS.find((x) => x.id === filter);
    return CATEGORIES.filter(f.test).sort(SORTS[sort].fn);
  }, [filter, sort]);

  useReveal([list]);

  return (
    <div className="site">
      <SiteNav active="/rooms" />

      <PageHeader eyebrow="Rooms & Suites" title={<>Stay with <em>a view.</em></>}>
        <p>
          Six room categories, each named for what you see from its window —
          Rakaposhi, Golden Peak, the river and the mountains of Hunza.
        </p>
      </PageHeader>

      <div className="search-dock search-dock-flat">
        <StaySearch />
      </div>

      <section className="section rooms-list-section">
        <div className="toolbar">
          <div className="chips" role="group" aria-label="Filter rooms">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`chip ${filter === f.id ? "is-active" : ""}`}
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
          <label className="sort">
            <span>Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
          </label>
        </div>

        <p className="result-count">{list.length} {list.length === 1 ? "category" : "categories"}</p>

        <div className="room-rows">
          {list.map((room) => (
            <article className="room-row reveal" key={room.id}>
              <a href={`/category/${room.id}`} className="room-row-media">
                <Img src={room.image} alt={room.name} loading="lazy" sizes="(max-width: 1024px) 100vw, 50vw" />
              </a>
              <div className="room-row-body">
                <p className="eyebrow">Up to {room.guests} guests</p>
                <h2><a href={`/category/${room.id}`}>{room.name}</a></h2>
                <p className="room-row-tagline">{room.tagline}</p>
                <p className="muted">{room.description}</p>

                <ul className="room-row-facts">
                  <li><Icon name="users" size={16} /> Up to {room.guests} guests</li>
                </ul>
                <ul className="tags">
                  {room.views.map((v) => <li key={v}><Icon name="eye" size={14} /> {v}</li>)}
                </ul>

                <div className="room-row-foot">
                  <div className="price">
                    <small>From</small>
                    <strong>{formatPKR(room.price)}</strong>
                    <small>/ night</small>
                    <small className="price-usd">{formatUSD(room.price)} · {PRICE_INCLUDES}</small>
                  </div>
                  <div className="btn-group">
                    <a href={`/category/${room.id}`} className="btn btn-outline">Details</a>
                    <a href={`/booking/${room.id}`} className="btn btn-primary">Book <Icon name="arrow" /></a>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="section included">
        <div className="section-head">
          <div>
            <p className="eyebrow">In every room</p>
            <h2>Everything <em>you need.</em></h2>
          </div>
        </div>
        <ul className="amenity-grid">
          {AMENITIES.map((a) => (
            <li key={a.label}><Icon name={a.icon} size={24} stroke={1.3} /> {a.label}</li>
          ))}
        </ul>
      </section>

      <SiteFooter />
      <MobileBookBar />
    </div>
  );
}
