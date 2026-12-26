/* server/src/sellers.js
   Outside sellers (home bakers and others). The shop admin adds a seller with
   their Google email; only those emails can open the seller panel (#seller).
   A seller adds their own items. Items show at once (no approval), but the admin
   can change, hide or delete any of them. The customer price is the seller's
   price + the shop's commission (% or a fixed amount, set per seller).

   Shop admin (logged in as admin, see shop.js):
     GET  /api/admin/sellers               -> {ok, sellers, items, min}
     POST /api/admin/seller                {id?, name, phone, email, ctype, cval} add or change
     POST /api/admin/seller/delete         {id}  the seller, their items and photos
     POST /api/admin/seller/hide           {id, hidden}
     POST /api/admin/seller/min            {min} seller orders over this: the shop delivers
     POST /api/admin/seller/item           {id, ...item}  change any item, or {seller, ...item} to add one for a seller
     POST /api/admin/seller/item/hide      {id, hidden}
     POST /api/admin/seller/item/delete    {id}

   Seller (Google email added by the admin):
     GET  /api/seller/me                   -> {ok, seller|null, google}
     GET  /api/seller/items                -> {ok, items}
     POST /api/seller/login                {credential} (Google) -> {ok, seller} + seller cookie
     POST /api/seller/logout
     POST /api/seller/item                 {id?, name, size, about, price, mode, stock, lead, pic}
     POST /api/seller/item/delete          {id}
     POST /api/seller/page                 {about, area, logo, cover}
     GET  /api/seller/orders               -> {ok, orders} (seller price; customer details only when the seller delivers)
     POST /api/seller/order/status         {no, status}  1 ready; when the seller delivers also 2 on the way, 3 delivered

   Customer (logged in, see index.js):
     GET  /api/sellers                     -> {ok, sellers (each with its items, customer prices), min}
     POST /api/sorder                      {seller, items:[[id, qty, message]], name, addr, note, area, lat?, lng?, day, pay, total}
     GET  /api/sorders/mine                -> {ok, orders}
     POST /api/sorder/cancel               {no}  only before the shop starts on it

   Shop admin: GET /api/admin/sorders, POST /api/admin/sorder/status {no, status}
   Money report: GET /api/admin/seller/report?month=YYYY-MM  (delivered orders, per seller)
   One seller order is only that seller's items. Over the "min" amount the seller
   brings it to the shop and the shop delivers; below it the seller delivers. */

import { checkGoogleToken } from "./google.js";
import { now, key, fmt, json, fail, sha256, randomToken, googleId, readHexCookie } from "./util.js";
import { clean, cleanC, int, currentAdmin, isPic, putPic, picUrl, getKv, getAreas, inLanka, kmBetween, slDay } from "./shop.js";
import { SITE } from "./seed.js";

const SEL_COOKIE = "kd_sel", SEL_LIFE = 60 * 86400;   // stay logged in for 60 days
const MAX_SELLERS = 50, MAX_ITEMS = 100;              // items per seller
const MIN_KEY = "sellerMin", MIN_DEF = 5000;
const EMAIL = /^[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,24}$/;

const selCookie = (v, age) => `${SEL_COOKIE}=${v}; Path=/api/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`;
const again = () => fail("Please log in again.", 401, { seller: true });
const notAdmin = () => fail("Please log in as the shop admin.", 401, { admin: true });
const gone = () => fail("This item was not found. It may have been deleted.", 404);

// the customer price: the seller's price + the shop's commission
export const sitePrice = (price, s) =>
  price + (s.ctype === "fix" ? s.cval : Math.round(price * s.cval / 100));

// what the seller sees about themself (no commission)
const selOut = s => ({ id: s.id, name: s.name, phone: s.phone, about: s.about, area: s.area, logo: s.logo, cover: s.cover, hidden: !!s.hidden });
// what the admin sees
const selAdm = (s, n) => ({ ...selOut(s), email: s.email, ctype: s.ctype, cval: s.cval, items: n || 0 });
const itemOut = r => ({
  id: r.id, seller: r.seller, name: r.name, size: r.size, about: r.about, price: r.price,
  mode: r.mode, stock: !!r.stock, lead: r.lead, pic: r.pic, hidden: !!r.hidden, changed: r.changed
});

async function getMin(db) {
  const r = await db.prepare("SELECT v FROM kv WHERE k = ?").bind(MIN_KEY).first();
  const n = r ? Number(JSON.parse(r.v)) : MIN_DEF;
  return Number.isInteger(n) && n >= 0 ? n : MIN_DEF;
}

