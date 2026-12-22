/* server/src/index.js
   Kadamalla server (Cloudflare Worker).
   - /api/...  login with a WhatsApp code, Google or Facebook (this file)
               the shop, orders and the shop admin (shop.js)
               delivery drivers and their order alerts (drivers.js, push.js)
   - anything else: the shop files (index.html, css, js, img) from the folder above

   API (all answers are JSON: {ok:true,...} or {ok:false, err:"text for the customer"})
     GET  /api/me              who is logged in        -> {ok, user|null, wa, waFree, sms, fb, google}
     POST /api/login/send      {phone, via:"wa"|"sms"} -> {ok, phone, via, isNew, wait}
     POST /api/login/check     {phone, code, fb?}      -> {ok, isNew, user, linked} + login cookie
     POST /api/login/wa/start  {}                      -> {ok, number, code, life} (free WhatsApp login)
     POST /api/login/wa/check  {fb?, g?}               -> {ok, wait:true} or the same as login/check
     GET, POST /api/wa/webhook                         -> only for Meta (see walogin.js)
     POST /api/login/facebook  {token}                 -> {ok, user} (linked before) + login cookie
                                                          or {ok, link:true, name} (add the number once)
     POST /api/login/facebook/phone {phone, name}      -> {ok, user} + login cookie
     POST /api/login/google    {credential}            -> {ok, user} (number added before) + login cookie
                                                          or {ok, link:true, name} (add the number once)
     POST /api/login/google/phone {phone, name}        -> {ok, user} + login cookie
     POST /api/profile         {name}                  -> {ok, user}   (logged in only)
     POST /api/lang            {lang:"en"|"si"}        -> {ok, user}   (logged in only; the site language)
     POST /api/account/delete                          -> {ok}         (logged in only)
     POST /api/logout                                  -> {ok}
     /api/shop, /api/pic/.., /api/order, /api/orders/mine, /api/admin/..  -> see shop.js
     /api/driver/.., /api/admin/drivers, /api/admin/driver.., /api/admin/order/send -> see drivers.js

   Facebook: Facebook does not give us the phone number. The first time, the
   customer types the number (and name) once, like Google below, and we keep the
   link (Facebook id -> number). After that "Continue with Facebook" logs in at once.
   (/api/login/check with fb:true can still link Facebook to a number checked by a
   WhatsApp code, once WhatsApp codes are on.)

   Google: Google does not give the phone number either. Until WhatsApp
   messages work (Meta needs a registered business for that), the customer
   types the number once and we keep it with the Google account. That number is
   NOT checked, so it can never take over a number that already has an account.
   (When WhatsApp works, a WhatsApp code for a number logs in to that account.)

   WhatsApp, two ways: the shop sends a code (login/send, Meta charges for each one)
   or the customer sends a code to the shop (login/wa, free, see walogin.js).
   Both prove the number. The first time a number is proven, the Google and Facebook
   links and logins made with only a typed number are removed (see finishLogin).

   Settings: see wrangler.toml and SETUP.md.
   Secrets: WA_TOKEN, OTP_SECRET, FB_APP_SECRET (Google needs no secret),
   WA_APP_SECRET and WA_VERIFY_TOKEN (free WhatsApp login),
   ADMIN_EMAILS (the Google email(s) of the shop admin). */

import { sendWhatsAppCode } from "./whatsapp.js";
import { waFree, waStart, waCheck, waHook, waHookCheck, clearWaCookie } from "./walogin.js";
import { checkFacebookToken } from "./facebook.js";
import { checkGoogleToken } from "./google.js";
import { ensureTables } from "./tables.js";
import { now, key, fmt, json, fail, enc, sha256, hmac, randomToken, sameText, googleId, readHexCookie } from "./util.js";
import { shopGet, shopPost, forgetOrders } from "./shop.js";
import { driverGet, driverPost } from "./drivers.js";
import { sellerGet, sellerPost, forgetSorders } from "./sellers.js";

