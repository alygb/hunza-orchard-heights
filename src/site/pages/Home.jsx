import { useEffect, useRef, useState } from "react";
import {
  CATEGORIES, EXPLORE, GALLERY, HOTEL, LOCATION, PACKAGES, POLICIES, RATING, REVIEWS, SEASONS, SERVICES, VIEWS,
  directionsUrl, formatPKR, mapEmbedUrl, priceToday, roomsWithView, whatsappLink,
} from "../data";
import { Img, Icon, Lightbox, MobileBookBar, RoomCard, SiteFooter, SiteNav, StaySearch } from "../ui";
import { scrollBehavior, useReveal, useHashScroll } from "../hooks";
import { track } from "../analytics";
import { Conditions } from "../widgets";
import { useHunzaWeather } from "../weather";

function useHunzaTime() {
  const fmt = () =>
    new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });
  const [time, setTime] = useState(fmt);
  useEffect(() => {
    const t = setInterval(() => setTime(fmt()), 30000);
    return () => clearInterval(t);
  }, []);
  return time;
}

export default function Home() {
  useReveal();
  useHashScroll();
  const time = useHunzaTime();
  const weather = useHunzaWeather();

  const [view, setView] = useState(0);
  const [season, setSeason] = useState(() => {
    const m = new Date().getMonth();
    return m >= 2 && m <= 4 ? 0 : m >= 5 && m <= 7 ? 1 : m >= 8 && m <= 10 ? 2 : 3;
  });
  const [photo, setPhoto] = useState(null);
  const rail = useRef(null);

  const activeView = VIEWS[view];
  const viewRooms = roomsWithView(activeView);
  const activeSeason = SEASONS[season];

  const scrollRail = (dir) => {
    const el = rail.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: scrollBehavior() });
  };

  return (
    <div className="site">
      <SiteNav overlay />

      {/* ============ HERO ============ */}
      <section className="hero">
        <Img className="hero-img" src="/images/hero.webp" alt="Hunza Orchard Heights with the Karakoram mountains" fetchPriority="high" />
        <div className="hero-shade" />

        <div className="hero-content">
          <p className="eyebrow eyebrow-light">
            <Icon name="pin" size={15} /> Hunza · Gilgit-Baltistan · Pakistan
          </p>
          <h1>
            Rooted in the orchard.
            <br />
            <em>Facing the peaks.</em>
          </h1>
          <p className="hero-lead">
            A peaceful mountain retreat among the apricot trees of Hunza, with views
            of Rakaposhi, Golden Peak and the valley from your window.
          </p>
        </div>

        <aside className="hero-meta" aria-label="Hotel at a glance">
          <div><small>Local time</small><strong>{time}</strong></div>
          <div><small>Season now</small><strong>{SEASONS[season].name}</strong></div>
          <div>
            <small>Weather now</small>
            <strong>{weather.status === "ready" ? `${weather.data.temp}°C · ${weather.data.text}` : "—"}</strong>
          </div>
        </aside>
      </section>

      {/* ============ SEARCH ============ */}
      <div className="search-dock" id="booking">
        <StaySearch />
      </div>

      {/* ============ STORY ============ */}
      <section className="section story" id="story">
        <p className="eyebrow reveal">Welcome</p>
        <p className="story-statement reveal">
          We built Hunza Orchard Heights for travellers who want to slow down —
          to wake up to <em>Rakaposhi</em>, eat what the valley grows, and spend
          evenings watching the light leave <em>Golden Peak</em>.
        </p>
        <div className="story-pillars">
          {[
            { icon: "mountain", title: "Views first", text: "Every room is placed and named for what you see from its window." },
            { icon: "leaf", title: "Orchard calm", text: "A quiet garden setting, away from the noise of everyday life." },
            { icon: "dish", title: "Valley table", text: "Traditional Hunza dishes alongside familiar favourites." },
          ].map((p) => (
            <div className="pillar reveal" key={p.title}>
              <span className="pillar-icon"><Icon name={p.icon} size={24} stroke={1.3} /></span>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============ CHOOSE YOUR VIEW ============ */}
      <section className="floors" id="views">
        <div className="floors-inner">
          <div className="floors-intro reveal">
            <p className="eyebrow eyebrow-light">From your window</p>
            <h2>Choose your <em>view.</em></h2>
            <p>
              Every room at Orchard Heights is named for what you see from it.
              Pick a view to find the rooms that face it.
            </p>
          </div>

          <div className="floors-body">
            <div className="building" role="tablist" aria-label="Views">
              {VIEWS.map((v, i) => (
                <button
                  key={v.id}
                  type="button"
                  role="tab"
                  aria-selected={view === i}
                  className={`building-floor ${view === i ? "is-active" : ""}`}
                  onClick={() => setView(i)}
                >
                  <span className="building-level">{String(i + 1).padStart(2, "0")}</span>
                  <span className="building-name">{v.title}</span>
                  <span className="building-windows" aria-hidden="true">
                    {Array.from({ length: 6 }).map((_, w) => <i key={w} />)}
                  </span>
                </button>
              ))}
            </div>

            <div className="floor-panel" role="tabpanel" key={view}>
              <p className="floor-panel-level">
                {viewRooms.length} {viewRooms.length === 1 ? "room type" : "room types"} with this view
              </p>
              <h3>{activeView.title}</h3>
              <p className="floor-panel-note">{activeView.note}</p>
              <div className="floor-panel-rooms">
                {viewRooms.map((r) => (
                  <a key={r.id} href={`/category/${r.id}`} className="floor-room">
                    <Img src={r.image} alt="" loading="lazy" sizes="200px" />
                    <div>
                      <strong>{r.name}</strong>
                      <span>{r.views.join(" · ")}</span>
                      <span className="floor-room-price">From {formatPKR(priceToday(r).price)} / night</span>
                    </div>
                    <Icon name="arrow" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ ROOMS RAIL ============ */}
      <section className="section rooms-rail" id="rooms">
        <div className="section-head reveal">
          <div>
            <p className="eyebrow">Rooms & Suites</p>
            <h2>Rest beneath <em>the peaks.</em></h2>
          </div>
          <div className="section-head-side">
            <div className="rail-controls">
              <button type="button" aria-label="Previous rooms" onClick={() => scrollRail(-1)}><Icon name="back" /></button>
              <button type="button" aria-label="Next rooms" onClick={() => scrollRail(1)}><Icon name="arrow" /></button>
            </div>
            <a href="/rooms" className="link">All rooms <Icon name="arrow" size={16} /></a>
          </div>
        </div>
        <div className="rail" ref={rail}>
          {CATEGORIES.map((room) => <RoomCard key={room.id} room={room} />)}
        </div>
      </section>

      {/* ============ REVIEWS (hidden until real reviews are added in data.js) ============ */}
      {REVIEWS.length > 0 && (
        <section className="section reviews" id="reviews">
          <div className="section-head reveal">
            <div>
              <p className="eyebrow">Guest reviews</p>
              <h2>In their <em>words.</em></h2>
            </div>
            {RATING.value && (
              <a
                className="rating-badge section-head-side"
                href={RATING.url || undefined}
                target="_blank"
                rel="noopener noreferrer"
              >
                <strong>{RATING.value.toFixed(1)}</strong>
                <span className="stars" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span key={n} className={n <= Math.round(RATING.value) ? "is-on" : ""}><Icon name="star" size={16} /></span>
                  ))}
                </span>
                <small>{RATING.count} reviews on {RATING.source}</small>
              </a>
            )}
          </div>
          <div className="review-grid">
            {REVIEWS.map((r) => (
              <figure key={r.name + r.text.slice(0, 20)} className="review-card reveal">
                <blockquote>“{r.text}”</blockquote>
                <figcaption>
                  <strong>{r.name}</strong>
                  <span>{[r.from, r.date, r.source && `via ${r.source}`].filter(Boolean).join(" · ")}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* ============ DINING ============ */}
      <section className="dining" id="dining">
        <div className="dining-media reveal">
          <Img src="/images/front.webp" alt="Hunza Orchard Heights" loading="lazy" sizes="(max-width: 1024px) 100vw, 50vw" />
        </div>
        <div className="dining-text reveal">
          <p className="eyebrow">Dining</p>
          <h2>Taste the <em>valley.</em></h2>
          <p className="lead">
            Meals at Orchard Heights are slow, generous and seasonal — with a view of
            the mountains from the table.
          </p>
          <dl className="dining-list">
            <div><dt>Local flavours</dt><dd>The taste and warmth of traditional Hunza cuisine.</dd></div>
            <div><dt>Breakfast</dt><dd>Start the day with a mountain view before heading out.</dd></div>
            <div><dt>Room service</dt><dd>Dine privately in your room whenever you prefer.</dd></div>
          </dl>
        </div>
      </section>

      {/* ============ SERVICES & PACKAGES ============ */}
      <section className="section services" id="experiences">
        <div className="section-head reveal">
          <div>
            <p className="eyebrow">Experiences</p>
            <h2>More than <em>a room.</em></h2>
          </div>
          <p className="muted section-head-side">
            Tours, transport and evenings in the orchard, arranged by our team. Prices on request.
          </p>
        </div>

        <div className="service-grid">
          {SERVICES.map((s) => (
            <article key={s.title} className="service-card reveal">
              <span className="policy-icon"><Icon name={s.icon} size={22} /></span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <a
                className="link"
                href={whatsappLink(`Hello ${HOTEL.name}, I'd like to know more about: ${s.title}.`)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => track("Service enquiry", { service: s.title })}
              >
                Ask on WhatsApp <Icon name="arrow" size={16} />
              </a>
            </article>
          ))}
        </div>

        <div className="package-row">
          {PACKAGES.map((p) => (
            <article key={p.title} className="package-card reveal">
              <p className="eyebrow eyebrow-light"><Icon name="gift" size={15} /> {p.season}</p>
              <h3>{p.title} <em>package</em></h3>
              <p>{p.text}</p>
              <a
                className="btn btn-light"
                href={whatsappLink(`Hello ${HOTEL.name}, I'm interested in the ${p.title} package. Could you send me the details and price?`)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => track("Package enquiry", { package: p.title })}
              >
                Ask for details <Icon name="arrow" />
              </a>
            </article>
          ))}
        </div>
      </section>

      {/* ============ SEASONS ============ */}
      <section className="section seasons" id="seasons">
        <div className="section-head reveal">
          <div>
            <p className="eyebrow">Seasons of Hunza</p>
            <h2>When to <em>come.</em></h2>
          </div>
          <p className="muted section-head-side">
            Hunza changes completely through the year. Each season has its own reason to visit.
          </p>
        </div>

        <div className="season-tabs" role="tablist" aria-label="Seasons">
          {SEASONS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={season === i}
              className={season === i ? "is-active" : ""}
              onClick={() => setSeason(i)}
            >
              <span>{s.name}</span>
              <small>{s.months}</small>
            </button>
          ))}
        </div>

        <div className="season-card" key={activeSeason.id} role="tabpanel">
          <Img src={activeSeason.image} alt={`Hunza in ${activeSeason.name.toLowerCase()}`} loading="lazy" />
          <div className="season-card-text">
            <p className="eyebrow eyebrow-light">{activeSeason.months}</p>
            <h3>{activeSeason.title}</h3>
            <p>{activeSeason.text}</p>
            <a href="/booking" className="btn btn-light">Plan a {activeSeason.name.toLowerCase()} stay <Icon name="arrow" /></a>
          </div>
        </div>
      </section>

      {/* ============ EXPLORE ============ */}
      <section className="explore" id="explore">
        <Img src="/images/mamtu.webp" alt="" aria-hidden="true" className="explore-bg" loading="lazy" />
        <div className="explore-inner">
          <div className="explore-head reveal">
            <p className="eyebrow eyebrow-light">Explore Hunza</p>
            <h2>Beyond <em>your window.</em></h2>
            <p>Use the hotel as your base to discover the forts, lakes and peaks of one of the most beautiful valleys in the world.</p>
          </div>
          <ol className="explore-list">
            {EXPLORE.map((p, i) => (
              <li key={p.name} className="reveal">
                <span>{String(i + 1).padStart(2, "0")}</span>
                <h3>{p.name}</h3>
                <p>{p.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ============ LOCATION ============ */}
      <section className="section location" id="location">
        <div className="section-head reveal">
          <div>
            <p className="eyebrow">Getting here</p>
            <h2>Find <em>your way.</em></h2>
          </div>
          <p className="muted section-head-side">
            {LOCATION.area}. Travel times are approximate and depend on road and weather conditions.
          </p>
        </div>

        <Conditions />

        <div className="location-grid">
          <div className="location-map reveal">
            <iframe
              title={`Map showing ${HOTEL.name}`}
              src={mapEmbedUrl()}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>

          <div className="location-info reveal">
            <ol className="route-list">
              {LOCATION.routes.map((r) => (
                <li key={r.from}>
                  <span className="route-icon"><Icon name={r.icon} size={20} /></span>
                  <div>
                    <h3>{r.from}</h3>
                    <small>{r.time}</small>
                    <p>{r.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            {LOCATION.pickup && <p className="location-pickup">{LOCATION.pickup}</p>}
            <div className="btn-group">
              <a href={directionsUrl()} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                Get directions <Icon name="arrow" />
              </a>
              <a
                href={whatsappLink(`Hello ${HOTEL.name}, I'd like help with directions to the hotel.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline"
              >
                Ask us on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ============ GALLERY ============ */}
      <section className="section gallery" id="gallery">
        <div className="section-head reveal">
          <div>
            <p className="eyebrow">Gallery</p>
            <h2>Moments from <em>{HOTEL.short}.</em></h2>
          </div>
          <p className="muted section-head-side">Tap any photo to see it full size.</p>
        </div>
        <div className="gallery-grid">
          {GALLERY.map((g, i) => (
            <button
              type="button"
              key={g.src}
              className={`gallery-item reveal ${g.size ? `is-${g.size}` : ""}`}
              onClick={() => setPhoto(i)}
              aria-label={`Enlarge: ${g.alt}`}
            >
              <Img src={g.src} alt={g.alt} loading="lazy" sizes="(max-width: 720px) 100vw, 50vw" />
            </button>
          ))}
        </div>
      </section>

      {/* ============ POLICIES ============ */}
      <section className="section policies" id="policies">
        <div className="section-head reveal">
          <div>
            <p className="eyebrow">Good to know</p>
            <h2>Hotel <em>policies.</em></h2>
          </div>
          <p className="muted section-head-side">
            Questions about anything here? Message us on WhatsApp before you book.
          </p>
        </div>
        <div className="policy-grid">
          {POLICIES.map((p) => (
            <article key={p.title} className="policy-card reveal">
              <span className="policy-icon"><Icon name={p.icon} size={22} /></span>
              <h3>{p.title}</h3>
              <ul>
                {p.items.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <SiteFooter />
      <MobileBookBar text="Plan your stay" />

      {photo !== null && (
        <Lightbox images={GALLERY} index={photo} onChange={setPhoto} onClose={() => setPhoto(null)} />
      )}
    </div>
  );
}