// ---------- photos ----------
// v: "" (no photo), a new photo (data URL), or the same photo's /api/pic url. null = not a photo.
async function photo(db, k, v, steps) {
  if (v === "" || v === undefined || v === null) { steps.push(db.prepare("DELETE FROM pics WHERE k = ?").bind(k)); return ""; }
  if (isPic(v)) { const ver = Date.now(); steps.push(putPic(db, k, v, ver)); return picUrl(k, ver); }
  const m = typeof v === "string" && v.match(/^\/api\/pic\/([a-z0-9-]+)\?v=(\d{1,15})$/);
  if (m && m[1] === k) {
    const row = await db.prepare("SELECT v FROM pics WHERE k = ?").bind(k).first();
    return row ? picUrl(k, row.v) : "";
  }
  return null;
}

// ---------- who is logged in ----------
// the seller, or null. A deleted seller is logged out at once (no row in sellers).
async function currentSeller(req, env) {
  const token = readHexCookie(req, SEL_COOKIE);
  if (!token) return null;
  const s = await env.DB.prepare(
    "SELECT s.* FROM seller_sessions x JOIN sellers s ON s.id = x.seller WHERE x.token = ? AND x.exp > ?"
  ).bind(await sha256(token), now()).first();
  return s || null;
}

async function login(env, body) {
  if (!googleId(env)) return fail("Google login is not ready yet.");
  const g = await checkGoogleToken(env, String(body.credential || ""));
  if (!g) return fail("We couldn't log you in with Google. Please try again.");
  const s = g.emailOk && await env.DB.prepare("SELECT * FROM sellers WHERE email = ?").bind(g.email).first();
  if (!s) return fail("This Google account is not a seller. Ask the shop to add your email.", 403);
  const db = env.DB, t = now(), token = randomToken();
  await db.batch([
    db.prepare("DELETE FROM seller_sessions WHERE exp < ?").bind(t),
    db.prepare("INSERT INTO seller_sessions (token, seller, exp, created) VALUES (?, ?, ?, ?)").bind(await sha256(token), s.id, t + SEL_LIFE, t)
  ]);
  return json({ ok: true, seller: selOut(s) }, 200, { "set-cookie": selCookie(token, SEL_LIFE) });
}

async function logout(req, env) {
  const token = readHexCookie(req, SEL_COOKIE);
  if (token) await env.DB.prepare("DELETE FROM seller_sessions WHERE token = ?").bind(await sha256(token)).run();
  return json({ ok: true }, 200, { "set-cookie": selCookie("", 0) });
}

// ---------- items ----------
// check an item from the seller panel or the admin page -> the clean item, or a fail answer
function readItem(b) {
  const name = clean(b.name, 60), size = clean(b.size || "", 24), about = clean(b.about || "", 300);
  const price = int(b.price, 1, 500000), lead = int(b.lead ?? 1, 0, 14);
  const mode = b.mode === "pre" ? "pre" : b.mode === "ready" ? "ready" : null;
  if (!name || name.length < 2) return fail("Enter the item name.", 400, { field: "name" });
  if (size === null) return fail("The size is too long.", 400, { field: "size" });
  if (about === null) return fail("The details are too long (300 letters at most).", 400, { field: "about" });
  if (!price) return fail("Enter your price in rupees, like 1500.", 400, { field: "price" });
  if (!mode) return fail("Choose Ready or Pre-order.", 400, { field: "mode" });
  if (lead === null) return fail("Days before must be 0 to 14.", 400, { field: "lead" });
  return { name, size, about, price, mode, lead: mode === "pre" ? lead : 0, stock: b.stock === false ? 0 : 1 };
}