// we send WhatsApp codes ourselves (they cost money): only while the free way is off
const paidWa = env => !waFree(env) && (!!env.WA_TOKEN || env.DEV_SHOW_CODE === "1");

// limits (js/auth.js shows the same numbers to the customer)
const CODE_LEN = 6;
const CODE_LIFE = 5 * 60;           // a code works for 5 minutes
const RESEND_WAIT = 30;             // seconds before a new code for the same number
const MAX_WRONG = 5;                // tries per code
const MAX_SENDS = 5, SEND_WINDOW = 15 * 60;   // 5 codes per number in 15 minutes
const IP_MAX = 20, IP_WINDOW = 60 * 60;       // 20 codes per network in 1 hour
const SESSION_LIFE = 30 * 86400;    // stay logged in for 30 days
const COOKIE = "kd_ses";
const FB_COOKIE = "kd_fb";          // Facebook account waiting for its number (signed)
const FB_LIFE = 15 * 60;            // 15 minutes to check the number
const G_COOKIE = "kd_g";            // Google account waiting for its number (signed)
const LINK_LIFE = 15 * 60;          // 15 minutes to add the number

const makeCode = () => {            // 6 random digits, every code equally likely
  const max = 10 ** CODE_LEN, limit = Math.floor(2 ** 32 / max) * max, a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= limit);
  return String(a[0] % max).padStart(CODE_LEN, "0");
};

// login cookie
const readCookie = req => readHexCookie(req, COOKIE);
const setCookie = (token, maxAge) =>
  `${COOKIE}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
const setFbCookie = (value, maxAge) =>
  `${FB_COOKIE}=${value}; Path=/api/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
