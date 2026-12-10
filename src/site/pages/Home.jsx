import { useEffect, useRef, useState } from "react";
import {
  CATEGORIES, CUISINES, EXPLORE, GALLERY, HOTEL, LOCATION, PACKAGES, POLICIES, SEASONS, SERVICES, VIEWS,
  directionsUrl, formatPKR, mapEmbedUrl, priceToday, roomsWithView, whatsappLink,
} from "../data";
import { Img, Icon, Lightbox, MobileBookBar, RoomCard, SiteFooter, SiteNav, StaySearch } from "../ui";
import { scrollBehavior, useReveal, useHashScroll } from "../hooks";
import { track } from "../analytics";
import { Conditions } from "../widgets";
import { FaqSection } from "../sections";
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
      <section className="vista" id="views" data-view={activeView.id}>
        <div className="vista-stars" aria-hidden="true" />
        <div className="vista-inner">
          <div className="vista-intro reveal">
            <p className="eyebrow eyebrow-light">From your window</p>
            <h2>Choose your <em>view.</em></h2>
            <p>
              Every room at Orchard Heights is named for what you see from it.
              Tap a peak on the skyline to find the rooms that face it.
            </p>
          </div>

          <div className="vista-skyline" style={{ "--vista-i": view }}>
            <span className="vista-sun" aria-hidden="true" />
            <svg className="vista-ridge" viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true">
              <path
                className="vista-ridge-back"
                d="M0 240V170L80 120L170 60L250 125L330 95L440 40L520 120L600 100L700 60L800 120L900 70L1000 115V240Z"
              />
              <path
                className="vista-ridge-front"
                d="M0 240V200L60 155L125 30L190 130L250 150L375 70L470 160L540 150L625 120L700 170L790 140L875 90L950 160L1000 150V240Z"
              />
              <path className="vista-snow" d="M108 60L125 30L142 62L132 56L125 66L117 55Z" />
              <path className="vista-snow" d="M358 92L375 70L392 94L383 89L375 98L367 88Z" />
            </svg>
            <div className="vista-peaks" role="tablist" aria-label="Views">
              {VIEWS.map((v, i) => (
                <button
                  key={v.id}
                  type="button"
                  role="tab"
                  aria-selected={view === i}
                  className={`vista-peak vista-peak-${i + 1} ${view === i ? "is-active" : ""}`}
                  onClick={() => setView(i)}
                >
                  <span className="vista-peak-label">
                    <small>{String(i + 1).padStart(2, "0")}</small>
                    {v.title}
                  </span>
                  <span className="vista-peak-pin" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>

          <div className="vista-panel" role="tabpanel" key={view}>
            <div className="vista-window">
              <Img
                src={viewRooms[0]?.image || "/images/peak.webp"}
                alt={viewRooms[0] ? `${viewRooms[0].name} at Orchard Heights` : "Mountain view from Orchard Heights"}
                loading="lazy"
                sizes="(max-width: 860px) 90vw, 480px"
              />
              <span className="vista-window-bars" aria-hidden="true" />
            </div>

            <div className="vista-info">
              <p className="vista-count">
                {viewRooms.length} {viewRooms.length === 1 ? "room type" : "room types"} with this view
              </p>
              <h3>{activeView.title}</h3>
              <p className="vista-note">{activeView.note}</p>
              <ul className="vista-rooms">
                {viewRooms.map((r) => (
                  <li key={r.id}>
                    <a href={`/category/${r.id}`} className="vista-room">
                      <span className="vista-room-name">{r.name}</span>
                      <span className="vista-room-views">{r.views.join(" · ")}</span>
                      <span className="vista-room-price">From {formatPKR(priceToday(r).price)}</span>
                      <Icon name="arrow" />
                    </a>
                  </li>
                ))}
              </ul>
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

      {/* ============ DINING ============ */}
      <section className="dining" id="dining">
        <div className="dining-media reveal">
          <Img src="/images/orc.webp" alt="Hunza Orchard Heights and its lawns" loading="lazy" sizes="(max-width: 1024px) 100vw, 50vw" />
        </div>
        <div className="dining-text reveal">
          <p className="eyebrow">Restaurant & dining</p>
          <h2>Taste the <em>valley.</em></h2>
          <p className="lead">
            Four kitchens under one roof — enjoy traditional Hunza recipes, Pakistani favourites, Chinese and
            Continental dishes, all with a view of the mountains.
          </p>
          <ul className="dining-cuisines">
            {CUISINES.map((c) => (
              <li key={c.id}>
                <a href={`/dining#menu`}>
                  <Icon name={c.icon} size={22} stroke={1.5} />
                  <span>
                    <strong>{c.name}</strong>
                    <small>{c.dishes.slice(0, 3).map((d) => d.name).join(" · ")}</small>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <div className="dining-actions">
            <a href="/dining" className="btn btn-primary">See the menu <Icon name="arrow" /></a>
            <a href="/dining#reserve" className="btn btn-outline">Reserve a table</a>
          </div>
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
          <Img src={activeSeason.image} alt={`${activeSeason.name}: ${activeSeason.title}`} loading="lazy" />
          <div className="season-card-text">
            <p className="eyebrow eyebrow-light">{activeSeason.months}</p>
            <h3>{activeSeason.title}</h3>
            <p>{activeSeason.text}</p>
            <a href="/booking" className="btn btn-light">Plan {/^[aeiou]/i.test(activeSeason.name) ? "an" : "a"} {activeSeason.name.toLowerCase()} stay <Icon name="arrow" /></a>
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
              <li key={p.id} className="reveal">
                <a href={`/explore/${p.id}`} className="explore-link">
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <h3>{p.name}</h3>
                  <p>{p.text}</p>
                  <em className="explore-more">Discover <Icon name="arrow" size={15} /></em>
                </a>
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

      {/* ============ FAQ ============ */}
      <FaqSection />

      <SiteFooter />
      <MobileBookBar text="Plan your stay" />

      {photo !== null && (
        <Lightbox images={GALLERY} index={photo} onChange={setPhoto} onClose={() => setPhoto(null)} />
      )}
    </div>
  );
}
