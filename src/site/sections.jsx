import { FAQS, HOTEL, whatsappLink } from "./data";
import { Icon } from "./ui";

/* =====================================================
   HOME PAGE — frequently asked questions
===================================================== */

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
