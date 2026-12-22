/* server/src/tables.js
   Makes the database tables the first time the server runs, so you do not
   have to run schema.sql by hand. Safe to run again: it only adds what is missing.
   (schema.sql has the same tables, for reading or running by hand.) */

const SQL = [
  // customers (the WhatsApp number is the login)
  `CREATE TABLE IF NOT EXISTS users (phone TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL)`,
  // the code we are waiting for, one per number (only a hash of the code is kept)
  `CREATE TABLE IF NOT EXISTS codes (phone TEXT PRIMARY KEY, hash TEXT NOT NULL, via TEXT NOT NULL, exp INTEGER NOT NULL, sent INTEGER NOT NULL, wrong INTEGER NOT NULL DEFAULT 0)`,
  // every code sent, for the limits (per number and per network)
  `CREATE TABLE IF NOT EXISTS sends (who TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS sends_who ON sends (who, at)`,
  // free WhatsApp login: codes that customers send to us (walogin.js)
  `CREATE TABLE IF NOT EXISTS wa_logins (id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, phone TEXT NOT NULL DEFAULT '', state TEXT NOT NULL DEFAULT '', exp INTEGER NOT NULL, created INTEGER NOT NULL)`,
  // logged-in browsers (we keep only a hash of the cookie)
  `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, phone TEXT NOT NULL, exp INTEGER NOT NULL, created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS sessions_exp ON sessions (exp)`,
  // Facebook account -> WhatsApp number (one Facebook per number)
  `CREATE TABLE IF NOT EXISTS fb_links (fb_id TEXT PRIMARY KEY, phone TEXT NOT NULL, created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS fb_links_phone ON fb_links (phone)`,
  // Google account -> phone number (typed once, see index.js)
  `CREATE TABLE IF NOT EXISTS google_links (g_id TEXT PRIMARY KEY, phone TEXT NOT NULL, created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS google_links_phone ON google_links (phone)`,
  // the shop (see shop.js): products, settings, photos, orders, admin logins
  `CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY, name TEXT NOT NULL, size TEXT NOT NULL DEFAULT '', cat TEXT NOT NULL, price INTEGER NOT NULL, old INTEGER NOT NULL DEFAULT 0, shape TEXT NOT NULL DEFAULT 'bag', pop INTEGER NOT NULL DEFAULT 5, descr TEXT NOT NULL DEFAULT '', out INTEGER NOT NULL DEFAULT 0, fav INTEGER NOT NULL DEFAULT 0, isnew INTEGER NOT NULL DEFAULT 0, pic INTEGER NOT NULL DEFAULT 0, changed INTEGER NOT NULL DEFAULT 0, stock INTEGER CHECK (stock IS NULL OR stock >= 0), cost INTEGER NOT NULL DEFAULT 0, type TEXT NOT NULL DEFAULT '', brand TEXT NOT NULL DEFAULT '', auto INTEGER NOT NULL DEFAULT 1, shown INTEGER NOT NULL DEFAULT 0, nooff INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS pics (k TEXT PRIMARY KEY, data TEXT NOT NULL, v INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS orders (no TEXT PRIMARY KEY, phone TEXT NOT NULL, created INTEGER NOT NULL, status INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS orders_phone ON orders (phone, created)`,
  `CREATE INDEX IF NOT EXISTS orders_created ON orders (created)`,
  `CREATE TABLE IF NOT EXISTS admin_sessions (token TEXT PRIMARY KEY, email TEXT NOT NULL, exp INTEGER NOT NULL, created INTEGER NOT NULL)`,
  // delivery drivers (see drivers.js): only these Google emails can open the driver panel
  // (AUTOINCREMENT: a removed driver's number is never given to a new driver)
  `CREATE TABLE IF NOT EXISTS drivers (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT NOT NULL, vehicle TEXT NOT NULL, email TEXT NOT NULL UNIQUE, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS driver_sessions (token TEXT PRIMARY KEY, driver INTEGER NOT NULL, exp INTEGER NOT NULL, created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS driver_sessions_driver ON driver_sessions (driver)`,
  // outside sellers (see sellers.js): only these Google emails can open the seller panel
  `CREATE TABLE IF NOT EXISTS sellers (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL UNIQUE, ctype TEXT NOT NULL DEFAULT 'pct', cval INTEGER NOT NULL DEFAULT 10, hidden INTEGER NOT NULL DEFAULT 0, about TEXT NOT NULL DEFAULT '', area TEXT NOT NULL DEFAULT '', logo TEXT NOT NULL DEFAULT '', cover TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS seller_sessions (token TEXT PRIMARY KEY, seller INTEGER NOT NULL, exp INTEGER NOT NULL, created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS seller_sessions_seller ON seller_sessions (seller)`,
  `CREATE TABLE IF NOT EXISTS seller_items (id INTEGER PRIMARY KEY AUTOINCREMENT, seller INTEGER NOT NULL, name TEXT NOT NULL, size TEXT NOT NULL DEFAULT '', about TEXT NOT NULL DEFAULT '', price INTEGER NOT NULL, mode TEXT NOT NULL DEFAULT 'ready', stock INTEGER NOT NULL DEFAULT 1, lead INTEGER NOT NULL DEFAULT 0, pic TEXT NOT NULL DEFAULT '', hidden INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, changed INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS seller_items_seller ON seller_items (seller)`,
  // orders for a seller's items (each seller's items are a separate order, see sellers.js)
  `CREATE TABLE IF NOT EXISTS sorders (no TEXT PRIMARY KEY, seller INTEGER NOT NULL, phone TEXT NOT NULL, created INTEGER NOT NULL, status INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS sorders_seller ON sorders (seller, created)`,
  `CREATE INDEX IF NOT EXISTS sorders_phone ON sorders (phone, created)`,
  // the orders of each driver (the driver number is inside the order data)
  `CREATE INDEX IF NOT EXISTS orders_drv ON orders (json_extract(data, '$.drv'))`,
  // exact house locations saved by drivers: phone + address + area -> place
  `CREATE TABLE IF NOT EXISTS places (k TEXT PRIMARY KEY, data TEXT NOT NULL, ts INTEGER NOT NULL)`,
  // phones that get order alerts (Web Push, see push.js)
  `CREATE TABLE IF NOT EXISTS push_subs (endpoint TEXT PRIMARY KEY, driver INTEGER NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS push_subs_driver ON push_subs (driver)`
];

