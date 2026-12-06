/* server/src/drivers.js
   Delivery drivers. The shop admin adds a driver with their Google email; only
   those emails can open the driver panel. The admin sends an order to a driver,
   and the driver's phone gets an alert (Web Push, see push.js).

   Shop admin (logged in as admin, see shop.js):
     GET  /api/admin/drivers        -> {ok, drivers:[{id,name,phone,vehicle,email,alerts}], places}
     POST /api/admin/driver         {name, phone, vehicle, email} -> {ok, driver}
     POST /api/admin/driver/delete  {id}   (not while the driver has orders to deliver)
     POST /api/admin/order/send     {no, driver} -> {ok, order, alerts:{phones, sent}}
     POST /api/admin/place/delete   {k}    a saved house location

   Driver (Google email added by the admin):
     GET  /api/driver/me            -> {ok, driver|null, google, key}
     POST /api/driver/login         {credential} (Google) -> {ok, driver} + driver cookie
     POST /api/driver/logout        {endpoint?}
     GET  /api/driver/orders        -> {ok, orders, places}  (this driver's orders only)
     POST /api/driver/seen          {no}
     POST /api/driver/trip          {no}           On the way
     POST /api/driver/done          {no, cash}     Delivered (cash on delivery: cash must be true)
     POST /api/driver/place         {no, lat, lng, acc, notes, alt}  save the house location
     POST /api/driver/push          {sub}          turn on alerts on this phone
     POST /api/driver/push/off      {endpoint} */

import { checkGoogleToken } from "./google.js";
import { now, key, fmt, json, fail, sha256, randomToken, googleId, readHexCookie } from "./util.js";
import { clean, int, orderOut, pubOrder, currentAdmin } from "./shop.js";
import { readSub, vapidKey, sendPush } from "./push.js";

const DRV_COOKIE = "kd_drv", DRV_LIFE = 60 * 86400;   // stay logged in for 60 days
const MAX_DRIVERS = 50, MAX_SUBS = 5;                  // phones with alerts, per driver
const DAY = 86400000;
const EMAIL = /^[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,24}$/;
const NO = /^KD\d{6}$/;

const drvCookie = (v, age) => `${DRV_COOKIE}=${v}; Path=/api/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`;
const drvOut = d => ({ id: d.id, name: d.name, phone: d.phone, vehicle: d.vehicle });
const again = () => fail("Please log in again.", 401, { driver: true });
const reload = () => fail("This order was changed on another phone. Showing the latest.", 409, { reload: true });

// the same house key as the shop pages (js/driver-panel.js pKey)
const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const pKey = o => String(o.phone || "").replace(/\D/g, "") + "|" + norm(o.addr) + "|" + norm(o.area);
const placeOut = r => { try { return JSON.parse(r.data); } catch (e) { return null; } };

// ---------- who is logged in ----------
// the driver, or null. A removed driver is logged out at once (no row in drivers).
async function currentDriver(req, env) {
  const token = readHexCookie(req, DRV_COOKIE);
  if (!token) return null;
  const d = await env.DB.prepare(
    "SELECT d.* FROM driver_sessions s JOIN drivers d ON d.id = s.driver WHERE s.token = ? AND s.exp > ?"
  ).bind(await sha256(token), now()).first();
  return d || null;
}

async function login(env, body) {
  if (!googleId(env)) return fail("Google login is not ready yet.");
  const g = await checkGoogleToken(env, String(body.credential || ""));
  if (!g) return fail("We couldn't log you in with Google. Please try again.");
  const d = g.emailOk && await env.DB.prepare("SELECT * FROM drivers WHERE email = ?").bind(g.email).first();
  if (!d) return fail("This Google account is not a driver. Ask the shop to add your email.", 403);
  const db = env.DB, t = now(), token = randomToken();
  await db.batch([
    db.prepare("DELETE FROM driver_sessions WHERE exp < ?").bind(t),
    db.prepare("INSERT INTO driver_sessions (token, driver, exp, created) VALUES (?, ?, ?, ?)").bind(await sha256(token), d.id, t + DRV_LIFE, t)
  ]);
  return json({ ok: true, driver: drvOut(d), key: await vapidKey(db) }, 200, { "set-cookie": drvCookie(token, DRV_LIFE) });
}

