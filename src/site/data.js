/* =====================================================
   HUNZA ORCHARD HEIGHTS — single source of truth
   Every page reads rooms, prices and hotel info from here.
   Edit this file to change content across the whole site.
===================================================== */

import RATES from "../../supabase/functions/_shared/rates.json";

export const HOTEL = {
  name: "Hunza Orchard Heights",
  short: "Orchard Heights",
  tagline: "Rooted in the orchard. Facing the peaks.",
  address: "Hunza, Gilgit-Baltistan, Pakistan",
  // TODO: replace with the real phone number and email
  phone: "+92 XXX XXXXXXX",
  email: "info@hunzaorchardheights.com",
  // TODO: WhatsApp number that receives booking requests.
  // Digits only, with country code, no "+" or spaces — e.g. "923001234567".
  whatsapp: "92XXXXXXXXXX",
};

/* Link that opens a WhatsApp chat with the hotel, with `text` pre-filled */
export const whatsappLink = (text = "") =>
  `https://wa.me/${HOTEL.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

export const AMENITIES = [
  { icon: "flame", label: "Room heating" },
  { icon: "drop", label: "24-hour hot water" },
  { icon: "blanket", label: "Electric blankets in winter" },
  { icon: "snow", label: "Air conditioning" },
  { icon: "cup", label: "Breakfast included" },
  { icon: "wifi", label: "Free Wi-Fi" },
  { icon: "bath", label: "Private bathroom" },
  { icon: "tv", label: "Television" },
  { icon: "bell", label: "Room service" },
];

/* ---------- prices ----------
   Room prices (per room, per night, PKR) and the deposit % live in
   supabase/functions/_shared/rates.json — shared with the booking server. */
export const PRICE_INCLUDES = "Breakfast & taxes included";

// TODO: update now and then — used only for the approximate US$ price shown to foreign guests.
export const PKR_PER_USD = 280;

/* Room categories (from categoryData.js) */
export const CATEGORIES = [
  {
    id: "deluxe-mountain-view",
    name: "Deluxe Mountain View",
    tagline: "The widest view in the house.",
    description:
      "Elegant rooms with views stretching from Rakaposhi to Golden Peak and down to the Indus River.",
    floor: 5,
    floorLabel: "5th Floor",
    rooms: ["501", "502", "503"],
    price: RATES.rooms["deluxe-mountain-view"].price,
    guests: 2,
    image: "/images/deluxe-mountain-view.webp",
    views: ["Rakaposhi View", "Golden Peak View", "Indus River View"],
  },
  {
    id: "deluxe-plus",
    name: "Deluxe Plus",
    tagline: "Rakaposhi at eye level.",
    description:
      "Comfortable rooms with beautiful Rakaposhi and Golden Peak views, high above the orchards.",
    floor: 4,
    floorLabel: "4th Floor",
    rooms: ["401", "402", "403"],
    price: RATES.rooms["deluxe-plus"].price,
    guests: 2,
    image: "/images/deluxe-plus.webp",
    views: ["Rakaposhi View", "Golden Peak View"],
  },
  {
    id: "infinity-mountain-view",
    name: "Infinity Mountain View",
    tagline: "Mountains on every side.",
    description:
      "Peaceful rooms designed to let you take in the natural beauty of Hunza from morning to night.",
    floor: 3,
    floorLabel: "3rd Floor",
    rooms: ["301", "302"],
    price: RATES.rooms["infinity-mountain-view"].price,
    guests: 2,
    image: "/images/infinity-mountain-view.webp",
    views: ["Mountain View", "Rakaposhi View", "Golden Peak View"],
  },
  {
    id: "royal-suite",
    // TODO: price needs correcting (it is lower than Deluxe Plus) — change it in supabase/functions/_shared/rates.json
    aliases: ["royal-suite-view"],
    name: "Royal Suite",
    tagline: "Room to unwind.",
    description:
      "A refined suite offering extra space, additional comfort and a peaceful setting among the orchards for a memorable stay.",
    floor: 2,
    floorLabel: "1st & 2nd Floor",
    rooms: ["103", "203"],
    price: RATES.rooms["royal-suite"].price,
    guests: 2,
    image: "/images/royal-suite.webp",
    views: ["Mountain View", "Golden Peak View"],
  },
  {
    id: "family-room",
    name: "Family Room",
    tagline: "Space for everyone.",
    description:
      "Spacious, family-friendly accommodation with comfortable sleeping arrangements and pleasant mountain views.",
    floor: 1,
    floorLabel: "1st & 2nd Floor",
    rooms: ["104", "105", "204", "205"],
    price: RATES.rooms["family-room"].price,
    guests: 4,
    image: "/images/family-room.webp",
    views: ["Mountain View", "Golden Peak View"],
  },
  {
    id: "standard-room",
    name: "Standard Room",
    tagline: "Simple, warm, in the orchard.",
    description:
      "A comfortable and welcoming room among the orchard trees, for guests looking for a peaceful stay in Hunza.",
    floor: 1,
    floorLabel: "1st & 2nd Floor",
    rooms: ["101", "102", "201", "202"],
    price: RATES.rooms["standard-room"].price,
    guests: 2,
    image: "/images/standard-room.webp",
    views: ["Partial Rakaposhi View"],
  },
];

/* ---------- room photos ----------
   Each room page shows its own photos first, then these shared hotel photos.
   To add a room photo: put it in photos/ (e.g. photos/deluxe-plus-bathroom.jpg),
   run `python scripts/optimize-images.py`, then add it to that room's `photos`:
     photos: [{ src: "/images/deluxe-plus-bathroom.webp", alt: "Bathroom" }],
   Aim for 4–6 per room: bed, bathroom, view from the window, balcony, seating. */
export const HOTEL_PHOTOS = [
  { src: "/images/peak.webp", alt: "Mountain view from the hotel" },
  { src: "/images/hero.webp", alt: "Hunza Orchard Heights with the Karakoram behind" },
  { src: "/images/orc.webp", alt: "The orchards around the hotel" },
  { src: "/images/front.webp", alt: "Front of the hotel" },
];

export const roomPhotos = (room) => [
  { src: room.image, alt: room.name },
  ...(room.photos || []).filter((p) => p.src !== room.image),
  ...HOTEL_PHOTOS,
];

/* Every room type, including ones hidden from the website (old bookings still refer to them).
   CATEGORIES (above) holds only the ones shown on the website. Both can be updated from Supabase (site_content 'rooms'). */
export const ROOM_TYPES = CATEGORIES.map((c) => c);
for (const c of ROOM_TYPES) {
  c.active = true;
  c.outOfService = [];
}

export const roomTypeName = (id) => ROOM_TYPES.find((c) => c.id === id)?.name ?? id;

export const findCategory = (id) =>
  CATEGORIES.find((c) => c.id === id || c.aliases?.includes(id)) || null;

export let LOWEST_PRICE = Math.min(...CATEGORIES.map((c) => c.price));
export let HIGHEST_PRICE = Math.max(...CATEGORIES.map((c) => c.price));

/* "Choose your view" section on the home page.
   Rooms are matched automatically by the words in their `views` list. */
export const VIEWS = [
  {
    id: "rakaposhi",
    match: "Rakaposhi",
    title: "Rakaposhi",
    note: "The great snow peak that rises above the valley — the view most guests come to Hunza for.",
  },
  {
    id: "golden-peak",
    match: "Golden Peak",
    title: "Golden Peak",
    note: "A summit that glows gold and pink when the evening light reaches it.",
  },
  {
    id: "indus",
    match: "Indus River",
    title: "Indus River",
    note: "Look down the valley to the river winding between the mountains.",
  },
  {
    id: "mountains",
    match: "Mountain View",
    title: "Mountains all around",
    note: "Peaks, orchards and open sky — the calm, wide landscape of Hunza.",
  },
];

export const roomsWithView = (view) =>
  CATEGORIES.filter((c) => c.views.some((v) => v.includes(view.match)));

export const SEASONS = [
  {
    id: "spring",
    name: "Spring",
    months: "March – May",
    title: "Apricot blossom",
    text: "The valley turns white and pink as the orchards bloom against snow-capped peaks. The best time to see Hunza at its gentlest.",
    image: "/images/orc.webp",
  },
  {
    id: "summer",
    name: "Summer",
    months: "June – August",
    title: "Long, green days",
    text: "Warm days, cool nights and ripe apricots and cherries. Ideal weather for road trips up the Karakoram Highway.",
    image: "/images/hero.webp",
  },
  {
    id: "autumn",
    name: "Autumn",
    months: "September – November",
    title: "Gold on the poplars",
    text: "The poplars and orchards turn gold and red. The air is crisp and clear, and the mountain views are at their sharpest.",
    image: "/images/peak.webp",
  },
  {
    id: "winter",
    name: "Winter",
    months: "December – February",
    title: "Quiet and snow",
    text: "A silent, snow-dusted Hunza for travellers who want the mountains almost to themselves.",
    image: "/images/front.webp",
  },
];

export const EXPLORE = [
  {
    name: "Baltit Fort",
    text: "The centuries-old fort watching over Karimabad and the valley below.",
  },
  {
    name: "Attabad Lake",
    text: "Turquoise water framed by steep mountain walls along the Karakoram Highway.",
  },
  {
    name: "Eagle's Nest",
    text: "A high viewpoint famous for sunrise and sunset over the Hunza peaks.",
  },
  {
    name: "Passu Cones",
    text: "The jagged, cathedral-like spires of Upper Hunza — an unforgettable drive.",
  },
];

export const GALLERY = [
  { src: "/images/hero.webp", alt: "Hunza Orchard Heights with mountains behind", size: "tall" },
  { src: "/images/orc.webp", alt: "The hotel among the orchards" },
  { src: "/images/deluxe-mountain-view.webp", alt: "Deluxe Mountain View room" },
  { src: "/images/peak.webp", alt: "Mountain peak seen from the hotel", size: "wide" },
  { src: "/images/front.webp", alt: "Front of Hunza Orchard Heights" },
  { src: "/images/mamtu.webp", alt: "Attabad Lake, Hunza" },
  { src: "/images/royal-suite.webp", alt: "Royal Suite interior" },
];

/* ---------- helpers ---------- */

export const formatPKR = (value) =>
  `PKR ${new Intl.NumberFormat("en-PK").format(value)}`;

export const todayISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

export const addDays = (iso, days) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

export const nightsBetween = (a, b) => {
  if (!a || !b) return 0;
  const diff = (new Date(`${b}T00:00:00Z`) - new Date(`${a}T00:00:00Z`)) / 86400000;
  return diff > 0 ? Math.round(diff) : 0;
};

export const prettyDate = (iso) =>
  iso
    ? new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "—";

/* =====================================================
   LOCATION & DIRECTIONS
   TODO: set `mapQuery` to the hotel's exact Google Maps name or
   coordinates (e.g. "36.3167,74.6500") so the pin lands precisely.
   Travel times are approximate and depend on road and weather.
===================================================== */

export const LOCATION = {
  mapQuery: "Hunza Orchard Heights, Hunza, Gilgit-Baltistan",
  area: "Hunza Valley, on the Karakoram Highway",
  routes: [
    {
      icon: "mountain",
      from: "Gilgit Airport",
      time: "≈ 2–3 hours · 100 km",
      text: "Drive north on the Karakoram Highway (KKH) past Rakaposhi viewpoint into Hunza. The easiest way to arrive.",
    },
    {
      icon: "pin",
      from: "Islamabad by road",
      time: "≈ 14–18 hours",
      text: "Via the KKH through Besham and Chilas, or in summer via Naran and Babusar Pass. Most travellers break the journey overnight.",
    },
    {
      icon: "layers",
      from: "Skardu",
      time: "≈ 6–7 hours",
      text: "Take the Skardu–Gilgit road along the Indus, then continue north on the KKH to Hunza.",
    },
  ],
  // TODO: remove or edit if you don't offer pickups
  pickup: "Airport pickup from Gilgit can be arranged on request — ask us on WhatsApp when you book.",
};

export const mapEmbedUrl = () =>
  `https://maps.google.com/maps?q=${encodeURIComponent(LOCATION.mapQuery)}&z=12&output=embed`;

