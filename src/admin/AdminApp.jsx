import { useCallback, useEffect, useMemo, useState } from "react";
import "./admin.css";
import { HOTEL, applyContent } from "../site/data";
import { rowsToContent } from "../site/content";
import { Icon } from "../site/ui";
import { supabase } from "./lib";
import Overview from "./Overview";
import Bookings from "./Bookings";
import Calendar from "./Calendar";
import NewBooking from "./NewBooking";
import Website from "./Website";
import Rooms from "./Rooms";
import Pricing from "./Pricing";
import Customers from "./Customers";
import Reports from "./Reports";
import RoomStatus from "./RoomStatus";
import BookingDrawer from "./BookingDrawer";

/* =====================================================
   /admin — staff dashboard
===================================================== */

const NAV = [
  { path: "/admin", label: "Overview", icon: "sun" },
  { path: "/admin/bookings", label: "Bookings", icon: "layers" },
  { path: "/admin/room-status", label: "Room status", icon: "door" },
  { path: "/admin/calendar", label: "Calendar", icon: "calendar" },
  { path: "/admin/new", label: "Add booking", icon: "plus" },
  { path: "/admin/customers", label: "Customers", icon: "users" },
  { path: "/admin/rooms", label: "Rooms", icon: "bath" },
  { path: "/admin/pricing", label: "Pricing", icon: "gift" },
  { path: "/admin/reports", label: "Reports", icon: "mountain" },
  { path: "/admin/website", label: "Website", icon: "eye" },
];

const currentPath = () => window.location.pathname.replace(/\/+$/, "") || "/admin";

const fetchBookings = () =>
  supabase.from("bookings").select("*").order("created_at", { ascending: false }).limit(5000);

/* ---------------- sign in ---------------- */