async function logout(req, env, body) {
  const db = env.DB, token = readHexCookie(req, DRV_COOKIE), d = await currentDriver(req, env);
  const steps = [];
  if (token) steps.push(db.prepare("DELETE FROM driver_sessions WHERE token = ?").bind(await sha256(token)));
  // this phone stops getting alerts
  if (d && body.endpoint) steps.push(db.prepare("DELETE FROM push_subs WHERE endpoint = ? AND driver = ?").bind(String(body.endpoint), d.id));
  if (steps.length) await db.batch(steps);
  return json({ ok: true }, 200, { "set-cookie": drvCookie("", 0) });
}

// ---------- change one order safely ----------
// fn(o, row) changes o and returns nothing, false (no change needed) or a fail answer.
// Saved only if nobody changed the order meanwhile (tries 3 times).
async function changeOrder(db, no, fn) {
  if (!NO.test(String(no || ""))) return fail("This order was not found.", 404);
  for (let i = 0; i < 3; i++) {
    const row = await db.prepare("SELECT no, status, data FROM orders WHERE no = ?").bind(no).first();
    const o = row && orderOut(row);
    if (!o) return fail("This order was not found.", 404);
    const r = fn(o, row);
    if (r instanceof Response) return r;
    if (r === false) return o;
    const s = await db.prepare("UPDATE orders SET status = ?, data = ? WHERE no = ? AND status = ? AND data = ?")
      .bind(o.status, JSON.stringify(o), no, row.status, row.data).run();
    if (s.meta.changes) return o;
  }
  return reload();
}

// ---------- alerts ----------
// "2026-12-06" -> "Sun 6 Dec" (same as the shop pages)
const dayText = v => /^\d{4}-\d{2}-\d{2}$/.test(v || "")
  ? new Date(v + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }) : String(v || "");
async function alertDriver(env, url, driverId, payload) {
  const db = env.DB;
  const subs = (await db.prepare("SELECT endpoint, p256dh, auth FROM push_subs WHERE driver = ?").bind(driverId).all()).results;
  const res = await Promise.all(subs.map(s => sendPush(db, s, payload, url.origin)));
  const gone = subs.filter((s, i) => res[i] === 404 || res[i] === 410);
  if (gone.length) await db.batch(gone.map(s => db.prepare("DELETE FROM push_subs WHERE endpoint = ?").bind(s.endpoint)));
  return { phones: subs.length - gone.length, sent: res.filter(x => x >= 200 && x < 300).length };
}

// ---------- shop admin ----------
async function adminDrivers(db) {
  const [ds, subs, pl] = await Promise.all([
    db.prepare("SELECT * FROM drivers ORDER BY name").all(),
    db.prepare("SELECT driver, COUNT(*) AS n FROM push_subs GROUP BY driver").all(),
    db.prepare("SELECT k, data FROM places ORDER BY ts DESC LIMIT 500").all()
  ]);
  const n = new Map(subs.results.map(r => [r.driver, r.n]));
  const places = {};
  for (const r of pl.results) { const v = placeOut(r); if (v) places[r.k] = v; }
  return json({ ok: true, drivers: ds.results.map(d => ({ ...drvOut(d), email: d.email, alerts: n.get(d.id) || 0 })), places });
}

async function addDriver(env, b) {
  const db = env.DB;
  const name = clean(b.name, 60), ph = key(b.phone), veh = clean(String(b.vehicle || "").toUpperCase(), 20);
  const email = String(b.email || "").trim().toLowerCase();
  if (!name || name.length < 2) return fail("Enter the driver's name.", 400, { field: "name" });
  if (!ph) return fail("Enter a phone number like 077 123 4567.", 400, { field: "phone" });
  if (!veh || veh.length < 2) return fail("Enter the vehicle number.", 400, { field: "vehicle" });
  if (!EMAIL.test(email)) return fail("Enter the driver's Google email.", 400, { field: "email" });
  const c = await db.prepare("SELECT COUNT(*) AS n FROM drivers").first();
  if (c.n >= MAX_DRIVERS) return fail(`You can have up to ${MAX_DRIVERS} drivers.`);
  const d = await db.prepare("INSERT OR IGNORE INTO drivers (name, phone, vehicle, email, created) VALUES (?, ?, ?, ?, ?) RETURNING *")
    .bind(name, fmt(ph), veh, email, Date.now()).first();
  if (!d) return fail("This email is already a driver.", 409, { field: "email" });
  return json({ ok: true, driver: { ...drvOut(d), email: d.email, alerts: 0 } });
}