// add (no id) or change an item. seller: the seller it belongs to; admin: true when the admin does it (b.seller says whose new item it is).
async function saveItem(db, sellerId, b, admin) {
  const it = readItem(b);
  if (it instanceof Response) return it;
  const t = Date.now(), steps = [];
  let id = b.id === undefined || b.id === null || b.id === "" ? null : int(b.id, 1, 1e15);
  if (b.id !== undefined && b.id !== null && b.id !== "" && !id) return gone();
  if (id) {
    const old = await db.prepare("SELECT * FROM seller_items WHERE id = ?").bind(id).first();
    if (!old || (!admin && old.seller !== sellerId)) return gone();
    const pic = await photo(db, "si-" + id, b.pic, steps);
    if (pic === null) return fail("This photo could not be used. Please choose another photo.", 400, { field: "pic" });
    steps.unshift(db.prepare(
      "UPDATE seller_items SET name = ?, size = ?, about = ?, price = ?, mode = ?, stock = ?, lead = ?, pic = ?, changed = ? WHERE id = ?"
    ).bind(it.name, it.size, it.about, it.price, it.mode, it.stock, it.lead, pic, t, id));
    await db.batch(steps);
  } else {
    if (admin) {
      sellerId = int(b.seller, 1, 1e15);
      const s = sellerId && await db.prepare("SELECT id FROM sellers WHERE id = ?").bind(sellerId).first();
      if (!s) return fail("This seller was not found.", 404);
    }
    const c = await db.prepare("SELECT COUNT(*) AS n FROM seller_items WHERE seller = ?").bind(sellerId).first();
    if (c.n >= MAX_ITEMS) return fail(`You can have up to ${MAX_ITEMS} items.`);
    if (b.pic && !isPic(b.pic)) return fail("This photo could not be used. Please choose another photo.", 400, { field: "pic" });
    const r = await db.prepare(
      "INSERT INTO seller_items (seller, name, size, about, price, mode, stock, lead, pic, hidden, created, changed) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', 0, ?, ?) RETURNING id"
    ).bind(sellerId, it.name, it.size, it.about, it.price, it.mode, it.stock, it.lead, t, t).first();
    id = r.id;
    if (b.pic) {
      const pic = await photo(db, "si-" + id, b.pic, steps);
      steps.push(db.prepare("UPDATE seller_items SET pic = ? WHERE id = ?").bind(pic, id));
      await db.batch(steps);
    }
  }
  const row = await db.prepare("SELECT * FROM seller_items WHERE id = ?").bind(id).first();
  return json({ ok: true, item: itemOut(row) });
}

async function deleteItem(db, sellerId, b, admin) {
  const id = int(b.id, 1, 1e15);
  const old = id && await db.prepare("SELECT seller, hidden FROM seller_items WHERE id = ?").bind(id).first();
  if (!old || (!admin && old.seller !== sellerId)) return gone();
  if (!admin && old.hidden) return fail("The shop has hidden this item. Please call the shop.", 403);
  await db.batch([
    db.prepare("DELETE FROM seller_items WHERE id = ?").bind(id),
    db.prepare("DELETE FROM pics WHERE k = ?").bind("si-" + id)
  ]);
  return json({ ok: true });
}

async function myItems(db, s) {
  const r = await db.prepare("SELECT * FROM seller_items WHERE seller = ? ORDER BY id DESC").bind(s.id).all();
  return json({ ok: true, items: r.results.map(itemOut) });
}

// the seller's own page: about, area, logo and cover photo
async function savePage(db, s, b) {
  const about = clean(b.about || "", 500), area = clean(b.area || "", 60), steps = [];
  if (about === null) return fail("The about text is too long (500 letters at most).", 400, { field: "about" });
  if (area === null) return fail("The area is too long.", 400, { field: "area" });
  const logo = await photo(db, "sl-" + s.id, b.logo, steps), cover = await photo(db, "sc-" + s.id, b.cover, steps);
  if (logo === null) return fail("This logo could not be used. Please choose another photo.", 400, { field: "logo" });
  if (cover === null) return fail("This cover photo could not be used. Please choose another photo.", 400, { field: "cover" });
  steps.unshift(db.prepare("UPDATE sellers SET about = ?, area = ?, logo = ?, cover = ? WHERE id = ?").bind(about, area, logo, cover, s.id));
  await db.batch(steps);
  return json({ ok: true, seller: selOut({ ...s, about, area, logo, cover }) });
}

// ---------- admin ----------
async function adminSellers(db) {
  const s = await db.prepare("SELECT * FROM sellers ORDER BY id").all();
  const it = await db.prepare("SELECT * FROM seller_items ORDER BY seller, id DESC").all();
  const n = {};
  for (const r of it.results) n[r.seller] = (n[r.seller] || 0) + 1;
  return json({ ok: true, sellers: s.results.map(x => selAdm(x, n[x.id])), items: it.results.map(itemOut), min: await getMin(db) });
}

