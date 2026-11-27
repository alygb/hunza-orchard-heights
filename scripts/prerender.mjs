/* Runs after `vite build`. For every route in ROUTES it writes
   dist/<route>/index.html with the page already rendered and the right
   <title>, description, link-preview tags and Google structured data.
   Also writes sitemap.xml, robots.txt and app.html (an empty shell used
   for any URL that isn't pre-rendered, such as /booking/deluxe-plus). */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const ssr = path.join(root, "dist-ssr");

const { render, headTags, PRIVATE_ROUTES, ROUTES, SITE_URL, applyContent, contentUrl, rowsToContent, SUPABASE_KEY } =
  await import(pathToFileURL(path.join(ssr, "entry-server.js")).href);

// Build the pages with the latest website content stored in Supabase (table site_content).
// If Supabase can't be reached, the defaults in data.js are used.
try {
  const res = await fetch(contentUrl, { headers: { apikey: SUPABASE_KEY }, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const content = rowsToContent(await res.json());
  applyContent(content);
  console.log(`  applied website content: ${Object.keys(content).join(", ") || "(none edited yet)"}`);
} catch (err) {
  console.warn(`  ! could not load website content (${err.message}) — using defaults`);
}

const template = fs.readFileSync(path.join(dist, "index.html"), "utf-8");
const TITLE_RE = /\s*<title>[\s\S]*?<\/title>/;
const DESC_RE = /\s*<meta name="description"[^>]*>/;
for (const [re, what] of [[TITLE_RE, "<title>"], [DESC_RE, "description meta"], [/<\/head>/, "</head>"]]) {
  if (!re.test(template)) throw new Error(`index.html: ${what} not found`);
}
// The template's own title/description are dev-mode defaults; each page gets its own.
const base = template.replace(TITLE_RE, "").replace(DESC_RE, "");

const page = (url, body) =>
  base
    .replace("</head>", `  ${headTags(url)}
  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);

// Shell for everything not pre-rendered: correct generic tags, no body.
fs.writeFileSync(path.join(dist, "app.html"), page("/__shell", ""));

for (const url of [...ROUTES, ...PRIVATE_ROUTES]) {
  const file = url === "/" ? path.join(dist, "index.html") : path.join(dist, url, "index.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, page(url, render(url)));
  console.log("  prerendered", url);
}

const today = new Date().toISOString().slice(0, 10);
const indexable = ROUTES.filter((u) => u !== "/booking");
fs.writeFileSync(
  path.join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexable
  .map(
    (u) => `  <url><loc>${SITE_URL}${u}</loc><lastmod>${today}</lastmod><priority>${u === "/" ? "1.0" : "0.8"}</priority></url>`
  )
  .join("\n")}
</urlset>
`
);

fs.writeFileSync(
  path.join(dist, "robots.txt"),
  `User-agent: *
Allow: /
Disallow: /booking/

Sitemap: ${SITE_URL}/sitemap.xml
`
);

fs.rmSync(ssr, { recursive: true, force: true });
console.log("  wrote sitemap.xml, robots.txt, app.html");