async function deleteDriver(env, b) {
  const db = env.DB, id = int(b.id, 1, 1e9);
  if (id === null) return fail("Not found.", 404);
  const busy = await db.prepare("SELECT COUNT(*) AS n FROM orders WHERE json_extract(data, '$.drv') = ? AND status < 3").bind(id).first();
  if (busy.n) return fail(`This driver still has ${busy.n} order${busy.n > 1 ? "s" : ""} to deliver. Send ${busy.n > 1 ? "them" : "it"} to another driver first.`, 409);
  await db.batch([
    db.prepare("DELETE FROM drivers WHERE id = ?").bind(id),
    db.prepare("DELETE FROM driver_sessions WHERE driver = ?").bind(id),
    db.prepare("DELETE FROM push_subs WHERE driver = ?").bind(id)
  ]);
  return json({ ok: true });
}

async function sendOrder(env, url, b) {
  const db = env.DB, id = int(b.driver, 1, 1e9);
  const d = id !== null && await db.prepare("SELECT * FROM drivers WHERE id = ?").bind(id).first();
  if (!d) return fail("This driver is not in the list any more.", 404, { reload: true });
  const o = await changeOrder(db, String(b.no || ""), o => {
    if (o.status >= 3) return fail("This order is already " + (o.status === 3 ? "delivered." : "cancelled."), 409, { reload: true });
    Object.assign(o, { drv: d.id, drvName: d.name, drvPhone: d.phone, drvVeh: d.vehicle, sent: Date.now(), seen: false });
  });
  if (o instanceof Response) return o;
  const alerts = await alertDriver(env, url, d.id, {
    title: "New order " + o.no,
    body: [o.area, [dayText(o.day), o.slot].filter(Boolean).join(", ")].filter(Boolean).join(" · "),
    no: o.no
  });
  return json({ ok: true, order: o, alerts });
}

// ---------- driver ----------
async function driverOrders(db, d) {
  const rows = (await db.prepare(
    "SELECT no, status, data FROM orders WHERE json_extract(data, '$.drv') = ? AND (status < 3 OR created > ?) ORDER BY created DESC LIMIT 100"
  ).bind(d.id, Date.now() - 14 * DAY).all()).results;
  const orders = rows.map(orderOut).filter(Boolean).map(pubOrder);   // no costs for drivers
  // saved house locations for these orders (D1 takes up to 100 values per query)
  const keys = [...new Set(orders.map(pKey))], places = {};
  for (let i = 0; i < keys.length; i += 90) {
    const part = keys.slice(i, i + 90);
    const r = await db.prepare(`SELECT k, data FROM places WHERE k IN (${part.map(() => "?").join(",")})`).bind(...part).all();
    for (const x of r.results) { const v = placeOut(x); if (v) places[x.k] = v; }
  }
  return json({ ok: true, orders, places });
}

// the order, only if it was sent to this driver
const mine = (d, fn) => (o, row) => o.drv !== d.id ? fail("This order was sent to another driver.", 403, { reload: true }) : fn(o, row);

function seen(db, d, b) {
  return changeOrder(db, String(b.no || ""), mine(d, o => { if (o.seen) return false; o.seen = Date.now(); }));
}
function trip(db, d, b) {
  return changeOrder(db, String(b.no || ""), mine(d, o => {
    if (o.status === 2) return false;
    if (o.status > 2) return fail("This order is already " + (o.status === 3 ? "delivered." : "cancelled."), 409, { reload: true });
    const ms = Date.now();
    for (let s = o.status + 1; s <= 2; s++) o.hist.push([s, ms]);
    o.status = 2;
    if (!o.seen) o.seen = ms;
  }));
}
function done(db, d, b) {
  return changeOrder(db, String(b.no || ""), mine(d, o => {
    if (o.status === 3) return false;
    if (o.status === 4) return fail("This order was cancelled by the shop.", 409, { reload: true });
    if (o.status !== 2) return fail("Tap Start trip first.", 409, { reload: true });
    if (o.pay === "Cash on delivery" && b.cash !== true) return fail("Tick that you got the cash first.", 400, { field: "cash" });
    o.cash = o.pay === "Cash on delivery";
    o.hist.push([3, Date.now()]);
    o.status = 3;
  }));
}