export const directionsUrl = () =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(LOCATION.mapQuery)}`;

/* =====================================================
   HOTEL POLICIES
   TODO: these are common defaults — check every line matches
   how the hotel actually works before going live.
===================================================== */

export const POLICIES = [
  {
    icon: "clock",
    title: "Check-in & check-out",
    items: [
      "Check-in from 2:00 PM",
      "Check-out by 12:00 noon",
      "Early check-in or late check-out on request, subject to availability",
    ],
  },
  {
    icon: "calendar",
    title: "Cancellation",
    items: [
      "Free cancellation up to 7 days before arrival",
      "Within 7 days of arrival, 50% of the deposit is non-refundable",
      "No-shows are charged the full deposit",
    ],
  },
  {
    icon: "cup",
    title: "Payment",
    items: [
      "A 50% deposit confirms your booking",
      "Deposit by bank transfer, JazzCash, Easypaisa or card",
      "Balance payable on arrival in cash or by card",
    ],
  },
  {
    icon: "users",
    title: "Children & extra beds",
    items: [
      "Children under 5 stay free using existing bedding",
      "Extra bed or mattress available for an additional charge",
      "Family Rooms are best for groups of 3–4",
    ],
  },
  {
    icon: "door",
    title: "ID & registration",
    items: [
      "Pakistani guests: original CNIC required at check-in",
      "Foreign guests: passport with valid visa required",
      "The name on the booking should match the ID shown at check-in",
    ],
  },
  {
    icon: "leaf",
    title: "House rules",
    items: [
      "All rooms are non-smoking",
      "Pets are not allowed",
      "Quiet hours from 10:00 PM to 7:00 AM",
    ],
  },
];

/* =====================================================
   SERVICES & PACKAGES
   TODO: keep only what the hotel really offers, and edit the wording.
   Prices are "on request" — guests ask on WhatsApp.
===================================================== */

export const SERVICES = [
  {
    icon: "pin",
    title: "Guided valley tours",
    text: "Baltit and Altit forts, Eagle's Nest and the old villages of Karimabad with a local guide.",
  },
  {
    icon: "car",
    title: "Car with driver",
    text: "Day trips to Attabad Lake, Passu Cones and the Khunjerab Pass on the China border.",
  },
  {
    icon: "flame",
    title: "Bonfire & BBQ nights",
    text: "Evenings around the fire in the orchard, with a barbecue dinner under the stars.",
  },
  {
    icon: "mountain",
    title: "Airport pickup",
    text: "We can meet you at Gilgit airport and bring you up the Karakoram Highway.",
  },
];

export const PACKAGES = [
  {
    season: "March – April",
    title: "Apricot blossom",
    text: "Stay while the orchards bloom, with a guided blossom walk and a valley tour.",
  },
  {
    season: "All year",
    title: "Honeymoon",
    text: "A mountain-view room decorated for your arrival and a private candle-lit dinner.",
  },
  {
    season: "September – November",
    title: "Autumn colours",
    text: "Golden poplars, clear views and a day trip to Passu and Attabad Lake.",
  },
];

/* =====================================================
   REVIEWS
   Only real reviews from real guests — copied from Google or
   TripAdvisor, or sent through the website's review form and
   added to Supabase (site_content 'reviews') once checked.
   Example:
   { name: "Sara", from: "Lahore", date: "October 2026", source: "Google",
     text: "The view of Rakaposhi from our room was unforgettable..." },
===================================================== */

export const REVIEWS = [];

// Fill in once you have a Google or TripAdvisor rating, e.g. { value: 4.8, count: 37, source: "Google", url: "https://g.page/..." }
export const RATING = { value: null, count: null, source: "Google", url: "" };

export const formatUSD = (pkr) => `≈ US$${Math.round(pkr / PKR_PER_USD).toLocaleString("en-US")}`;

/* =====================================================
   DEPOSIT & PAYMENT DETAILS
   TODO: fill in the real account details. Any method left
   empty is hidden. If all are empty, guests are told we'll
   send payment details on WhatsApp.

   cardLink: a payment link from Safepay (getsafepay.com) or
   PayFast (gopayfast.com) — create one in their dashboard
   after opening a merchant account. Best for foreign guests.
===================================================== */

export const DEPOSIT = {
  percent: RATES.depositPercent,
  bank: { bank: "", accountTitle: "", accountNumber: "", iban: "" },
  jazzcash: { accountTitle: "", number: "" },
  easypaisa: { accountTitle: "", number: "" },
  cardLink: "",
};

export const depositAmount = (total) => Math.round((total * DEPOSIT.percent) / 100);

/* =====================================================
   LIVE CONDITIONS
   Weather loads live (Open-Meteo, free, no key).
   Road status: there is no public live feed, so by default the
   site shows the usual status for the current month. When you
   know today's real situation, set `status` ("open", "caution"
   or "closed"), a short `note`, and `updated` (e.g. "25 Nov 2026").
   Clear them again when conditions return to normal.
===================================================== */

export const WEATHER_PLACE = { name: "Karimabad, Hunza", latitude: 36.3236, longitude: 74.6655 };

export const ROADS = [
  {
    id: "kkh",
    name: "Karakoram Highway (KKH)",
    usual: () => ({
      status: "open",
      note: "Open all year. Landslides in the monsoon (July–August) and snow in winter can close sections for a few hours.",
    }),
    status: "",
    note: "",
    updated: "",
  },
  {
    id: "babusar",
    name: "Babusar Pass (via Naran)",
    usual: (month) =>
      month >= 5 && month <= 9
        ? { status: "open", note: "Seasonal road, usually open June to October. Check before you travel early or late in the season." }
        : { status: "closed", note: "Usually closed by snow from November to May — travel via the KKH through Besham instead." },
    status: "",
    note: "",
    updated: "",
  },
  {
    id: "flights",
    name: "Flights to Gilgit",
    usual: () => ({
      status: "caution",
      note: "Daily from Islamabad, weather permitting. Often delayed or cancelled in bad weather — keep a spare day.",
    }),
    status: "",
    note: "",
    updated: "",
  },
];

/* The status to show for a road: your manual update if set, otherwise the usual one for this month */
export const roadStatus = (road, date = new Date()) =>
  road.status
    ? { status: road.status, note: road.note, updated: road.updated, manual: true }
    : { ...road.usual(date.getMonth()), manual: false };

/* =====================================================
   FAQ
   TODO: read through and adjust anything that isn't exactly right.
===================================================== */

export const FAQS = [
  {
    group: "Getting here",
    items: [
      {
        q: "Is the road to Hunza open in winter?",
        a: "Yes. The Karakoram Highway (KKH) from Islamabad through Besham, Chilas and Gilgit is open all year, although snow or landslides can occasionally close a section for a few hours. The Babusar Pass route via Naran is seasonal — usually open only from June to October. Ask us on WhatsApp before you set off and we'll tell you the latest.",
      },
      {
        q: "How do I get from Gilgit airport to the hotel?",
        a: "It's about 100 km, or 2–3 hours by road, along the Karakoram Highway. We can arrange a pickup from the airport — just ask when you book.",
      },
      {
        q: "Are flights to Gilgit reliable?",
        a: "Flights from Islamabad run daily but depend on clear weather, so delays and cancellations are common, especially in winter. We recommend keeping a spare day at the start or end of your trip.",
      },
      {
        q: "Can foreigners stay at the hotel?",
        a: "Yes, foreign guests are very welcome. Hunza is open to foreign tourists. Please bring your passport with a valid Pakistani visa — we are required to record it at check-in.",
      },
    ],
  },
  {
    group: "At the hotel",
    items: [
      {
        q: "Is there a power backup?",
        a: "Yes. Power cuts are common in Hunza, so the hotel has both a generator and a solar system with batteries to keep the lights, heating and Wi-Fi running.",
      },
      {
        q: "Is there mobile signal, and which network works best?",
        a: "SCO, the local operator, has the widest coverage across Gilgit-Baltistan, and Jazz, Zong and Telenor also work in central Hunza. Signal can be weak on remote day trips. The hotel also has free Wi-Fi.",
      },
      {
        q: "Is the food halal?",
        a: "Yes, all food served at the hotel is halal.",
      },
      {
        q: "Is there parking?",
        a: "Yes, there is free parking on site for guests.",
      },
      {
        q: "Will I be warm in winter?",
        a: "Yes. Rooms have heating, 24-hour hot water and electric blankets in winter.",
      },
      {
        q: "Is breakfast included?",
        a: "Yes, breakfast and taxes are included in the room price.",
      },
    ],
  },
  {
    group: "Booking & payment",
    items: [
      {
        q: "How do I book?",
        a: "Choose your dates and room on our booking page, enter your mobile number and email, check the details and press Confirm reservation. Our team then contacts you — by phone, WhatsApp or email, as you prefer — to confirm availability and the deposit.",
      },
      {
        q: "Do I need to pay a deposit?",
        get a() {
          return `Yes — a ${DEPOSIT.percent}% deposit confirms your booking, payable by bank transfer, JazzCash, Easypaisa or card. The balance is paid on arrival in cash or by card.`;
        },
      },
      {
        q: "What is the cancellation policy?",
        a: "Cancellation is free up to 7 days before arrival. Within 7 days of arrival, 50% of the deposit is non-refundable, and no-shows are charged the full deposit. See our hotel policies for details.",
      },
      {
        q: "What are the check-in and check-out times?",
        a: "Check-in is from 2:00 PM and check-out is by 12:00 noon. Early check-in or late check-out can be arranged when rooms are available.",
      },
    ],
  },
];

/* The deposit line in the payment policy follows the deposit % set in the dashboard */
Object.defineProperty(POLICIES.find((x) => x.title === "Payment").items, 0, {
  get: () => `A ${DEPOSIT.percent}% deposit confirms your booking`,
  enumerable: true,
});

/* =====================================================
   CONTENT FROM THE DASHBOARD
   They are stored in the
   Supabase table site_content and applied on top of the defaults
   above — when the site loads (src/site/content.js) and when it is
   built (scripts/prerender.mjs). Anything never edited keeps the
   default written in this file.
===================================================== */

export const CONTENT_KEYS = ["contact", "rates", "roads", "services", "packages", "reviews", "rating", "payment", "rooms", "seasons"];

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const text = (v, max = 2000) => (typeof v === "string" ? v.slice(0, max) : "");
const replaceAll = (arr, items) => arr.splice(0, arr.length, ...items);

/* Apply a { key: value } map from site_content. Unknown or malformed values are ignored. */
export function applyContent(content) {
  if (!isObj(content)) return;
  const { contact, rates, roads, services, packages, reviews, rating, payment, rooms, seasons } = content;

  if (isObj(contact)) {
    if (text(contact.phone)) HOTEL.phone = text(contact.phone, 40);
    if (/^\d{8,15}$/.test(contact.whatsapp ?? "")) HOTEL.whatsapp = contact.whatsapp;
    if (text(contact.email).includes("@")) HOTEL.email = text(contact.email, 160);
  }

  if (Array.isArray(rooms)) applyRoomTypes(rooms);

  if (Array.isArray(seasons)) {
    replaceAll(
      OFFERS,
      seasons
        .filter((x) => isObj(x) && DATE_RE.test(x.start ?? "") && DATE_RE.test(x.end ?? "") && x.start <= x.end)
        .map((x) => ({
          name: text(x.name, 80) || "Seasonal price",
          start: x.start,
          end: x.end,
          percent: Math.max(-90, Math.min(300, Number(x.percent) || 0)),
          rooms: Array.isArray(x.rooms) ? x.rooms.filter((r) => typeof r === "string") : [],
          show: x.show !== false,
        }))
        .filter((x) => x.percent !== 0)
    );
  }

  if (isObj(rates)) {
    if (isObj(rates.rooms)) {
      for (const c of ROOM_TYPES) {
        const price = Number(rates.rooms[c.id]);
        if (Number.isInteger(price) && price > 0) c.price = price;
      }
      // a room type without a price can't be booked, so keep it off the website
      replaceAll(CATEGORIES, ROOM_TYPES.filter((c) => c.active && c.price > 0 && bookableRooms(c) > 0));
      LOWEST_PRICE = Math.min(...CATEGORIES.map((c) => c.price));
      HIGHEST_PRICE = Math.max(...CATEGORIES.map((c) => c.price));
    }
    const pct = Number(rates.depositPercent);
    if (Number.isInteger(pct) && pct >= 0 && pct <= 100) DEPOSIT.percent = pct;
  }

  if (Array.isArray(roads)) {
    for (const r of roads) {
      const road = ROADS.find((x) => x.id === r?.id);
      if (!road) continue;
      road.status = ["open", "caution", "closed"].includes(r.status) ? r.status : "";
      road.note = road.status ? text(r.note, 300) : "";
      road.updated = road.status ? text(r.updated, 40) : "";
    }
  }

  const list = (v, fn) => (Array.isArray(v) ? v.filter(isObj).map(fn).filter(Boolean) : null);

  const svc = list(services, (x) => text(x.title) && { icon: text(x.icon, 20) || "leaf", title: text(x.title, 80), text: text(x.text, 400) });
  if (svc) replaceAll(SERVICES, svc);

  const pkg = list(packages, (x) => text(x.title) && { season: text(x.season, 60), title: text(x.title, 80), text: text(x.text, 400) });
  if (pkg) replaceAll(PACKAGES, pkg);

  const rev = list(reviews, (x) => text(x.name) && text(x.text) && {
    name: text(x.name, 60), from: text(x.from, 60), date: text(x.date, 40), source: text(x.source, 40), text: text(x.text, 1200),
    stars: [1, 2, 3, 4, 5].includes(Number(x.stars)) ? Number(x.stars) : null,
  });
  if (rev) replaceAll(REVIEWS, rev);

  if (isObj(rating)) {
    const value = Number(rating.value);
    const count = Number(rating.count);
    RATING.value = value >= 1 && value <= 5 ? Math.round(value * 10) / 10 : null;
    RATING.count = Number.isInteger(count) && count > 0 ? count : null;
    RATING.source = text(rating.source, 40) || "Google";
    RATING.url = /^https:\/\//.test(rating.url ?? "") ? text(rating.url, 500) : "";
  }

  if (isObj(payment)) {
    for (const k of ["bank", "jazzcash", "easypaisa"]) {
      if (!isObj(payment[k])) continue;
      for (const f of Object.keys(DEPOSIT[k])) DEPOSIT[k][f] = text(payment[k][f], 120);
    }
    DEPOSIT.cardLink = /^https:\/\//.test(payment.cardLink ?? "") ? text(payment.cardLink, 500) : "";
  }
}

/* The values currently in use, in the same shape as site_content (used by the dashboard forms) */
export function currentContent() {
  return {
    contact: { phone: HOTEL.phone, whatsapp: HOTEL.whatsapp, email: HOTEL.email },
    rates: { depositPercent: DEPOSIT.percent, rooms: Object.fromEntries(ROOM_TYPES.map((c) => [c.id, c.price])) },
    rooms: ROOM_TYPES.map((c) => ({
      id: c.id, name: c.name, tagline: c.tagline, description: c.description, guests: c.guests,
      floorLabel: c.floorLabel ?? "", views: [...c.views], rooms: [...c.rooms], outOfService: [...c.outOfService],
      image: c.image, photos: (c.photos ?? []).map((p) => ({ ...p })), active: c.active,
    })),
    seasons: OFFERS.map((o) => ({ ...o, rooms: [...o.rooms] })),
    roads: ROADS.map((r) => ({ id: r.id, name: r.name, status: r.status, note: r.note, updated: r.updated })),
    services: SERVICES.map((x) => ({ ...x })),
    packages: PACKAGES.map((x) => ({ ...x })),
    reviews: REVIEWS.map((x) => ({ ...x })),
    rating: { ...RATING },
    payment: {
      bank: { ...DEPOSIT.bank },
      jazzcash: { ...DEPOSIT.jazzcash },
      easypaisa: { ...DEPOSIT.easypaisa },
      cardLink: DEPOSIT.cardLink,
    },
  };
}

/* =====================================================
   ROOM TYPES + SEASONAL PRICES (from Supabase site_content 'rooms' / 'seasons')
===================================================== */

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/* Seasonal offers and surcharges, e.g. { name: "Winter offer", start, end, percent: -25, rooms: [], show: true } */
export const OFFERS = [];

/* Rooms that can actually be sold (not out of service) */
export const bookableRooms = (c) => c.rooms.filter((n) => !c.outOfService.includes(n)).length;

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

function applyRoomTypes(list) {
  const defaults = Object.fromEntries(ROOM_TYPES.map((c) => [c.id, c]));
  const next = [];
  for (const r of list) {
    if (!r || typeof r !== "object" || !slug(r.id ?? "")) continue;
    const id = slug(r.id);
    const base = defaults[id] ?? { id, price: 0, views: [], rooms: [], image: "/images/hero.webp", tagline: "", description: "" };
    const strings = (v, max) => (Array.isArray(v) ? v.filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim().slice(0, max)) : null);
    const photos = Array.isArray(r.photos)
      ? r.photos.filter((x) => x && typeof x.src === "string" && x.src).map((x) => ({ src: x.src, alt: String(x.alt ?? "").slice(0, 120) }))
      : base.photos;
    Object.assign(base, {
      id,
      name: String(r.name ?? base.name ?? id).slice(0, 80),
      tagline: String(r.tagline ?? base.tagline ?? "").slice(0, 120),
      description: String(r.description ?? base.description ?? "").slice(0, 1200),
      guests: Number.isInteger(Number(r.guests)) && Number(r.guests) > 0 ? Number(r.guests) : base.guests ?? 2,
      floorLabel: String(r.floorLabel ?? base.floorLabel ?? "").slice(0, 60),
      views: strings(r.views, 60) ?? base.views,
      rooms: strings(r.rooms, 12) ?? base.rooms,
      outOfService: strings(r.outOfService, 12) ?? [],
      image: typeof r.image === "string" && r.image ? r.image : base.image,
      photos,
      active: r.active !== false,
    });
    next.push(base);
  }
  if (!next.length) return;
  replaceAll(ROOM_TYPES, next);
  replaceAll(CATEGORIES, next.filter((c) => c.active && c.price > 0 && bookableRooms(c) > 0));
  if (CATEGORIES.length) {
    LOWEST_PRICE = Math.min(...CATEGORIES.map((c) => c.price));
    HIGHEST_PRICE = Math.max(...CATEGORIES.map((c) => c.price));
  }
}

/* The offer (or surcharge) that applies to a room type on a date — first match wins */
export const offerOn = (roomId, date) =>
  OFFERS.find((o) => o.start <= date && date <= o.end && (o.rooms.length === 0 || o.rooms.includes(roomId))) ?? null;

/* Price of one room for one night. Must match supabase/functions/_shared/booking.ts */
export function nightlyPrice(room, date) {
  const o = offerOn(room.id, date);
  return o ? Math.round(room.price * (1 + o.percent / 100)) : room.price;
}

/* Total for a stay (all nights, all rooms) */
export function stayTotal(room, checkIn, checkOut, rooms = 1) {
  if (!room || !checkIn || !checkOut) return 0;
  let sum = 0;
  for (let d = checkIn; d < checkOut; d = addDays(d, 1)) sum += nightlyPrice(room, d);
  return sum * rooms;
}

/* What to show as "from" price today: the current price, plus the normal price if an offer is on */
export function priceToday(room) {
  const today = todayISO();
  const o = offerOn(room.id, today);
  const price = nightlyPrice(room, today);
  return { price, base: room.price, offer: o && o.show && o.percent < 0 ? o : null };
}
