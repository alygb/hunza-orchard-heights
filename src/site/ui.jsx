import { useEffect, useRef, useState } from "react";
import { CATEGORIES, EXPLORE, HOTEL, LOWEST_PRICE, addDays, formatPKR, formatUSD, priceToday, todayISO, whatsappLink } from "./data";
import { IMAGE_VARIANTS } from "./images";
import { scrollBehavior } from "./hooks";

/* =====================================================
   ICONS (inline, stroke-based, inherit currentColor)
===================================================== */

const PATHS = {
  arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
  back: <><path d="M19 12H5" /><path d="m11 6-6 6 6 6" /></>,
  mountain: <><path d="M2 20 9 8l4 6 3-4 6 10Z" /><path d="m7.5 10.5 1.5 1 1.5-1" /></>,
  leaf: <><path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15" /><path d="M5 19 13 11" /></>,
  dish: <><path d="M3 15h18" /><path d="M5 15a7 7 0 0 1 14 0" /><path d="M12 6V4" /><path d="M6 19h12" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7" /><path d="M18 14.5a6.5 6.5 0 0 1 3.5 5.5" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5Z" /><path d="m3 13 9 5 9-5" /></>,
  pin: <><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
  door: <><path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17" /><path d="M3 21h18" /><circle cx="15" cy="12" r=".8" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="1.5" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  close: <><path d="M6 6l12 12" /><path d="M18 6 6 18" /></>,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
  mail: <><rect x="3" y="5" width="18" height="14" rx="1.5" /><path d="m3 7 9 6 9-6" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  wifi: <><path d="M2 8.5a15 15 0 0 1 20 0" /><path d="M5 12a10 10 0 0 1 14 0" /><path d="M8.5 15.5a5 5 0 0 1 7 0" /><circle cx="12" cy="19" r=".8" /></>,
  bath: <><path d="M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5Z" /><path d="M6 12V5a2 2 0 0 1 4 0" /><path d="M7 19l-1 2M17 19l1 2" /></>,
  snow: <><path d="M12 2v20M4 6l16 12M20 6 4 18" /></>,
  tv: <><rect x="3" y="5" width="18" height="12" rx="1.5" /><path d="M8 21h8" /></>,
  cup: <><path d="M4 8h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6Z" /><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17" /><path d="M8 2v3M12 2v3" /></>,
  bell: <><path d="M4 18h16" /><path d="M6 18a6 6 0 0 1 12 0" /><path d="M12 9V7" /><path d="M3 21h18" /></>,
  flame: <path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-3.5-9.5C12 7 11 9 11 11c-1-.5-2-2-2-3.5C7 9 6 11.5 6 15a6 6 0 0 0 6 6Z" />,
  drop: <><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z" /><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" /></>,
  blanket: <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 11h18" /><path d="M8 15l1.5-1.5L11 15l1.5-1.5L14 15l1.5-1.5L17 15" /></>,
  car: <><path d="M5 17H3v-4l2-5h14l2 5v4h-2" /><path d="M3 13h18" /><circle cx="7.5" cy="17" r="2" /><circle cx="16.5" cy="17" r="2" /><path d="M9.5 17h5" /></>,
  star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9Z" />,
  gift: <><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M5 12v9h14v-9M12 8v13" /><path d="M12 8S10.5 3 8 4s1 4 4 4c3 0 6.5-3 4-4s-4 4-4 4" /></>,
  cloud: <path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 9.1 4.5 4.5 0 0 0 7 18Z" />,
  rain: <><path d="M7 15h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 6.1 4.5 4.5 0 0 0 7 15Z" /><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3" /></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="1.5" /><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" /></>,
  card: <><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M2.5 10h19M6 15h4" /></>,
  plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5" /></>,
};

