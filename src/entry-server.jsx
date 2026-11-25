/* eslint-disable react-refresh/only-export-components -- build-time entry, never hot-reloaded */
/* Build-time only: renders each page to HTML so search engines and
   link previews get real content. See scripts/prerender.mjs. */
import { renderToString } from "react-dom/server";
import App from "./App.jsx";

export { PRIVATE_ROUTES, ROUTES, SITE_URL, headTags } from "./site/seo";
export { applyContent } from "./site/data";
export { contentUrl, rowsToContent } from "./site/content";
export { SUPABASE_KEY } from "./site/bookingApi";

export const render = (url) => renderToString(<App url={url} />);