async function saveSeller(db, b) {
  const name = clean(b.name, 60), ph = key(b.phone);
  const email = String(b.email || "").trim().toLowerCase();
  const ctype = b.ctype === "fix" ? "fix" : "pct";
  const cval = ctype === "fix" ? int(b.cval, 0, 100000) : int(b.cval, 0, 100);
  if (!name || name.length < 2) return fail("Enter the seller's name or shop name.", 400, { field: "name" });
  if (!ph) return fail("Enter a phone number like 077 123 4567.", 400, { field: "phone" });
  if (!EMAIL.test(email)) return fail("Enter the seller's Google email.", 400, { field: "email" });
  if (cval === null) return fail(ctype === "fix" ? "Enter the commission in rupees, like 100." : "Enter the commission as a % from 0 to 100.", 400, { field: "cval" });
  const id = b.id === undefined || b.id === null || b.id === "" ? null : int(b.id, 1, 1e15);
  let s;
  if (id) {
    const old = await db.prepare("SELECT email FROM sellers WHERE id = ?").bind(id).first();
    if (!old) return fail("This seller was not found.", 404);
    const taken = await db.prepare("SELECT id FROM sellers WHERE email = ? AND id <> ?").bind(email, id).first();
    if (taken) return fail("This email is already a seller.", 409, { field: "email" });
    const steps = [db.prepare("UPDATE sellers SET name = ?, phone = ?, email = ?, ctype = ?, cval = ? WHERE id = ?")
      .bind(name, fmt(ph), email, ctype, cval, id)];
    // a new email: the old Google account is logged out
    if (old.email !== email) steps.push(db.prepare("DELETE FROM seller_sessions WHERE seller = ?").bind(id));
    await db.batch(steps);
    s = await db.prepare("SELECT * FROM sellers WHERE id = ?").bind(id).first();
  } else {
    const c = await db.prepare("SELECT COUNT(*) AS n FROM sellers").first();
    if (c.n >= MAX_SELLERS) return fail(`You can have up to ${MAX_SELLERS} sellers.`);
    s = await db.prepare("INSERT OR IGNORE INTO sellers (name, phone, email, ctype, cval, hidden, about, area, logo, cover, created) VALUES (?, ?, ?, ?, ?, 0, '', '', '', '', ?) RETURNING *")
      .bind(name, fmt(ph), email, ctype, cval, Date.now()).first();
    if (!s) return fail("This email is already a seller.", 409, { field: "email" });
  }
  const n = await db.prepare("SELECT COUNT(*) AS n FROM seller_items WHERE seller = ?").bind(s.id).first();
  return json({ ok: true, seller: selAdm(s, n.n) });
}

async function deleteSeller(db, b) {
  const id = int(b.id, 1, 1e15);
  if (!id) return fail("This seller was not found.", 404);
  const it = await db.prepare("SELECT id FROM seller_items WHERE seller = ?").bind(id).all();
  const keys = ["sl-" + id, "sc-" + id, ...it.results.map(r => "si-" + r.id)];
  const steps = [
    db.prepare("DELETE FROM sellers WHERE id = ?").bind(id),
    db.prepare("DELETE FROM seller_sessions WHERE seller = ?").bind(id),
    db.prepare("DELETE FROM seller_items WHERE seller = ?").bind(id)
  ];
  for (let i = 0; i < keys.length; i += 50) {
    const g = keys.slice(i, i + 50);
    steps.push(db.prepare(`DELETE FROM pics WHERE k IN (${g.map(() => "?").join(",")})`).bind(...g));
  }
  await db.batch(steps);
  return json({ ok: true });
}

async function setHidden(db, table, b) {
  const id = int(b.id, 1, 1e15);
  const r = id && await db.prepare(`UPDATE ${table} SET hidden = ? WHERE id = ?`).bind(b.hidden ? 1 : 0, id).run();
  if (!r || !r.meta.changes) return table === "sellers" ? fail("This seller was not found.", 404) : gone();
  return json({ ok: true, hidden: !!b.hidden });
}

async function setMin(db, b) {
  const min = int(b.min, 0, 1000000);
  if (min === null) return fail("Enter the amount in rupees, like 5000.", 400, { field: "min" });
  await db.prepare("INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(MIN_KEY, JSON.stringify(min)).run();
  return json({ ok: true, min });
}

// ---------- customer: seller items and seller orders ----------
const SO_ITEMS = 20, SO_MAXQ = 20, SO_PER_DAY = 20, SO_DAYS = 14, SO_PAY = "Cash on delivery";
const soNo = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return "SL" + String(a[0] % 1000000).padStart(6, "0"); };
const soOut = r => { try { const o = JSON.parse(r.data); o.status = r.status; return o; } catch (e) { return null; } };
// items: [id, name, size, qty, price, message, mode, seller price]. The customer does not see the commission.
const soPub = ({ com, items, ...o }) => ({ ...o, items: (items || []).map(i => i.slice(0, 7)) });
const login1 = () => fail("Please log in again.", 401, { restart: true });