async function savePlace(db, d, b) {
  const no = String(b.no || "");
  if (!NO.test(no)) return fail("This order was not found.", 404);
  const row = await db.prepare("SELECT no, status, data FROM orders WHERE no = ?").bind(no).first();
  const o = row && orderOut(row);
  if (!o || o.drv !== d.id) return fail("This order was sent to another driver.", 403, { reload: true });
  const lat = Number(b.lat), lng = Number(b.lng), acc = Number(b.acc) || 0;
  if (!(lat >= 5.8 && lat <= 10 && lng >= 79.4 && lng <= 82)) return fail("This location is not in Sri Lanka. Please try again.");
  const notes = clean(b.notes || "", 200), alt = clean(b.alt || "", 30);
  if (notes === null) return fail("Please use a shorter note (200 letters).", 400, { field: "notes" });
  if (alt === null) return fail("Please use a shorter phone number.", 400, { field: "alt" });
  const ts = Date.now();
  const place = { lat: +lat.toFixed(6), lng: +lng.toFixed(6), acc: Math.min(9999, Math.round(Math.max(0, acc))), notes, alt, ts, no, by: d.name };
  const k = pKey(o);
  await db.prepare("INSERT INTO places (k, data, ts) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET data = excluded.data, ts = excluded.ts")
    .bind(k, JSON.stringify(place), ts).run();
  return json({ ok: true, k, place });
}

async function pushOn(env, url, d, b) {
  const db = env.DB, s = readSub(b.sub);
  if (!s) return fail("Alerts are not working on this phone. Try Chrome.");
  const t = Date.now();
  await db.prepare(
    "INSERT INTO push_subs (endpoint, driver, p256dh, auth, created) VALUES (?, ?, ?, ?, ?) " +
    "ON CONFLICT(endpoint) DO UPDATE SET driver = excluded.driver, p256dh = excluded.p256dh, auth = excluded.auth, created = excluded.created"
  ).bind(s.endpoint, d.id, s.p256dh, s.auth, t).run();
  // keep this driver's newest phones only
  await db.prepare(
    "DELETE FROM push_subs WHERE driver = ? AND endpoint NOT IN (SELECT endpoint FROM push_subs WHERE driver = ? ORDER BY created DESC LIMIT ?)"
  ).bind(d.id, d.id, MAX_SUBS).run();
  // the panel tells us again on each visit (quiet): no test alert then
  if (b.quiet) return json({ ok: true, sent: false });
  const st = await sendPush(db, s, { title: "Alerts are on", body: "New orders will show here.", no: "" }, url.origin);
  if (st === 404 || st === 410) {
    await db.prepare("DELETE FROM push_subs WHERE endpoint = ?").bind(s.endpoint).run();
    return fail("Alerts are not working on this phone. Please try again.");
  }
  return json({ ok: true, sent: st >= 200 && st < 300 });
}

async function pushOff(db, d, b) {
  await db.prepare("DELETE FROM push_subs WHERE endpoint = ? AND driver = ?").bind(String(b.endpoint || ""), d.id).run();
  return json({ ok: true });
}

// ---------- routes ----------
export async function driverGet(req, env, url) {
  const p = url.pathname, db = env.DB;
  if (p === "/api/admin/drivers") {
    if (!await currentAdmin(req, env)) return fail("Please log in as the shop admin.", 401, { admin: true });
    return adminDrivers(db);
  }
  if (p === "/api/driver/me") {
    const d = await currentDriver(req, env);
    return json({ ok: true, driver: d ? drvOut(d) : null, google: googleId(env), key: d ? await vapidKey(db) : "" });
  }
  if (p === "/api/driver/orders") {
    const d = await currentDriver(req, env);
    return d ? driverOrders(db, d) : again();
  }
  return null;
}

// POST requests (the body is already read)
export async function driverPost(req, env, url, body) {
  const p = url.pathname, db = env.DB;
  if (p.startsWith("/api/admin/")) {
    if (!await currentAdmin(req, env)) return fail("Please log in as the shop admin.", 401, { admin: true });
    if (p === "/api/admin/driver") return addDriver(env, body);
    if (p === "/api/admin/driver/delete") return deleteDriver(env, body);
    if (p === "/api/admin/order/send") return sendOrder(env, url, body);
    if (p === "/api/admin/place/delete") {
      await db.prepare("DELETE FROM places WHERE k = ?").bind(String(body.k || "")).run();
      return json({ ok: true });
    }
    return null;
  }
  if (!p.startsWith("/api/driver/")) return null;
  if (p === "/api/driver/login") return login(env, body);
  if (p === "/api/driver/logout") return logout(req, env, body);
  const d = await currentDriver(req, env);
  if (!d) return again();
  const out = r => r instanceof Response ? r : json({ ok: true, order: pubOrder(r) });
  if (p === "/api/driver/seen") return out(await seen(db, d, body));
  if (p === "/api/driver/trip") return out(await trip(db, d, body));
  if (p === "/api/driver/done") return out(await done(db, d, body));
  if (p === "/api/driver/place") return savePlace(db, d, body);
  if (p === "/api/driver/push") return pushOn(env, url, d, body);
  if (p === "/api/driver/push/off") return pushOff(db, d, body);
  return null;
}
