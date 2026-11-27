import { useState } from "react";
import { FAQS, HOTEL, RATING, REVIEWS, whatsappLink } from "./data";
import { Icon } from "./ui";
import { sendReview } from "./bookingApi";
import { track } from "./analytics";

/* =====================================================
   HOME PAGE — guest reviews and frequently asked questions
===================================================== */

function Stars({ value, size = 16 }) {
  return (
    <span className="stars" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= Math.round(value) ? "is-on" : ""}><Icon name="star" size={size} /></span>
      ))}
    </span>
  );
}

/* Form guests use to send a review. Reviews are saved in the Supabase table
   review_submissions and only appear here once added to the published
   reviews (site_content 'reviews'). */
function ReviewForm() {
  const [form, setForm] = useState({ name: "", from: "", stars: 0, text: "", website: "" });
  const [state, setState] = useState("idle"); // idle | sending | sent
  const [error, setError] = useState("");

  const field = (key) => ({
    value: form[key],
    onChange: (e) => { setError(""); setForm((f) => ({ ...f, [key]: e.target.value })); },
  });

  const submit = async (e) => {
    e.preventDefault();
    if (form.website) return setState("sent"); // spam trap
    if (!form.name.trim()) return setError("Please enter your name.");
    if (!form.stars) return setError("Please choose a star rating.");
    if (form.text.trim().length < 10) return setError("Please write a few words about your stay.");
    setState("sending");
    const r = await sendReview({ name: form.name.trim(), from: form.from.trim(), stars: form.stars, text: form.text.trim() });
    if (r.ok) {
      track("Review sent", { stars: form.stars });
      setState("sent");
    } else {
      setState("idle");
      setError("Sorry, we couldn't send your review. Please try again in a moment.");
    }
  };

  if (state === "sent") {
    return (
      <div className="review-form review-form-done" role="status">
        <span className="confirm-badge"><Icon name="check" size={26} stroke={2} /></span>
        <h3>Thank you, <em>{form.name.trim().split(" ")[0] || "friend"}.</em></h3>
        <p className="muted">Your review has reached our team. It will appear here once we've checked it.</p>
      </div>
    );
  }

  return (
    <form className="review-form" onSubmit={submit} noValidate>
      <h3>Stayed with <em>us?</em></h3>
      <p className="muted">Tell future guests about your stay. Your review appears here after our team has checked it.</p>

      <fieldset className="star-pick">
        <legend>Your rating *</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            className={n <= form.stars ? "is-on" : ""}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            aria-pressed={form.stars === n}
            onClick={() => { setError(""); setForm((f) => ({ ...f, stars: n })); }}
          >
            <Icon name="star" size={26} />
          </button>
        ))}
      </fieldset>

      <div className="form-grid">
        <label className="input">
          <span>Your name *</span>
          <input type="text" autoComplete="given-name" maxLength={60} placeholder="First name" {...field("name")} />
        </label>
        <label className="input">
          <span>From</span>
          <input type="text" maxLength={60} placeholder="City or country" {...field("from")} />
        </label>
        <label className="input input-wide">
          <span>Your review *</span>
          <textarea rows={4} maxLength={1200} placeholder="What did you enjoy most about your stay?" {...field("text")} />
        </label>
        <label className="hp-field" aria-hidden="true">
          Website
          <input type="text" tabIndex={-1} autoComplete="off" {...field("website")} />
        </label>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="panel-actions">
        <button type="submit" className="btn btn-primary" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : <>Send review <Icon name="arrow" /></>}
        </button>
      </div>
    </form>
  );
}

export function ReviewsSection() {
  return (
    <section className="section reviews" id="reviews">
      <div className="section-head reveal">
        <div>
          <p className="eyebrow">Guest reviews</p>
          <h2>In their <em>words.</em></h2>
        </div>
        {RATING.value ? (
          <a className="rating-badge section-head-side" href={RATING.url || undefined} target="_blank" rel="noopener noreferrer">
            <strong>{RATING.value.toFixed(1)}</strong>
            <Stars value={RATING.value} />
            <small>{RATING.count} reviews on {RATING.source}</small>
          </a>
        ) : (
          <p className="muted section-head-side">What guests say about their stay at {HOTEL.short}.</p>
        )}
      </div>

      {REVIEWS.length > 0 && (
        <div className="review-grid">
          {REVIEWS.map((r) => (
            <figure key={r.name + r.text.slice(0, 20)} className="review-card reveal">
              {r.stars && <Stars value={r.stars} />}
              <blockquote>“{r.text}”</blockquote>
              <figcaption>
                <strong>{r.name}</strong>
                <span>{[r.from, r.date, r.source && `via ${r.source}`].filter(Boolean).join(" · ")}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      <div className={`review-share reveal ${REVIEWS.length ? "" : "is-first"}`}>
        <ReviewForm />
      </div>
    </section>
  );
}

/* A few of the most-asked questions; the full list is on /faq */
const HOME_FAQS = FAQS.flatMap((g) => g.items.slice(0, 2));

export function FaqSection() {
  return (
    <section className="section home-faq" id="faq">
      <div className="section-head reveal">
        <div>
          <p className="eyebrow">FAQ</p>
          <h2>Questions <em>& answers.</em></h2>
        </div>
        <p className="muted section-head-side">
          What guests usually ask before travelling to Hunza.
        </p>
      </div>
      <div className="home-faq-list reveal">
        {HOME_FAQS.map((item) => (
          <details key={item.q} className="faq-item">
            <summary>
              <span>{item.q}</span>
              <Icon name="plus" size={20} />
            </summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
      <div className="btn-group home-faq-actions">
        <a href="/faq" className="btn btn-primary">See all questions <Icon name="arrow" /></a>
        <a href={whatsappLink(`Hello ${HOTEL.name}, I have a question.`)} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
          Ask us on WhatsApp
        </a>
      </div>
    </section>
  );
}