// visible sellers with at least one visible item (customer prices)
async function publicSellers(db) {
  const [s, it] = await Promise.all([
    db.prepare("SELECT * FROM sellers WHERE hidden = 0 ORDER BY id").all(),
    db.prepare("SELECT * FROM seller_items WHERE hidden = 0 ORDER BY seller, id").all()
  ]);
  const by = new Map(s.results.map(x => [x.id, { id: x.id, name: x.name, about: x.about, area: x.area, logo: x.logo, cover: x.cover, items: [] }]));
  const com = new Map(s.results.map(x => [x.id, x]));
  for (const r of it.results) {
    const o = by.get(r.seller);
    if (o) o.items.push({ id: r.id, seller: r.seller, name: r.name, size: r.size, about: r.about, price: sitePrice(r.price, com.get(r.seller)), mode: r.mode, stock: !!r.stock, lead: r.lead, pic: r.pic });
  }
  return json({ ok: true, sellers: [...by.values()].filter(x => x.items.length), min: await getMin(db) });
}

async function placeSorder(db, me, b) {
  const name = clean(b.name, 60), addr = cleanC(b.addr, 300), note = cleanC(b.note || "", 300);
  if (!name || name.length < 2) return fail("Enter your name.", 400, { field: "name" });
  if (!addr || addr.length < 5) return fail("Enter your full address.", 400, { field: "addr" });
  if (note === null) return fail("Please use a shorter note (300 letters).", 400, { field: "note" });
  if (b.pay !== SO_PAY) return fail("Only cash on delivery is ready now.", 400, { field: "pay" });
  const sid = int(b.seller, 1, 1e15);
  const s = sid && await db.prepare("SELECT * FROM sellers WHERE id = ? AND hidden = 0").bind(sid).first();
  if (!s) return fail("This seller is not selling now. Please check your pack.", 409, { reload: true });
  if (!Array.isArray(b.items) || !b.items.length) return fail("Your pack is empty.");
  if (b.items.length > SO_ITEMS) return fail("Too many different items in one order.");
  const rows = (await db.prepare("SELECT * FROM seller_items WHERE seller = ?").bind(s.id).all()).results;
  const byId = new Map(rows.map(r => [r.id, r])), seen = new Set(), items = [];
  let sub = 0, com = 0, lead = 0;
  for (const it of b.items) {
    const a = Array.isArray(it) ? it : [];
    const id = int(a[0], 1, 1e15), q = int(a[1], 1, SO_MAXQ);
    const msg = cleanC(a[2] || "", 80);
    if (id === null || q === null || seen.has(id)) return fail("Please check the quantities in your pack.");
    if (msg === null) return fail("Please use a shorter cake message (80 letters).", 400, { field: "msg" });
    seen.add(id);
    const r = byId.get(id);
    if (!r || r.hidden) return fail("An item in your pack is no longer sold. Please check your pack.", 409, { reload: true });
    if (!r.stock) return fail(`Sorry, ${r.name} is not available now. Please remove it from your pack.`, 409, { reload: true });
    const price = sitePrice(r.price, s);
    items.push([r.id, r.name, r.size, q, price, r.mode === "pre" ? msg.replace(/\s+/g, " ") : "", r.mode, r.price]);
    sub += q * price; com += q * (price - r.price);
    if (r.mode === "pre") lead = Math.max(lead, r.lead);
  }
  const areas = await getAreas(db), area = areas.find(a => a.on && a.name === b.area);
  if (!area) return fail("Please choose your area again.", 400, { field: "area", reload: true });
  const min = await getMin(db), deliver = sub >= min ? "shop" : "seller";
  // the first day: the item's "days before"; when the shop delivers, the area's delivery days (at least one)
  const first = Math.max(lead, deliver === "shop" ? int(area.days, 1, 3) || 1 : 0), day = String(b.day || ""), t = Date.now(), days = new Set();
  for (const ms of [t, t - 600000]) for (let i = first; i <= SO_DAYS; i++) days.add(slDay(ms, i));
  if (!days.has(day)) return fail("Please choose the day again.", 400, { field: "day" });
  const sent = b.lat != null && b.lng != null && b.lat !== "" && b.lng !== "";
  const pin = sent ? inLanka(b.lat, b.lng) : null;
  if (sent && (!pin || kmBetween(pin, area) > area.km)) return fail("This location is far from your area. Tap Remove location.", 400, { field: "pin" });
  const site = await getKv(db, "site", SITE), free = int(site && site.freeOver, 0, 1e6) || 0;
  const fee = free > 0 && sub >= free ? 0 : area.fee, total = sub + fee;
  if (b.total != null && b.total !== "" && Number(b.total) !== total)
    return fail("Some prices changed. Please check the new total, then tap Place order again.", 409, { reload: true, field: "total" });
  const recent = await db.prepare("SELECT COUNT(*) AS n FROM sorders WHERE phone = ? AND created > ?").bind(me.key, t - 86400000).first();
  if (recent.n >= SO_PER_DAY) return fail("Too many orders today. Please call the shop.", 429);

  const o = { no: "", date: t, name, phone: fmt(me.key), seller: s.id, sname: s.name, items, sub, com, fee, total,
    area: area.name, addr, pin, note, day, pay: SO_PAY, deliver, status: 0, hist: [[0, t]] };
  for (let i = 0; i < 8; i++) {
    o.no = soNo();
    const r = await db.prepare("INSERT OR IGNORE INTO sorders (no, seller, phone, created, status, data) VALUES (?, ?, ?, ?, 0, ?)")
      .bind(o.no, s.id, me.key, t, JSON.stringify(o)).run();
    if (r.meta.changes) return json({ ok: true, order: soPub(o) });
  }
  return fail("Something went wrong. Please try again.", 500);
}

