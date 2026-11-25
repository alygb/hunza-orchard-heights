import { useState } from "react";
import { AMENITIES, CATEGORIES, PRICE_INCLUDES, findCategory, formatPKR, formatUSD, roomPhotos } from "../data";
import { Img, Icon, Lightbox, MobileBookBar, RoomCard, SiteFooter, SiteNav, StaySearch } from "../ui";
import { useReveal } from "../hooks";
import NotFound from "./NotFound";

export default function CategoryPage({ categoryId }) {
  const room = findCategory(categoryId);
  const [photo, setPhoto] = useState(null);
  useReveal([categoryId]);

  if (!room) {
    return (
      <NotFound
        title={<>Room <em>not found.</em></>}
        text="We couldn't find the room category you're looking for."
        href="/rooms"
        cta="See all rooms"
      />
    );
  }

  const photos = roomPhotos(room);
  const others = CATEGORIES.filter((c) => c.id !== room.id).slice(0, 3);

  return (
    <div className="site">
      <SiteNav overlay active="/rooms" />

      <section className="room-hero">
        <Img src={room.image} alt={room.name} />
        <div className="room-hero-shade" />
        <div className="room-hero-content">
          <a href="/rooms" className="crumb"><Icon name="back" size={16} /> All rooms</a>
          <p className="eyebrow eyebrow-light">Rooms & Suites</p>
          <h1>{room.name}</h1>
          <p className="room-hero-tagline">{room.tagline}</p>
        </div>
      </section>

      <div className="room-layout">
        <main className="room-main">
          <section className="room-block reveal">
            <p className="eyebrow">Overview</p>
            <p className="lead">{room.description}</p>
            <dl className="facts">
              <div><dt><Icon name="users" /> Guests</dt><dd>Up to {room.guests}</dd></div>
              <div><dt><Icon name="eye" /> Views</dt><dd>{room.views.length}</dd></div>
            </dl>
          </section>

          <section className="room-block reveal">
            <p className="eyebrow">Photos</p>
            <h2>A look <em>around.</em></h2>
            <div className="room-photos">
              {photos.map((p, i) => (
                <button
                  type="button"
                  key={p.src}
                  className={`room-photo ${i === 0 ? "is-main" : ""}`}
                  onClick={() => setPhoto(i)}
                  aria-label={`Enlarge photo: ${p.alt}`}
                >
                  <Img src={p.src} alt={p.alt} loading="lazy" sizes={i === 0 ? "(max-width: 1024px) 100vw, 60vw" : "(max-width: 1024px) 50vw, 20vw"} />
                </button>
              ))}
            </div>
          </section>

          <section className="room-block reveal">
            <p className="eyebrow">The view</p>
            <h2>What you'll see <em>from your window.</em></h2>
            <ul className="view-list">
              {room.views.map((v) => (
                <li key={v}><span><Icon name="mountain" size={22} stroke={1.3} /></span>{v}</li>
              ))}
            </ul>
          </section>

          <section className="room-block reveal">
            <p className="eyebrow">Amenities</p>
            <h2>In <em>your room.</em></h2>
            <ul className="amenity-grid amenity-grid-compact">
              {AMENITIES.map((a) => (
                <li key={a.label}><Icon name={a.icon} size={22} stroke={1.3} /> {a.label}</li>
              ))}
            </ul>
          </section>
        </main>

        <aside className="room-aside">
          <div className="book-card">
            <div className="price price-lg">
              <small>From</small>
              <strong>{formatPKR(room.price)}</strong>
              <small>/ night</small>
            </div>
            <p className="price-usd">{formatUSD(room.price)} per night · {PRICE_INCLUDES}</p>
            <p className="book-card-note">Choose your dates to request this room.</p>
            <StaySearch categoryId={room.id} variant="card" />
            <ul className="book-card-perks">
              <li><Icon name="check" size={16} /> No payment needed to request</li>
              <li><Icon name="check" size={16} /> Breakfast and taxes included</li>
              <li><Icon name="check" size={16} /> Our team confirms on WhatsApp</li>
            </ul>
          </div>
        </aside>
      </div>

      <section className="section">
        <div className="section-head reveal">
          <div>
            <p className="eyebrow">Keep exploring</p>
            <h2>Other ways <em>to stay.</em></h2>
          </div>
          <a href="/rooms" className="link section-head-side">All rooms <Icon name="arrow" size={16} /></a>
        </div>
        <div className="card-grid">
          {others.map((r) => <RoomCard key={r.id} room={r} />)}
        </div>
      </section>

      <SiteFooter />
      <MobileBookBar href={`/booking/${room.id}`} price={room.price} label="Book" />

      {photo !== null && (
        <Lightbox images={photos} index={photo} onChange={setPhoto} onClose={() => setPhoto(null)} />
      )}
    </div>
  );
}