export function Icon({ name, size = 18, stroke = 1.5 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}

/* =====================================================
   RESPONSIVE PHOTO
   Lets the browser pick the right size (see scripts/optimize-images.py).
   `sizes` = roughly how wide the photo shows on screen.
===================================================== */

export function Img({ src, sizes = "100vw", ...rest }) {
  const variants = IMAGE_VARIANTS[src];
  const srcSet =
    variants && Object.keys(variants).length > 1
      ? Object.entries(variants).map(([w, url]) => `${url} ${w}w`).join(", ")
      : undefined;
  return <img src={src} srcSet={srcSet} sizes={srcSet ? sizes : undefined} decoding="async" {...rest} />;
}

/* =====================================================
   NAVIGATION
===================================================== */

const NAV = [
  { href: "/rooms", label: "Rooms & Suites" },
  { href: "/#views", label: "The Views" },
  { href: "/#dining", label: "Dining" },
  { href: "/#seasons", label: "Seasons" },
  { href: "/#explore", label: "Explore" },
  { href: "/#location", label: "Location" },
  { href: "/#gallery", label: "Gallery" },
  { href: "/#reviews", label: "Reviews" },
  { href: "/contact", label: "Contact" },
];

export function SiteNav({ overlay = false, active }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const solid = !overlay || scrolled || open;

  return (
    <header className={`nav ${solid ? "is-solid" : "is-overlay"}`}>
      <a href="/" className="logo" aria-label={`${HOTEL.name} — home`}>
        <span className="logo-mark" aria-hidden="true">
          <svg viewBox="0 0 32 32" width="30" height="30">
            <path d="M3 25 12 10l5 7 4-5 8 13Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="22.5" cy="7" r="2.2" fill="currentColor" />
          </svg>
        </span>
        <span className="logo-text">
          <small>Hunza</small>
          <strong>Orchard Heights</strong>
        </span>
      </a>

      <nav className={`nav-links ${open ? "is-open" : ""}`} aria-label="Main">
        {NAV.map((l) => (
          <a
            key={l.href}
            href={l.href}
            className={active === l.href ? "is-active" : ""}
            onClick={() => setOpen(false)}
          >
            {l.label}
          </a>
        ))}
        <div className="nav-drawer-foot">
          <a href="/booking" className="btn btn-primary btn-block">Book your stay</a>
          <p>{HOTEL.address}</p>
        </div>
      </nav>

      <div className="nav-actions">
        <a href="/booking" className="btn btn-nav">Book now</a>
        <button
          type="button"
          className={`burger ${open ? "is-open" : ""}`}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span /><span />
        </button>
      </div>
    </header>
  );
}

/* =====================================================
   FLOATING WHATSAPP + EMAIL BUTTONS (every page)
===================================================== */

export function WhatsAppGlyph({ size = 22 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.2-.2-.5-.3Z" />
    </svg>
  );
}

export function FloatingContact() {
  return (
    <div className="float-contact">
      <a
        href={whatsappLink(`Hello ${HOTEL.name}, I have a question.`)}
        target="_blank"
        rel="noopener noreferrer"
        className="float-btn float-whatsapp"
        aria-label="Chat with us on WhatsApp"
        title="Chat on WhatsApp"
      >
        <WhatsAppGlyph size={28} />
      </a>
      <a href={`mailto:${HOTEL.email}`} className="float-btn float-email" aria-label="Send us an email" title="Email us">
        <Icon name="mail" size={24} stroke={1.8} />
      </a>
    </div>
  );
}

/* =====================================================
   STAY SEARCH (dates + guests → /booking)
===================================================== */

export function StaySearch({ categoryId, variant = "bar", initial = {} }) {
  const [checkIn, setCheckIn] = useState(initial.checkIn || "");
  const [checkOut, setCheckOut] = useState(initial.checkOut || "");
  const [adults, setAdults] = useState(initial.adults || 2);
  const [children, setChildren] = useState(initial.children || 0);
  const [error, setError] = useState("");

  const onCheckIn = (v) => {
    setCheckIn(v);
    if (v && (!checkOut || checkOut <= v)) setCheckOut(addDays(v, 1));
  };

  const submit = (e) => {
    e.preventDefault();
    if (!checkIn || !checkOut) return setError("Please choose your check-in and check-out dates.");
    if (checkOut <= checkIn) return setError("Check-out must be after check-in.");
    const params = new URLSearchParams({ checkIn, checkOut, adults, children });
    window.location.href = `/booking${categoryId ? `/${categoryId}` : ""}?${params}`;
  };

  return (
    <form className={`search search-${variant}`} onSubmit={submit} noValidate>
      <label className="search-field">
        <span>Check-in</span>
        <input type="date" min={todayISO()} value={checkIn} onChange={(e) => { setError(""); onCheckIn(e.target.value); }} />
      </label>
      <label className="search-field">
        <span>Check-out</span>
        <input
          type="date"
          min={checkIn ? addDays(checkIn, 1) : todayISO()}
          value={checkOut}
          onChange={(e) => { setError(""); setCheckOut(e.target.value); }}
        />
      </label>
      <label className="search-field">
        <span>Adults</span>
        <select value={adults} onChange={(e) => setAdults(Number(e.target.value))}>
          {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} {n === 1 ? "Adult" : "Adults"}</option>)}
        </select>
      </label>
      <label className="search-field">
        <span>Children</span>
        <select value={children} onChange={(e) => setChildren(Number(e.target.value))}>
          {[0, 1, 2, 3, 4].map((n) => <option key={n} value={n}>{n === 0 ? "None" : `${n} ${n === 1 ? "Child" : "Children"}`}</option>)}
        </select>
      </label>
      <button type="submit" className="btn btn-primary search-submit">
        Check availability <Icon name="arrow" />
      </button>
      {error && <p className="search-error" role="alert">{error}</p>}
    </form>
  );
}