const setGCookie = (value, maxAge) =>
  `${G_COOKIE}=${value}; Path=/api/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;

// the Facebook / Google account that still needs its number: "base64(json).signature"
// kind ("fb" or "g") is part of the signature, so one cannot be used as the other
const b64 = s => btoa(String.fromCharCode(...enc(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)));
async function makeLinkCookie(env, kind, who, life) {
  const data = b64(JSON.stringify({ id: who.id, name: String(who.name || "").slice(0, 80), exp: now() + life }));
  return data + "." + await hmac(env.OTP_SECRET, kind + ":" + data);
}
async function readLinkCookie(req, env, kind, cookie) {
  const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + cookie + "=([A-Za-z0-9_-]+)\\.([a-f0-9]{64})"));
  if (!m || !sameText(await hmac(env.OTP_SECRET, kind + ":" + m[1]), m[2])) return null;
  try {
    const who = JSON.parse(unb64(m[1]));
    return who && typeof who.id === "string" && who.exp >= now() ? who : null;
  } catch (e) { return null; }
}
const makeFbCookie = (env, fb) => makeLinkCookie(env, "fb", fb, FB_LIFE);
const readFbCookie = (req, env) => readLinkCookie(req, env, "fb", FB_COOKIE);

// lang: the language the customer chose for the site ("en" English, "si" Sinhala, "" not chosen yet)
const LANGS = ["en", "si"];
const userOut = (k, name, lang) => ({ key: k, name: name || "", phone: fmt(k), lang: LANGS.includes(lang) ? lang : "" });

async function currentUser(req, env) {
  const token = readCookie(req);
  if (!token) return null;
  const row = await env.DB.prepare(
    "SELECT s.phone, s.exp, u.name, u.lang FROM sessions s JOIN users u ON u.phone = s.phone WHERE s.token = ?"
  ).bind(await sha256(token)).first();
  if (!row || row.exp < now()) return null;
  return userOut(row.phone, row.name, row.lang);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    try {
      return await api(req, env, url);
    } catch (e) {
      console.error(e);
      return fail("Something went wrong. Please try again.", 500);
    }
  }
};

async function api(req, env, url) {
  const p = url.pathname, m = req.method;
  if (!env.OTP_SECRET) return fail("The server is not set up yet (OTP_SECRET).", 500);
  await ensureTables(env.DB);

  if (p === "/api/me" && m === "GET") {
    // wa: we send WhatsApp codes (the token is set, and the free way below is off)
    // waFree: the customer can send us a code with WhatsApp (free, walogin.js)
    // fb: the Facebook App ID (public) when Facebook login is set up, else ""
    //     (Facebook needs a WhatsApp code for the number, so only with wa)
    // google: the Google client ID (public) when Google login is set up, else ""
    const wa = paidWa(env);
    const fb = env.FB_APP_ID && env.FB_APP_SECRET ? String(env.FB_APP_ID) : "";
    return json({ ok: true, user: await currentUser(req, env), wa, waFree: waFree(env), sms: false, fb, google: googleId(env) });
  }
  // Meta tells us about WhatsApp messages here (no cookie and no origin: it is signed instead)
  if (p === "/api/wa/webhook") {
    if (m === "GET") return waHookCheck(env, url);
    if (m === "POST") return waHook(req, env);
  }
  const me = () => currentUser(req, env);
  if (m === "GET") {
    const g = await shopGet(req, env, url, me); if (g) return g;
    const d = await driverGet(req, env, url); if (d) return d;
    const sg = await sellerGet(req, env, url, me); if (sg) return sg;
  }
  if (m !== "POST") return fail("Not found.", 404);

  // only our own pages may call the API (stops other sites using the cookie)
  const origin = req.headers.get("origin");
  if (origin && origin !== url.origin) return fail("Not allowed.", 403);

  let body = {};
  try { body = await req.json(); } catch (e) { /* empty body */ }
  if (!body || typeof body !== "object" || Array.isArray(body)) body = {};

  const r = await shopPost(req, env, url, body, me);
  if (r) return r;
  const d = await driverPost(req, env, url, body);
  if (d) return d;
  const sp = await sellerPost(req, env, url, body, me);
  if (sp) return sp;

  if (p === "/api/login/send") return send(req, env, body);
  if (p === "/api/login/check") return check(req, env, body);
  if (p === "/api/login/wa/start") return waStart(req, env);
  if (p === "/api/login/wa/check") return waCheck(req, env, k => finishLogin(req, env, body, k));
  if (p === "/api/login/facebook") return facebook(env, body);
  if (p === "/api/login/facebook/phone") return facebookPhone(req, env, body);
  if (p === "/api/login/google") return google(env, body);
  if (p === "/api/login/google/phone") return googlePhone(req, env, body);
  if (p === "/api/profile") return profile(req, env, body);
  if (p === "/api/lang") return setLang(req, env, body);
  if (p === "/api/account/delete") return deleteAccount(req, env);
  if (p === "/api/logout") return logout(req, env);
  return fail("Not found.", 404);
}

// step 1: send a code
async function send(req, env, body) {
  const k = key(body.phone), via = body.via === "sms" ? "sms" : "wa", t = now();
  if (!k) return fail("Enter a valid WhatsApp number, like 077 123 4567.");
  if (via === "sms") return fail("SMS is not ready yet. Please use WhatsApp.");
  // the free way is on: never send a code that costs money
  if (waFree(env)) return fail("Something went wrong. Please start again.", 400, { restart: true });
  const ip = "ip:" + (req.headers.get("cf-connecting-ip") || "local");
  const db = env.DB;

  const old = await db.prepare("SELECT sent FROM codes WHERE phone = ?").bind(k).first();
  if (old && t - old.sent < RESEND_WAIT)
    return fail("Please wait a few seconds before asking again.", 429, { wait: RESEND_WAIT - (t - old.sent) });

  await db.prepare("DELETE FROM sends WHERE at < ?").bind(t - Math.max(IP_WINDOW, SEND_WINDOW)).run();
  const byNum = await db.prepare("SELECT COUNT(*) AS n, MIN(at) AS first FROM sends WHERE who = ? AND at >= ?")
    .bind(k, t - SEND_WINDOW).first();
  if (byNum.n >= MAX_SENDS) {
    const mins = Math.max(1, Math.ceil((SEND_WINDOW - (t - byNum.first)) / 60));
    return fail(`Too many codes for this number. Please try again in ${mins} min.`, 429);
  }
  const byIp = await db.prepare("SELECT COUNT(*) AS n FROM sends WHERE who = ? AND at >= ?")
    .bind(ip, t - IP_WINDOW).first();
  if (byIp.n >= IP_MAX) return fail("Too many codes from this network. Please try again later.", 429);

  // count it before sending, so failed sends still count for the limits
  await db.batch([
    db.prepare("INSERT INTO sends (who, at) VALUES (?, ?)").bind(k, t),
    db.prepare("INSERT INTO sends (who, at) VALUES (?, ?)").bind(ip, t)
  ]);

  const code = makeCode();
  // DEV_SHOW_CODE=1 is for testing on your own PC only (.dev.vars). Never set it on the live site.
  const devShow = env.DEV_SHOW_CODE === "1";
  if (!devShow || env.WA_TOKEN) {
    const r = await sendWhatsAppCode(env, k, code);
    if (!r.ok) return fail("We couldn't send the WhatsApp message. Please check the number and try again.", 502);
  }

  await db.prepare(
    "INSERT INTO codes (phone, hash, via, exp, sent, wrong) VALUES (?, ?, ?, ?, ?, 0) " +
    "ON CONFLICT(phone) DO UPDATE SET hash = excluded.hash, via = excluded.via, exp = excluded.exp, sent = excluded.sent, wrong = 0"
  ).bind(k, await hmac(env.OTP_SECRET, k + ":" + code), via, t + CODE_LIFE, t).run();

  const u = await db.prepare("SELECT name FROM users WHERE phone = ?").bind(k).first();
  return json({ ok: true, phone: fmt(k), via, isNew: !u || !u.name, wait: RESEND_WAIT, ...(devShow ? { devCode: code } : {}) });
}

// step 2: check the code
async function check(req, env, body) {
  const k = key(body.phone), code = String(body.code || "").replace(/\D/g, ""), t = now(), db = env.DB;
  if (!k) return fail("Please ask for a code first.", 400, { restart: true });
  if (code.length !== CODE_LEN) return fail(`Enter all ${CODE_LEN} numbers of the code.`);

  // count this try first (in one step, so many tries at once cannot slip past the limit)
  const row = await db.prepare(
    "UPDATE codes SET wrong = wrong + 1 WHERE phone = ? AND wrong < ? AND exp >= ? RETURNING hash, wrong"
  ).bind(k, MAX_WRONG, t).first();
  if (!row) {
    const c = await db.prepare("SELECT exp FROM codes WHERE phone = ?").bind(k).first();
    if (!c) return fail("Please ask for a code first.", 400, { restart: true });
    if (c.exp < t) return fail("This code has expired. Please ask for a new code.", 400, { expired: true });
    return fail("Too many wrong codes. Please ask for a new code.", 400, { expired: true });
  }
  if (!sameText(await hmac(env.OTP_SECRET, k + ":" + code), row.hash)) {
    const left = MAX_WRONG - row.wrong;
    return left > 0
      ? fail(`Wrong code. ${left} ${left === 1 ? "try" : "tries"} left.`)
      : fail("Too many wrong codes. Please ask for a new code.", 400, { expired: true });
  }

  return finishLogin(req, env, body, k);   // right code
}

// WhatsApp proved that this number belongs to the customer: log in
// (a new customer gets an account with no name yet)
async function finishLogin(req, env, body, k) {
  const db = env.DB, t = now(), token = randomToken();
  const u = await db.prepare("SELECT name, lang, checked FROM users WHERE phone = ?").bind(k).first();
  let name = (u && u.name) || "";
  const steps = [];
  // the account was made with a typed number (Google or Facebook login), maybe by someone
  // else: from now on only the owner of the number gets in, so the old ways in are removed
  if (u && !u.checked) steps.push(
    db.prepare("DELETE FROM sessions WHERE phone = ?").bind(k),
    db.prepare("DELETE FROM google_links WHERE phone = ?").bind(k),
    db.prepare("DELETE FROM fb_links WHERE phone = ?").bind(k)
  );
  steps.push(
    db.prepare("DELETE FROM codes WHERE phone = ?").bind(k),
    db.prepare("DELETE FROM sessions WHERE exp < ?").bind(t),
    db.prepare("INSERT OR IGNORE INTO users (phone, name, created) VALUES (?, '', ?)").bind(k, t),
    db.prepare("UPDATE users SET checked = 1 WHERE phone = ?").bind(k),
    db.prepare("INSERT INTO sessions (token, phone, exp, created) VALUES (?, ?, ?, ?)")
      .bind(await sha256(token), k, t + SESSION_LIFE, t)
  );
  // came from "Continue with Facebook": link that Facebook account to this number.
  // The page must ask for it (fb:true) AND have the signed cookie, so a cookie
  // left behind on a shared phone cannot link someone else's Facebook.
  const fb = body.fb === true ? await readFbCookie(req, env) : null;
  // the same for "Continue with Google" (g:true and the signed Google cookie)
  const g = !fb && body.g === true ? await readLinkCookie(req, env, "g", G_COOKIE) : null;
  if (g) {
    steps.push(
      db.prepare("DELETE FROM google_links WHERE phone = ? OR g_id = ?").bind(k, g.id),
      db.prepare("INSERT INTO google_links (g_id, phone, created) VALUES (?, ?, ?)").bind(g.id, k, t)
    );
    if (!name && g.name) {         // new customer: use the name from Google
      name = cleanName(g.name);
      if (name) steps.push(db.prepare("UPDATE users SET name = ? WHERE phone = ? AND name = ''").bind(name, k));
    }
  }
  if (fb) {
    steps.push(
      db.prepare("DELETE FROM fb_links WHERE phone = ? OR fb_id = ?").bind(k, fb.id),
      db.prepare("INSERT INTO fb_links (fb_id, phone, created) VALUES (?, ?, ?)").bind(fb.id, k, t)
    );
    if (!name && fb.name) {        // new customer: use the name from Facebook
      name = cleanName(fb.name);
      if (name) steps.push(db.prepare("UPDATE users SET name = ? WHERE phone = ? AND name = ''").bind(name, k));
    }
  }
  await db.batch(steps);
  const user = userOut(k, name, u && u.lang);
  const headers = new Headers();
  headers.append("set-cookie", setCookie(token, SESSION_LIFE));
  if (fb) headers.append("set-cookie", setFbCookie("", 0));
  if (g) headers.append("set-cookie", setGCookie("", 0));
  if (waFree(env)) headers.append("set-cookie", clearWaCookie());
  return json({ ok: true, isNew: !user.name, user, linked: fb ? "fb" : g ? "g" : "" }, 200, headers);
}

// "Continue with Facebook": the page sends the Facebook access token
async function facebook(env, body) {
  if (!env.FB_APP_ID || !env.FB_APP_SECRET) return fail("Facebook login is not ready yet.");
  const fb = await checkFacebookToken(env, String(body.token || ""));
  if (!fb) return fail("We couldn't log you in with Facebook. Please try again.");
  const db = env.DB, t = now();

  const row = await db.prepare(
    "SELECT l.phone, u.name, u.lang FROM fb_links l JOIN users u ON u.phone = l.phone WHERE l.fb_id = ?"
  ).bind(fb.id).first();
  if (!row) {
    // first time: the customer adds the phone number (and checks the name) once
    return json({ ok: true, link: true, name: cleanName(fb.name) }, 200, { "set-cookie": setFbCookie(await makeFbCookie(env, fb), FB_LIFE) });
  }

  // linked before: log in now
  const token = randomToken();
  let name = row.name;
  const steps = [
    db.prepare("DELETE FROM sessions WHERE exp < ?").bind(t),
    db.prepare("INSERT INTO sessions (token, phone, exp, created) VALUES (?, ?, ?, ?)")
      .bind(await sha256(token), row.phone, t + SESSION_LIFE, t)
  ];
  if (!name && cleanName(fb.name)) {
    name = cleanName(fb.name);
    steps.push(db.prepare("UPDATE users SET name = ? WHERE phone = ?").bind(name, row.phone));
  }
  await db.batch(steps);
  const user = userOut(row.phone, name, row.lang);
  return json({ ok: true, isNew: !user.name, user }, 200, { "set-cookie": setCookie(token, SESSION_LIFE) });
}

// "Continue with Google": the page sends the ID token from Google's button

async function google(env, body) {
  if (!googleId(env)) return fail("Google login is not ready yet.");
  const g = await checkGoogleToken(env, String(body.credential || ""));
  if (!g) return fail("We couldn't log you in with Google. Please try again.");
  const row = await env.DB.prepare(
    "SELECT l.phone, u.name, u.lang FROM google_links l JOIN users u ON u.phone = l.phone WHERE l.g_id = ?"
  ).bind(g.id).first();
  if (!row) {
    // first time: the customer adds the phone number (and checks the name) once
    return json({ ok: true, link: true, name: cleanName(g.name) },
      200, { "set-cookie": setGCookie(await makeLinkCookie(env, "g", g, LINK_LIFE), LINK_LIFE) });
  }
  return logIn(env, row.phone, row.name, [], false, row.lang);
}

// step 2 of the first Google login: the phone number and the name
async function googlePhone(req, env, body) {
  if (!googleId(env)) return fail("Google login is not ready yet.");
  // when WhatsApp codes work, the number must be checked with a code (login/check with g)
  if (paidWa(env)) return fail("Please tap Continue with Google again.", 400, { restart: true });
  const g = await readLinkCookie(req, env, "g", G_COOKIE);
  if (!g) return fail("Please tap Continue with Google again.", 400, { restart: true });
  const k = key(body.phone), name = cleanName(body.name), db = env.DB, t = now();
  if (!name) return fail("Enter your name.", 400, { field: "name" });
  if (!k) return fail("Enter a valid phone number, like 077 123 4567.", 400, { field: "phone" });

  const linked = await db.prepare("SELECT phone FROM google_links WHERE g_id = ?").bind(g.id).first();
  if (linked) return fail("Please tap Continue with Google again.", 400, { restart: true });
  // this number is not checked with a code, so it must be a number with no account yet
  const used = await db.prepare("SELECT phone FROM users WHERE phone = ?").bind(k).first();
  if (used) return fail("This number already has an account. Please use another number.", 400, { field: "phone", used: true });

  return logIn(env, k, name, [
    db.prepare("INSERT INTO users (phone, name, created) VALUES (?, ?, ?)").bind(k, name, t),
    db.prepare("INSERT INTO google_links (g_id, phone, created) VALUES (?, ?, ?)").bind(g.id, k, t)
  ], true);
}

// step 2 of the first Facebook login: the phone number and the name (same as Google)
async function facebookPhone(req, env, body) {
  if (!env.FB_APP_ID || !env.FB_APP_SECRET) return fail("Facebook login is not ready yet.");
  // when WhatsApp codes work, the number must be checked with a code (login/check with fb)
  if (paidWa(env)) return fail("Please tap Continue with Facebook again.", 400, { restart: true });
  const fb = await readFbCookie(req, env);
  if (!fb) return fail("Please tap Continue with Facebook again.", 400, { restart: true });
  const k = key(body.phone), name = cleanName(body.name), db = env.DB, t = now();
  if (!name) return fail("Enter your name.", 400, { field: "name" });
  if (!k) return fail("Enter a valid phone number, like 077 123 4567.", 400, { field: "phone" });

  const linked = await db.prepare("SELECT phone FROM fb_links WHERE fb_id = ?").bind(fb.id).first();
  if (linked) return fail("Please tap Continue with Facebook again.", 400, { restart: true });
  // this number is not checked with a code, so it must be a number with no account yet
  const used = await db.prepare("SELECT phone FROM users WHERE phone = ?").bind(k).first();
  if (used) return fail("This number already has an account. Please use another number.", 400, { field: "phone", used: true });

  return logIn(env, k, name, [
    db.prepare("INSERT INTO users (phone, name, created) VALUES (?, ?, ?)").bind(k, name, t),
    db.prepare("INSERT INTO fb_links (fb_id, phone, created) VALUES (?, ?, ?)").bind(fb.id, k, t)
  ], true);
}

// make a login (session) for this number and send the login cookie
async function logIn(env, phone, name, before = [], clearG = false, lang = "") {
  const db = env.DB, t = now(), token = randomToken();
  await db.batch([
    ...before,
    db.prepare("DELETE FROM sessions WHERE exp < ?").bind(t),
    db.prepare("INSERT INTO sessions (token, phone, exp, created) VALUES (?, ?, ?, ?)")
      .bind(await sha256(token), phone, t + SESSION_LIFE, t)
  ]);
  const user = userOut(phone, name, lang);
  const headers = new Headers();
  headers.append("set-cookie", setCookie(token, SESSION_LIFE));
  if (clearG) {
    headers.append("set-cookie", setGCookie("", 0));
    headers.append("set-cookie", setFbCookie("", 0));
  }
  return json({ ok: true, isNew: !user.name, user }, 200, headers);
}

const cleanName = v => {
  const n = String(v || "").trim().replace(/\s+/g, " ");
  return n.length >= 2 && n.length <= 60 ? n : "";
};

// save the name (new customers after the code, or a name change in My profile)
async function profile(req, env, body) {
  const me = await currentUser(req, env);
  if (!me) return fail("Please log in again.", 401, { restart: true });
  const name = String(body.name || "").trim().replace(/\s+/g, " ");
  if (name.length < 2) return fail("Enter your name.");
  if (name.length > 60) return fail("Please use a shorter name.");
  await env.DB.prepare("UPDATE users SET name = ? WHERE phone = ?").bind(name, me.key).run();
  return json({ ok: true, user: userOut(me.key, name, me.lang) });
}

// save the site language (the first-login popup, or My profile)
async function setLang(req, env, body) {
  const me = await currentUser(req, env);
  if (!me) return fail("Please log in again.", 401, { restart: true });
  const lang = String(body.lang || "");
  if (!LANGS.includes(lang)) return fail("Please choose a language.");
  await env.DB.prepare("UPDATE users SET lang = ? WHERE phone = ?").bind(lang, me.key).run();
  return json({ ok: true, user: userOut(me.key, me.name, lang) });
}

async function logout(req, env) {
  const token = readCookie(req);
  if (token) await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(await sha256(token)).run();
  return json({ ok: true }, 200, clearCookies());
}
const clearCookies = () => {
  const h = new Headers();
  h.append("set-cookie", setCookie("", 0));
  h.append("set-cookie", setFbCookie("", 0));
  h.append("set-cookie", setGCookie("", 0));
  h.append("set-cookie", clearWaCookie());
  return h;
};

// "Delete my account" in My profile: removes the customer, the Facebook and Google links
// and every login, and takes the name, number and address off old orders
// (the shop keeps only what was sold, for its accounts). See privacy.html and delete-data.html
async function deleteAccount(req, env) {
  const me = await currentUser(req, env);
  if (!me) return fail("Please log in again.", 401, { restart: true });
  const db = env.DB;
  await db.batch([
    db.prepare("DELETE FROM sessions WHERE phone = ?").bind(me.key),
    db.prepare("DELETE FROM fb_links WHERE phone = ?").bind(me.key),
    db.prepare("DELETE FROM google_links WHERE phone = ?").bind(me.key),
    db.prepare("DELETE FROM codes WHERE phone = ?").bind(me.key),
    db.prepare("DELETE FROM wa_logins WHERE phone = ?").bind(me.key),
    db.prepare("DELETE FROM users WHERE phone = ?").bind(me.key),
    forgetOrders(db, me.key),
    forgetSorders(db, me.key),
    // the house locations drivers saved for this customer (key: phone digits | address | area, see drivers.js)
    db.prepare("DELETE FROM places WHERE k LIKE ?").bind(String(me.key).replace(/\D/g, "") + "|%")
  ]);
  return json({ ok: true }, 200, clearCookies());
}
