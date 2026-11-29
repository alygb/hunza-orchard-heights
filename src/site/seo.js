/* =====================================================
   SEO — page titles, descriptions, link previews and
   Google structured data. Used by the browser (App.jsx)
   and by the build-time pre-renderer (scripts/prerender.mjs).
===================================================== */

import { AMENITIES, CATEGORIES, EXPLORE, FAQS, HIGHEST_PRICE, HOTEL, LOWEST_PRICE, findCategory, findPlace, formatPKR } from "./data";

// TODO: set this to the live domain once you have one (no trailing slash).
export const SITE_URL = "https://hunzaorchardheights.com";

const DEFAULT_IMAGE = "/images/og-image.jpg";

/* Pages built ahead of time but kept out of the sitemap and search (links sent to guests) */
export const PRIVATE_ROUTES = ["/pay"];

/* Every page that is pre-rendered and listed in sitemap.xml */
export const ROUTES = ["/", "/rooms", ...CATEGORIES.map((c) => `/category/${c.id}`), ...EXPLORE.map((p) => `/explore/${p.id}`), "/booking", "/dining", "/contact", "/faq", "/privacy"];

/* Title, description and preview image for a path */
export function getMeta(path) {
  const [, section, id] = path.split("/");

  if (path === "/") {
    return {
      title: `${HOTEL.name} · Mountain Retreat Hotel in Hunza, Pakistan`,
      description:
        `A peaceful hotel among the apricot orchards of Hunza, Gilgit-Baltistan, with views of Rakaposhi, ` +
        `Golden Peak and the Indus valley. Rooms from ${formatPKR(LOWEST_PRICE)} per night.`,
      image: DEFAULT_IMAGE,
    };
  }

  if (section === "rooms" && !id) {
    return {
      title: `Rooms & Suites · ${HOTEL.name}`,
      description:
        `Six room categories with views of Rakaposhi, Golden Peak and the Hunza mountains — ` +
        `from ${formatPKR(LOWEST_PRICE)} to ${formatPKR(HIGHEST_PRICE)} per night.`,
      image: DEFAULT_IMAGE,
    };
  }

  const room =
    (section === "category" && findCategory(id)) ||
    (section === "rooms" && CATEGORIES.find((c) => c.rooms.includes(id)));
  if (room) {
    return {
      title: `${room.name} · ${HOTEL.name}, Hunza`,
      description: `${room.description} ${room.views.join(", ")}. Up to ${room.guests} guests, from ${formatPKR(room.price)} per night.`,
      image: room.image,
    };
  }

  const place = section === "explore" && findPlace(id);
  if (place) {
    return {
      title: `${place.name}, Hunza · Things to Do near ${HOTEL.name}`,
      description: `${place.text} How to get there, best time to visit and tips from the team at ${HOTEL.name}.`,
      image: place.image ?? DEFAULT_IMAGE,
    };
  }

  if (section === "booking") {
    return {
      title: `Book Your Stay · ${HOTEL.name}`,
      description: `Check dates, choose your room and send a booking request to ${HOTEL.name} in Hunza on WhatsApp. No payment needed to request.`,
      image: DEFAULT_IMAGE,
      noindex: Boolean(id),
    };
  }

  if (path === "/faq") {
    return {
      title: `FAQ: Roads, Weather, Power & Booking · ${HOTEL.name}`,
      description:
        "Is the road to Hunza open in winter? Is there power backup and mobile signal? Answers to the questions guests ask most, plus live weather and road conditions.",
      image: DEFAULT_IMAGE,
    };
  }

  /* The shell page served for any URL that isn't built ahead of time
     (e.g. /booking/deluxe-plus). The real title is set once the page loads. */
  if (path === "/__shell") {
    return {
      title: `${HOTEL.name} · Hunza, Pakistan`,
      description: getMeta("/").description,
      image: DEFAULT_IMAGE,
      noindex: true,
    };
  }

  if (path === "/pay") {
    return {
      title: `Pay Your Deposit · ${HOTEL.name}`,
      description: `Payment details for your ${HOTEL.name} booking deposit.`,
      image: DEFAULT_IMAGE,
      noindex: true,
    };
  }

  if (path === "/dining") {
    return {
      title: `Restaurant & Dining · ${HOTEL.name}, Hunza`,
      description: `Local Hunza, Pakistani, Chinese and Continental food with mountain views at ${HOTEL.name}. See the menu and reserve a table.`,
      image: "/images/orc.webp",
    };
  }

  if (path === "/contact") {
    return {
      title: `Contact Us · ${HOTEL.name}, Hunza`,
      description: `Phone, WhatsApp, email, address and map for ${HOTEL.name} in Hunza, Gilgit-Baltistan. Send us a message about bookings or travel.`,
      image: "/images/front.webp",
    };
  }

  if (path === "/privacy") {
    return {
      title: `Privacy Policy · ${HOTEL.name}`,
      description: `How ${HOTEL.name} collects, uses and protects the information you share when you book or contact us.`,
      image: DEFAULT_IMAGE,
    };
  }

  return {
    title: `Page Not Found · ${HOTEL.name}`,
    description: "The page you're looking for doesn't exist or has moved.",
    image: DEFAULT_IMAGE,
    noindex: true,
  };
}