function Login({ notice }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(notice || "");
  const [err, setErr] = useState("");

  async function signIn(e) {
    e.preventDefault();
    setErr(""); setMsg(""); setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setErr(error.message === "Invalid login credentials" ? "Wrong email or password." : error.message);
  }

  async function forgot() {
    setErr(""); setMsg("");
    if (!email.trim()) return setErr("Type your email above first.");
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/admin`,
    });
    setBusy(false);
    if (error) setErr(error.message);
    else setMsg("If that email has an account, a reset link is on its way. Check your inbox.");
  }

  return (
    <div className="adm-login">
      <form className="adm-login-card" onSubmit={signIn}>
        <p className="adm-brand">{HOTEL.name}</p>
        <h1>Staff sign in</h1>
        <label>Email
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>Password
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {err && <p className="adm-error" role="alert">{err}</p>}
        {msg && <p className="adm-ok" role="status">{msg}</p>}
        <button type="submit" className="adm-btn adm-btn-primary adm-btn-block" disabled={busy}>{busy ? "Please wait…" : "Sign in"}</button>
        <button type="button" className="adm-link" onClick={forgot} disabled={busy}>Forgot password?</button>
        <a className="adm-link" href="/">← Back to website</a>
      </form>
    </div>
  );
}

function SetPassword({ onDone }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function save(e) {
    e.preventDefault();
    if (password.length < 8) return setErr("Use at least 8 characters.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setErr(error.message);
    else onDone();
  }
  return (
    <div className="adm-login">
      <form className="adm-login-card" onSubmit={save}>
        <p className="adm-brand">{HOTEL.name}</p>
        <h1>Choose a new password</h1>
        <label>New password
          <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {err && <p className="adm-error" role="alert">{err}</p>}
        <button type="submit" className="adm-btn adm-btn-primary adm-btn-block" disabled={busy}>Save password</button>
      </form>
    </div>
  );
}

/* ---------------- dashboard ---------------- */

export default function AdminApp() {
  const [session, setSession] = useState(undefined); // undefined = still checking
  const [recovering, setRecovering] = useState(false);
  const [isStaff, setIsStaff] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [path, setPath] = useState(currentPath);
  const [openId, setOpenId] = useState(null);
  const [live, setLive] = useState(false);

  /* auth state */
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  /* staff check */
  const userId = session?.user?.id;
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    supabase.rpc("is_staff").then(({ data, error }) => alive && setIsStaff(!error && data === true));
    return () => { alive = false; };
  }, [userId]);

  /* load bookings + live updates */
  useEffect(() => {
    if (!isStaff) return;
    let alive = true;
    const load = () =>
      Promise.all([fetchBookings(), supabase.from("site_content").select("key,value")]).then(([{ data, error }, content]) => {
        if (!alive) return;
        if (content.data) applyContent(rowsToContent(content.data)); // latest rooms, prices, offers
        if (error) setLoadError(error.message);
        else { setBookings(data); setLoadError(""); }
        setLoaded(true);
      });
    load();
    const channel = supabase
      .channel("bookings-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "bookings" }, (payload) => {
        if (!alive) return;
        const row = payload.new;
        if (!row?.id) return;
        setBookings((list) => {
          const i = list.findIndex((b) => b.id === row.id);
          if (i === -1) return [row, ...list];
          const next = list.slice();
          next[i] = row;
          return next;
        });
      })
      .subscribe((status) => alive && setLive(status === "SUBSCRIBED"));
    const onFocus = () => load(); // catch up after the tab was in the background
    window.addEventListener("focus", onFocus);
    return () => {
      alive = false;
      window.removeEventListener("focus", onFocus);
      supabase.removeChannel(channel);
    };
  }, [isStaff]);

  /* in-dashboard navigation without full page reloads */
  const go = useCallback((to) => {
    window.history.pushState({}, "", to);
    setPath(currentPath());
    setOpenId(null);
    window.scrollTo(0, 0);
  }, []);
  useEffect(() => {
    const onPop = () => setPath(currentPath());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  /* browser tab title shows waiting requests */
  const newCount = useMemo(() => bookings.filter((b) => b.status === "new").length, [bookings]);
  useEffect(() => {
    document.title = `${newCount ? `(${newCount}) ` : ""}Admin · ${HOTEL.name}`;
  }, [newCount]);

  const saveBooking = useCallback(async (id, patch) => {
    const { data, error } = await supabase.from("bookings").update(patch).eq("id", id).select().single();
    if (error) return { error: error.message };
    setBookings((list) => list.map((b) => (b.id === id ? data : b)));
    return { data };
  }, []);

  const createBooking = useCallback(async (row) => {
    const { data, error } = await supabase.from("bookings").insert(row).select().single();
    if (error) return { error: error.message };
    setBookings((list) => (list.some((b) => b.id === data.id) ? list : [data, ...list]));
    go("/admin/bookings");
    setOpenId(data.id);
    return { data };
  }, [go]);

  const closeDrawer = useCallback(() => setOpenId(null), []);

  /* ---------------- screens ---------------- */

  if (session === undefined) return <div className="adm-loading">Loading…</div>;
  if (recovering && session) return <SetPassword onDone={() => setRecovering(false)} />;
  if (!session) return <Login />;
  if (isStaff === null) return <div className="adm-loading">Checking access…</div>;
  if (!isStaff) {
    return (
      <div className="adm-login">
        <div className="adm-login-card">
          <p className="adm-brand">{HOTEL.name}</p>
          <h1>No access</h1>
          <p className="adm-muted">
            {session.user.email} isn't on the staff list. Ask the owner to add you, then sign in again.
          </p>
          <button type="button" className="adm-btn adm-btn-primary adm-btn-block" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      </div>
    );
  }

  const open = bookings.find((b) => b.id === openId);
  const filter = new URLSearchParams(window.location.search).get("f") || undefined;
  let page;
  if (path === "/admin/bookings") page = <Bookings bookings={bookings} onOpen={setOpenId} go={go} initialFilter={filter} onQuick={saveBooking} />;
  else if (path === "/admin/room-status") page = <RoomStatus bookings={bookings} onOpen={setOpenId} go={go} />;
  else if (path === "/admin/customers") page = <Customers bookings={bookings} onOpen={setOpenId} />;
  else if (path === "/admin/rooms") page = <Rooms bookings={bookings} />;
  else if (path === "/admin/pricing") page = <Pricing />;
  else if (path === "/admin/reports") page = <Reports bookings={bookings} />;
  else if (path === "/admin/calendar") page = <Calendar bookings={bookings} onOpen={setOpenId} />;
  else if (path === "/admin/new") page = <NewBooking bookings={bookings} onCreate={createBooking} go={go} />;
  else if (path === "/admin/website") page = <Website />;
  else page = <Overview bookings={bookings} onOpen={setOpenId} go={go} />;

  return (
    <div className="adm">
      <aside className="adm-side">
        <a className="adm-brand" href="/admin" onClick={(e) => { e.preventDefault(); go("/admin"); }}>
          <span>Hunza</span> Orchard Heights
        </a>
        <nav aria-label="Admin">
          {NAV.map((n) => (
            <a
              key={n.path}
              href={n.path}
              className={path === n.path ? "is-active" : ""}
              aria-current={path === n.path ? "page" : undefined}
              onClick={(e) => { e.preventDefault(); go(n.path); }}
            >
              <Icon name={n.icon} size={18} /> {n.label}
              {n.path === "/admin/bookings" && newCount > 0 && <span className="adm-count">{newCount}</span>}
            </a>
          ))}
        </nav>
        <div className="adm-side-foot">
          <span className={`adm-live ${live ? "is-on" : ""}`}>{live ? "Live updates on" : "Connecting…"}</span>
          <small>{session.user.email}</small>
          <a href="/" target="_blank" rel="noopener noreferrer">View website ↗</a>
          <button type="button" className="adm-link" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      </aside>

      <main className="adm-main">
        {loadError && <p className="adm-error" role="alert">Couldn't load bookings: {loadError}</p>}
        {!loaded ? <div className="adm-loading">Loading bookings…</div> : page}
      </main>

      {open && <BookingDrawer key={open.id} booking={open} all={bookings} onClose={closeDrawer} onSave={saveBooking} />}
    </div>
  );
}