async function cancelSorder(db, me, b) {
  const no = String(b.no || "");
  const row = /^SL\d{6}$/.test(no) && await db.prepare("SELECT no, status, data FROM sorders WHERE no = ? AND phone = ?").bind(no, me.key).first();
  const o = row && soOut(row);
  if (!o) return fail("This order was not found.", 404);
  if (row.status === 4) return json({ ok: true, order: soPub(o) });
  if (row.status !== 0) return fail("This order is already being made. Please call the shop to cancel it.", 409, { reload: true });
  o.hist.push([4, Date.now()]); o.status = 4; o.cby = "customer";
  const r = await db.prepare("UPDATE sorders SET status = 4, data = ? WHERE no = ? AND data = ?").bind(JSON.stringify(o), no, row.data).run();
  if (!r.meta.changes) return fail("This order was just changed by the shop. Please try again.", 409, { reload: true });
  return json({ ok: true, order: soPub(o) });
}

async function sorderStatus(db, b) {
  const no = String(b.no || ""), st = int(b.status, 0, 4);
  if (st === null) return fail("Choose a status.");
  const row = /^SL\d{6}$/.test(no) && await db.prepare("SELECT no, status, data FROM sorders WHERE no = ?").bind(no).first();
  const o = row && soOut(row);
  if (!o) return fail("This order was not found.", 404);
  if (row.status === st) return json({ ok: true, order: o });
  o.hist.push([st, Date.now()]); o.status = st;
  if (st === 4) o.cby = "shop"; else delete o.cby;
  const r = await db.prepare("UPDATE sorders SET status = ?, data = ? WHERE no = ? AND data = ?").bind(st, JSON.stringify(o), no, row.data).run();
  if (!r.meta.changes) return fail("This order was just changed. Please try again.", 409, { reload: true });
  return json({ ok: true, order: o });
}

// "Delete my account": the customer's seller orders lose the name, number, address and location
export function forgetSorders(db, phone) {
  return db.prepare("UPDATE sorders SET phone = 'deleted', data = json_remove(json_set(data, '$.name', 'Deleted', '$.phone', '', '$.addr', '', '$.note', ''), '$.pin') WHERE phone = ?").bind(phone);
}

