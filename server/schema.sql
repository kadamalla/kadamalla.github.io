-- server/schema.sql
-- Database tables for login (Cloudflare D1, which is SQLite).
-- The server makes these tables by itself (src/tables.js). You can also run:
--   npx wrangler d1 execute kadamalla --remote --file=schema.sql
-- Safe to run again: it only adds what is missing.

-- customers (the WhatsApp number is the login)
CREATE TABLE IF NOT EXISTS users (
  phone   TEXT PRIMARY KEY,          -- "0771234567"
  name    TEXT NOT NULL DEFAULT '',  -- empty until the new customer types a name
  created INTEGER NOT NULL           -- unix seconds
  -- the server also adds: lang (site language) and checked (1 = WhatsApp proved the number)
);

-- the code we are waiting for, one per number (only a hash of the code is kept)
CREATE TABLE IF NOT EXISTS codes (
  phone TEXT PRIMARY KEY,
  hash  TEXT NOT NULL,
  via   TEXT NOT NULL,               -- "wa" or "sms"
  exp   INTEGER NOT NULL,            -- code stops working at this time
  sent  INTEGER NOT NULL,            -- when it was sent (for "Resend code")
  wrong INTEGER NOT NULL DEFAULT 0   -- tries so far
);

-- every code sent, for the limits (per number and per network)
CREATE TABLE IF NOT EXISTS sends (
  who TEXT NOT NULL,                 -- "0771234567", "ip:1.2.3.4" or "wa:1.2.3.4" (free WhatsApp login)
  at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sends_who ON sends (who, at);

-- free WhatsApp login: the customer sends us a code (src/walogin.js)
CREATE TABLE IF NOT EXISTS wa_logins (
  id      TEXT PRIMARY KEY,          -- a hash of the secret cookie of the browser that logs in
  code    TEXT NOT NULL UNIQUE,      -- a hash of the code in the message
  phone   TEXT NOT NULL DEFAULT '',  -- who sent it (from WhatsApp)
  state   TEXT NOT NULL DEFAULT '',  -- '' waiting, 'ok', 'nonum' number hidden, 'bad' not a Sri Lankan number
  exp     INTEGER NOT NULL,
  created INTEGER NOT NULL
);

-- logged-in browsers (the cookie holds a random token, we keep only its hash)
CREATE TABLE IF NOT EXISTS sessions (
  token   TEXT PRIMARY KEY,
  phone   TEXT NOT NULL,
  exp     INTEGER NOT NULL,
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_exp ON sessions (exp);

-- Facebook account -> WhatsApp number (one Facebook per number).
-- Facebook does not give the phone number, so the first time the customer
-- checks the number with a WhatsApp code and we keep this link.
CREATE TABLE IF NOT EXISTS fb_links (
  fb_id   TEXT PRIMARY KEY,          -- the Facebook user id for our app
  phone   TEXT NOT NULL,
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS fb_links_phone ON fb_links (phone);

-- Google account -> phone number. Google does not give the phone number,
-- so the customer types it once (not checked with a code until WhatsApp works;
-- that is why it must be a number with no account yet).
CREATE TABLE IF NOT EXISTS google_links (
  g_id    TEXT PRIMARY KEY,          -- the Google account id ("sub")
  phone   TEXT NOT NULL,
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS google_links_phone ON google_links (phone);

-- ---------- the shop (server/src/shop.js) ----------

-- products (the first 21 come from src/seed.js the first time the server runs)
CREATE TABLE IF NOT EXISTS products (
  id      INTEGER PRIMARY KEY,
  name    TEXT NOT NULL,
  size    TEXT NOT NULL DEFAULT '',     -- "1 kg"
  cat     TEXT NOT NULL,                -- category key (kv "cats", first ones in src/seed.js)
  price   INTEGER NOT NULL,             -- Rs
  old     INTEGER NOT NULL DEFAULT 0,   -- old price, shown crossed out when higher
  shape   TEXT NOT NULL DEFAULT 'bag',  -- drawing when there is no photo
  pop     INTEGER NOT NULL DEFAULT 5,   -- popularity (sort order)
  descr   TEXT NOT NULL DEFAULT '',
  out     INTEGER NOT NULL DEFAULT 0,   -- 1 = out of stock
  fav     INTEGER NOT NULL DEFAULT 0,   -- 1 = admin favorite
  isnew   INTEGER NOT NULL DEFAULT 0,   -- 1 = added by the admin ("New")
  pic     INTEGER NOT NULL DEFAULT 0,   -- photo version (0 = no photo)
  changed INTEGER NOT NULL DEFAULT 0,   -- when the price was last changed (ms)
  stock   INTEGER CHECK (stock IS NULL OR stock >= 0),   -- how many are left (NULL = not counted)
  cost    INTEGER NOT NULL DEFAULT 0,   -- what the shop paid for one (0 = not set, admin only)
  type    TEXT NOT NULL DEFAULT '',     -- kind in its category, "Keeri samba" ("" = none)
  brand   TEXT NOT NULL DEFAULT '',     -- "Araliya" ("" = none). One row = one size of a brand
  auto    INTEGER NOT NULL DEFAULT 1    -- 1 = the price follows the shop price and cost, 0 = special offer (no wallet)
);

-- shop settings as JSON: packs, site (home page), areas, slots, cats (categories and their kinds)
CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL);

-- photos (data: URL), served by GET /api/pic/<key>
CREATE TABLE IF NOT EXISTS pics (k TEXT PRIMARY KEY, data TEXT NOT NULL, v INTEGER NOT NULL);

-- orders (prices are worked out on the server)
CREATE TABLE IF NOT EXISTS orders (
  no      TEXT PRIMARY KEY,             -- "KD123456"
  phone   TEXT NOT NULL,                -- "0771234567"
  created INTEGER NOT NULL,             -- ms
  status  INTEGER NOT NULL DEFAULT 0,   -- 0 Placed, 1 Packing, 2 On the way, 3 Delivered, 4 Cancelled
  data    TEXT NOT NULL                 -- the whole order as JSON
);
CREATE INDEX IF NOT EXISTS orders_phone ON orders (phone, created);
CREATE INDEX IF NOT EXISTS orders_created ON orders (created);

-- shop admin logins (Google accounts listed in the ADMIN_EMAILS secret)
CREATE TABLE IF NOT EXISTS admin_sessions (
  token   TEXT PRIMARY KEY,             -- hash of the cookie
  email   TEXT NOT NULL,
  exp     INTEGER NOT NULL,
  created INTEGER NOT NULL
);

-- ---------- drivers (server/src/drivers.js, push.js) ----------

-- delivery drivers: only these Google emails can open the driver panel
CREATE TABLE IF NOT EXISTS drivers (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,  -- never given again after a driver is removed
  name    TEXT NOT NULL,
  phone   TEXT NOT NULL,                -- "077 123 4567"
  vehicle TEXT NOT NULL,
  email   TEXT NOT NULL UNIQUE,         -- the driver's Google email (lower case)
  created INTEGER NOT NULL
);

-- driver logins (hash of the cookie)
CREATE TABLE IF NOT EXISTS driver_sessions (
  token   TEXT PRIMARY KEY,
  driver  INTEGER NOT NULL,
  exp     INTEGER NOT NULL,
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS driver_sessions_driver ON driver_sessions (driver);

-- the orders of each driver (the driver number is inside the order data)
CREATE INDEX IF NOT EXISTS orders_drv ON orders (json_extract(data, '$.drv'));

-- exact house locations saved by drivers: "phone|address|area" -> JSON
CREATE TABLE IF NOT EXISTS places (k TEXT PRIMARY KEY, data TEXT NOT NULL, ts INTEGER NOT NULL);

-- phones that get order alerts (Web Push)
CREATE TABLE IF NOT EXISTS push_subs (
  endpoint TEXT PRIMARY KEY,            -- the phone's push address (Google, Apple, Mozilla)
  driver   INTEGER NOT NULL,
  p256dh   TEXT NOT NULL,               -- the phone's keys for encrypting the alert
  auth     TEXT NOT NULL,
  created  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS push_subs_driver ON push_subs (driver);