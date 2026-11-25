import { HOTEL, whatsappLink } from "../data";
import { analyticsProvider } from "../analytics";
import { PageHeader, SiteFooter, SiteNav } from "../ui";

/* TODO: have this reviewed by someone who knows the hotel's real practices
   (and, ideally, a lawyer) before going live. */
const UPDATED = "25 November 2026";

export default function PrivacyPage() {
  return (
    <div className="site">
      <SiteNav />
      <PageHeader eyebrow="Legal" title={<>Privacy <em>policy.</em></>}>
        <p>How {HOTEL.name} handles the information you share with us. Last updated {UPDATED}.</p>
      </PageHeader>

      <main className="legal">
        <section>
          <h2>Who we are</h2>
          <p>
            This website belongs to {HOTEL.name}, {HOTEL.address}. If you have any question about your
            information, contact us at <a href={`mailto:${HOTEL.email}`}>{HOTEL.email}</a> or
            on <a href={whatsappLink()} target="_blank" rel="noopener noreferrer">WhatsApp</a>.
          </p>
        </section>

        <section>
          <h2>What we collect</h2>
          <ul>
            <li>
              <strong>Booking requests.</strong> When you request a booking, you give us your name, phone number,
              email address, travel dates, number of guests and any special requests.
            </li>
            <li>
              <strong>Messages.</strong> Anything you send us on WhatsApp, by email or by phone.
            </li>
            <li>
              <strong>At check-in.</strong> Your CNIC or passport details, which hotels in Pakistan are required
              to record for guest registration.
            </li>
            {analyticsProvider && (
              <li>
                <strong>Website visits.</strong> Anonymous statistics about how the site is used — such as pages
                viewed, the country you visit from and the device you use — collected with {analyticsProvider}.
              </li>
            )}
          </ul>
        </section>

        <section>
          <h2>How booking requests are sent and stored</h2>
          <p>
            When you press “Send request on WhatsApp”, the details you entered are saved securely in our booking
            system (hosted by Supabase) so our team is notified straight away, and WhatsApp opens with the same
            details already written. The WhatsApp message is only sent if you press Send, and is then handled by
            WhatsApp (Meta) under <a href="https://www.whatsapp.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">WhatsApp's privacy policy</a>.
          </p>
          <p>
            Only our team can see saved requests. We use an email service (Resend) to send our team a notification
            of each new request.
          </p>
        </section>

        <section>
          <h2>How we use your information</h2>
          <ul>
            <li>To check availability, confirm your booking and contact you about your stay.</li>
            <li>To prepare for your arrival, including any special requests.</li>
            <li>To meet legal requirements, such as guest registration.</li>
            {analyticsProvider && <li>To understand how visitors use the website so we can improve it.</li>}
          </ul>
          <p>We do not sell your information, and we do not send marketing messages without your permission.</p>
        </section>

        <section>
          <h2>Services from other companies</h2>
          <ul>
            <li><strong>Google Maps</strong> shows the map on our home page. Google may set cookies when the map loads.</li>
            <li><strong>Google Fonts</strong> provides the website's typefaces, so your browser contacts Google to download them.</li>
            {analyticsProvider === "Google Analytics" && (
              <li><strong>Google Analytics</strong> uses cookies to count visits. You can block these in your browser settings.</li>
            )}
            {analyticsProvider === "Plausible Analytics" && (
              <li><strong>Plausible Analytics</strong> counts visits without cookies and without collecting personal data.</li>
            )}
            <li><strong>WhatsApp</strong> carries booking requests and messages you choose to send us.</li>
            <li><strong>Open-Meteo</strong> provides the live weather shown on the site. Your browser requests the forecast directly; no personal details are sent.</li>
            <li>
              <strong>Payments.</strong> Deposits paid by bank transfer, JazzCash, Easypaisa or card are processed by
              those providers. Card payments are taken on the payment provider's own secure page — we never see or
              store your card details.
            </li>
          </ul>
        </section>

        <section>
          <h2>How long we keep it</h2>
          <p>
            We keep booking and guest-registration records only as long as we need them for your stay and for
            our legal and accounting obligations, and then delete them.
          </p>
        </section>

        <section>
          <h2>Your choices</h2>
          <p>
            You can ask us what information we hold about you, ask us to correct it, or ask us to delete it
            where we're not legally required to keep it. Just contact us using the details above.
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
