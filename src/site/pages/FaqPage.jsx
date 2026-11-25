import { FAQS, HOTEL, whatsappLink } from "../data";
import { Icon, MobileBookBar, PageHeader, SiteFooter, SiteNav } from "../ui";
import { Conditions } from "../widgets";

export default function FaqPage() {
  return (
    <div className="site">
      <SiteNav />
      <PageHeader eyebrow="Good to know" title={<>Questions <em>& answers.</em></>}>
        <p>Everything guests usually ask before they travel to Hunza. Can't find your answer? Message us on WhatsApp.</p>
      </PageHeader>

      <main className="faq">
        {FAQS.map((group) => (
          <section key={group.group} className="faq-group">
            <h2>{group.group}</h2>
            {group.items.map((item) => (
              <details key={item.q} className="faq-item">
                <summary>
                  <span>{item.q}</span>
                  <Icon name="plus" size={20} />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </section>
        ))}

        <section className="faq-group">
          <h2>Conditions right now</h2>
          <Conditions />
        </section>

        <div className="faq-cta">
          <p>Still have a question?</p>
          <a
            href={whatsappLink(`Hello ${HOTEL.name}, I have a question.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
          >
            Ask us on WhatsApp <Icon name="arrow" />
          </a>
        </div>
      </main>

      <SiteFooter />
      <MobileBookBar />
    </div>
  );
}