// ---------- the seller's own orders ----------
// Seller items keep the seller's own price. The customer's name, number and address
// are shown only when the seller delivers the order.
const soDone = o => { if (o.status !== 3) return null; const h = (o.hist || []).filter(x => x[0] === 3).pop(); return h ? h[1] : null; };
const soDue = o => (o.items || []).reduce((a, i) => a + (+i[3] || 0) * (+i[7] || 0), 0);
const soSel = o => {
  const v = { no: o.no, date: o.date, day: o.day, area: o.area, deliver: o.deliver, status: o.status, cby: o.cby || "", done: soDone(o),
    items: (o.items || []).map(i => [i[1], i[2], i[3], i[7], i[5] || "", i[6]]), due: soDue(o) };
  if (o.deliver !== "shop") Object.assign(v, { name: o.name, phone: o.phone, addr: o.addr, pin: o.pin || null, note: o.note || "", fee: o.fee || 0, total: o.total, com: o.com || 0 });
  return v;
};
// the seller may set: Getting it ready, and when they deliver it themselves On the way and Delivered
const SEL_ST = { shop: [1], seller: [1, 2, 3] };
async function sellerOrderStatus(db, s, b) {
  const no = String(b.no || ""), st = int(b.status, 0, 4);
  const row = /^SL\d{6}$/.test(no) && await db.prepare("SELECT no, status, data FROM sorders WHERE no = ? AND seller = ?").bind(no, s.id).first();
  const o = row && soOut(row);
  if (!o) return fail("This order was not found.", 404);
  const shop = o.deliver === "shop";
  if (st === null || !SEL_ST[shop ? "shop" : "seller"].includes(st)) return fail("Choose a status.");
  if (row.status === st) return json({ ok: true, order: soSel(o) });
  if (row.status === 3 || row.status === 4) return fail(row.status === 3 ? "This order is already delivered." : "This order was cancelled.", 409, { reload: true });
  if (shop && row.status >= 2) return fail("The shop has this order now.", 409, { reload: true });
  if (st < row.status) return fail("This order has moved on already.", 409, { reload: true });
  o.hist.push([st, Date.now()]); o.status = st;
  const r = await db.prepare("UPDATE sorders SET status = ?, data = ? WHERE no = ? AND seller = ? AND data = ?").bind(st, JSON.stringify(o), no, s.id, row.data).run();
  if (!r.meta.changes) return fail("This order was just changed. Please try again.", 409, { reload: true });
  return json({ ok: true, order: soSel(o) });
}
// Sri Lanka month [from, to) as times
const slMonth = (y, mo) => { const SL = 5.5 * 3600000; return [Date.UTC(y, mo - 1, 1) - SL, Date.UTC(y, mo, 1) - SL]; };
async function sellerOrders(db, s, url) {
  const rows = (await db.prepare("SELECT no, status, data FROM sorders WHERE seller = ? ORDER BY created DESC LIMIT 100").bind(s.id).all()).results;
  // one month's money from all delivered orders, not only the latest 100 (this month if none is chosen)
  const d = new Date(Date.now() + 5.5 * 3600000);
  let y = d.getUTCFullYear(), mo = d.getUTCMonth() + 1;
  const q = /^(\d{4})-(\d{2})$/.exec((url && url.searchParams.get("month")) || "");
  if (q && +q[2] >= 1 && +q[2] <= 12) { y = +q[1]; mo = +q[2]; }
  const [from, to] = slMonth(y, mo);
  const month = { m: y + "-" + String(mo).padStart(2, "0"), shopN: 0, pay: 0, selfN: 0, owe: 0, sold: 0 };
  for (const r of (await db.prepare("SELECT status, data FROM sorders WHERE seller = ? AND status = 3 AND created < ?").bind(s.id, to).all()).results) {
    const o = soOut(r), t = o && soDone(o);
    if (t == null || t < from || t >= to) continue;
    month.sold += soDue(o);
    if (o.deliver === "shop") { month.shopN++; month.pay += soDue(o); } else { month.selfN++; month.owe += +o.com || 0; }
  }
  return json({ ok: true, orders: rows.map(soOut).filter(Boolean).map(soSel), month });
}