const absolute = (p) => (p.startsWith("http") ? p : `${SITE_URL}${p}`);
const hasRealPhone = !/X/i.test(HOTEL.phone);

/* schema.org Hotel data, so Google can show address, prices and contact details */
export function hotelJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Hotel",
    name: HOTEL.name,
    description: getMeta("/").description,
    url: SITE_URL,
    image: [absolute(DEFAULT_IMAGE), ...CATEGORIES.map((c) => absolute(c.image))],
    ...(hasRealPhone && { telephone: HOTEL.phone }),
    email: HOTEL.email,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Hunza",
      addressRegion: "Gilgit-Baltistan",
      addressCountry: "PK",
    },
    priceRange: `${formatPKR(LOWEST_PRICE)} – ${formatPKR(HIGHEST_PRICE)}`,
    currenciesAccepted: "PKR",
    checkinTime: "14:00",
    checkoutTime: "12:00",
    numberOfRooms: CATEGORIES.reduce((n, c) => n + c.rooms.length, 0),
    petsAllowed: false,
    amenityFeature: AMENITIES.map((a) => ({
      "@type": "LocationFeatureSpecification",
      name: a.label,
      value: true,
    })),
    containsPlace: CATEGORIES.map((c) => ({
      "@type": "HotelRoom",
      name: c.name,
      description: c.description,
      url: absolute(`/category/${c.id}`),
      occupancy: { "@type": "QuantitativeValue", maxValue: c.guests },
    })),
  };
}

/* schema.org FAQPage, so Google can show answers in search results */
export function faqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.flatMap((g) => g.items).map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

/* The <head> tags for a path, as an HTML string (used at build time) */
export function headTags(path) {
  const m = getMeta(path);
  const url = absolute(path === "/" ? "/" : path);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

  const tags = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    m.noindex ? `<meta name="robots" content="noindex" />` : `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${path === "/" ? "website" : "article"}" />`,
    `<meta property="og:site_name" content="${esc(HOTEL.name)}" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${absolute(m.image)}" />`,
    `<meta property="og:locale" content="en_PK" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(m.title)}" />`,
    `<meta name="twitter:description" content="${esc(m.description)}" />`,
    `<meta name="twitter:image" content="${absolute(m.image)}" />`,
  ];
  const ld = path === "/" ? hotelJsonLd() : path === "/faq" ? faqJsonLd() : null;
  if (ld) {
    const json = JSON.stringify(ld).replace(/</g, "\\u003c");
    tags.push(`<script type="application/ld+json">${json}</script>`);
  }
  return tags.join("\n    ");
}

/* Keep the title and description right while the app runs in the browser
   (covers dev mode and pages that aren't pre-rendered, like /booking/deluxe-plus) */
export function applyMeta(path) {
  const m = getMeta(path);
  document.title = m.title;
  let desc = document.querySelector('meta[name="description"]');
  if (!desc) {
    desc = document.createElement("meta");
    desc.name = "description";
    document.head.appendChild(desc);
  }
  desc.content = m.description;
}