/* =====================================================
   FOOTER + MOBILE BOOK BAR
===================================================== */

/* `cta={false}` hides the big "Book your stay" banner (used on the booking page itself) */
export function SiteFooter({ cta = true }) {
  return (
    <footer className="footer">
      {cta && <div className="footer-cta">
        <p className="eyebrow eyebrow-light">Your window to Rakaposhi</p>
        <h2>Come and stay <em>a little longer.</em></h2>
        <a href="/booking" className="btn btn-accent">
          Book your stay <Icon name="arrow" />
        </a>
      </div>}

      <div className="footer-grid">
        <div className="footer-brand">
          <a href="/" className="logo logo-light">
            <span className="logo-text">
              <small>Hunza</small>
              <strong>Orchard Heights</strong>
            </span>
          </a>
          <p>{HOTEL.tagline} A peaceful mountain retreat in the heart of the Hunza valley.</p>
        </div>

        <div className="footer-col">
          <h4>Stay</h4>
          <a href="/rooms">All rooms & suites</a>
          {CATEGORIES.slice(0, 4).map((c) => (
            <a key={c.id} href={`/category/${c.id}`}>{c.name}</a>
          ))}
        </div>

        <div className="footer-col">
          <h4>Explore Hunza</h4>
          {EXPLORE.map((p) => (
            <a key={p.id} href={`/explore/${p.id}`}>{p.name}</a>
          ))}
        </div>

        <div className="footer-col">
          <h4>Discover</h4>
          {NAV.slice(1).map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
          <a href="/#experiences">Experiences & packages</a>
          <a href="/faq">FAQ</a>
          <a href="/#policies">Hotel policies</a>
          <a href="/privacy">Privacy policy</a>
        </div>

        <div className="footer-col">
          <h4>Contact</h4>
          <p><Icon name="pin" size={16} /> {HOTEL.address}</p>
          <a href={`tel:${HOTEL.phone.replace(/\s/g, "")}`}><Icon name="phone" size={16} /> {HOTEL.phone}</a>
          <a href={`mailto:${HOTEL.email}`}><Icon name="mail" size={16} /> {HOTEL.email}</a>
          <a href="/pay"><Icon name="card" size={16} /> Pay a deposit</a>
          <a href="/contact"><Icon name="arrow" size={16} /> All contact details</a>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} {HOTEL.name}</span>
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: scrollBehavior() })}>
          Back to top ↑
        </button>
      </div>
    </footer>
  );
}

export function MobileBookBar({ href = "/booking", price, label = "Book", text }) {
  price = price ?? Math.min(LOWEST_PRICE, ...CATEGORIES.map((c) => priceToday(c).price));
  return (
    <div className="mobile-bar">
      {text ? (
        <div><strong>{text}</strong></div>
      ) : (
        <div>
          <small>From</small>
          <strong>{formatPKR(price)}</strong>
          <small>/ night · {formatUSD(price)}</small>
        </div>
      )}
      <a href={href} className="btn btn-primary">{label} <Icon name="arrow" /></a>
    </div>
  );
}

/* =====================================================
   LIGHTBOX
===================================================== */