// ---------- money report: delivered seller orders in one month (Sri Lanka time) ----------
// The shop delivered it: the shop got the money and pays the seller their price.
// The seller delivered it: the seller got the money and pays the shop the commission.
async function moneyReport(db, url) {
  const m = /^(\d{4})-(\d{2})$/.exec(url.searchParams.get("month") || "");
  if (!m || +m[2] < 1 || +m[2] > 12) return fail("Choose a month.");
  const [from, to] = slMonth(+m[1], +m[2]);
  // counted by the day it was delivered, however long ago it was placed
  const rows = (await db.prepare("SELECT seller, status, data FROM sorders WHERE status = 3 AND created < ?").bind(to).all()).results;
  const per = new Map();
  for (const r of rows) {
    const o = soOut(r), t = o && soDone(o);
    if (t == null || t < from || t >= to) continue;
    let x = per.get(r.seller);
    if (!x) per.set(r.seller, x = { id: r.seller, name: o.sname || "", shopN: 0, shopSales: 0, pay: 0, selfN: 0, selfSales: 0, owe: 0, com: 0 });
    const com = +o.com || 0;
    x.com += com;
    if (o.deliver === "shop") { x.shopN++; x.shopSales += +o.sub || 0; x.pay += soDue(o); }
    else { x.selfN++; x.selfSales += +o.sub || 0; x.owe += com; }
  }
  if (per.size) for (const s of (await db.prepare("SELECT id, name FROM sellers").all()).results) if (per.has(s.id)) per.get(s.id).name = s.name;
  return json({ ok: true, month: m[0], sellers: [...per.values()].sort((a, b) => a.name.localeCompare(b.name)) });
}

// ---------- routes ----------
export async function sellerGet(req, env, url, me) {
  const p = url.pathname, db = env.DB;
  if (p === "/api/sellers") return publicSellers(db);
  if (p === "/api/sorders/mine") {
    const u = me && await me();
    if (!u) return login1();
    const rows = (await db.prepare("SELECT no, status, data FROM sorders WHERE phone = ? ORDER BY created DESC LIMIT 50").bind(u.key).all()).results;
    return json({ ok: true, orders: rows.map(soOut).filter(Boolean).map(soPub) });
  }
  if (p === "/api/admin/sorders") {
    if (!await currentAdmin(req, env)) return notAdmin();
    const rows = (await db.prepare("SELECT no, status, data FROM sorders ORDER BY created DESC LIMIT 300").all()).results;
    return json({ ok: true, orders: rows.map(soOut).filter(Boolean) });
  }
  if (p === "/api/admin/sellers") {
    if (!await currentAdmin(req, env)) return notAdmin();
    return adminSellers(db);
  }
  if (p === "/api/admin/seller/report") {
    if (!await currentAdmin(req, env)) return notAdmin();
    return moneyReport(db, url);
  }
  if (p === "/api/seller/me") {
    const s = await currentSeller(req, env);
    return json({ ok: true, seller: s ? selOut(s) : null, google: googleId(env) });
  }
  if (p === "/api/seller/items") {
    const s = await currentSeller(req, env);
    return s ? myItems(db, s) : again();
  }
  if (p === "/api/seller/orders") {
    const s = await currentSeller(req, env);
    return s ? sellerOrders(db, s, url) : again();
  }
  return null;
}

export async function sellerPost(req, env, url, body, me) {
  const p = url.pathname, db = env.DB;
  if (p === "/api/sorder" || p === "/api/sorder/cancel") {
    const u = me && await me();
    if (!u) return login1();
    return p === "/api/sorder" ? placeSorder(db, u, body) : cancelSorder(db, u, body);
  }
  if (p === "/api/admin/sorder/status") {
    if (!await currentAdmin(req, env)) return notAdmin();
    return sorderStatus(db, body);
  }
  if (p.startsWith("/api/admin/seller")) {
    if (!await currentAdmin(req, env)) return notAdmin();
    if (p === "/api/admin/seller") return saveSeller(db, body);
    if (p === "/api/admin/seller/delete") return deleteSeller(db, body);
    if (p === "/api/admin/seller/hide") return setHidden(db, "sellers", body);
    if (p === "/api/admin/seller/min") return setMin(db, body);
    if (p === "/api/admin/seller/item") return saveItem(db, null, body, true);
    if (p === "/api/admin/seller/item/hide") return setHidden(db, "seller_items", body);
    if (p === "/api/admin/seller/item/delete") return deleteItem(db, null, body, true);
    return null;
  }
  if (!p.startsWith("/api/seller/")) return null;
  if (p === "/api/seller/login") return login(env, body);
  if (p === "/api/seller/logout") return logout(req, env);
  const s = await currentSeller(req, env);
  if (!s) return again();
  if (p === "/api/seller/item") return saveItem(db, s.id, body, false);
  if (p === "/api/seller/item/delete") return deleteItem(db, s.id, body, false);
  if (p === "/api/seller/page") return savePage(db, s, body);
  if (p === "/api/seller/order/status") return sellerOrderStatus(db, s, body);
  return null;
}
