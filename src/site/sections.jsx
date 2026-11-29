import { useState } from "react";
import { FAQS, HOTEL, REVIEWS, whatsappLink } from "./data";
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

/* Average score and star breakdown, worked out from our own guests' reviews */
function reviewSummary(reviews) {
  const rated = reviews.filter((r) => r.stars);
  const average = rated.length ? rated.reduce((n, r) => n + r.stars, 0) / rated.length : null;
  const counts = [5, 4, 3, 2, 1].map((star) => ({ star, count: rated.filter((r) => r.stars === star).length }));
  return { average, rated: rated.length, counts };
}

export function ReviewsSection() {
  const hasReviews = REVIEWS.length > 0;
  const [opened, setOpened] = useState(false);
  const formOpen = opened || !hasReviews;
  const { average, rated, counts } = reviewSummary(REVIEWS);

  const openForm = () => {
    setOpened(true);
    requestAnimationFrame(() => document.getElementById("write-review")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <section className="section reviews" id="reviews">
      <div className="section-head reveal">
        <div>
          <p className="eyebrow">Guest reviews</p>
          <h2>What our guests <em>say.</em></h2>
        </div>
        <p className="muted section-head-side">Written by guests who have stayed at {HOTEL.short}.</p>
      </div>

      <div className={`reviews-layout ${hasReviews ? "" : "is-empty"}`}>
        <aside className="review-summary reveal">
          {average ? (
            <>
              <strong className="review-score">{average.toFixed(1)}</strong>
              <Stars value={average} size={20} />
              <p className="review-based">Based on {rated} guest {rated === 1 ? "review" : "reviews"}</p>
              <ul className="review-bars">
                {counts.map(({ star, count }) => (
                  <li key={star}>
                    <span>{star} <Icon name="star" size={12} /></span>
                    <i><b style={{ width: `${(count / rated) * 100}%` }} /></i>
                    <span>{count}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <span className="review-empty-icon"><Icon name="star" size={28} /></span>
              <h3>{hasReviews ? "Guest reviews" : "No reviews yet"}</h3>
              <p className="muted">
                {hasReviews
                  ? `${REVIEWS.length} ${REVIEWS.length === 1 ? "guest has" : "guests have"} shared their stay.`
                  : "Be the first guest to share your experience of staying with us."}
              </p>
            </>
          )}
          {!formOpen && (
            <button type="button" className="btn btn-primary btn-block" onClick={openForm}>
              Write a review <Icon name="arrow" />
            </button>
          )}
        </aside>

        <div className="review-main">
          {hasReviews && (
            <div className="review-grid">
              {REVIEWS.map((r) => (
                <figure key={r.name + r.text.slice(0, 20)} className="review-card reveal">
                  <figcaption>
                    <span className="review-avatar" aria-hidden="true">{r.name.trim().charAt(0).toUpperCase()}</span>
                    <span>
                      <strong>{r.name}</strong>
                      <small>{[r.from, r.date].filter(Boolean).join(" · ") || "Guest"}</small>
                    </span>
                  </figcaption>
                  {r.stars && <Stars value={r.stars} />}
                  <blockquote>“{r.text}”</blockquote>
                </figure>
              ))}
            </div>
          )}

          {formOpen && (
            <div className="review-share" id="write-review">
              <ReviewForm />
            </div>
          )}
        </div>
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
