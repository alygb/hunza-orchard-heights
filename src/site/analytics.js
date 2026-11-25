/* =====================================================
   ANALYTICS — see where visitors come from and how many
   send booking requests. Nothing loads until you fill in
   ONE of these. Use one, not both.

   • Plausible (plausible.io): paid, no cookies, simple dashboard.
     Add your site there, then put the domain here, e.g. "hunzaorchardheights.com".
   • Google Analytics 4 (analytics.google.com): free, uses cookies.
     Create a GA4 property and put its Measurement ID here, e.g. "G-ABC123XYZ9".
===================================================== */

export const ANALYTICS = {
  plausibleDomain: "", // TODO
  googleId: "", // TODO
};

export const analyticsProvider = ANALYTICS.plausibleDomain
  ? "Plausible Analytics"
  : ANALYTICS.googleId
    ? "Google Analytics"
    : null;

function addScript(src, attrs = {}) {
  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  Object.entries(attrs).forEach(([k, v]) => s.setAttribute(k, v));
  document.head.appendChild(s);
}

/* Called once when the site starts in the browser */
export function initAnalytics() {
  if (typeof window === "undefined" || window.__hohAnalytics) return;
  window.__hohAnalytics = true;
  if (window.location.hostname === "localhost") return; // don't count your own testing

  if (ANALYTICS.plausibleDomain) {
    window.plausible = window.plausible || function () { (window.plausible.q = window.plausible.q || []).push(arguments); };
    addScript("https://plausible.io/js/script.js", { "data-domain": ANALYTICS.plausibleDomain, defer: "" });
  } else if (ANALYTICS.googleId) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", ANALYTICS.googleId);
    addScript(`https://www.googletagmanager.com/gtag/js?id=${ANALYTICS.googleId}`);
  }
}

/* Record an action, e.g. track("Booking request", { room: "Deluxe Plus" }) */
export function track(name, props = {}) {
  if (typeof window === "undefined") return;
  try {
    if (window.plausible) window.plausible(name, { props });
    else if (window.gtag) window.gtag("event", name.toLowerCase().replace(/\s+/g, "_"), props);
  } catch {
    /* analytics must never break the site */
  }
}
