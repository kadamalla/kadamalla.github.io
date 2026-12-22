/* server/src/walogin.js
   Free login with WhatsApp: the CUSTOMER sends the code to us.
   (Meta charges for codes the shop sends, but not for messages customers send.)

     1. The login page asks for a code            POST /api/login/wa/start
        -> {ok, number, code, life} + a secret cookie for this browser
     2. The customer sends the code from their WhatsApp to the shop's login number.
     3. Meta tells us about the message           POST /api/wa/webhook
        The sender's number comes from WhatsApp, so nobody can fake it.
     4. The page keeps asking if it has arrived    POST /api/login/wa/check
        -> {ok, wait:true} or the login (see finishLogin in index.js)

   Only the browser that asked for the code (the cookie) can log in with it, once.
   We never answer the message, so it stays free.

   Settings (all three are needed, or the button is not shown):
     WA_LOGIN_NUMBER  the login number, in wrangler.toml (public)
     WA_APP_SECRET    secret: the "App secret" of the Meta app that has WhatsApp
     WA_VERIFY_TOKEN  secret: any long random text, the same text as in Meta's webhook page */

import { now, key, json, fail, enc, sha256, hmac, randomToken, sameText, readHexCookie } from "./util.js";

const CODE_LIFE = 10 * 60;          // send the message within 10 minutes
const BACK_LIFE = 10 * 60;          // and come back to the shop page within 10 more
const IP_MAX = 120, IP_WINDOW = 60 * 60;   // codes per network in 1 hour (many phones share one network address)
const MAX_BODY = 3 * 1024 * 1024;   // Meta's biggest message
const MAX_CODES = 40;               // codes read from one call (normally there is just 1)
const COOKIE = "kd_wl";
export const clearWaCookie = () => setCookie("", 0);
const setCookie = (value, maxAge) =>
  `${COOKIE}=${value}; Path=/api/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;

// the login number for wa.me links: "94771234567" ("" if not set)
const loginNumber = env => {
  const d = String(env.WA_LOGIN_NUMBER || "").replace(/\D/g, ""), k = key(d);
  return k ? "94" + k.slice(1) : /^[1-9]\d{8,14}$/.test(d) ? d : "";
};
export const waFree = env => !!(loginNumber(env) && env.WA_APP_SECRET && env.WA_VERIFY_TOKEN);

// the code: KD-XXXX-XXXX, without letters and numbers that look alike (0 O, 1 I L)
const ABC = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const makeCode = () => {            // every letter equally likely
  const max = Math.floor(256 / ABC.length) * ABC.length, a = new Uint8Array(1);
  let s = "";
  while (s.length < 8) { crypto.getRandomValues(a); if (a[0] < max) s += ABC[a[0] % ABC.length]; }
  return s;
};
const CODE_RE = new RegExp(`(?:^|[^A-Z0-9])KD[-\\s]?([${ABC}]{4})[-\\s]?([${ABC}]{4})(?![A-Z0-9])`);
const readCode = text => {
  const m = String(text || "").slice(0, 2000).toUpperCase().match(CODE_RE);
  return m ? m[1] + m[2] : "";
};
const codeHash = (env, code) => hmac(env.OTP_SECRET, "wl:" + code);

// step 1: a new code for this browser
export async function waStart(req, env) {
  if (!waFree(env)) return fail("WhatsApp login is not ready yet.");
  const db = env.DB, t = now(), ip = "wa:" + (req.headers.get("cf-connecting-ip") || "local");
  const used = await db.prepare("SELECT COUNT(*) AS n FROM sends WHERE who = ? AND at >= ?").bind(ip, t - IP_WINDOW).first();
  if (used.n >= IP_MAX) return fail("Too many codes from this network. Please try again later.", 429);

  const secret = randomToken(), code = makeCode(), old = readHexCookie(req, COOKIE);
  await db.batch([
    db.prepare("DELETE FROM sends WHERE at < ?").bind(t - IP_WINDOW),
    db.prepare("DELETE FROM wa_logins WHERE exp < ? OR id = ?").bind(t, old ? await sha256(old) : ""),
    db.prepare("INSERT INTO sends (who, at) VALUES (?, ?)").bind(ip, t),
    db.prepare("INSERT INTO wa_logins (id, code, exp, created) VALUES (?, ?, ?, ?)")
      .bind(await sha256(secret), await codeHash(env, code), t + CODE_LIFE, t)
  ]);
  return json({ ok: true, number: loginNumber(env), code: `KD-${code.slice(0, 4)}-${code.slice(4)}`, life: CODE_LIFE },
    200, { "set-cookie": setCookie(secret, CODE_LIFE + BACK_LIFE) });
}

// step 4: has the message arrived? login(phone) makes the login (index.js)
export async function waCheck(req, env, login) {
  if (!waFree(env)) return fail("WhatsApp login is not ready yet.", 400, { restart: true });
  const again = () => fail("This code has expired. Please get a new code.", 400, { restart: true });
  const secret = readHexCookie(req, COOKIE);
  if (!secret) return again();
  const db = env.DB, id = await sha256(secret);
  const row = await db.prepare("SELECT state FROM wa_logins WHERE id = ? AND exp >= ?").bind(id, now()).first();
  if (!row) return again();
  if (!row.state) return json({ ok: true, wait: true });

  // a code works once: only the call that removes it can log in
  const got = await db.prepare("DELETE FROM wa_logins WHERE id = ? RETURNING phone, state").bind(id).first();
  if (!got) return again();
  if (got.state === "nonum")
    return fail("WhatsApp did not show us your phone number. Please log in with Google.", 400, { restart: true });
  if (got.state !== "ok" || !key(got.phone))
    return fail("Please use a Sri Lankan WhatsApp number, or log in with Google.", 400, { restart: true });
  return login(got.phone);
}

// Meta checks our address once, when it is added on their webhook page
export function waHookCheck(env, url) {
  const q = url.searchParams, challenge = q.get("hub.challenge") || "";
  if (!env.WA_VERIFY_TOKEN || q.get("hub.mode") !== "subscribe" ||
      !sameText(q.get("hub.verify_token") || "", env.WA_VERIFY_TOKEN) || !/^[\w-]{1,200}$/.test(challenge))
    return fail("Not allowed.", 403);
  return new Response(challenge, { headers: { "content-type": "text/plain", "x-content-type-options": "nosniff", "cache-control": "no-store" } });
}

// step 3: Meta tells us about new messages
export async function waHook(req, env) {
  if (!waFree(env)) return fail("Not found.", 404);
  if (Number(req.headers.get("content-length") || 0) > MAX_BODY) return fail("Too big.", 413);
  const raw = await req.arrayBuffer();
  if (raw.byteLength > MAX_BODY) return fail("Too big.", 413);
  if (!await signedByMeta(env, raw, req.headers.get("x-hub-signature-256"))) return fail("Not allowed.", 403);

  let data = null;
  try { data = JSON.parse(new TextDecoder().decode(raw)); } catch (e) { /* not for us */ }
  const found = new Map();          // code -> [phone, state]; the first message with a code wins
  for (const m of messages(env, data)) {
    const code = readCode(m.text && m.text.body);
    if (code && !found.has(code) && found.size < MAX_CODES) found.set(code, sender(m.from));
  }
  if (found.size) {
    const db = env.DB, t = now(), steps = [];
    for (const [code, [phone, state]] of found) steps.push(db.prepare(
      "UPDATE wa_logins SET phone = ?, state = ?, exp = ? WHERE code = ? AND state = '' AND exp >= ?"
    ).bind(phone, state, t + BACK_LIFE, await codeHash(env, code), t));
    await db.batch(steps);
  }
  return json({ ok: true });
}

// the header is "sha256=<hex>": a signature of the exact bytes, made with the app secret
async function signedByMeta(env, raw, header) {
  const m = /^sha256=([a-f0-9]{64})$/i.exec(header || "");
  if (!m) return false;
  const k = await crypto.subtle.importKey("raw", enc(env.WA_APP_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("HMAC", k, Uint8Array.from(m[1].match(/../g), h => parseInt(h, 16)), raw);
}

// text messages a customer wrote to the login number (not forwarded ones:
// a login message that someone else passed on must not log that person in)
const list = v => Array.isArray(v) ? v : [];
function* messages(env, data) {
  const number = loginNumber(env);
  for (const e of list(data && data.entry)) for (const c of list(e && e.changes)) {
    const v = c && c.field === "messages" && c.value;
    if (!v || !v.metadata || String(v.metadata.display_phone_number || "").replace(/\D/g, "") !== number) continue;
    for (const m of list(v.messages)) {
      const from = m && m.context;
      if (m && m.type === "text" && !(from && (from.forwarded || from.frequently_forwarded))) yield m;
    }
  }
}

// WhatsApp can hide the number of a customer who uses a WhatsApp username ("nonum").
// The number must be a full Sri Lankan mobile number: 947XXXXXXXX ("bad" if not)
const sender = from => {
  const d = String(from || "");
  if (!/^\d{7,15}$/.test(d)) return ["", "nonum"];
  return /^947\d{8}$/.test(d) ? [key(d), "ok"] : ["", "bad"];
};
