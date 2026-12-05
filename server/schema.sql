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
  who TEXT NOT NULL,                 -- "0771234567" or "ip:1.2.3.4"
  at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sends_who ON sends (who, at);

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
