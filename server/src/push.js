/* server/src/push.js
   Web Push: order alerts on the driver's phone, even when the driver panel is closed.
   Free: the phone's browser company (Google, Apple, Mozilla) delivers them.
   The server makes its own key pair (VAPID) the first time and keeps it in the
   database (table kv, key "vapid"), so there is nothing to set up.
   Each alert is encrypted for that one phone (RFC 8291, "aes128gcm"). */

const te = s => new TextEncoder().encode(s);
export const b64u = buf => {
  let s = ""; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
export const unb64u = s => {
  try { return Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/").replace(/=+$/, "")), c => c.charCodeAt(0)); }
  catch (e) { return null; }
};
const cat = (...a) => {
  const out = new Uint8Array(a.reduce((n, x) => n + x.length, 0));
  let i = 0; for (const x of a) { out.set(x, i); i += x.length; }
  return out;
};

// only real push services (the server sends to this address)
const PUSH_HOST = /^https:\/\/(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;

// a phone's push subscription from the browser: {endpoint, keys:{p256dh, auth}} -> {endpoint, p256dh, auth} or null
export function readSub(s) {
  const ep = String(s && s.endpoint || ""), k = s && s.keys || {};
  const pub = unb64u(k.p256dh || ""), auth = unb64u(k.auth || "");
  if (ep.length > 1000 || !PUSH_HOST.test(ep)) return null;
  if (!pub || pub.length !== 65 || pub[0] !== 4 || !auth || auth.length !== 16) return null;
  return { endpoint: ep, p256dh: b64u(pub), auth: b64u(auth) };
}

// ---------- the server's key pair (VAPID) ----------
let keys = null;   // once per server start
async function vapid(db) {
  if (keys) return keys;
  let row = await db.prepare("SELECT v FROM kv WHERE k = 'vapid'").first();
  if (!row) {
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const v = { pub: b64u(await crypto.subtle.exportKey("raw", kp.publicKey)), jwk: await crypto.subtle.exportKey("jwk", kp.privateKey) };
    // two first alerts at the same time: the first one saved wins
    await db.prepare("INSERT OR IGNORE INTO kv (k, v) VALUES ('vapid', ?)").bind(JSON.stringify(v)).run();
    row = await db.prepare("SELECT v FROM kv WHERE k = 'vapid'").first();
  }
  const v = JSON.parse(row.v);
  const priv = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: v.jwk.x, y: v.jwk.y, d: v.jwk.d },
    { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  keys = { pub: v.pub, priv };
  return keys;
}
// the public key, for the browser's pushManager.subscribe
export const vapidKey = async db => (await vapid(db)).pub;

// "this alert is from us" (a signed token for the push service)
async function vapidAuth(db, endpoint, contact) {
  const k = await vapid(db);
  const part = o => b64u(te(JSON.stringify(o)));
  const data = part({ typ: "JWT", alg: "ES256" }) + "." +
    part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: contact });
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k.priv, te(data));
  return `vapid t=${data}.${b64u(sig)}, k=${k.pub}`;
}

// ---------- encrypt for one phone (RFC 8291) ----------
const hkdf = async (salt, ikm, info, len) => new Uint8Array(await crypto.subtle.deriveBits(
  { name: "HKDF", hash: "SHA-256", salt, info },
  await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), len * 8));

export async function encrypt(p256dh, auth, text) {
  const ua = unb64u(p256dh), secret = unb64u(auth);
  const uaKey = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const mine = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const myPub = new Uint8Array(await crypto.subtle.exportKey("raw", mine.publicKey));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, mine.privateKey, 256));
  const ikm = await hkdf(secret, shared, cat(te("WebPush: info\0"), ua, myPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, te("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(te(text), new Uint8Array([2]))));
  const head = new Uint8Array(21);
  head.set(salt); new DataView(head.buffer).setUint32(16, 4096); head[20] = 65;
  return cat(head, myPub, ct);
}

// send one alert. Answers the push service's status (201 = sent, 404/410 = this phone
// turned alerts off or the app was removed), or 0 when it could not be reached.
// contact: our web address, so the push service knows who sends (no email needed)
export async function sendPush(db, sub, payload, contact) {
  try {
    const res = await fetch(sub.endpoint, {
      method: "POST",
      headers: {
        authorization: await vapidAuth(db, sub.endpoint, contact),
        ttl: "86400", urgency: "high",
        "content-encoding": "aes128gcm", "content-type": "application/octet-stream"
      },
      body: await encrypt(sub.p256dh, sub.auth, JSON.stringify(payload)),
      signal: AbortSignal.timeout(8000)
    });
    return res.status;
  } catch (e) { console.error("push", e); return 0; }
}
