import { useState } from "react";
import { CUISINES, HOTEL, todayISO, whatsappLink } from "../data";
import { Icon, Img, MobileBookBar, SiteFooter, SiteNav, WhatsAppGlyph } from "../ui";
import { useReveal } from "../hooks";

const HIGHLIGHTS = [
  { icon: "dish", title: "Four kitchens in one", text: "Local Hunza, Pakistani, Chinese and Continental." },
  { icon: "mountain", title: "A view with every meal", text: "Dine facing Rakaposhi and the orchards." },
  { icon: "leaf", title: "Fresh from the valley", text: "Local apricots, walnuts, trout and vegetables." },
  { icon: "bell", title: "Room service", text: "Prefer privacy? We'll bring your meal to your room." },
];

const MEALS = ["Breakfast", "Lunch", "Hi-tea", "Dinner"];

/* /dining — restaurant: cuisines, menu and table reservation */
export default function DiningPage() {
  useReveal([]);
  const [tab, setTab] = useState(CUISINES[0].id);
  const cuisine = CUISINES.find((c) => c.id === tab) ?? CUISINES[0];

  const [form, setForm] = useState({ name: "", phone: "", date: "", time: "", guests: 2, meal: "Dinner", staying: "Yes", notes: "" });
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const set = (k) => (e) => { setError(""); setSent(false); setForm((f) => ({ ...f, [k]: e.target.value })); };

  const message = () => {
    const date = new Date(`${form.date}T00:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
    return [
      `Hello ${HOTEL.name}, I'd like to reserve a table.`,
      "",
      `Name: ${form.name.trim()}`,
      `Phone: ${form.phone.trim()}`,
      `Date: ${date}`,
      `Time: ${form.time}`,
      `Meal: ${form.meal}`,
      `Guests: ${form.guests}`,
      `Staying at the hotel: ${form.staying}`,
      form.notes.trim() ? `Notes: ${form.notes.trim()}` : null,
    ].filter((l) => l !== null).join("\n");
  };

  const valid = () => {
    if (!form.name.trim()) return setError("Please enter your name."), false;
    if (form.phone.replace(/\D/g, "").length < 7) return setError("Please enter a phone number we can reach you on."), false;
    if (!form.date) return setError("Please choose a date."), false;
    if (!form.time) return setError("Please choose a time."), false;
    return true;
  };

  const sendWhatsApp = (e) => {
    e.preventDefault();
    if (!valid()) return;
    window.open(whatsappLink(message()), "_blank", "noopener");
    setSent(true);
  };

  const sendEmail = () => {
    if (!valid()) return;
    window.location.href = `mailto:${HOTEL.email}?subject=${encodeURIComponent(`Table reservation — ${form.name.trim()}`)}&body=${encodeURIComponent(message())}`;
    setSent(true);
  };

  return (
    <div className="site">
      <SiteNav overlay active="/dining" />

      <section className="room-hero dining-hero">
        <Img src="/images/orc.webp" alt={`${HOTEL.name} and its lawns facing the mountains`} />
        <div className="room-hero-shade" />
        <div className="room-hero-content">
          <a href="/" className="crumb"><Icon name="back" size={16} /> Home</a>
          <p className="eyebrow eyebrow-light">Restaurant & dining</p>
          <h1>Taste the <em>valley.</em></h1>
          <p className="room-hero-tagline">Local Hunza, Pakistani, Chinese and Continental — with the mountains at your table.</p>
          <div className="dining-hero-actions">
            <a href="#reserve" className="btn btn-accent">Reserve a table <Icon name="arrow" /></a>
            <a href="#menu" className="btn btn-light">See the menu</a>
          </div>
        </div>
      </section>

      <section className="section dining-highlights">
        {HIGHLIGHTS.map((h) => (
          <div key={h.title} className="dining-highlight reveal">
            <span><Icon name={h.icon} size={26} stroke={1.4} /></span>
            <h3>{h.title}</h3>
            <p>{h.text}</p>
          </div>
        ))}
      </section>

      <section className="dining-menu-wrap" id="menu">
        <div className="section dining-menu">
          <div className="section-head reveal">
            <div>
              <p className="eyebrow">Our menu</p>
              <h2>Something for <em>every taste.</em></h2>
            </div>
            <p className="muted section-head-side">Cooked fresh to order. Ask our team about today's specials and prices.</p>
          </div>

          <div className="menu-tabs" role="tablist" aria-label="Cuisines">
            {CUISINES.map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                id={`tab-${c.id}`}
                aria-selected={tab === c.id}
                aria-controls="menu-panel"
                className={tab === c.id ? "is-active" : ""}
                onClick={() => setTab(c.id)}
              >
                <Icon name={c.icon} size={20} stroke={1.5} /> {c.name}
              </button>
            ))}
          </div>

          <div className="menu-card" role="tabpanel" id="menu-panel" aria-labelledby={`tab-${cuisine.id}`}>
            <div className="menu-card-head">
              <h3>{cuisine.name} <em>cuisine</em></h3>
              <p className="muted">{cuisine.intro}</p>
            </div>
            <ul className="menu-list">
              {cuisine.dishes.map((d) => (
                <li key={d.name}>
                  <div className="menu-dish-name">
                    <strong>{d.name}</strong>
                    {d.veg && <span className="veg-mark" title="Vegetarian">Vegetarian</span>}
                  </div>
                  <p>{d.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section reserve" id="reserve">
        <div className="reserve-text reveal">
          <p className="eyebrow">Reserve a table</p>
          <h2>Book your table <em>with a view.</em></h2>
          <p className="lead">
            Planning a family dinner, a birthday or a meal after a day of sightseeing? Reserve a table and we'll
            have it ready for you.
          </p>
          <ol className="reserve-steps">
            <li><span>01</span> Fill in your date, time and number of guests.</li>
            <li><span>02</span> Send your request on WhatsApp or by email.</li>
            <li><span>03</span> Our team confirms your table by message.</li>
          </ol>
          <p className="muted reserve-open">Our restaurant is open to hotel guests and visitors.</p>
        </div>

        <form className="reserve-form reveal" onSubmit={sendWhatsApp} noValidate>
          <div className="form-grid">
            <label className="input">
              <span>Your name *</span>
              <input value={form.name} onChange={set("name")} autoComplete="name" maxLength={60} />
            </label>
            <label className="input">
              <span>Phone *</span>
              <input type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" placeholder="03XX XXXXXXX" maxLength={20} />
            </label>
            <label className="input">
              <span>Date *</span>
              <input type="date" min={todayISO()} value={form.date} onChange={set("date")} />
            </label>
            <label className="input">
              <span>Time *</span>
              <input type="time" value={form.time} onChange={set("time")} />
            </label>
            <label className="input">
              <span>Guests</span>
              <select value={form.guests} onChange={set("guests")}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n} {n === 1 ? "guest" : "guests"}</option>
                ))}
                <option value="More than 12">More than 12</option>
              </select>
            </label>
            <label className="input">
              <span>Meal</span>
              <select value={form.meal} onChange={set("meal")}>
                {MEALS.map((m) => <option key={m}>{m}</option>)}
              </select>
            </label>
            <fieldset className="input input-wide reserve-staying">
              <span>Are you staying at the hotel?</span>
              <div>
                {["Yes", "No"].map((v) => (
                  <label key={v} className={form.staying === v ? "is-on" : ""}>
                    <input type="radio" name="staying" value={v} checked={form.staying === v} onChange={set("staying")} /> {v}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="input input-wide">
              <span>Special requests</span>
              <textarea rows={3} value={form.notes} onChange={set("notes")} maxLength={500} placeholder="Birthday, high chair, dietary needs, a table by the window…" />
            </label>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          {sent && !error && (
            <p className="reserve-sent" role="status"><Icon name="check" size={18} /> Your request is ready to send — we'll confirm your table shortly.</p>
          )}
          <div className="contact-form-actions">
            <button type="submit" className="btn btn-primary"><WhatsAppGlyph size={18} /> Reserve on WhatsApp</button>
            <button type="button" className="btn btn-outline" onClick={sendEmail}><Icon name="mail" size={18} /> Reserve by email</button>
          </div>
        </form>
      </section>

      <SiteFooter />
      <MobileBookBar href="#reserve" label="Reserve" text="Reserve a table" />
    </div>
  );
}
