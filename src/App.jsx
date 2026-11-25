import { Suspense, lazy, useEffect } from "react";
import "./site/site.css";
import Home from "./site/pages/Home";
import RoomsPage from "./site/pages/RoomsPage";
import CategoryPage from "./site/pages/CategoryPage";
import BookingPage from "./site/pages/BookingPage";
import { CATEGORIES } from "./site/data";
import NotFound from "./site/pages/NotFound";
import PrivacyPage from "./site/pages/PrivacyPage";
import FaqPage from "./site/pages/FaqPage";
import PayPage from "./site/pages/PayPage";

// The staff dashboard is only downloaded when someone opens /admin
const AdminApp = lazy(() => import("./admin/AdminApp"));
import { applyMeta } from "./site/seo";

/* Simple path-based router:
   /                    → Home
   /rooms               → all room categories
   /category/:id        → one room category
   /rooms/:id           → old room-number links open that room type
   /booking             → booking flow
   /booking/:id         → booking flow with a room pre-selected
   /privacy             → privacy policy
   /faq                 → questions & answers
   /pay                 → deposit payment details
   /admin/...           → staff dashboard (loaded on demand)
*/
/* `url` is passed in by the build-time pre-renderer; in the browser it comes from the address bar */
function App({ url }) {
  const path = (url ?? window.location.pathname).replace(/\/+$/, "") || "/";
  const [, section, id] = path.split("/");

  useEffect(() => applyMeta(path), [path]);

  if (section === "admin") {
    return (
      <Suspense fallback={<div style={{ padding: 40, fontFamily: "system-ui" }}>Loading dashboard…</div>}>
        <AdminApp />
      </Suspense>
    );
  }
  if (path === "/") return <Home />;
  if (section === "rooms" && !id) return <RoomsPage />;
  if (section === "rooms") {
    const match = CATEGORIES.find((c) => c.rooms.includes(id));
    return match ? <CategoryPage categoryId={match.id} /> : <NotFound />;
  }
  if (section === "category" && id) return <CategoryPage categoryId={id} />;
  if (section === "booking") return <BookingPage categoryId={id} />;
  if (path === "/privacy") return <PrivacyPage />;
  if (path === "/faq") return <FaqPage />;
  if (path === "/pay") return <PayPage />;

  return <NotFound />;
}

export default App;
