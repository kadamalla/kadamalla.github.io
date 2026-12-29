/* server/src/shop.js
   The shop: products, ready packs, home page, delivery areas and times, photos,
   orders, and the shop admin (owner) pages.

   Customer and shop page:
     GET  /api/shop              products and settings      -> {ok, products, packs, site, areas, slots, cats, secs, share}
                                 cats: [{k, n, c, t, i, s?, o?, x?}] key, name, colour, kinds (in this order), tile photo ("" = the top product's photo),
                                 s: its section on the home page (a key of secs)
                                 o: the kinds that open as their own page in the shop, x: the kinds whose items all show on the category page (the others open the popup)
                                 secs: [{k, n, c, i, off?}] the round icons on the home page: key, name, colour, picture
                                 (a name of js/data.js SEC_IC), off: 1 = not on the home page
                                 share: {on}. product.wal: wallet cents for one (0 = none)
     GET  /api/pic/<key>?v=..    a photo (product, pack, category, home page)
     POST /api/order             {items:[[id,qty]], area, addr, note, day, slot, name, pay, lat?, lng?, packs?:[{id, items:[[id,qty]]}], total?, wuse?}
                                 -> {ok, order}   (logged in only; prices come from the database.
                                    total = what the customer saw; if prices changed meanwhile -> 409 + reload.
                                    wuse = wallet cents to use: whole rupees, not more than the bill or the wallet)
     GET  /api/orders/mine       -> {ok, orders}  (logged in only)
     GET  /api/wallet            -> {ok, bal, hist:[{no, st, at, wal, use}]}  (logged in only; cents, newest 30)
     POST /api/order/cancel      {no} -> {ok, order}  the customer cancels their own order while it is still Placed

   Shop admin (only Google accounts in the ADMIN_EMAILS secret):
     GET  /api/admin/me          -> {ok, admin: email|null, google}
     POST /api/admin/login       {credential} (Google) -> {ok, admin} + admin cookie
     POST /api/admin/logout
     POST /api/admin/product     {id?, name, size, cat, type?, brand?, price, desc, out, fav, img?, stock?, cost?, auto?} -> {ok, product, cost, auto}
                                 stock: how many are left (null = not counted), cost: what the shop paid (admin only)
                                 One product = one size. type: a kind of its category ("" = none), brand ("" = none)
                                 auto: true = the price follows the shop price and cost again (see Customer share)
                                 A new product may leave out the price when the customer share is on and it has a shop price
                                 and a cost: it gets the auto price.
     POST /api/admin/cats        {cats:[{k?, n, c, t:[kinds], i?, ti?:{kind: photo}, s?, o?:[kinds], x?:[kinds]}], ren?:[[k, old kind, new kind]]} -> {ok, cats, products?}
                                 i: the tile photo (its /api/pic url, a new photo, or "" for none)
                                 a new category has no k. A category or kind that still has products can not be removed.
     POST /api/admin/secs        {secs:[{k?, n, c, i, off?}]} -> {ok, secs, cats}   (the sections, in this order)
                                 a new section has no k. grocery, cakes and a section that still has products can not be removed.
     POST /api/admin/si          {set: {"English name": "Sinhala name" | "" | null}} (up to 300) -> {ok, si}
                                 the names shown when the site is in Sinhala (product, category, kind or brand).
                                 "" = always English, null = nothing saved for this name (see js/lang.js NM)
                                 GET /api/shop gives them as si: {"english name in small letters": "Sinhala name"}
     GET  /api/admin/costs       -> {ok, costs: {id: cost}, manual: [ids of prices typed by hand], share: {on, off, wal}}
     POST /api/admin/share       {on, off, wal} -> {ok, share, n, products}   (n = prices changed)
     POST /api/admin/product/delete {id} or {ids: [id, ...]} (up to 500) -> {ok, n}   (n = products removed)
     POST /api/admin/product/move {ids: [id, ...], cat} (up to 500) -> {ok, n, products}   (n = products moved)
     POST /api/admin/products/bulk {items: [...], learn?} -> {ok, added, updated, costs, cats?, products}
                                 many products from a pasted list (see bulkProducts). {get: true} -> {ok, learn}
     POST /api/admin/prices      {items:[{id, cost?, old?, price?, auto?: true, was:{cost, old, price, auto}}], share?:{on, off}}
                                 -> {ok, products, costs, auto:{id: true|false}, gone:[ids], saved, share}
                                 many prices together (up to 1000), all or none (see savePrices).
                                 was, share: what the admin saw. Changed on another device meanwhile -> 409 + conflict, share
     POST /api/admin/packs       {packs}
     POST /api/admin/site        {site}          site.hst: the 5 photos in the big green box, [{id, img}] (see saveSite)
     POST /api/admin/delivery    {areas, slots}   slot.max: orders in one time slot of one day (0 = no limit)
     GET  /api/admin/orders      -> {ok, orders}  (newest 300)
     GET  /api/admin/report?from=ms  -> {ok, r}   totals worked out on the server (all orders since from, or since
                                                  the last reset). r.reset: when that was (0 = never)
     POST /api/admin/report/reset {was, undo?}    count from now on (no order is deleted), or undo the last reset.
                                                  was: the r.reset the admin saw. Changed meanwhile -> 409 + reload
     POST /api/admin/cash        {nos, undo?}     the shop got the cash of these delivered orders from the driver
     POST /api/admin/order/status {no, from, status}  0 Placed, 1 Packing, 2 On the way,
                                                      3 Delivered, 4 Cancelled
     POST /api/admin/order/items {no, from, items:[[id,qty]]}  change the items before delivery
                                 (totals are worked out again) -> {ok, order}

   Customer share (kv "share" = {on, off, wal}: percents of the margin, only the admin sees them):
   margin = shop price (old) - cost. The auto price = shop price - off% of the margin (whole rupees), and
   wal% of the margin goes to the customer's wallet when the order is Delivered. A price typed by hand
   (products.auto = 0) is a special offer: no wallet. Turning it on sets the auto prices; turning it off keeps
   the prices and stops new wallet money (money already in a wallet can still be used).
   The wallet is worked out from the orders: wal of Delivered orders - wuse of orders that are not Cancelled.

   An order's items: [id, name, size, qty, price, shop price (0 = no offer), wallet cents for one].
   sub = items total, disc = what the offers saved, fee = delivery, wal = wallet cents it adds when Delivered,
   wuse = wallet cents it used, total = sub + fee - wuse / 100 (the cash to pay).
   Only the admin sees: ic = {id: cost of one} when ordered, stk = [[id, qty]] taken from the stock count.
   cby = "customer" when the customer cancelled it. cashIn = when the shop got the cash from the driver.

   Photos are made small in the browser and kept in the database (table pics). */

import { checkGoogleToken } from "./google.js";
import { now, key, fmt, json, fail, sha256, randomToken, googleId, readHexCookie, once } from "./util.js";
import { CATS, OLD_CATS, TYPE_OF, SHAPES, PRODUCTS, PACKS, SITE, AREAS, SLOTS } from "./seed.js";

// same numbers as the shop pages (js/data.js, js/home.js). MIN: the minimum order when the admin has not set one
const MIN = 5000, MAXQ = 99, MAXP = 6, MAX_SLOTS = 6, MAX_AREAS = 30;
const MAX_ITEMS = 60;                     // different products in one order
const MAX_PACKS_IN = 10;                  // ready packs in one order
const ORDERS_PER_DAY = 20;                // per customer
const PAY = "Cash on delivery";
const ADM_COOKIE = "kd_adm", ADM_LIFE = 7 * 86400;
const PIC_MAX = 1500000;                  // characters of one photo (about 1.1 MB)
const PIC_RE = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+=*)$/;
const PIC_KEY = /^(p-\d{1,15}|k-\d{1,15}|c-[a-z0-9]{1,24}|t-[a-z0-9]{1,24}-[a-z0-9]{1,8}|s[lci]-\d{1,15}|hs-\d{1,15}|hero|ad|ev[0-2])$/;
const SH = { hal: "sack", biscuits: "box", drinks: "bottle", choc: "box", sauce: "bottle", home: "box" };
const MAX_CATS = 40, MAX_TYPES = 40;
// the sections (the round icons on the home page) to begin with, the same list is in js/data.js (SEC_DEF).
// The shop's own list is kv "secs". cakes is the home bakers' cakes, never a category of the shop.
const SECS = [
  { k: "grocery", n: "Grocery", c: "#1f8a4c", i: "basket" },
  { k: "veg", n: "Vegetables", c: "#d9741a", i: "leaf" },
  { k: "choc", n: "Chocolate", c: "#7b4a2b", i: "choc" },
  { k: "cakes", n: "Cakes", c: "#c2417f", i: "cake", off: 1 },
  { k: "books", n: "Books and pencils", c: "#2f6fc4", i: "pencil" },
  { k: "shoes", n: "Shoes and bags", c: "#7a52c7", i: "umbrella", off: 1 }
];
const MAX_SECS = 12;