// columns added after the first version (old databases get them here)
//   products.stock: how many are left (NULL = not counted). It can never go under 0, so two orders can not take the last one.
//   products.cost:  what the shop paid for one (0 = not set). Only the admin sees it.
//   products.type:  the kind of product in its category, e.g. "Keeri samba" in Rice ("" = none)
//   products.brand: the brand, e.g. "Araliya" ("" = none). One row is one size: the sizes of a brand are rows with the same cat, type and brand.
//   products.auto:  1 = the price follows the shop price and cost (customer share), 0 = a price typed by hand (special offer, no wallet)
//   products.shown: the crossed price customers see (0 = the shop price). Only for show: the auto price and wallet use the shop price.
//   products.nooff: 1 = no "% OFF" tag on this product's photo (the crossed price still shows)
//   products.loose: the "Loose" tag on the photo (sold loose, no packet): 0 = none, 1 = yellow, 2 = red, 3 = blue
//   products.pkt:   the "Packet" tag on the photo, the same colours. One tag at a time: loose > 0 means pkt = 0.
//   products.flav:  the flavour ("" = none), e.g. Chicken. The shop shows a Flavour row when a brand has 2 or more.
//   users.lang:     the site language the customer chose ("en", "si", "" = not chosen yet)
//   users.checked:  1 = WhatsApp proved the number, 0 = the customer only typed it (Google, Facebook)
const NEW_COLS = [
  ["products", "stock", "ALTER TABLE products ADD COLUMN stock INTEGER CHECK (stock IS NULL OR stock >= 0)"],
  ["products", "cost", "ALTER TABLE products ADD COLUMN cost INTEGER NOT NULL DEFAULT 0"],
  ["products", "type", "ALTER TABLE products ADD COLUMN type TEXT NOT NULL DEFAULT ''"],
  ["products", "brand", "ALTER TABLE products ADD COLUMN brand TEXT NOT NULL DEFAULT ''"],
  ["products", "auto", "ALTER TABLE products ADD COLUMN auto INTEGER NOT NULL DEFAULT 1"],
  ["products", "shown", "ALTER TABLE products ADD COLUMN shown INTEGER NOT NULL DEFAULT 0"],
  ["products", "nooff", "ALTER TABLE products ADD COLUMN nooff INTEGER NOT NULL DEFAULT 0"],
  ["products", "loose", "ALTER TABLE products ADD COLUMN loose INTEGER NOT NULL DEFAULT 0"],
  ["products", "pkt", "ALTER TABLE products ADD COLUMN pkt INTEGER NOT NULL DEFAULT 0"],
  ["products", "flav", "ALTER TABLE products ADD COLUMN flav TEXT NOT NULL DEFAULT ''"],
  ["users", "lang", "ALTER TABLE users ADD COLUMN lang TEXT NOT NULL DEFAULT ''"],
  ["users", "checked", "ALTER TABLE users ADD COLUMN checked INTEGER NOT NULL DEFAULT 0"]
];

let done = null;   // once per server start
export function ensureTables(db) {
  if (!done) done = (async () => {
    await db.batch(SQL.map(s => db.prepare(s)));
    const have = {};
    for (const t of new Set(NEW_COLS.map(c => c[0])))
      have[t] = new Set((await db.prepare(`PRAGMA table_info(${t})`).all()).results.map(c => c.name));
    for (const [table, col, sql] of NEW_COLS) {
      if (have[table].has(col)) continue;
      // another server may add it at the same moment
      try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column/i.test(String(e && e.message))) throw e; }
    }
  })().catch(e => { done = null; throw e; });
  return done;
}
