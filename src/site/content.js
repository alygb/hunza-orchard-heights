/* =====================================================
   Loads website content stored in Supabase (table site_content)
   (Supabase table site_content) and applies it on top of
   the defaults in data.js.

   - The last copy is remembered in the browser, so repeat
     visits show the latest content instantly.
   - A fresh copy is fetched on every visit; when it arrives
     the page re-renders with it.
===================================================== */

import { applyContent } from "./data";
import { SUPABASE_KEY, SUPABASE_URL } from "./bookingApi";

const CACHE_KEY = "hoh-site-content-v1";

export const contentUrl = `${SUPABASE_URL}/rest/v1/site_content?select=key,value`;

/* rows [{key, value}] → { key: value } */
export const rowsToContent = (rows) =>
  Array.isArray(rows) ? Object.fromEntries(rows.map((r) => [r.key, r.value])) : {};

export function applyCachedContent() {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) applyContent(JSON.parse(cached));
  } catch {
    /* private mode or bad cache — defaults are fine */
  }
}

/* Fetches the latest content and applies it. Resolves true if anything changed. */
export async function refreshContent() {
  try {
    const res = await fetch(contentUrl, { headers: { apikey: SUPABASE_KEY } });
    if (!res.ok) return false;
    const content = rowsToContent(await res.json());
    const json = JSON.stringify(content);
    let previous = null;
    try {
      previous = localStorage.getItem(CACHE_KEY);
      localStorage.setItem(CACHE_KEY, json);
    } catch {
      /* ignore storage errors */
    }
    applyContent(content);
    return json !== previous;
  } catch {
    return false;
  }
}