// ---------- the first products and settings (once) ----------
let seeded = null;
export function ensureShop(db) {
  if (!seeded) seeded = (async () => {
    if (await db.prepare("SELECT v FROM kv WHERE k = 'seeded'").first()) {
      if (!await db.prepare("SELECT v FROM kv WHERE k = 'cats'").first()) await moveToCats(db);
      return;
    }
    const t = Date.now();
    await db.batch([
      ...PRODUCTS.map(([id, name, size, cat, price, old, shape, pop, descr]) => db.prepare(
        "INSERT OR IGNORE INTO products (id, name, size, cat, price, old, shape, pop, descr, type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind(id, name, size, cat, price, old, shape, pop, descr, TYPE_OF[name.toLowerCase()] || "")),
      ...[["packs", PACKS], ["site", SITE], ["areas", AREAS], ["slots", SLOTS], ["cats", CATS], ["seeded", t]].map(([k, v]) =>
        db.prepare("INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)").bind(k, JSON.stringify(v)))
    ]);
  })().catch(e => { seeded = null; throw e; });
  return seeded;
}

// once, for a database from before the categories could be changed: the new categories,
// products of the old ones moved (oil -> Oil, milk & sugar ...), the kinds of the sample products,
// and links of the home page to an old category
async function moveToCats(db) {
  const steps = Object.entries(OLD_CATS).map(([o, n]) => db.prepare("UPDATE products SET cat = ? WHERE cat = ?").bind(n, o));
  for (const [nm, ty] of Object.entries(TYPE_OF)) steps.push(db.prepare("UPDATE products SET type = ? WHERE lower(name) = ? AND type = ''").bind(ty, nm));
  const site = await getKv(db, "site", null);
  if (site && typeof site === "object") {
    const fix = x => { if (x && typeof x.go === "string" && x.go.startsWith("cat:") && OLD_CATS[x.go.slice(4)]) x.go = "cat:" + OLD_CATS[x.go.slice(4)]; };
    fix(site.ad); if (Array.isArray(site.evs)) site.evs.forEach(fix);
    steps.push(putKv(db, "site", site));
  }
  steps.push(db.prepare("INSERT OR IGNORE INTO kv (k, v) VALUES ('cats', ?)").bind(JSON.stringify(CATS)));
  await db.batch(steps);
}
// the categories (in shop order)
const getCats = async db => {
  const c = await getKv(db, "cats", CATS);
  return Array.isArray(c) && c.length ? c : CATS;
};
// the sections. none saved yet: the first list, and the Chocolate category goes to the Chocolate section (once)
const isSecs = x => Array.isArray(x) && x.length > 0;
const getSecs = async db => { const s = await getKv(db, "secs", null); return isSecs(s) ? s : SECS; };
async function firstSecs(db, cats) {
  const c = cats.map(x => x.k === "choc" ? { ...x, s: "choc" } : x);
  await db.batch([putKv(db, "secs", SECS), putKv(db, "cats", c)]);
  return c;
}
// the section a category is in (the same rule as secOf in js/data.js)
const catSec = (c, secs) => {
  const has = k => k && k !== "cakes" && secs.some(s => s.k === k), d = SECS.find(s => s.k === c.k || s.n.toLowerCase().replace(/[^a-z]/g, "") === c.k);
  return has(c.s) ? c.s : d && has(d.k) ? d.k : "grocery";
};
const catKeys = async db => (await getCats(db)).map(c => c.k);

const kvVal = (r, d) => { try { return r ? JSON.parse(r.v) : d; } catch (e) { return d; } };
export const getKv = async (db, k, d) => kvVal(await db.prepare("SELECT v FROM kv WHERE k = ?").bind(k).first(), d);
// areas saved before the map (no lat/lng) are replaced by the new map areas once
const isMapArea = a => a && Number.isFinite(a.lat) && Number.isFinite(a.lng) && Number.isFinite(a.km);
export async function getAreas(db) {
  const a = await getKv(db, "areas", AREAS);
  if (Array.isArray(a) && a.length && a.every(isMapArea)) return a;
  await putKv(db, "areas", AREAS).run();
  return AREAS;
}
// distance in km between two map points
export const kmBetween = (a, b) => {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
};
// a point inside Sri Lanka, or null
export const inLanka = (lat, lng) => {
  lat = Number(lat); lng = Number(lng);
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= 5.8 && lat <= 10 && lng >= 79.4 && lng <= 82 ? { lat: +lat.toFixed(6), lng: +lng.toFixed(6) } : null;
};

const putKv = (db, k, v) => db.prepare("INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(k, JSON.stringify(v));

// ---------- text ----------
// admin text is shown on the shop pages, so no < > " ` & in it
export const clean = (v, max) => {
  const s = String(v ?? "").replace(/[\u0000-\u001f\u007f<>"`&]/g, " ").replace(/\s+/g, " ").trim();
  return s.length <= max ? s : null;
};
// customer text (address, note): keep & and quotes, drop < >
export const cleanC = (v, max) => {
  const s = String(v ?? "").replace(/[\u0000-\u0009\u000b-\u001f\u007f<>]/g, " ").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  return s.length <= max ? s : null;
};
export const int = (v, lo, hi) => { const n = Number(v); return Number.isInteger(n) && n >= lo && n <= hi ? n : null; };

// ---------- photos ----------
export const picUrl = (k, v) => v ? `/api/pic/${k}?v=${v}` : "";
export const isPic = v => typeof v === "string" && v.length <= PIC_MAX && PIC_RE.test(v);
export const putPic = (db, k, data, v) => db.prepare(
  "INSERT INTO pics (k, data, v) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET data = excluded.data, v = excluded.v"
).bind(k, data, v);

async function servePic(env, url) {
  const k = url.pathname.slice("/api/pic/".length);
  if (!PIC_KEY.test(k)) return fail("Not found.", 404);
  const row = await env.DB.prepare("SELECT data, v FROM pics WHERE k = ?").bind(k).first();
  const m = row && PIC_RE.exec(row.data);
  if (!m) return fail("Not found.", 404);
  const bin = atob(m[2]), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const fresh = url.searchParams.get("v") === String(row.v);
  return new Response(bytes, { headers: {
    "content-type": "image/" + m[1],
    "cache-control": fresh ? "public, max-age=31536000, immutable" : "no-cache",
    "x-content-type-options": "nosniff"
  } });
}

// ---------- products ----------
// stock: how many are left (null = not counted). out: the admin set Out of stock, or none are left.
// off: only what the admin set. The cost is never sent here (customers see this).
const counted = p => p.stock !== null && p.stock !== undefined;
// sh = the customer share settings: wal = wallet cents for one (the percents and the cost are not sent)
// the crossed price customers see (0 = none): the one the admin typed, else the shop price.
// Shown even when the admin hid the % OFF tag (nooff only hides that tag).
const wasOf = p => { const w = p.shown || p.old; return w > p.price ? w : 0; };
// the name with its flavour (unless the name has it already), for order items
const fullN = p => p.flav && !p.name.toLowerCase().includes(p.flav.toLowerCase()) ? p.name + " " + p.flav : p.name;
// another product that shows the same name (with flavour), size and Loose tag
const sameShown = async (db, p, id) => {
  const r = await db.prepare("SELECT name, flav FROM products WHERE lower(size) = lower(?) AND (loose > 0) = ? AND id != ?").bind(p.size, p.loose ? 1 : 0, id).all();
  const n = fullN(p).toLowerCase();
  return (r.results || []).some(x => fullN(x).toLowerCase() === n);
};
const prodOut = (p, sh) => ({
  id: p.id, name: p.name, size: p.size, cat: p.cat, type: p.type || "", brand: p.brand || "", flav: p.flav || "", price: p.price,
  old: wasOf(p), old0: p.old, shown: p.shown || 0, nooff: !!p.nooff, loose: p.loose || 0, pkt: p.loose ? 0 : p.pkt || 0, shape: p.shape, pop: p.pop, desc: p.descr,
  out: !!p.out || (counted(p) && p.stock <= 0), off: !!p.out, stock: counted(p) ? p.stock : null,
  fav: !!p.fav, isnew: !!p.isnew, img: picUrl("p-" + p.id, p.pic), changed: p.changed || 0,
  wal: sh ? walOf(p, sh) : 0
});
const allProducts = async db => (await db.prepare("SELECT * FROM products ORDER BY id").all()).results;

// ---------- customer share and wallet ----------
// off% of the margin comes off the price, wal% goes to the wallet (see the top of this file)
const SHARE = { on: false, off: 4, wal: 1 };
const pct = v => { const n = Number(v); return v !== "" && v !== null && v !== undefined && Number.isFinite(n) && n >= 0 && n <= 50 ? Math.round(n * 100) / 100 : null; };
const shareOf = v => { const s = v || {}; return { on: !!s.on, off: pct(s.off) ?? SHARE.off, wal: pct(s.wal) ?? SHARE.wal }; };
const getShare = async db => shareOf(await getKv(db, "share", SHARE));
// the auto price (0 = none: no cost, or the cost is not below the shop price)
const autoPrice = (p, sh) => p.cost > 0 && p.old > p.cost ? Math.max(1, p.old - Math.round((p.old - p.cost) * sh.off / 100)) : 0;
// wallet cents for one (only when it is on, and the price is the auto price)
const walOf = (p, sh) => { const a = autoPrice(p, sh); return sh.on && p.auto !== 0 && a && p.price === a ? Math.round((p.old - p.cost) * sh.wal) : 0; };
// one customer's wallet in cents (bind the customer key)
const BAL = "SELECT TOTAL(CASE WHEN status = 3 THEN json_extract(data, '$.wal') END) - TOTAL(CASE WHEN status != 4 THEN json_extract(data, '$.wuse') END) FROM orders WHERE phone = ?";
const walBal = async (db, k) => Math.round((await db.prepare(`SELECT (${BAL}) AS b`).bind(k).first()).b || 0);
const rsC = c => "Rs " + (c / 100).toLocaleString("en-US", { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });
// what an order does to the wallet at a status (cents)
const walPart = (o, s) => (s === 3 ? +o.wal || 0 : 0) - (s !== 4 ? +o.wuse || 0 : 0);

async function shopData(db) {
  const [products, packs, site, areas, slots, cats0, sh, si, sec0] = await Promise.all([
    allProducts(db), getKv(db, "packs", []), getKv(db, "site", SITE), getAreas(db), getKv(db, "slots", SLOTS), getCats(db), getShare(db), getKv(db, "si", {}), getKv(db, "secs", null)
  ]);
  const old = isSecs(sec0), secs = old ? sec0 : SECS, cats = old ? cats0 : await firstSecs(db, cats0);
  return {
    ok: true, products: products.map(p => prodOut(p, sh)), packs, site: { ...SITE, ...site }, areas, slots, cats, secs,
    full: await fullSlots(db, slots), share: { on: sh.on }, si
  };
}

// ---------- time slot limits ----------
// orders of one day and time slot that count for the limit (cancelled orders do not count).
// Orders are made at most 3 days before, so only the last 5 days are looked at.
const SLOT_WIN = 5 * 86400000;
const SLOT_N = "SELECT COUNT(*) FROM orders WHERE created > ? AND status != 4 AND json_extract(data, '$.day') = ? AND json_extract(data, '$.slot') = ?";
const slotMax = s => int(s && s.max, 0, 999) || 0;
const slotText = s => s.name + " " + s.time;
// the full ones, as "YYYY-MM-DD|slot text"
async function fullSlots(db, slots) {
  const lim = new Map((Array.isArray(slots) ? slots : []).filter(s => s && s.on && slotMax(s)).map(s => [slotText(s), slotMax(s)]));
  if (!lim.size) return [];
  const rows = (await db.prepare(
    "SELECT json_extract(data, '$.day') AS d, json_extract(data, '$.slot') AS s, COUNT(*) AS n FROM orders WHERE created > ? AND status != 4 GROUP BY d, s"
  ).bind(Date.now() - SLOT_WIN).all()).results;
  return rows.filter(r => lim.has(r.s) && r.n >= lim.get(r.s)).map(r => r.d + "|" + r.s);
}

// ---------- stock ----------
// Saves the order (only if nobody changed it meanwhile) and moves the stock in the same step:
// moves = [[id, n]], n > 0 puts n back, n < 0 takes n. If the order was not saved, the stock does not move.
// need = {k, n}: the customer's wallet must have n cents first (n > 0), or it is not saved.
// -> "ok", "changed" (someone changed the order), "stock" (not enough left) or "wallet" (not enough in the wallet)
async function saveOrder(db, row, o, moves, need) {
  const data = JSON.stringify(o), guard = need && need.n > 0;
  const steps = [guard
    ? db.prepare(`UPDATE orders SET status = ?, data = ? WHERE no = ? AND status = ? AND data = ? AND (${BAL}) >= ?`).bind(o.status, data, row.no, row.status, row.data, need.k, need.n)
    : db.prepare("UPDATE orders SET status = ?, data = ? WHERE no = ? AND status = ? AND data = ?").bind(o.status, data, row.no, row.status, row.data)];
  for (const [id, n] of moves) if (n) steps.push(db.prepare(
    "UPDATE products SET stock = stock + ? WHERE id = ? AND stock IS NOT NULL AND EXISTS (SELECT 1 FROM orders WHERE no = ? AND data = ?)"
  ).bind(n, id, row.no, data));
  let r;
  try { r = await db.batch(steps); }
  catch (e) { if (isStockErr(e)) return "stock"; throw e; }
  if (r[0].meta.changes) return "ok";
  return guard && await walBal(db, need.k) < need.n ? "wallet" : "changed";
}
const isStockErr = e => /CHECK constraint/i.test(String(e && e.message));
// what an order took from the stock: Map id -> qty
const takenOf = o => new Map((Array.isArray(o.stk) ? o.stk : []).filter(x => Array.isArray(x) && x[1] > 0).map(x => [x[0], x[1]]));
// the order for the customer and the drivers (no costs, no stock notes)
export const pubOrder = ({ ic, stk, ...o }) => o;

// the minimum order (the admin sets it on the Home page tab; 0 = no minimum)
const minOf = site => { const m = int(site && site.minOrder, 0, 1e6); return m === null ? MIN : m; };

// ---------- Sri Lanka dates (UTC + 5:30) ----------
export const slDay = (ms, add) => new Date(ms + 5.5 * 3600000 + add * 86400000).toISOString().slice(0, 10);
const okDays = lead => {
  const t = Date.now(), set = new Set();
  // also the date 10 minutes ago, for an order started just before midnight
  for (const ms of [t, t - 600000]) for (let i = lead; i <= 3; i++) set.add(slDay(ms, i));
  return set;
};

// ---------- orders ----------
const newOrderNo = () => {
  const a = new Uint32Array(1); crypto.getRandomValues(a);
  return "KD" + String(a[0] % 1000000).padStart(6, "0");
};
export const orderOut = r => { try { const o = JSON.parse(r.data); o.status = r.status; return o; } catch (e) { return null; } };

async function placeOrder(env, me, body) {
  const db = env.DB;
  const name = clean(body.name, 60), addr = cleanC(body.addr, 300), note = cleanC(body.note || "", 300);
  if (!name || name.length < 2) return fail("Enter your name.", 400, { field: "name" });
  if (!addr || addr.length < 5) return fail("Enter your full address.", 400, { field: "addr" });
  if (note === null) return fail("Please use a shorter note (300 letters).", 400, { field: "note" });
  if (body.pay !== PAY) return fail("Only cash on delivery is ready now.", 400, { field: "pay" });
  // wallet cents to use (whole rupees)
  const wuse = body.wuse == null || body.wuse === "" ? 0 : int(body.wuse, 0, 1e9);
  if (wuse === null || wuse % 100) return fail("Please check the wallet amount.", 400, { field: "wallet", reload: true });

  // items: [[id, qty], ...] (the same product twice is added together)
  if (!Array.isArray(body.items) || !body.items.length) return fail("Your pack is empty.");
  const want = new Map();
  for (const it of body.items) {
    const id = Array.isArray(it) ? int(it[0], 1, 1e15) : null, q = Array.isArray(it) ? int(it[1], 1, MAXQ) : null;
    if (id === null || q === null) return fail("Please check the quantities in your pack.");
    want.set(id, Math.min(MAXQ, (want.get(id) || 0) + q));
  }
  if (want.size > MAX_ITEMS) return fail("Too many different products in one order.");

  const [all, sh] = await Promise.all([allProducts(db), getShare(db)]);
  const byId = new Map(all.map(p => [p.id, p]));
  const items = [];
  let sub = 0, disc = 0, wal = 0;
  for (const [id, q] of want) {
    const p = byId.get(id);
    if (!p) return fail("A product in your pack is no longer sold. Please check your pack.", 409, { reload: true });
    if (p.out || (counted(p) && p.stock <= 0)) return fail(`Sorry, ${p.name} is out of stock. Please remove it from your pack.`, 409, { reload: true });
    if (counted(p) && q > p.stock) return fail(`Sorry, only ${p.stock} left of ${p.name}. Please change the quantity.`, 409, { reload: true });
    const old = wasOf(p);
    const w = walOf(p, sh);
    items.push([p.id, p.loose ? fullN(p) + " (Loose)" : fullN(p), p.size, q, p.price, old, w]);
    sub += q * p.price; wal += q * w;
    if (old) disc += q * (old - p.price);
  }
  const site = await getKv(db, "site", SITE);
  const min = minOf(site);
  if (sub < min) return fail(`The minimum order is Rs ${min.toLocaleString("en-US")}.`, 409, { reload: true });

  // ready packs: [{id, items:[[productId, qty]]}] as they were added (items that were out of stock are left out).
  // The customer can add more of a pack's items, but not less.
  const pkIn = body.packs == null ? [] : body.packs;
  if (!Array.isArray(pkIn) || pkIn.length > MAX_PACKS_IN) return fail("Please check the ready packs in your pack.");
  const packs = [];
  if (pkIn.length) {
    const shopPacks = await getKv(db, "packs", []), need = new Map(), names = new Map();
    for (const k of pkIn) {
      const pk = shopPacks.find(x => x.id === (k && k.id)), its = k && Array.isArray(k.items) ? k.items : null;
      if (!pk || !its || !its.length || !its.every(it => Array.isArray(it) && pk.items.some(([pid, q]) => pid === it[0] && q === it[1])))
        return fail("A ready pack in your pack has changed. Please remove that pack and add it again.", 409, { reload: true });
      for (const [pid, q] of its) need.set(pid, (need.get(pid) || 0) + q);
      names.set(pk.name, (names.get(pk.name) || 0) + 1);
    }
    for (const [pid, q] of need) if ((want.get(pid) || 0) < q)
      return fail(`${byId.get(pid)?.name || "An item"} is in a ready pack, so you need at least ${q}.`, 400, { reload: true });
    packs.push(...names);
  }

  const [areas, slots] = await Promise.all([getAreas(db), getKv(db, "slots", SLOTS)]);
  const area = areas.find(a => a.on && a.name === body.area);
  if (!area) return fail("Please choose your area again.", 400, { field: "area", reload: true });
  // the customer's location is optional (it helps the driver). When it is sent, it must be near the chosen area.
  const sent = body.lat != null && body.lng != null && body.lat !== "" && body.lng !== "";
  const pin = sent ? inLanka(body.lat, body.lng) : null;
  if (sent && !pin) return fail("This location is far from our delivery areas. Tap Remove location.", 400, { field: "pin" });
  if (pin && kmBetween(pin, area) > area.km) {
    const other = areas.filter(a => a.on && kmBetween(pin, a) <= a.km).sort((x, y) => kmBetween(pin, x) - kmBetween(pin, y))[0];
    return other
      ? fail(`Your location is far from ${area.name}. Please choose ${other.name} as your area.`, 400, { field: "area" })
      : fail("This location is far from our delivery areas. Tap Remove location.", 400, { field: "pin" });
  }
  const slot = slots.find(s => s.on && (s.name + " " + s.time === body.slot || s.name === body.slot));
  if (!slot) return fail("Please choose a delivery time again.", 400, { field: "slot", reload: true });
  if (!okDays(int(area.days, 1, 3) || 1).has(String(body.day))) return fail("Please choose the delivery day again.", 400, { field: "day" });
  const max = slotMax(slot), FULL = "This delivery time is full. Please choose another time or day.";
  const slotN = async () => (await db.prepare(SLOT_N.replace("COUNT(*)", "COUNT(*) AS n")).bind(Date.now() - SLOT_WIN, String(body.day), slotText(slot)).first()).n;
  if (max && await slotN() >= max) return fail(FULL, 409, { field: "slot", reload: true });

  const free = int(site.freeOver, 0, 1e6) || 0;
  const fee = free > 0 && sub >= free ? 0 : area.fee;
  // the customer's page showed a total. If a price or the delivery fee changed after that, show the new total first.
  const CHANGED = "Some prices changed. Please check the new total, then tap Place order again.";
  const WAL = "Your wallet changed. Please check the new total, then tap Place order again.";
  if (wuse > (sub + fee) * 100) return fail(CHANGED, 409, { reload: true, field: "total" });
  if (wuse && wuse > await walBal(db, me.key)) return fail(WAL, 409, { reload: true, field: "wallet" });
  const total = sub + fee - wuse / 100;
  if (body.total != null && body.total !== "" && Number(body.total) !== total) return fail(CHANGED, 409, { reload: true, field: "total" });

  const ms = Date.now();
  const recent = await db.prepare("SELECT COUNT(*) AS n FROM orders WHERE phone = ? AND created > ?").bind(me.key, ms - 86400000).first();
  if (recent.n >= ORDERS_PER_DAY) return fail("Too many orders today. Please call the shop.", 429);

  const o = {
    no: "", date: ms, name, phone: fmt(me.key), items, sub, disc, fee, wal, wuse, total, areaFee: area.fee, freeOver: free,
    area: area.name, addr, pin, note, day: String(body.day), slot: slot.name + " " + slot.time,
    pay: PAY, ...(packs.length ? { packs } : {}), status: 0, hist: [[0, ms]]
  };
  // what one cost the shop today (for the profit), and what is taken from the stock count
  const ic = {}, stk = [];
  for (const it of items) {
    const p = byId.get(it[0]);
    if (p.cost > 0) ic[p.id] = p.cost;
    if (counted(p)) stk.push([p.id, it[3]]);
  }
  o.ic = ic; o.stk = stk;
  // one step: the order (only while the time slot has room and the wallet has the money) and the stock.
  // A number already used -> try another.
  const conds = [], args = [];
  if (max) { conds.push(`(${SLOT_N}) < ?`); args.push(ms - SLOT_WIN, o.day, o.slot, max); }
  if (wuse) { conds.push(`(${BAL}) >= ?`); args.push(me.key, wuse); }
  const ins = "INSERT OR IGNORE INTO orders (no, phone, created, status, data) SELECT ?, ?, ?, 0, ?" + (conds.length ? " WHERE " + conds.join(" AND ") : "");
  for (let i = 0; i < 8; i++) {
    o.no = newOrderNo();
    const data = JSON.stringify(o);
    const steps = [db.prepare(ins).bind(o.no, me.key, ms, data, ...args)];
    for (const [id, q] of stk) steps.push(db.prepare(
      "UPDATE products SET stock = stock - ? WHERE id = ? AND stock IS NOT NULL AND EXISTS (SELECT 1 FROM orders WHERE no = ? AND data = ?)"
    ).bind(q, id, o.no, data));
    let r;
    try { r = await db.batch(steps); }
    catch (e) {
      if (isStockErr(e)) return fail("Sorry, some items in your pack just sold out. Please check your pack.", 409, { reload: true });
      throw e;
    }
    if (r[0].meta.changes) return json({ ok: true, order: pubOrder(o) });
    if (wuse && await walBal(db, me.key) < wuse) return fail(WAL, 409, { reload: true, field: "wallet" });
    if (max && await slotN() >= max) return fail(FULL, 409, { field: "slot", reload: true });
  }
  return fail("Something went wrong. Please try again.", 500);
}

// ---------- shop admin ----------
const adminList = env => String(env.ADMIN_EMAILS || "").toLowerCase().split(/[\s,;]+/).filter(Boolean);
const admCookie = (v, age) => `${ADM_COOKIE}=${v}; Path=/api/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`;

// the admin's email, or null. The email must still be in ADMIN_EMAILS (remove it there to lock someone out).
export const currentAdmin = (req, env) => once(req, "admin", async () => {
  const token = readHexCookie(req, ADM_COOKIE);
  if (!token) return null;
  const row = await env.DB.prepare("SELECT email, exp FROM admin_sessions WHERE token = ?").bind(await sha256(token)).first();
  if (!row || row.exp < now()) return null;
  // ADMIN_EMAILS is a secret of the gateway only. A server behind it (BEHIND_GATEWAY, no public
  // address) does not have the list: the gateway checked the email before it sent the request on.
  const list = adminList(env);
  if (env.BEHIND_GATEWAY === "1" && !list.length) return row.email;
  return list.includes(row.email) ? row.email : null;
});

// these three run in the gateway (login.js): they need ADMIN_EMAILS
export const adminMe = async (req, env) => json({ ok: true, admin: await currentAdmin(req, env), google: googleId(env) });

export async function adminLogin(env, body) {
  if (!googleId(env)) return fail("Google login is not ready yet.");
  if (!adminList(env).length) return fail("The admin is not set up yet (ADMIN_EMAILS).", 500);
  const g = await checkGoogleToken(env, String(body.credential || ""));
  if (!g) return fail("We couldn't log you in with Google. Please try again.");
  if (!g.emailOk || !adminList(env).includes(g.email)) return fail("This Google account is not a shop admin.", 403);
  const db = env.DB, t = now(), token = randomToken();
  await db.batch([
    db.prepare("DELETE FROM admin_sessions WHERE exp < ?").bind(t),
    db.prepare("INSERT INTO admin_sessions (token, email, exp, created) VALUES (?, ?, ?, ?)").bind(await sha256(token), g.email, t + ADM_LIFE, t)
  ]);
  return json({ ok: true, admin: g.email }, 200, { "set-cookie": admCookie(token, ADM_LIFE) });
}

export async function adminLogout(req, env) {
  const token = readHexCookie(req, ADM_COOKIE);
  if (token) await env.DB.prepare("DELETE FROM admin_sessions WHERE token = ?").bind(await sha256(token)).run();
  return json({ ok: true }, 200, { "set-cookie": admCookie("", 0) });
}

// add a product (no id) or change one (only the fields sent)
async function saveProduct(env, b) {
  const db = env.DB, isNew = b.id === undefined || b.id === null;
  let p;
  if (isNew) p = { name: "", size: "", cat: "", type: "", brand: "", price: 0, old: 0, shape: "", pop: 5, descr: "", out: 0, fav: 0, isnew: 1, pic: 0, changed: 0, stock: null, cost: 0, auto: 1, shown: 0, nooff: 0, loose: 0, pkt: 0, flav: "" };
  else {
    const id = int(b.id, 1, 1e15);
    p = id && await db.prepare("SELECT * FROM products WHERE id = ?").bind(id).first();
    if (!p) return fail("This product is not in the list any more.", 404, { reload: true });
  }
  const bad = f => fail("Please check: " + f, 400, { field: f });
  const nm0 = p.name, sz0 = p.size, lo0 = !!p.loose, fl0 = p.flav || "";
  if (isNew || "name" in b) { const v = clean(b.name, 60); if (!v || v.length < 2) return bad("name"); p.name = v; }
  if (isNew || "size" in b) { const v = clean(b.size, 30); if (!v) return bad("size"); p.size = v; }
  const cats = await getCats(db);
  if (isNew || "cat" in b) { if (!cats.some(c => c.k === b.cat)) return bad("cat"); p.cat = b.cat; }
  // the kind must be one of its category ("" = none). A product moved to another category loses a kind that is not there.
  const kinds = cats.find(c => c.k === p.cat)?.t || [];
  if ("type" in b) {
    const v = clean(b.type, 30); if (v === null) return bad("type");
    const k = kinds.find(x => x.toLowerCase() === v.toLowerCase());
    if (v && !k) return bad("type");
    p.type = k || "";
  } else if (p.type && !kinds.includes(p.type)) p.type = "";
  if ("brand" in b) { const v = clean(b.brand, 40); if (v === null) return bad("brand"); p.brand = v; }
  if ("flav" in b) { const v = clean(b.flav, 30); if (v === null) return bad("flav"); p.flav = v; }
  const price0 = p.price;
  // a new product with no price: the auto price (worked out below, after the shop price and cost)
  const noPrice = isNew && (b.price === undefined || b.price === null || b.price === "");
  if (!noPrice && (isNew || "price" in b)) {
    const v = int(b.price, 1, 1e6); if (v === null) return bad("price");
    if (v !== p.price) { p.price = v; p.changed = Date.now(); }
  }
  if ("old" in b) { const v = int(b.old, 0, 1e6); if (v === null) return bad("old"); p.old = v; }
  if ("shown" in b) { const v = int(b.shown === "" || b.shown === null ? 0 : b.shown, 0, 1e6); if (v === null) return bad("shown"); p.shown = v; }
  if ("nooff" in b) p.nooff = b.nooff ? 1 : 0;
  if ("loose" in b) { const v = b.loose === true ? 1 : int(b.loose === false || b.loose === null ? 0 : b.loose, 0, 3); if (v === null) return bad("loose"); p.loose = v; }
  if ("pkt" in b) { const v = b.pkt === true ? 1 : int(b.pkt === false || b.pkt === null ? 0 : b.pkt, 0, 3); if (v === null) return bad("pkt"); p.pkt = v; }
  // one tag at a time: the one just sent wins (both sent: Loose)
  if (p.loose && p.pkt) { if ("pkt" in b && !("loose" in b)) p.loose = 0; else p.pkt = 0; }
  if ("desc" in b) { const v = clean(b.desc, 300); if (v === null) return bad("desc"); p.descr = v; }
  if ("shape" in b) { if (!SHAPES.includes(b.shape)) return bad("shape"); p.shape = b.shape; }
  if ("out" in b) p.out = b.out ? 1 : 0;
  if ("fav" in b) p.fav = b.fav ? 1 : 0;
  // stock is saved only when it is sent (orders take from it at the same time)
  const setStock = "stock" in b;
  if (setStock) {
    if (b.stock === null || b.stock === "") p.stock = null;
    else { const v = int(b.stock, 0, 1e6); if (v === null) return bad("stock"); p.stock = v; }
  }
  if ("cost" in b) { const v = int(b.cost, 0, 1e6); if (v === null) return bad("cost"); p.cost = v; }
  // customer share: a price typed by hand that is not the auto price = a special offer (no wallet).
  // auto: true = follow the auto price again. A new product starts on the auto price (auto: false = a special offer).
  const sh = await getShare(db);
  if ("auto" in b) p.auto = b.auto ? 1 : 0;
  if (noPrice) { const a = sh.on && p.auto !== 0 ? autoPrice(p, sh) : 0; if (!a) return bad("price"); p.price = a; }
  else if (sh.on && !isNew && "price" in b && p.price !== price0) { const a = autoPrice(p, sh); if (a) p.auto = p.price === a ? 1 : 0; }
  if (sh.on && p.auto !== 0) { const a = autoPrice(p, sh); if (a && p.price !== a) { p.price = a; p.changed = Date.now(); } }
  if (isNew) {
    p.shape = SHAPES.includes(b.shape) ? b.shape : SH[p.cat] || "bag";
    p.changed = 0;
    // a loose and a packed product may share a name and size
    if (await sameShown(db, p, 0)) return fail("This product is already in the list.", 409, { field: "name" });
  } else if (p.name.toLowerCase() !== nm0.toLowerCase() || p.size.toLowerCase() !== sz0.toLowerCase() || !!p.loose !== lo0 || (p.flav || "").toLowerCase() !== fl0.toLowerCase()) {
    // a new name, size, Loose tag or flavour: not the same as another product (a loose and a packed one may share a name)
    if (await sameShown(db, p, p.id)) return fail(fullN(p) + " · " + p.size + " is already in the list.", 409, { field: "size" });
  }
  let pic = null;
  if ("img" in b) {
    if (b.img === "") pic = "";
    else if (isPic(b.img)) pic = b.img;
    else return fail("This photo could not be saved. Please try another photo.", 400, { field: "img" });
  }

  if (isNew) {
    const r = await db.prepare(
      "INSERT INTO products (id, name, size, cat, price, old, shape, pop, descr, out, fav, isnew, pic, changed) " +
      "VALUES ((SELECT MAX(IFNULL(MAX(id), 0), 999) + 1 FROM products), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, 0) RETURNING id"
    ).bind(p.name, p.size, p.cat, p.price, p.old, p.shape, p.pop, p.descr, p.out, p.fav).first();
    p.id = r.id;
  }
  const steps = [];
  if (pic === "") { p.pic = 0; steps.push(env.DB.prepare("DELETE FROM pics WHERE k = ?").bind("p-" + p.id)); }
  else if (pic) { p.pic = Date.now(); steps.push(putPic(db, "p-" + p.id, pic, p.pic)); }
  steps.push(db.prepare(
    "UPDATE products SET name = ?, size = ?, cat = ?, type = ?, brand = ?, price = ?, old = ?, shape = ?, descr = ?, out = ?, fav = ?, pic = ?, changed = ?, cost = ?, auto = ?, shown = ?, nooff = ?, loose = ?, pkt = ?, flav = ? WHERE id = ?"
  ).bind(p.name, p.size, p.cat, p.type || "", p.brand || "", p.price, p.old, p.shape, p.descr, p.out, p.fav, p.pic, p.changed, p.cost || 0, p.auto === 0 ? 0 : 1, p.shown || 0, p.nooff ? 1 : 0, p.loose || 0, p.loose ? 0 : p.pkt || 0, p.flav || "", p.id));
  if (setStock) steps.push(db.prepare("UPDATE products SET stock = ? WHERE id = ?").bind(p.stock, p.id));
  await db.batch(steps);
  if (!setStock && !isNew) {   // the newest count (an order may have taken some meanwhile)
    const r = await db.prepare("SELECT stock FROM products WHERE id = ?").bind(p.id).first();
    if (r) p.stock = r.stock;
  }
  return json({ ok: true, product: prodOut(p, sh), cost: p.cost || 0, auto: p.auto !== 0 });
}

// the customer share settings. Turning it on sets the auto prices (prices typed by hand stay).
// One statement for all products: the free plan allows about 50 queries in one request.
async function saveShare(env, b) {
  const db = env.DB, off = pct(b.off), wal = pct(b.wal);
  if (off === null) return fail("Price cut: 0 to 50.", 400, { field: "off" });
  if (wal === null) return fail("Wallet: 0 to 50.", 400, { field: "wal" });
  const share = { on: !!b.on, off, wal }, all = await allProducts(db), fix = {};
  if (share.on) for (const p of all) {
    const a = p.auto !== 0 ? autoPrice(p, share) : 0;
    if (a && a !== p.price) fix[p.id] = [a, p.price, p.old, p.cost];
  }
  const steps = [putKv(db, "share", share)];
  // only a product nobody changed meanwhile (same price, shop price and cost)
  if (Object.keys(fix).length) steps.push(db.prepare(
    "UPDATE products SET price = (SELECT json_extract(j.value, '$[0]') FROM json_each(?1) j WHERE j.key = CAST(products.id AS TEXT)), changed = ?2 " +
    "WHERE auto = 1 AND EXISTS (SELECT 1 FROM json_each(?1) j WHERE j.key = CAST(products.id AS TEXT) AND json_extract(j.value, '$[1]') = products.price " +
    "AND json_extract(j.value, '$[2]') = products.old AND json_extract(j.value, '$[3]') = products.cost)"
  ).bind(JSON.stringify(fix), Date.now()));
  const r = await db.batch(steps), n = r[1] ? r[1].meta.changes || 0 : 0;
  return json({ ok: true, share, n, products: (n ? await allProducts(db) : all).map(p => prodOut(p, share)) });
}

// Bulk add: many products at once from a pasted list (Products & prices → Bulk add).
// items: new ones {name, size, cat, type, brand, flav, cost, old, loose, pkt}, or {id, cost, old} to change
// the buying and shop price of one that is there. A new kind is added to its category; with no cat, catN is the
// name of a category to use or make (a new category from the list).
// learn: [[words, cat, kind]] the admin picked for a name it could not read, used next time ("bulkLearn").
// Every new product gets the auto price (the shop price when there is none, or the share is off). A few statements for all,
// because the free plan allows about 50 queries in one request. {get: true} only sends back what was learned.
const BULK_MAX = 500, LEARN_MAX = 600;
// colours for a category made by bulk add (the admin can change it under Categories)
const NEW_COLS = ["#3a7bbf", "#2f7a45", "#b08a4e", "#c2452d", "#6b3a26", "#e39a2d", "#9a5b2f", "#7a4fb0", "#1f8a8a", "#c03a78"];
async function bulkProducts(env, b) {
  const db = env.DB;
  if (b.get) return json({ ok: true, learn: await getKv(db, "bulkLearn", {}) });
  const L = b.items;
  if (!Array.isArray(L) || !L.length || L.length > BULK_MAX) return fail(`Add from 1 to ${BULK_MAX} items at a time.`);
  const [cats0, sh, all, secs] = await Promise.all([getCats(db), getShare(db), allProducts(db), getSecs(db)]), secKeys = secs.map(s => s.k);
  const cats = cats0.map(c => ({ ...c })), byId = new Map(all.map(p => [p.id, p]));
  const key = p => fullN(p).toLowerCase() + "|" + p.size.toLowerCase() + "|" + (p.loose ? 1 : 0);
  const taken = new Set(all.map(key));
  let catsChanged = false;
  const add = [], upd = {}, now = Date.now();
  for (const [i, x] of L.entries()) {
    const row = f => fail(`Row ${i + 1}: please check the ${f}.`, 400, { row: i, field: f });
    if (!x || typeof x !== "object") return row("row");
    const cost = int(x.cost, 0, 1e6), old = int(x.old, 1, 1e6);
    if (cost === null) return row("buying price");
    if (old === null) return row("shop price");
    if (x.id !== undefined && x.id !== null) {
      const p = byId.get(int(x.id, 1, 1e15));
      if (!p) return fail(`Row ${i + 1}: this product is not in the list any more. Please reload the page.`, 404, { row: i, reload: true });
      const q = { ...p, cost, old };
      if (p.auto !== 0) { const a = autoPrice(q, sh); if (sh.on && a) q.price = a; }
      upd[p.id] = [cost, old, q.price, q.price !== p.price ? now : p.changed || 0];
      continue;
    }
    const name = clean(x.name, 60), size = clean(x.size, 30), brand = clean(x.brand, 40), flav = clean(x.flav, 30), type = clean(x.type, 30);
    if (!name || name.length < 2) return row("name");
    if (!size) return row("size");
    if (brand === null) return row("brand");
    if (flav === null) return row("flavour");
    let c = cats.find(y => y.k === x.cat);
    // a category the shop does not have yet (from the list): the one with that name, or a new one
    const catN = !c && typeof x.catN === "string" ? clean(x.catN, 30) : null;
    if (catN && catN.length >= 2) {
      c = cats.find(y => y.n.toLowerCase() === catN.toLowerCase());
      if (!c) {
        if (cats.length >= MAX_CATS) return fail(`Row ${i + 1}: the shop has ${MAX_CATS} categories already.`, 400, { row: i, field: "category" });
        const base = catN.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 16) || "cat";
        let k = base; for (let j = 2; cats.some(y => y.k === k); j++) k = base + j;
        const col = NEW_COLS.find(h => !cats.some(y => y.c === h)) || NEW_COLS[cats.length % NEW_COLS.length];
        c = { k, n: catN, c: col, t: [], i: "" }; if (secKeys.includes(b.sec)) c.s = b.sec;
        cats.push(c); catsChanged = true;
      }
    }
    if (!c || type === null) return row("category");
    let ty = "";
    if (type) {
      ty = c.t.find(y => y.toLowerCase() === type.toLowerCase());
      if (!ty) {
        if (c.t.length >= MAX_TYPES) return fail(`Row ${i + 1}: ${c.n} has ${MAX_TYPES} kinds already.`, 400, { row: i, field: "kind" });
        c.t = [...c.t, type]; ty = type; catsChanged = true;
      }
    }
    const loose = x.loose ? 1 : 0, pkt = loose ? 0 : x.pkt ? 1 : 0;
    const p = { name, size, cat: c.k, type: ty, brand, flav, cost, old, loose, pkt };
    p.price = (sh.on && autoPrice(p, sh)) || old;   // share off: the shop price, until the share is turned on
    const k = key(p);
    if (taken.has(k)) return fail(`Row ${i + 1}: ${fullN(p)} · ${size} is already in the list.`, 409, { row: i, field: "name" });
    taken.add(k);
    add.push(p);
  }
  // what was learned: only kinds that are there now
  const steps = [];
  if (Array.isArray(b.learn) && b.learn.length) {
    const learn = await getKv(db, "bulkLearn", {});
    for (const r of b.learn.slice(0, 200)) {
      if (!Array.isArray(r)) continue;
      const w = clean(r[0], 60), c = cats.find(y => y.k === r[1]), t = clean(r[2], 30);
      if (!w || w.length < 2 || !c || t === null || (t && !c.t.includes(t))) continue;
      delete learn[w.toLowerCase()]; learn[w.toLowerCase()] = [c.k, t];
    }
    const ks = Object.keys(learn);
    for (const k of ks.slice(0, Math.max(0, ks.length - LEARN_MAX))) delete learn[k];
    steps.push(putKv(db, "bulkLearn", learn));
  }
  if (catsChanged) steps.push(putKv(db, "cats", cats));
  if (add.length) {
    const base = Math.max(999, ...all.map(p => p.id));
    add.forEach((p, i) => { p.id = base + 1 + i; p.shape = SH[p.cat] || "bag"; });
    steps.push(db.prepare(
      "INSERT INTO products (id, name, size, cat, type, brand, flav, price, old, cost, shape, loose, pkt, pop, descr, out, fav, isnew, pic, changed, auto) " +
      "SELECT json_extract(j.value, '$.id'), json_extract(j.value, '$.name'), json_extract(j.value, '$.size'), json_extract(j.value, '$.cat'), " +
      "json_extract(j.value, '$.type'), json_extract(j.value, '$.brand'), json_extract(j.value, '$.flav'), json_extract(j.value, '$.price'), " +
      "json_extract(j.value, '$.old'), json_extract(j.value, '$.cost'), json_extract(j.value, '$.shape'), json_extract(j.value, '$.loose'), " +
      "json_extract(j.value, '$.pkt'), 5, '', 0, 0, 1, 0, 0, 1 FROM json_each(?1) j"
    ).bind(JSON.stringify(add)));
  }
  if (Object.keys(upd).length) steps.push(db.prepare(
    "UPDATE products SET " + ["cost", "old", "price", "changed"].map((f, n) =>
      `${f} = (SELECT json_extract(j.value, '$[${n}]') FROM json_each(?1) j WHERE j.key = CAST(products.id AS TEXT))`).join(", ") +
    " WHERE EXISTS (SELECT 1 FROM json_each(?1) j WHERE j.key = CAST(products.id AS TEXT))"
  ).bind(JSON.stringify(upd)));
  if (steps.length) await db.batch(steps);
  const ids = new Set([...add.map(p => p.id), ...Object.keys(upd).map(Number)]);
  const now2 = await allProducts(db), costs = {};
  for (const p of now2) if (ids.has(p.id)) costs[p.id] = p.cost || 0;
  return json({ ok: true, added: add.length, updated: Object.keys(upd).length, costs, cats: catsChanged ? cats : undefined, products: now2.map(p => prodOut(p, sh)) });
}

// Edit prices: many changed prices saved together, all of them or none (the "Edit prices" admin page).
// items: [{id, cost?, old?, price?, auto?: true, was: {cost, old, price, auto}}]. Only what the admin changed is sent;
// was = the saved values the admin saw. auto: true = follow the auto price again. share = the customer share the admin saw:
// with another share our prices would come out different from the ones on the page.
// The price saved must be the price the admin saw, so the page works out its preview with the same rule (ptWork).
const PRICES_MAX = 1000, PRICES_TRIES = 3;
// strict, not int(): null, "" or false must never become 0 here, it would wipe a buying price
const whole = (v, lo, hi) => typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi;
// ?1 = {id: [cost, old, price, auto, and the same four as they were read]}, ?2 = the time, ?3 = the share as it was read, ?4 = how many.
// It changes nothing at all when one row or the share is not as it was read. j is made once: json_each for each product is very slow.
const asRead = t => `${t}.id = j.id AND ${t}.cost = j.c0 AND ${t}.old = j.o0 AND ${t}.price = j.p0 AND ${t}.auto = j.a0`;
const PRICES_SQL = "WITH j AS MATERIALIZED (SELECT CAST(key AS INTEGER) AS id, " +
  ["c", "o", "p", "a", "c0", "o0", "p0", "a0"].map((f, n) => `json_extract(value, '$[${n}]') AS ${f}`).join(", ") + " FROM json_each(?1)) " +
  "UPDATE products SET cost = j.c, old = j.o, price = j.p, auto = j.a, changed = CASE WHEN products.price <> j.p THEN ?2 ELSE products.changed END " +
  `FROM j WHERE ${asRead("products")} AND (SELECT v FROM kv WHERE k = 'share') IS ?3 AND (SELECT COUNT(*) FROM j JOIN products t ON ${asRead("t")}) = ?4`;
async function savePrices(env, b) {
  const db = env.DB, L = b.items, seen = b.share, ask = new Map();
  const bad = (id, field, err) => fail(err, 400, { id, field });
  if (!Array.isArray(L) || !L.length) return bad(null, "items", "There is nothing to save.");
  if (L.length > PRICES_MAX) return bad(null, "items", `Save up to ${PRICES_MAX} items at a time.`);
  for (const x of L) {
    const id = x && whole(x.id, 1, 1e15) ? x.id : null;
    if (id === null) return bad(id, "id", "One item could not be read. Please reload the page.");
    if (ask.has(id)) return bad(id, "id", "One item was sent two times. Please reload the page.");
    if ("cost" in x && !whole(x.cost, 0, 1e6)) return bad(id, "cost", "Please check the Buying price. Whole rupees only.");
    if ("old" in x && !whole(x.old, 0, 1e6)) return bad(id, "old", "Please check the Shop price. Whole rupees only.");
    if ("price" in x && !whole(x.price, 1, 1e6)) return bad(id, "price", "Please check Our price. Whole rupees only.");
    if ("auto" in x && (x.auto !== true || "price" in x)) return bad(id, "auto", "Type Our price or use the auto price, not both.");
    if (!["cost", "old", "price", "auto"].some(f => f in x)) return bad(id, "item", "This item has no new price.");
    const w = x.was;
    if (!w || ![w.cost, w.old, w.price].every(v => whole(v, 0, 1e15)) || typeof w.auto !== "boolean") return bad(id, "was", "One item could not be read. Please reload the page.");
    ask.set(id, x);
  }
  if (seen !== undefined && (!seen || typeof seen.on !== "boolean" || !whole(seen.off, 0, 100))) return bad(null, "share", "The customer share could not be read. Please reload the page.");
  const ids = JSON.stringify([...ask.keys()]);
  const read = () => [db.prepare("SELECT v FROM kv WHERE k = 'share'"),
    db.prepare("SELECT * FROM products WHERE id IN (SELECT value FROM json_each(?1)) ORDER BY id").bind(ids)];
  let [s, r] = await db.batch(read());
  for (let n = 0; n < PRICES_TRIES; n++) {
    const sh = shareOf(kvVal(s.results[0], SHARE)), upd = {}, conflict = [];
    let noAuto = null;
    for (const p of r.results) {
      const x = ask.get(p.id), w = x.was, q = { cost: x.cost ?? p.cost, old: x.old ?? p.old, price: p.price, auto: p.auto };
      const a = sh.on ? autoPrice(q, sh) : 0;
      if (x.auto) { q.price = a; q.auto = 1; }
      else if ("price" in x) { q.price = x.price; if (a) q.auto = q.price === a ? 1 : 0; }
      else if (a && q.auto !== 0) q.price = a;
      // nothing left to change: it is saved already (the same request sent again)
      if (q.cost === p.cost && q.old === p.old && q.price === p.price && q.auto === p.auto) continue;
      if (w.cost !== p.cost || w.old !== p.old || w.price !== p.price || w.auto !== (p.auto !== 0)) conflict.push({ id: p.id, cost: p.cost, old: p.old, price: p.price, auto: p.auto !== 0 });
      else if (!q.price) noAuto = noAuto ?? p.id;
      else upd[p.id] = [q.cost, q.old, q.price, q.auto, p.cost, p.old, p.price, p.auto];
    }
    const c = Object.keys(upd).length, moved = seen && (c || noAuto) && (seen.on !== !!sh.on || (sh.on && seen.off !== sh.off));
    if (conflict.length || moved) return fail("Prices changed on another device. Nothing was saved yet. Look at them and press Save again.", 409, { conflict, share: sh });
    if (noAuto) return bad(noAuto, "price", "There is no auto price for this item. Please type Our price.");
    let ok = !c;
    if (c) {   // save, and read them again for the answer (or for the next try)
      let u;
      [u, s, r] = await db.batch([db.prepare(PRICES_SQL).bind(JSON.stringify(upd), Date.now(), s.results[0] ? s.results[0].v : null, c), ...read()]);
      ok = u.meta.changes === c;
    }
    if (!ok) continue;
    const share = shareOf(kvVal(s.results[0], SHARE)), costs = {}, auto = {};
    for (const p of r.results) { costs[p.id] = p.cost; auto[p.id] = p.auto !== 0; }
    return json({ ok: true, products: r.results.map(p => prodOut(p, share)), costs, auto, gone: [...ask.keys()].filter(id => !(id in costs)), saved: r.results.length, share });
  }
  return fail("Please press Save again.", 409);
}

// the categories and their kinds (the "Categories" admin tab). ren: kinds that were renamed, so their products follow.
async function saveCats(env, b) {
  const db = env.DB, L = b.cats, old = await getCats(db), oldK = new Set(old.map(c => c.k)), secKeys = (await getSecs(db)).map(s => s.k);
  if (!Array.isArray(L) || !L.length || L.length > MAX_CATS) return fail(`You can have 1 to ${MAX_CATS} categories.`);
  const out = [], steps = [];
  for (const [i, c] of L.entries()) {
    const n = clean(c && c.n, 30), col = typeof (c && c.c) === "string" && /^#[0-9a-f]{6}$/i.test(c.c) ? c.c.toLowerCase() : null;
    if (!n || n.length < 2) return fail("Each category needs a name.", 400, { cat: i, field: "n" });
    if (out.some(x => x.n.toLowerCase() === n.toLowerCase())) return fail(`Two categories are called "${n}".`, 400, { cat: i, field: "n" });
    if (!col) return fail("Please pick a colour.", 400, { cat: i, field: "c" });
    const T = Array.isArray(c.t) ? c.t : [];
    if (T.length > MAX_TYPES) return fail(`${n}: you can have up to ${MAX_TYPES} kinds.`, 400, { cat: i });
    const t = [];
    for (const x of T) {
      const v = clean(x, 30);
      if (!v) return fail(`${n}: a kind has no name (or a too long name).`, 400, { cat: i });
      if (t.some(y => y.toLowerCase() === v.toLowerCase())) return fail(`${n}: there are two "${v}".`, 400, { cat: i });
      t.push(v);
    }
    let k = c.k;
    if (k !== undefined && k !== null && k !== "") {
      if (!oldK.has(k) || out.some(x => x.k === k)) return fail("This category is not in the list any more. Please reload the page.", 400, { reload: true });
    } else {
      // a new category: a key from its name (letters and numbers), never one in use
      const base = n.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 16) || "cat";
      k = base; for (let j = 2; oldK.has(k) || out.some(x => x.k === k); j++) k = base + j;
    }
    // the tile photo; with none, the tile shows the photo of the most popular product
    const img = await picField(db, "c-" + k, c.i, steps);
    if (img === false) return fail("This photo could not be saved. Please try another photo.", 400, { cat: i, field: "i" });
    // the kind tile photos: {kind name: photo}; a kind with none shows the photo of its most popular product
    // no ti sent at all (an older page): keep the photos this category already has, following renamed kinds
    let TI = c.ti && typeof c.ti === "object" && !Array.isArray(c.ti) ? c.ti : {};
    const ti = {};
    if (c.ti === undefined) {
      const was = old.find(x => x.k === k), WT = (was && was.ti) || {};
      TI = { ...WT };
      for (const r of Array.isArray(b.ren) ? b.ren.slice(0, 200) : []) if (Array.isArray(r) && r[0] === k && Object.hasOwn(WT, r[1]) && !Object.hasOwn(WT, r[2])) TI[r[2]] = WT[r[1]];
    }
    for (const v of t) {
      const x = Object.prototype.hasOwnProperty.call(TI, v) ? TI[v] : "";
      if (x === "" || x === null || x === undefined) continue;
      const u = await kindPic(db, k, v, x, steps);
      if (u === false) return fail(`${n}: the photo of "${v}" could not be saved. Please try another photo.`, 400, { cat: i, field: "ti" });
      if (u) ti[v] = u;
    }
    const o = { k, n, c: col, t, i: img };
    if (Object.keys(ti).length) o.ti = ti;
    // the section; none sent (an older page): keep the one it has
    const s = secKeys.includes(c.s) ? c.s : (old.find(x => x.k === k) || {}).s;
    if (s) o.s = s;
    // o: the kinds that open as their own page, x: the kinds whose items all show on the category page.
    // None sent (an older page): keep the ones it has, following renamed kinds. A kind is only in one of the two.
    const kindList = f => {
      let l = Array.isArray(c[f]) ? c[f] : [];
      if (c[f] === undefined) {
        const was = (old.find(x => x.k === k) || {})[f], rn = Array.isArray(b.ren) ? b.ren.slice(0, 200) : [];
        if (Array.isArray(was)) l = was.map(v => { const r = rn.find(x => Array.isArray(x) && x[0] === k && x[1] === v); return r ? r[2] : v; });
      }
      return t.filter(v => l.includes(v));
    };
    const own = kindList("o"), outs = kindList("x").filter(v => !own.includes(v));
    if (own.length) o.o = own;
    if (outs.length) o.x = outs;
    out.push(o);
  }
  // photos of categories that were removed
  for (const c of old) if (!out.some(x => x.k === c.k)) steps.push(db.prepare("DELETE FROM pics WHERE k = ?").bind("c-" + c.k));
  // photos of kinds that were removed, renamed or have no photo now
  const kUsed = new Set(out.flatMap(c => Object.values(c.ti || {}).map(picKey)));
  for (const c of old) for (const u of Object.values(c.ti || {})) { const pk = picKey(u); if (pk && !kUsed.has(pk)) steps.push(db.prepare("DELETE FROM pics WHERE k = ?").bind(pk)); }
  // renamed kinds: [category key, old name, new name]
  const R = Array.isArray(b.ren) ? b.ren.slice(0, 200) : [], ren = [];
  for (const r of R) {
    if (!Array.isArray(r)) continue;
    const c = out.find(x => x.k === r[0]), from = clean(r[1], 60), to = clean(r[2], 30);
    if (c && from && to && from !== to && c.t.includes(to) && !ren.some(x => x[0] === c.k && x[1] === from)) ren.push([c.k, from, to]);
  }
  // what the products would have after the renames
  const rows = (await db.prepare("SELECT cat, type, COUNT(*) AS n FROM products GROUP BY cat, type").all()).results;
  for (const r of rows) {
    const c = out.find(x => x.k === r.cat), s = r.n > 1 ? "s" : "";
    if (!c) {
      const was = old.find(x => x.k === r.cat);
      return fail(`"${was ? was.n : r.cat}" still has ${r.n} product${s}. Move or delete them first.`, 400, { field: "cats" });
    }
    const ty = ren.find(x => x[0] === r.cat && x[1] === r.type)?.[2] ?? r.type;
    if (ty && !c.t.includes(ty)) return fail(`${c.n}: "${r.type}" still has ${r.n} product${s}. Move them to another kind first.`, 400, { field: "cats" });
  }
  for (const [k, from, to] of ren) steps.push(db.prepare("UPDATE products SET type = ? WHERE cat = ? AND type = ?").bind(to, k, from));
  steps.push(putKv(db, "cats", out));
  await db.batch(steps);
  let products;
  if (ren.length) { const sh = await getShare(db); products = (await allProducts(db)).map(p => prodOut(p, sh)); }
  return json({ ok: true, cats: out, products });
}

// the sections (Products & prices, Sections): name, colour, picture, order, on or off. A key never changes, so a new name moves nothing.
async function saveSecs(env, b) {
  const db = env.DB, L = b.secs, [old, cats] = await Promise.all([getSecs(db), getCats(db)]), out = [];
  if (!Array.isArray(L) || !L.length || L.length > MAX_SECS) return fail(`You can have 1 to ${MAX_SECS} sections.`);
  for (const [i, s] of L.entries()) {
    const n = clean(s && s.n, 24), c = s && typeof s.c === "string" && /^#[0-9a-f]{6}$/i.test(s.c) ? s.c.toLowerCase() : null;
    if (!n || n.length < 2) return fail("Each section needs a name (2 to 24 letters).", 400, { sec: i });
    if (out.some(x => x.n.toLowerCase() === n.toLowerCase())) return fail(`Two sections are called "${n}".`, 400, { sec: i });
    if (!c) return fail("Please pick a colour.", 400, { sec: i });
    let k = s.k;
    if (k !== undefined && k !== null && k !== "") {
      if (!old.some(x => x.k === k) || out.some(x => x.k === k)) return fail("This section is not in the list any more. Please reload the page.", 400, { reload: true });
    } else {
      const base = n.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 16) || "sec", used = x => [...old, ...out, ...L].some(y => y && y.k === x);
      k = base; for (let j = 2; used(k); j++) k = base + j;
    }
    const o = { k, n, c, i: typeof s.i === "string" && /^[a-z]{1,12}$/.test(s.i) ? s.i : "box" };
    if (s.off) o.off = 1;
    out.push(o);
  }
  // removed ones: only when nothing is in them. Their empty categories go to Grocery.
  const gone = old.filter(s => !out.some(x => x.k === s.k));
  let c2 = cats;
  if (gone.length) {
    const fix = gone.find(s => s.k === "grocery" || s.k === "cakes");
    if (fix) return fail(`"${fix.n}" can not be removed. Turn it Off instead.`, 400, { field: "secs" });
    const rows = (await db.prepare("SELECT cat, COUNT(*) AS n FROM products GROUP BY cat").all()).results;
    for (const s of gone) {
      const In = cats.filter(c => catSec(c, old) === s.k).map(c => c.k), n = rows.reduce((t, r) => t + (In.includes(r.cat) ? r.n : 0), 0);
      if (n) return fail(`"${s.n}" still has ${n} product${n > 1 ? "s" : ""}. Turn it Off, or move its categories to another section first.`, 400, { field: "secs" });
    }
    c2 = cats.map(c => gone.some(s => s.k === c.s) ? { ...c, s: "grocery" } : c);
  }
  await db.batch([putKv(db, "secs", out), ...(gone.length ? [putKv(db, "cats", c2)] : [])]);
  return json({ ok: true, secs: out, cats: c2 });
}

// Sinhala names. Only the names sent are changed (json_patch, in one step), so two quick saves never lose each other.
const SI_MAX = 80, MAX_SI = 4000;
async function saveSi(env, b) {
  const db = env.DB, S = b.set && typeof b.set === "object" && !Array.isArray(b.set) ? Object.entries(b.set) : [];
  if (!S.length || S.length > 300) return fail("Please send 1 to 300 names.");
  const set = new Map();
  for (const [en, v] of S) {
    const k = clean(en, 80);
    if (!k) return fail("This name could not be saved.");
    const t = v === null ? null : clean(v, SI_MAX);
    if (t === null && v !== null) return fail(`The Sinhala name of "${k}" is too long (up to ${SI_MAX} letters).`);
    set.set(k.toLowerCase(), t);
  }
  const old = await getKv(db, "si", {});
  if (Object.keys(old).length + set.size > MAX_SI) return fail("There are too many Sinhala names.");
  await db.prepare("INSERT INTO kv (k, v) VALUES ('si', json_patch('{}', ?1)) ON CONFLICT(k) DO UPDATE SET v = json_patch(kv.v, ?1)")
    .bind(JSON.stringify(Object.fromEntries(set))).run();
  return json({ ok: true, si: await getKv(db, "si", {}) });
}

// One product ({id}) or many at once ({ids}). D1 takes up to 100 values in one query, so the ids go in groups of 100.
async function deleteProduct(env, b) {
  const db = env.DB, many = Array.isArray(b.ids);
  if (many && (b.ids.length < 1 || b.ids.length > 500)) return fail("Choose from 1 to 500 products.", 400);
  const ids = [...new Set((many ? b.ids : [b.id]).map(v => int(v, 1, 1e15)))];
  if (ids.includes(null)) return fail("Not found.", 404);
  const steps = [];
  for (let i = 0; i < ids.length; i += 100) {
    const g = ids.slice(i, i + 100), q = g.map(() => "?").join(",");
    steps.push(db.prepare(`DELETE FROM products WHERE id IN (${q})`).bind(...g));
    steps.push(db.prepare(`DELETE FROM pics WHERE k IN (${q})`).bind(...g.map(id => "p-" + id)));
  }
  const out = await db.batch(steps);
  let n = 0;
  for (let i = 0; i < out.length; i += 2) n += (out[i].meta && out[i].meta.changes) || 0;
  return json({ ok: true, n });
}

// Move products to another category together: {ids, cat}. A kind the new category does not have is taken off.
async function moveProducts(env, b) {
  const db = env.DB;
  if (!Array.isArray(b.ids) || b.ids.length < 1 || b.ids.length > 500) return fail("Choose from 1 to 500 products.", 400);
  const ids = [...new Set(b.ids.map(v => int(v, 1, 1e15)))];
  if (ids.includes(null)) return fail("Not found.", 404);
  const [cats, sh] = await Promise.all([getCats(db), getShare(db)]), c = cats.find(x => x.k === b.cat);
  if (!c) return fail("This category is not there any more. Please reload the page.", 409, { field: "cat", reload: true });
  const steps = [];
  for (let i = 0; i < ids.length; i += 90) {
    const g = ids.slice(i, i + 90);
    steps.push(db.prepare(
      "UPDATE products SET cat = ?1, type = CASE WHEN type IN (SELECT value FROM json_each(?2)) THEN type ELSE '' END " +
      `WHERE cat <> ?1 AND id IN (${g.map((_, n) => "?" + (n + 3)).join(",")})`
    ).bind(c.k, JSON.stringify(c.t), ...g));
  }
  const out = await db.batch(steps), n = out.reduce((s, r) => s + ((r.meta && r.meta.changes) || 0), 0), on = new Set(ids);
  return json({ ok: true, n, products: (await allProducts(db)).filter(p => on.has(p.id)).map(p => prodOut(p, sh)) });
}

// a photo field of a pack or the home page: the same photo (its /api/pic url), a new photo, or "" (none)
async function picField(db, k, v, steps) {
  if (v === "" || v === undefined || v === null) { steps.push(db.prepare("DELETE FROM pics WHERE k = ?").bind(k)); return ""; }
  if (isPic(v)) { const ver = Date.now(); steps.push(putPic(db, k, v, ver)); return picUrl(k, ver); }
  const m = typeof v === "string" && v.match(/^\/api\/pic\/([a-z0-9-]+)\?v=(\d{1,15})$/);
  if (m && m[1] === k) {
    const row = await db.prepare("SELECT v FROM pics WHERE k = ?").bind(k).first();
    if (row) return picUrl(k, row.v);
    return "";
  }
  return false;
}

// the key of a photo from its /api/pic url
const picKey = u => (typeof u === "string" && (u.match(/^\/api\/pic\/([a-z0-9-]+)\?v=\d{1,15}$/) || [])[1]) || "";
// a short key from a kind's name (kind names can have any letters)
const kindKey = (k, v) => { let h = 2166136261; for (const ch of v.toLowerCase()) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return "t-" + k + "-" + h.toString(36); };
// a kind tile photo: a new photo, the same photo, or the photo of this kind before it was renamed
async function kindPic(db, k, v, x, steps) {
  const key = kindKey(k, v);
  if (isPic(x)) { const ver = Date.now(); steps.push(putPic(db, key, x, ver)); return picUrl(key, ver); }
  const was = picKey(x);
  if (!was || !was.startsWith("t-" + k + "-")) return false;
  const row = await db.prepare("SELECT data, v FROM pics WHERE k = ?").bind(was).first();
  if (!row) return "";
  if (was === key) return picUrl(key, row.v);
  const ver = Date.now(); steps.push(putPic(db, key, row.data, ver)); return picUrl(key, ver);
}

async function savePacks(env, b) {
  const db = env.DB, list = b.packs;
  if (!Array.isArray(list) || list.length > MAXP) return fail(`You can have up to ${MAXP} packs.`);
  const ids = new Set((await db.prepare("SELECT id FROM products").all()).results.map(r => r.id));
  const out = [], steps = [], seen = new Set();
  for (const [i, pk] of list.entries()) {
    const id = int(pk && pk.id, 1, 1e15), name = clean(pk && pk.name, 60), desc = clean(pk && pk.desc, 200);
    if (id === null || seen.has(id)) return fail("Please check the packs.", 400, { pack: i });
    seen.add(id);
    if (!name) return fail("Each pack needs a name.", 400, { pack: i, field: "name" });
    if (desc === null) return fail("Please use a shorter pack text.", 400, { pack: i, field: "desc" });
    if (!Array.isArray(pk.items) || !pk.items.length || pk.items.length > 40) return fail("Each pack needs at least one product.", 400, { pack: i });
    const items = [];
    for (const it of pk.items) {
      const pid = Array.isArray(it) ? int(it[0], 1, 1e15) : null, q = Array.isArray(it) ? int(it[1], 1, MAXQ) : null;
      if (pid === null || q === null || !ids.has(pid)) return fail("A product in a pack is not in the list any more.", 400, { pack: i, reload: true });
      if (!items.some(x => x[0] === pid)) items.push([pid, q]);
    }
    const img = await picField(db, "k-" + id, pk.img, steps);
    if (img === false) return fail("This photo could not be saved. Please try another photo.", 400, { pack: i, field: "img" });
    out.push({ id, name, desc, items, img });
  }
  // photos of packs that were removed
  const old = await getKv(db, "packs", []);
  for (const pk of old) if (!seen.has(pk.id)) steps.push(db.prepare("DELETE FROM pics WHERE k = ?").bind("k-" + pk.id));
  steps.push(putKv(db, "packs", out));
  await db.batch(steps);
  return json({ ok: true, packs: out });
}

// the shop ad: on/off, photo and/or title, where a tap goes, colour, first and last day.
// k is "ad" (also the photo key and the start of the field names)
async function promo(db, x, k, name, steps) {
  const a = x && typeof x === "object" ? x : {}, DAY = /^\d{4}-\d{2}-\d{2}$/;
  const h = clean(a.h || "", 60), p = clean(a.p || "", 140);
  if (h === null) return fail(name + ": please use a shorter title.", 400, { field: k + "H" });
  if (p === null) return fail(name + ": please use a shorter text.", 400, { field: k + "P" });
  const from = DAY.test(a.from || "") ? a.from : "", to = DAY.test(a.to || "") ? a.to : "";
  if (from && to && to < from) return fail(name + ": the last day is before the first day.", 400, { field: k + "To" });
  const keys = await catKeys(db);
  const go = a.go === "products" || a.go === "offers" || (typeof a.go === "string" && keys.includes(a.go.slice(4)) && a.go.startsWith("cat:")) ? a.go : "";
  const col = ["lime", "yel", "red", "grn"].includes(a.col) ? a.col : "lime";
  const img = await picField(db, k, a.img, steps);
  if (img === false) return fail(name + ": the photo could not be saved. Please try another photo.", 400, { field: k + "Img" });
  if (a.on && !img && !h) return fail(name + ": add a photo or a title, or turn it off.", 400, { field: k + "H" });
  return { on: !!a.on, img, h, p, go, col, from, to };
}
// one event poster (i = 0, 1 or 2): on/off, poster photo, a name (only for screen readers),
// where a tap goes (a part of the shop, or a web link), first and last day
async function evPost(db, x, i, steps) {
  const a = x && typeof x === "object" ? x : {}, k = "ev" + i, N = "Poster " + (i + 1) + ": ", DAY = /^\d{4}-\d{2}-\d{2}$/;
  const h = clean(a.h || "", 60);
  if (h === null) return fail(N + "please use a shorter name.", 400, { field: k + "H" });
  const from = DAY.test(a.from || "") ? a.from : "", to = DAY.test(a.to || "") ? a.to : "";
  if (from && to && to < from) return fail(N + "the last day is before the first day.", 400, { field: k + "To" });
  const keys = await catKeys(db);
  const go = a.go === "link" || a.go === "products" || a.go === "offers" || (typeof a.go === "string" && a.go.startsWith("cat:") && keys.includes(a.go.slice(4))) ? a.go : "";
  let link = "";
  if (go === "link") {
    const t = typeof a.link === "string" ? a.link.trim() : "";
    let u = null;
    if (t && t.length <= 500) try { u = new URL(t); } catch { u = null; }
    if (!u || (u.protocol !== "https:" && u.protocol !== "http:") || u.href.length > 600)
      return fail(N + "please enter a full link that starts with https://", 400, { field: k + "Link" });
    link = u.href;
  }
  const img = await picField(db, k, a.img, steps);
  if (img === false) return fail(N + "the photo could not be saved. Please try another photo.", 400, { field: k + "Img" });
  if (a.on && !img) return fail(N + "add a poster photo, or turn it off.", 400, { field: k + "Img" });
  return { on: !!a.on, img, h, go, link, from, to };
}
// a Sri Lankan mobile number as 07XXXXXXXX; "" when empty, null when it is not a mobile number
function waNum(v) {
  let d = String(v ?? "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("94")) d = "0" + d.slice(2);
  else if (d.length === 9) d = "0" + d;
  return /^07\d{8}$/.test(d) ? d : null;
}
async function saveSite(env, b) {
  const db = env.DB, s = b.site || {}, steps = [];
  const heroH = clean(s.heroH, 120), heroP = clean(s.heroP || "", 300), freeOver = int(s.freeOver, 0, 1e6);
  // a page from before the minimum order setting does not send it: keep the saved one
  const minOrder = s.minOrder === undefined ? minOf(await getKv(db, "site", SITE)) : int(s.minOrder, 0, 1e6);
  if (!heroH) return fail("Enter the big title.", 400, { field: "heroH" });
  if (heroP === null) return fail("Please use a shorter text.", 400, { field: "heroP" });
  if (freeOver === null) return fail("Free delivery amount: 0 to 1,000,000.", 400, { field: "freeOver" });
  if (minOrder === null) return fail("Minimum order: 0 to 1,000,000.", 400, { field: "minOrder" });
  // WhatsApp chat number for the green button. A page from before this setting does not send it: keep the saved one
  // the festival look; an older admin page that does not send it keeps what is saved
  const fest = s.fest === undefined ? ((await getKv(db, "site", SITE)).fest || "") : (["xmas", "ny"].includes(s.fest) ? s.fest : "");
  const wa = s.wa === undefined ? ((await getKv(db, "site", SITE)).wa || "") : waNum(s.wa);
  if (wa === null) return fail("Enter a Sri Lankan mobile number, like 077 123 4567, or leave it empty.", 400, { field: "wa" });
  // the 5 photos in the big green box: 5 places {id, img}. id 0 = automatic, img "" = the item's own photo.
  // The key of an own photo follows the item (hs-<id>), so two places can be swapped. A page from before this setting does not send them: keep the saved ones
  const hstOld = (await getKv(db, "site", SITE)).hst || [];
  let hst = hstOld;
  if (s.hst !== undefined) {
    const L = Array.isArray(s.hst) ? s.hst.slice(0, 5) : [], ids = L.map(x => int(x && x.id, 0, 1e9) || 0);
    const real = new Set((await db.prepare("SELECT id FROM products WHERE id IN (SELECT value FROM json_each(?1))").bind(JSON.stringify(ids)).all()).results.map(r => r.id));
    hst = [];
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      // an item that was deleted, or is in two places: automatic
      if (!real.has(id) || hst.some(x => x.id === id)) { hst.push({ id: 0, img: "" }); continue; }
      const img = await picField(db, "hs-" + id, L[i].img, steps);
      if (img === false) return fail("Photo " + (i + 1) + " in the green box could not be saved. Please try another photo.", 400, { field: "hst" + i });
      hst.push({ id, img });
    }
    for (const x of hstOld) if (x.id && !hst.some(y => y.id === x.id)) steps.push(db.prepare("DELETE FROM pics WHERE k = ?").bind("hs-" + x.id));
  }
  const heroImg = await picField(db, "hero", s.heroImg, steps);
  if (heroImg === false) return fail("This photo could not be saved. Please try another photo.", 400, { field: "heroImg" });
  // the shop ad (under the big green box)
  const ad = await promo(db, s.ad, "ad", "Ad", steps);
  if (ad instanceof Response) return ad;
  // up to 3 event posters (under Popular products). Always 3 places, because the photo key follows the place (ev0, ev1, ev2)
  const E = Array.isArray(s.evs) ? s.evs : [];
  if (E.length > 3) return fail("You can have up to 3 event posters.", 400);
  const evs = [];
  for (let i = 0; i < 3; i++) {
    const e = await evPost(db, E[i], i, steps);
    if (e instanceof Response) return e;
    evs.push(e);
  }
  steps.push(db.prepare("DELETE FROM pics WHERE k = ?").bind("ev")); // the photo of the old single event post
  const site = { heroH, heroP, heroImg, hst, freeOver, minOrder, wa, fest, ad, evs };
  steps.push(putKv(db, "site", site));
  await db.batch(steps);
  return json({ ok: true, site });
}

async function saveDelivery(env, b) {
  const A = b.areas, S = b.slots;
  if (!Array.isArray(A) || !A.length || A.length > MAX_AREAS) return fail("Please check the delivery areas.");
  if (!Array.isArray(S) || !S.length || S.length > MAX_SLOTS) return fail(`You can have up to ${MAX_SLOTS} time slots.`);
  const areas = [], slots = [];
  for (const [i, a] of A.entries()) {
    const name = clean(a && a.name, 40), fee = int(a && a.fee, 0, 1e5), days = int(a && a.days, 1, 3);
    const at = inLanka(a && a.lat, a && a.lng), km = Number(a && a.km);
    if (!name || fee === null || days === null) return fail("Please check the delivery areas.", 400, { area: i });
    if (!at) return fail(`Tap the map to set where ${name} is.`, 400, { area: i });
    if (!(km >= 0.3 && km <= 20)) return fail("The size of an area must be 0.3 to 20 km.", 400, { area: i });
    if (areas.some(x => x.name === name)) return fail("Two areas have the same name.", 400, { area: i });
    areas.push({ name, fee, days, on: !!a.on, lat: at.lat, lng: at.lng, km: Math.round(km * 10) / 10 });
  }
  for (const [i, s] of S.entries()) {
    const name = clean(s && s.name, 40), time = clean(s && s.time, 30);
    if (!name || !time) return fail("Please check the time slots.", 400, { slot: i });
    if (slots.some(x => x.name === name)) return fail("Two time slots have the same name.", 400, { slot: i });
    const max = s.max === undefined || s.max === null || s.max === "" ? 0 : int(s.max, 0, 999);
    if (max === null) return fail("Max orders: 0 to 999 (0 = no limit).", 400, { slot: i });
    slots.push({ name, time, on: !!s.on, max });
  }
  if (!areas.some(x => x.on) || !slots.some(x => x.on)) return fail("Keep at least one area and one time slot On, so customers can order.");
  await env.DB.batch([putKv(env.DB, "areas", areas), putKv(env.DB, "slots", slots)]);
  return json({ ok: true, areas, slots });
}

async function setStatus(env, b) {
  const db = env.DB, no = String(b.no || ""), to = int(b.status, 0, 4), from = int(b.from, 0, 4);
  if (!/^KD\d{6}$/.test(no) || to === null) return fail("Not found.", 404);
  const row = await db.prepare("SELECT no, status, data, phone FROM orders WHERE no = ?").bind(no).first();
  const o = row && orderOut(row);
  if (!o) return fail("This order was not found.", 404);
  if (from !== null && from !== row.status) return fail("This order was changed on another phone. Showing the latest.", 409, { reload: true });
  const ms = Date.now();
  let moves = [];
  if (to === 4) {
    if (row.status !== 4) {
      o.hist.push([4, ms]);
      moves = [...takenOf(o)];      // the items go back to the stock
      o.stk = [];
    }
  } else if (row.status === 4) {
    // a cancelled order comes back: take its items from the stock again
    const prods = new Map((await allProducts(db)).map(p => [p.id, p]));
    const stk = [];
    for (const it of o.items || []) {
      const p = prods.get(it[0]);
      if (!p || !counted(p)) continue;
      if (it[3] > p.stock) return fail(`Not enough stock of ${p.name} (${p.stock} left). Add stock first, or change the items.`, 409);
      stk.push([p.id, it[3]]);
    }
    moves = stk.map(([id, q]) => [id, -q]);
    o.stk = stk;
    delete o.cby;
    o.hist = o.hist.filter(([x]) => x <= to);
  }
  else if (to > row.status) for (let s = row.status + 1; s <= to; s++) o.hist.push([s, ms]);
  else o.hist = o.hist.filter(([x]) => x <= to);
  o.status = to;
  // the wallet: what this change takes from the customer's wallet (it must be there)
  const need = row.phone !== "deleted" ? walPart(o, row.status) - walPart(o, to) : 0;
  const r = await saveOrder(db, row, o, moves, { k: row.phone, n: need });
  if (r === "stock") return fail("Not enough stock to bring this order back. Add stock first.", 409, { reload: true });
  if (r === "wallet") return fail(row.status === 3
    ? `The customer already used the ${rsC(need)} this order added to their wallet, so it can not be moved back from Delivered.`
    : `This order needs ${rsC(need)} from the customer's wallet, and the wallet does not have it now. Make a new order instead.`, 409);
  if (r !== "ok") return fail("This order was changed on another phone. Showing the latest.", 409, { reload: true });
  return json({ ok: true, order: o });
}

// the admin changes an order's items (a product is out, or the customer called).
// Items already in the order keep the price of the day it was ordered; new items get today's price.
// The delivery fee follows the same rule as when it was ordered (free over the free delivery amount).
async function editItems(env, b) {
  const db = env.DB, no = String(b.no || ""), from = int(b.from, 0, 4);
  if (!/^KD\d{6}$/.test(no)) return fail("Not found.", 404);
  if (!Array.isArray(b.items) || !b.items.length) return fail("Keep at least one item. To stop the order, tap Cancel order.");
  const want = new Map();
  for (const it of b.items) {
    const id = Array.isArray(it) ? int(it[0], 1, 1e15) : null, q = Array.isArray(it) ? int(it[1], 1, MAXQ) : null;
    if (id === null || q === null) return fail(`Please check the quantities (1 to ${MAXQ}).`);
    want.set(id, Math.min(MAXQ, (want.get(id) || 0) + q));
  }
  if (want.size > MAX_ITEMS) return fail("Too many different products in one order.");
  const row = await db.prepare("SELECT no, status, data FROM orders WHERE no = ?").bind(no).first();
  const o = row && orderOut(row);
  if (!o) return fail("This order was not found.", 404);
  if (from !== null && from !== row.status) return fail("This order was changed on another phone. Showing the latest.", 409, { reload: true });
  if (row.status >= 3) return fail("This order is already " + (row.status === 3 ? "delivered" : "cancelled") + ". Its items can not be changed now.", 409, { reload: true });
  const was = new Map((o.items || []).map(it => [it[0], it]));
  let prods = null, sh = null;
  const items = [];
  let sub = 0, disc = 0, wal = 0;
  for (const [id, q] of want) {
    let it = was.get(id);
    if (it) it = [it[0], it[1], it[2], q, it[4], it[5] || 0, it[6] || 0];
    else {
      if (!prods) { const [all, s] = await Promise.all([allProducts(db), getShare(db)]); prods = new Map(all.map(p => [p.id, p])); sh = s; }
      const p = prods.get(id);
      if (!p) return fail("A product you added is no longer sold.", 409, { reload: true });
      if (p.out) return fail(`${p.name} is out of stock.`, 400);
      it = [p.id, p.loose ? fullN(p) + " (Loose)" : fullN(p), p.size, q, p.price, wasOf(p), walOf(p, sh)];
      if (p.cost > 0) { if (!o.ic || typeof o.ic !== "object") o.ic = {}; o.ic[p.id] = p.cost; }
    }
    items.push(it);
    sub += q * it[4]; wal += q * (it[6] || 0);
    if (it[5] > it[4]) disc += q * (it[5] - it[4]);
  }
  // older orders did not keep the area fee and the free delivery amount: use the area's fee and today's amount
  let base = int(o.areaFee, 0, 1e5), free = int(o.freeOver, 0, 1e6);
  if (base === null || free === null) {
    const [areas, site] = await Promise.all([getAreas(db), getKv(db, "site", SITE)]);
    if (free === null) free = int(site.freeOver, 0, 1e6) || 0;
    if (base === null) base = o.fee || (areas.find(a => a.name === o.area) || {}).fee || 0;
  }
  const fee = free > 0 && sub >= free ? 0 : base;
  // wallet money used: not more than the new bill (the rest goes back to the wallet)
  const wuse = Math.min(+o.wuse || 0, (sub + fee) * 100);
  // stock: take (or put back) only the change. Items ordered before the stock was counted are not taken.
  const oldQ = new Map((o.items || []).map(it => [it[0], it[3]])), taken = takenOf(o), moves = [], stk = [];
  const ids = new Set([...want.keys(), ...taken.keys()]);
  const cnt = new Map((await allProducts(db)).filter(counted).map(p => [p.id, p]));
  for (const id of ids) {
    const was = taken.get(id) || 0, p = cnt.get(id);
    const now = p ? Math.max(0, was + (want.get(id) || 0) - (oldQ.get(id) || 0)) : 0;
    if (p && now - was > p.stock) return fail(`Only ${p.stock} more of ${p.name} in stock.`, 400);
    if (now !== was) moves.push([id, was - now]);
    if (now) stk.push([id, now]);
  }
  o.stk = stk;
  if (o.ic && typeof o.ic === "object") for (const k of Object.keys(o.ic)) if (!want.has(+k)) delete o.ic[k];
  if (o.was == null) o.was = o.total;          // the total when the customer ordered
  o.ed = [...(Array.isArray(o.ed) ? o.ed : []), Date.now()].slice(-20);   // when the items were changed
  Object.assign(o, { items, sub, disc, fee, wal, wuse, total: sub + fee - wuse / 100, areaFee: base, freeOver: free });
  const r = await saveOrder(db, row, o, moves);
  if (r === "stock") return fail("Not enough stock for this change. Please check the quantities.", 409, { reload: true });
  if (r !== "ok") return fail("This order was changed on another phone. Showing the latest.", 409, { reload: true });
  return json({ ok: true, order: o });
}

// the customer cancels their own order. Only while it is Placed (after that the shop is packing it: call the shop).
async function cancelMine(env, me, b) {
  const db = env.DB, no = String(b.no || "");
  if (!/^KD\d{6}$/.test(no)) return fail("This order was not found.", 404);
  const row = await db.prepare("SELECT no, status, data FROM orders WHERE no = ? AND phone = ?").bind(no, me.key).first();
  const o = row && orderOut(row);
  if (!o) return fail("This order was not found.", 404);
  if (row.status === 4) return json({ ok: true, order: pubOrder(o) });
  if (row.status !== 0) return fail("The shop is already packing this order. Please call the shop to cancel it.", 409, { reload: true });
  const moves = [...takenOf(o)];
  o.hist.push([4, Date.now()]);
  o.status = 4; o.cby = "customer"; o.stk = [];
  const r = await saveOrder(db, row, o, moves);
  if (r !== "ok") return fail("This order was just changed by the shop. Please try again.", 409, { reload: true });
  return json({ ok: true, order: pubOrder(o) });
}

// the shop got the cash of these delivered orders from the driver (undo: take the mark off again)
async function cashIn(env, b) {
  const db = env.DB, nos = Array.isArray(b.nos) ? [...new Set(b.nos.map(String))] : [];
  if (!nos.length || nos.length > 500 || !nos.every(n => /^KD\d{6}$/.test(n))) return fail("Please choose the orders again.", 400, { reload: true });
  const at = Date.now(), steps = [];
  for (let i = 0; i < nos.length; i += 90) {
    const part = nos.slice(i, i + 90), q = part.map(() => "?").join(",");
    steps.push(b.undo
      ? db.prepare(`UPDATE orders SET data = json_remove(data, '$.cashIn') WHERE no IN (${q}) AND json_extract(data, '$.cashIn') IS NOT NULL`).bind(...part)
      : db.prepare(`UPDATE orders SET data = json_set(data, '$.cashIn', ?) WHERE no IN (${q}) AND status = 3 AND json_extract(data, '$.pay') = ? AND json_extract(data, '$.cashIn') IS NULL`).bind(at, ...part, PAY));
  }
  const r = await db.batch(steps);
  return json({ ok: true, n: r.reduce((s, x) => s + (x.meta.changes || 0), 0), at });
}

// ---------- report (worked out by the database, so every order counts) ----------
// Orders count from the day they were placed. Driver cash counts on the day it was delivered.
// Cash with drivers: delivered cash orders that the shop has not marked as received (from the day this started).
const CASH_FROM = Date.UTC(2026, 11, 6, 18, 30);   // 7 Dec 2026, 00:00 in Sri Lanka
const DONE_AT = "COALESCE((SELECT MAX(json_extract(h.value, '$[1]')) FROM json_each(data, '$.hist') h WHERE json_extract(h.value, '$[0]') = 3), created)";
// "Reset": the report counts from that moment. Only the times are kept (kv "repfrom", newest last), so undo
// goes back to the reset before it, or to all orders. Cash still with drivers and the wallets now are never reset.
const resetList = v => { const a = kvVal(v == null ? null : { v }, []); return Array.isArray(a) ? a.filter(Number.isFinite) : []; };
const resetRow = async db => (await db.prepare("SELECT v FROM kv WHERE k = 'repfrom'").first())?.v ?? null;
async function resetReport(env, b) {
  const db = env.DB, v = await resetRow(db), list = resetList(v), last = list[list.length - 1] || 0;
  const late = () => fail("The report was just changed on another device. Please check it and try again.", 409, { reload: true });
  if (Number(b.was || 0) !== last || (b.undo && !last)) return late();
  const next = b.undo ? list.slice(0, -1) : [...list, Date.now()].slice(-24);
  const r = await db.prepare("INSERT INTO kv (k, v) VALUES ('repfrom', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v WHERE kv.v = ?").bind(JSON.stringify(next), v ?? "").run();
  if (!r.meta.changes) return late();
  return json({ ok: true, reset: next[next.length - 1] || 0 });
}
async function report(env, url) {
  const db = env.DB, asked = int(Number(url.searchParams.get("from") || 0), 0, 1e14);
  if (asked === null) return fail("Please choose the time again.");
  const list = resetList(await resetRow(db)), reset = list[list.length - 1] || 0, from = Math.max(asked, reset);
  const ok = "created >= ? AND status != 4";
  const [t, top, prof, days, cash, held, wn] = await db.batch([
    db.prepare(`SELECT SUM(status != 4) AS n, SUM(status = 4) AS cx,
      SUM(CASE WHEN status != 4 THEN json_extract(data, '$.total') END) AS sales,
      SUM(CASE WHEN status != 4 THEN COALESCE(json_extract(data, '$.sub'), json_extract(data, '$.total') - COALESCE(json_extract(data, '$.fee'), 0)) END) AS items,
      SUM(CASE WHEN status != 4 THEN json_extract(data, '$.fee') END) AS fees,
      SUM(CASE WHEN status != 4 THEN json_extract(data, '$.disc') END) AS disc,
      SUM(status = 3) AS dn, SUM(CASE WHEN status = 3 THEN json_extract(data, '$.total') END) AS dt,
      SUM(status < 3) AS opn, SUM(CASE WHEN status < 3 THEN json_extract(data, '$.total') END) AS ot,
      TOTAL(CASE WHEN status = 3 THEN json_extract(data, '$.wal') END) AS wg, TOTAL(CASE WHEN status != 4 THEN json_extract(data, '$.wuse') END) AS wu
      FROM orders WHERE created >= ?`).bind(from),
    db.prepare(`SELECT json_extract(i.value, '$[0]') AS pid, MAX(json_extract(i.value, '$[1]')) AS name, MAX(json_extract(i.value, '$[2]')) AS size,
      SUM(json_extract(i.value, '$[3]')) AS q, SUM(json_extract(i.value, '$[3]') * json_extract(i.value, '$[4]')) AS t
      FROM orders o, json_each(o.data, '$.items') i WHERE o.${ok.replace("status", "o.status")} GROUP BY pid ORDER BY q DESC, t DESC LIMIT 10`).bind(from),
    // the cost of one: what it was when ordered, or today's cost for older orders
    db.prepare(`SELECT SUM(CASE WHEN c > 0 THEN q * pr END) AS sales, SUM(CASE WHEN c > 0 THEN q * c END) AS cost, SUM(c IS NULL OR c <= 0) AS miss, COUNT(*) AS lines FROM (
      SELECT json_extract(i.value, '$[3]') AS q, json_extract(i.value, '$[4]') AS pr,
        COALESCE(json_extract(o.data, '$.ic."' || json_extract(i.value, '$[0]') || '"'), p.cost) AS c
      FROM orders o, json_each(o.data, '$.items') i LEFT JOIN products p ON p.id = json_extract(i.value, '$[0]')
      WHERE o.created >= ? AND o.status != 4)`).bind(from),
    db.prepare(`SELECT date((created + 19800000) / 1000, 'unixepoch') AS d, COUNT(*) AS n, SUM(json_extract(data, '$.total')) AS t
      FROM orders WHERE ${ok} GROUP BY d ORDER BY d DESC LIMIT 400`).bind(from),
    db.prepare(`SELECT drv, MAX(dn) AS name, COUNT(*) AS n, SUM(t) AS t FROM (
      SELECT json_extract(data, '$.drv') AS drv, json_extract(data, '$.drvName') AS dn, json_extract(data, '$.total') AS t, ${DONE_AT} AS at
      FROM orders WHERE status = 3 AND json_extract(data, '$.pay') = ? AND created >= ?) WHERE at >= ? GROUP BY drv ORDER BY t DESC`)
      .bind(PAY, Math.max(0, from - 14 * 86400000), from),
    db.prepare(`SELECT no, json_extract(data, '$.drv') AS drv, json_extract(data, '$.drvName') AS name, json_extract(data, '$.total') AS t, ${DONE_AT} AS at
      FROM orders WHERE status = 3 AND json_extract(data, '$.pay') = ? AND json_extract(data, '$.drv') IS NOT NULL
      AND json_extract(data, '$.cashIn') IS NULL AND created >= ? ORDER BY created LIMIT 2000`).bind(PAY, CASH_FROM),
    // all the customers' wallets now
    db.prepare(`SELECT TOTAL(CASE WHEN status = 3 THEN json_extract(data, '$.wal') END) - TOTAL(CASE WHEN status != 4 THEN json_extract(data, '$.wuse') END) AS b
      FROM orders WHERE phone != 'deleted'`)
  ]);
  const T = t.results[0] || {}, P = prof.results[0] || {}, n0 = v => +v || 0;
  const hm = new Map();
  for (const x of held.results) {
    const c = hm.get(x.drv) || { drv: x.drv, name: x.name || "", n: 0, t: 0, nos: [], old: x.at };
    c.n++; c.t += n0(x.t); if (c.nos.length < 500) c.nos.push(x.no); c.old = Math.min(c.old, x.at);
    hm.set(x.drv, c);
  }
  return json({ ok: true, r: {
    reset, n: n0(T.n), cx: n0(T.cx), sales: n0(T.sales), items: n0(T.items), fees: n0(T.fees), disc: n0(T.disc),
    dl: { n: n0(T.dn), t: n0(T.dt) }, open: { n: n0(T.opn), t: n0(T.ot) },
    top: top.results.map(x => ({ id: x.pid, nm: x.name + (x.size ? " · " + x.size : ""), q: n0(x.q), t: n0(x.t) })),
    profit: { sales: n0(P.sales), cost: n0(P.cost), miss: n0(P.miss), lines: n0(P.lines) },
    days: days.results.map(x => ({ d: x.d, n: n0(x.n), t: n0(x.t) })),
    cash: cash.results.map(x => ({ drv: x.drv, name: x.name || "", n: n0(x.n), t: n0(x.t) })),
    held: [...hm.values()].sort((a, b) => b.t - a.t),
    wal: { given: Math.round(n0(T.wg)), used: Math.round(n0(T.wu)), now: Math.round(n0(wn.results[0]?.b)) }   // cents
  } });
}

// ---------- routes ----------
const noAdmin = () => fail("Please log in as the shop admin.", 401, { admin: true });
const noUser = () => fail("Please log in again.", 401, { restart: true });

// ----- the shop server (services/shop): products, photos and settings -----
export async function shopGet(req, env, url) {
  const p = url.pathname, db = env.DB;
  if (p.startsWith("/api/pic/")) return servePic(env, url);
  if (p === "/api/shop") return json(await shopData(db));
  if (p === "/api/admin/costs") {
    if (!await currentAdmin(req, env)) return noAdmin();
    const [rows, share] = await Promise.all([db.prepare("SELECT id, cost, auto FROM products WHERE cost > 0 OR auto = 0").all(), getShare(db)]);
    const R = rows.results;
    return json({ ok: true, costs: Object.fromEntries(R.filter(r => r.cost > 0).map(r => [r.id, r.cost])), manual: R.filter(r => r.auto === 0).map(r => r.id), share });
  }
  return null;
}

export async function shopPost(req, env, url, body) {
  const p = url.pathname;
  if (!p.startsWith("/api/admin/")) return null;
  if (!await currentAdmin(req, env)) return noAdmin();
  if (p === "/api/admin/product") return saveProduct(env, body);
  if (p === "/api/admin/product/delete") return deleteProduct(env, body);
  if (p === "/api/admin/product/move") return moveProducts(env, body);
  if (p === "/api/admin/packs") return savePacks(env, body);
  if (p === "/api/admin/cats") return saveCats(env, body);
  if (p === "/api/admin/secs") return saveSecs(env, body);
  if (p === "/api/admin/si") return saveSi(env, body);
  if (p === "/api/admin/site") return saveSite(env, body);
  if (p === "/api/admin/delivery") return saveDelivery(env, body);
  if (p === "/api/admin/share") return saveShare(env, body);
  if (p === "/api/admin/products/bulk") return bulkProducts(env, body);
  if (p === "/api/admin/prices") return savePrices(env, body);
  return null;
}

// ----- the orders server (services/orders): orders, the wallet and the money report -----
// me() gives the logged-in customer or null
export async function ordersGet(req, env, url, me) {
  const p = url.pathname, db = env.DB;
  if (p === "/api/orders/mine") {
    const u = await me();
    if (!u) return noUser();
    const rows = (await db.prepare("SELECT no, status, data FROM orders WHERE phone = ? ORDER BY created DESC LIMIT 50").bind(u.key).all()).results;
    return json({ ok: true, orders: rows.map(orderOut).filter(Boolean).map(pubOrder) });
  }
  if (p === "/api/wallet") {
    const u = await me();
    if (!u) return noUser();
    const [b, h] = await db.batch([
      db.prepare(`SELECT (${BAL}) AS b`).bind(u.key),
      db.prepare("SELECT no, status, created, json_extract(data, '$.wal') AS wal, json_extract(data, '$.wuse') AS wuse FROM orders " +
        "WHERE phone = ? AND (json_extract(data, '$.wal') > 0 OR json_extract(data, '$.wuse') > 0) ORDER BY created DESC LIMIT 30").bind(u.key)
    ]);
    return json({ ok: true, bal: Math.round(+b.results[0]?.b || 0),
      hist: h.results.map(x => ({ no: x.no, st: x.status, at: x.created, wal: +x.wal || 0, use: +x.wuse || 0 })) });
  }
  if (p === "/api/admin/orders") {
    if (!await currentAdmin(req, env)) return noAdmin();
    const rows = (await db.prepare("SELECT no, status, data FROM orders ORDER BY created DESC LIMIT 300").all()).results;
    return json({ ok: true, orders: rows.map(orderOut).filter(Boolean) });
  }
  if (p === "/api/admin/report") return await currentAdmin(req, env) ? report(env, url) : noAdmin();
  return null;
}

export async function ordersPost(req, env, url, body, me) {
  const p = url.pathname;
  if (p === "/api/order" || p === "/api/order/cancel") {
    const u = await me();
    if (!u) return noUser();
    return p === "/api/order" ? placeOrder(env, u, body) : cancelMine(env, u, body);
  }
  if (!p.startsWith("/api/admin/")) return null;
  if (!await currentAdmin(req, env)) return noAdmin();
  if (p === "/api/admin/order/status") return setStatus(env, body);
  if (p === "/api/admin/order/items") return editItems(env, body);
  if (p === "/api/admin/cash") return cashIn(env, body);
  if (p === "/api/admin/report/reset") return resetReport(env, body);
  return null;
}

// "Delete my account": the customer's orders lose the name, number, address and shared location
export function forgetOrders(db, phone) {
  return db.prepare("UPDATE orders SET phone = 'deleted', data = json_remove(json_set(data, '$.name', 'Deleted', '$.phone', '', '$.addr', '', '$.note', ''), '$.pin') WHERE phone = ?").bind(phone);
}
