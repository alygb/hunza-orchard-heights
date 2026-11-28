import { EXPLORE, HOTEL, findPlace, whatsappLink } from "../data";
import { Icon, Img, MobileBookBar, SiteFooter, SiteNav } from "../ui";
import { useReveal } from "../hooks";
import NotFound from "./NotFound";

/* Drawn header for places that don't have a photo yet */
function PlaceArt() {
  return (
    <svg className="place-art" viewBox="0 0 1440 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <circle cx="1060" cy="170" r="60" className="place-art-sun" />
      <path className="place-art-far" d="M0 420 180 250l120 90 170-200 160 170 140-120 200 210 150-150 180 160 140-110v320H0Z" />
      <path className="place-art-snow" d="m470 140 60 64-36-8-24 26-26-22-34 14Zm570 130 50 52-30-6-20 18-24-16-26 8Z" />
      <path className="place-art-near" d="M0 520 140 430l150 70 210-150 170 140 190-110 210 150 160-90 210 110v200H0Z" />
    </svg>
  );
}

export default function PlacePage({ placeId }) {
  const place = findPlace(placeId);
  useReveal([placeId]);

  if (!place) {
    return (
      <NotFound
        title={<>Place <em>not found.</em></>}
        text="We couldn't find the place you're looking for."
        href="/#explore"
        cta="See places to explore"
      />
    );
  }

  const index = EXPLORE.indexOf(place);
  const next = EXPLORE[(index + 1) % EXPLORE.length];
  const others = EXPLORE.filter((p) => p.id !== place.id);
  const ask = whatsappLink(`Hello ${HOTEL.name}, I'd like to visit ${place.name} during my stay. Can you arrange a car and driver?`);

  return (
    <div className="site">
      <SiteNav overlay active="/#explore" />

      <section className={`room-hero place-hero ${place.image ? "" : "is-drawn"}`}>
        {place.image ? <Img src={place.image} alt={place.name} style={{ objectPosition: place.imagePosition }} /> : <PlaceArt />}
        <div className="room-hero-shade" />
        <div className="room-hero-content">
          <a href="/#explore" className="crumb"><Icon name="back" size={16} /> Explore Hunza</a>
          <p className="eyebrow eyebrow-light">{place.kind} · {String(index + 1).padStart(2, "0")} of {String(EXPLORE.length).padStart(2, "0")}</p>
          <h1>{place.name}</h1>
          <p className="room-hero-tagline">{place.tagline}</p>
        </div>
      </section>

      <div className="room-layout">
        <main className="room-main">
          <section className="room-block reveal">
            <p className="eyebrow">About</p>
            {place.intro.map((t, i) => (
              <p key={i} className={i === 0 ? "lead" : "muted place-para"}>{t}</p>
            ))}
          </section>

          <section className="room-block reveal">
            <p className="eyebrow">Good to know</p>
            <dl className="place-facts">
              {place.facts.map((f) => (
                <div key={f.label}>
                  <dt><Icon name={f.icon} size={20} stroke={1.4} /> {f.label}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="room-block reveal">
            <p className="eyebrow">Highlights</p>
            <h2>Don't <em>miss.</em></h2>
            <ul className="place-highlights">
              {place.highlights.map((h, i) => (
                <li key={h}><span>{String(i + 1).padStart(2, "0")}</span>{h}</li>
              ))}
            </ul>
          </section>

          <section className="room-block reveal">
            <p className="eyebrow">Tips from our team</p>
            <ul className="place-tips">
              {place.tips.map((t) => (
                <li key={t}><Icon name="check" size={18} /> {t}</li>
              ))}
            </ul>
          </section>
        </main>

        <aside className="room-aside">
          <div className="book-card place-card">
            <p className="eyebrow">Plan the trip</p>
            <h3>Visit {place.name} <em>with us.</em></h3>
            <p className="book-card-note">
              Our team can arrange a car with a local driver and help you plan the best time to go.
            </p>
            <a href={ask} target="_blank" rel="noopener noreferrer" className="btn btn-accent btn-block">
              Ask on WhatsApp <Icon name="arrow" />
            </a>
            <a href="/booking" className="btn btn-outline btn-block">Book your stay</a>
            <a href={`/explore/${next.id}`} className="place-next">
              <small>Next place</small>
              <strong>{next.name}</strong>
              <Icon name="arrow" />
            </a>
          </div>
        </aside>
      </div>

      <section className="section">
        <div className="section-head reveal">
          <div>
            <p className="eyebrow">Keep exploring</p>
            <h2>More places <em>to discover.</em></h2>
          </div>
          <a href="/#explore" className="link section-head-side">Back to Explore <Icon name="arrow" size={16} /></a>
        </div>
        <div className="place-grid">
          {others.map((p) => (
            <a key={p.id} href={`/explore/${p.id}`} className="place-tile reveal">
              <div className="place-tile-media">
                {p.image ? <Img src={p.image} alt="" loading="lazy" sizes="(max-width: 720px) 100vw, 33vw" style={{ objectPosition: p.imagePosition }} /> : <PlaceArt />}
                <span className="place-tile-kind">{p.kind}</span>
              </div>
              <div className="place-tile-body">
                <h3>{p.name}</h3>
                <p>{p.text}</p>
                <span className="link">Read more <Icon name="arrow" size={16} /></span>
              </div>
            </a>
          ))}
        </div>
      </section>

      <SiteFooter />
      <MobileBookBar />
    </div>
  );
}
