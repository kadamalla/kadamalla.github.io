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
  `CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY, name TEXT NOT NULL, size TEXT NOT NULL DEFAULT '', cat TEXT NOT NULL, price INTEGER NOT NULL, old INTEGER NOT NULL DEFAULT 0, shape TEXT NOT NULL DEFAULT 'bag', pop INTEGER NOT NULL DEFAULT 5, descr TEXT NOT NULL DEFAULT '', out INTEGER NOT NULL DEFAULT 0, fav INTEGER NOT NULL DEFAULT 0, isnew INTEGER NOT NULL DEFAULT 0, pic INTEGER NOT NULL DEFAULT 0, changed INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS pics (k TEXT PRIMARY KEY, data TEXT NOT NULL, v INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS orders (no TEXT PRIMARY KEY, phone TEXT NOT NULL, created INTEGER NOT NULL, status INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS orders_phone ON orders (phone, created)`,
  `CREATE INDEX IF NOT EXISTS orders_created ON orders (created)`,
  `CREATE TABLE IF NOT EXISTS admin_sessions (token TEXT PRIMARY KEY, email TEXT NOT NULL, exp INTEGER NOT NULL, created INTEGER NOT NULL)`
];

let done = null;   // once per server start
export function ensureTables(db) {
  if (!done) done = db.batch(SQL.map(s => db.prepare(s))).catch(e => { done = null; throw e; });
  return done;
}
