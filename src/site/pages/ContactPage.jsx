import { useState } from "react";
import { HOTEL, LOCATION, directionsUrl, mapEmbedUrl, whatsappLink } from "../data";
import { Icon, Img, MobileBookBar, SiteFooter, SiteNav, WhatsAppGlyph } from "../ui";
import { useReveal } from "../hooks";

/* /contact — hotel photo banner, contact cards, message form, map */
export default function ContactPage() {
  useReveal([]);
  const [form, setForm] = useState({ name: "", phone: "", message: "" });
  const [error, setError] = useState("");
  const set = (k) => (e) => { setError(""); setForm((f) => ({ ...f, [k]: e.target.value })); };

  const body = () =>
    `Hello ${HOTEL.name},\n\n${form.message.trim()}\n\nName: ${form.name.trim()}${form.phone.trim() ? `\nPhone: ${form.phone.trim()}` : ""}`;
  const check = () => {
    if (!form.name.trim() || !form.message.trim()) {
      setError("Please write your name and your message.");
      return false;
    }
    return true;
  };
  const sendWhatsApp = (e) => {
    e.preventDefault();
    if (check()) window.open(whatsappLink(body()), "_blank", "noopener");
  };
  const sendEmail = () => {
    if (check()) {
      window.location.href = `mailto:${HOTEL.email}?subject=${encodeURIComponent(`Enquiry from ${form.name.trim()}`)}&body=${encodeURIComponent(body())}`;
    }
  };

  const tel = `tel:${HOTEL.phone.replace(/\s/g, "")}`;
  const cards = [
    { icon: "phone", title: "Call us", value: HOTEL.phone, href: tel, cta: "Call now" },
    { icon: "whatsapp", title: "WhatsApp", value: `+${HOTEL.whatsapp}`, href: whatsappLink(`Hello ${HOTEL.name}, I have a question.`), cta: "Chat with us", external: true },
    { icon: "mail", title: "Email", value: HOTEL.email, href: `mailto:${HOTEL.email}`, cta: "Send an email" },
    { icon: "pin", title: "Visit us", value: HOTEL.address, href: directionsUrl(), cta: "Get directions", external: true },
  ];

  return (
    <div className="site">
      <SiteNav overlay active="/contact" />

      <section className="room-hero contact-hero">
        <Img src="/images/front.webp" alt="Rakaposhi and Golden Peak at sunset" />
        <div className="room-hero-shade" />
        <div className="room-hero-content">
          <a href="/" className="crumb"><Icon name="back" size={16} /> Home</a>
          <p className="eyebrow eyebrow-light">Contact us</p>
          <h1>We'd love to <em>hear from you.</em></h1>
          <p className="room-hero-tagline">Questions, bookings or travel help — our team is happy to assist.</p>
        </div>
      </section>

      <section className="section contact-cards-section">
        <div className="contact-cards">
          {cards.map((c) => (
            <a
              key={c.title}
              href={c.href}
              className="contact-card reveal"
              {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              <span className="contact-card-icon">
                {c.icon === "whatsapp" ? <WhatsAppGlyph size={24} /> : <Icon name={c.icon} size={24} stroke={1.5} />}
              </span>
              <h3>{c.title}</h3>
              <p>{c.value}</p>
              <span className="link">{c.cta} <Icon name="arrow" size={16} /></span>
            </a>
          ))}
        </div>
      </section>

      <section className="section contact-split">
        <div className="contact-photo reveal">
          <Img src="/images/hero.webp" alt={`${HOTEL.name} with the Karakoram behind`} loading="lazy" sizes="(max-width: 900px) 100vw, 50vw" style={{ objectPosition: "70% center" }} />
          <div className="contact-hours">
            <p className="eyebrow">Hotel info</p>
            <dl>
              <div><dt><Icon name="clock" size={18} /> Check-in</dt><dd>From 2:00 PM</dd></div>
              <div><dt><Icon name="clock" size={18} /> Check-out</dt><dd>By 12:00 noon</dd></div>
              <div><dt><Icon name="pin" size={18} /> Area</dt><dd>{LOCATION.area}</dd></div>
            </dl>
          </div>
        </div>

        <form className="contact-form reveal" onSubmit={sendWhatsApp} noValidate>
          <p className="eyebrow">Send a message</p>
          <h2>Get in touch <em>with us.</em></h2>
          <p className="muted">Write your message below and send it to us on WhatsApp or by email. We usually reply the same day.</p>
          <div className="form-grid">
            <label className="input">
              <span>Your name</span>
              <input value={form.name} onChange={set("name")} autoComplete="name" required />
            </label>
            <label className="input">
              <span>Phone (optional)</span>
              <input type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" />
            </label>
            <label className="input input-wide">
              <span>Your message</span>
              <textarea rows={5} value={form.message} onChange={set("message")} required />
            </label>
          </div>
          {error && <p className="search-error" role="alert">{error}</p>}
          <div className="contact-form-actions">
            <button type="submit" className="btn btn-primary">
              <WhatsAppGlyph size={18} /> Send on WhatsApp
            </button>
            <button type="button" className="btn btn-outline" onClick={sendEmail}>
              <Icon name="mail" size={18} /> Send by email
            </button>
          </div>
        </form>
      </section>

      <section className="contact-map reveal">
        <iframe
          title={`Map showing ${HOTEL.name}`}
          src={mapEmbedUrl()}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
        <div className="contact-map-card">
          <p className="eyebrow">Find us</p>
          <h3>{HOTEL.name}</h3>
          <p>{HOTEL.address}</p>
          <a href={directionsUrl()} target="_blank" rel="noopener noreferrer" className="btn btn-accent">
            Get directions <Icon name="arrow" />
          </a>
        </div>
      </section>

      <SiteFooter />
      <MobileBookBar />
    </div>
  );
}