export function Lightbox({ images, index, onChange, onClose }) {
  const dialog = useRef(null);

  /* Move focus into the viewer when it opens, and back to the photo that opened it on close */
  useEffect(() => {
    const opener = document.activeElement;
    dialog.current?.querySelector(".is-close")?.focus();
    return () => opener?.focus?.();
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onChange((index + 1) % images.length);
      if (e.key === "ArrowLeft") onChange((index - 1 + images.length) % images.length);
      /* Keep Tab cycling through the viewer's buttons instead of the page behind it */
      if (e.key === "Tab" && dialog.current) {
        const items = [...dialog.current.querySelectorAll("button")];
        const first = items[0];
        const last = items[items.length - 1];
        if (!dialog.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [index, images.length, onChange, onClose]);

  const img = images[index];
  return (
    <div ref={dialog} className="lightbox" role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={onClose}>
      <button type="button" className="lightbox-btn is-close" aria-label="Close" onClick={onClose}>
        <Icon name="close" size={22} />
      </button>
      <button
        type="button"
        className="lightbox-btn is-prev"
        aria-label="Previous photo"
        onClick={(e) => { e.stopPropagation(); onChange((index - 1 + images.length) % images.length); }}
      >
        <Icon name="back" size={22} />
      </button>
      <figure onClick={(e) => e.stopPropagation()}>
        <Img src={img.src} alt={img.alt} sizes="100vw" />
        <figcaption>{img.alt} <span>{index + 1} / {images.length}</span></figcaption>
      </figure>
      <button
        type="button"
        className="lightbox-btn is-next"
        aria-label="Next photo"
        onClick={(e) => { e.stopPropagation(); onChange((index + 1) % images.length); }}
      >
        <Icon name="arrow" size={22} />
      </button>
    </div>
  );
}

/* =====================================================
   SMALL PIECES
===================================================== */

export function PageHeader({ eyebrow, title, children, image }) {
  return (
    <section className={`page-header ${image ? "has-image" : ""}`}>
      {image && <Img src={image} alt="" aria-hidden="true" className="page-header-img" />}
      <div className="page-header-inner">
        <p className={`eyebrow ${image ? "eyebrow-light" : ""}`}>{eyebrow}</p>
        <h1>{title}</h1>
        {children && <div className="page-header-text">{children}</div>}
      </div>
    </section>
  );
}

/* "From PKR 22,500 / night" — with the normal price struck through while an offer is on */
export function FromPrice({ room, large, note }) {
  const { price, base, offer } = priceToday(room);
  const ends = offer && new Date(`${offer.end}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <div className={`price ${large ? "price-lg" : ""}`}>
      <small>From</small>
      {offer && <s className="price-was">{formatPKR(base)}</s>}
      <strong>{formatPKR(price)}</strong>
      <small>/ night</small>
      {offer && <span className="offer-tag">{offer.name} · {Math.abs(offer.percent)}% off until {ends}</span>}
      <small className="price-usd">{formatUSD(price)}{note ? ` · ${note}` : ""}</small>
    </div>
  );
}

/* `stay` = total for the chosen dates (shown instead of the nightly price) */
export function RoomCard({ room, nights, stay, onSelect, selected }) {
  return (
    <article className={`room-card reveal ${selected ? "is-selected" : ""}`}>
      <a href={`/category/${room.id}`} className="room-card-media">
        <Img src={room.image} alt={room.name} loading="lazy" sizes="(max-width: 720px) 100vw, 33vw" />
      </a>
      <div className="room-card-body">
        <p className="room-card-tagline">{room.tagline}</p>
        <h3><a href={`/category/${room.id}`}>{room.name}</a></h3>
        <ul className="room-card-facts">
          <li><Icon name="users" size={15} /> Up to {room.guests}</li>
          <li><Icon name="eye" size={15} /> {room.views[0]}{room.views.length > 1 ? ` +${room.views.length - 1}` : ""}</li>
        </ul>
        <div className="room-card-foot">
          {nights && stay ? (
            <div className="price">
              <small>{nights} night{nights > 1 ? "s" : ""}</small>
              <strong>{formatPKR(stay)}</strong>
              <small className="price-usd">{formatUSD(stay)}</small>
            </div>
          ) : (
            <FromPrice room={room} />
          )}
          {onSelect ? (
            <button type="button" className={`btn ${selected ? "btn-primary" : "btn-outline"}`} onClick={() => onSelect(room.id)}>
              {selected ? <><Icon name="check" /> Selected</> : "Select"}
            </button>
          ) : (
            <a href={`/category/${room.id}`} className="btn btn-outline">View room</a>
          )}
        </div>
      </div>
    </article>
  );
}
