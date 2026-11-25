/* =====================================================
   HUNZA ORCHARD HEIGHTS — single source of truth
   Every page reads rooms, prices and hotel info from here.
   Edit this file to change content across the whole site.
===================================================== */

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
  { icon: "wifi", label: "Free Wi-Fi" },
  { icon: "bath", label: "Private Bathroom" },
  { icon: "snow", label: "Air Conditioning" },
  { icon: "tv", label: "Television" },
  { icon: "cup", label: "Breakfast Available" },
  { icon: "bell", label: "Room Service" },
];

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
    price: 30000,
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
    price: 26000,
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
    price: 22000,
    guests: 2,
    image: "/images/infinity-mountain-view.webp",
    views: ["Mountain View", "Rakaposhi View", "Golden Peak View"],
  },
  {
    id: "royal-suite",
    aliases: ["royal-suite-view"],
    name: "Royal Suite",
    tagline: "Room to unwind.",
    description:
      "A refined suite offering extra space, additional comfort and a peaceful setting among the orchards for a memorable stay.",
    floor: 2,
    floorLabel: "1st & 2nd Floor",
    rooms: ["103", "203"],
    price: 24000,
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
    price: 20000,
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
    price: 18000,
    guests: 2,
    image: "/images/standard-room.webp",
    views: ["Partial Rakaposhi View"],
  },
];

export const findCategory = (id) =>
  CATEGORIES.find((c) => c.id === id || c.aliases?.includes(id)) || null;

export const LOWEST_PRICE = Math.min(...CATEGORIES.map((c) => c.price));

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
      "A deposit confirms your booking",
      "Deposit by bank transfer, JazzCash or Easypaisa",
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
