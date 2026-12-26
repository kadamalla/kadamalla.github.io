/* server/src/util.js
   Small helpers used by the gateway, the login and the servers behind the gateway. */

export const now = () => Math.floor(Date.now() / 1000);

// phone numbers: "077 123 4567", "+94 77 123 4567" -> "0771234567" ("" if not valid)
export const key = v => {
  let d = String(v || "").replace(/\D/g, "");
  if (d.startsWith("94") && d.length === 11) d = "0" + d.slice(2);
  else if (d.length === 9 && d[0] === "7") d = "0" + d;
  return /^07\d{8}$/.test(d) ? d : "";
};
export const fmt = k => k.slice(0, 3) + " " + k.slice(3, 6) + " " + k.slice(6);

// headers: {name: value} or a Headers object (for two set-cookie lines)
export const json = (data, status = 200, headers = {}) => {
  const h = new Headers(headers);
  h.set("content-type", "application/json; charset=utf-8");
  h.set("cache-control", "no-store");
  return new Response(JSON.stringify(data), { status, headers: h });
};
export const fail = (err, status = 400, extra = {}) => json({ ok: false, err, ...extra }, status);

// small crypto helpers
export const enc = s => new TextEncoder().encode(s);
export const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
export const sha256 = async s => hex(await crypto.subtle.digest("SHA-256", enc(s)));
export const hmac = async (secret, s) => {
  const k = await crypto.subtle.importKey("raw", enc(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc(s)));
};
export const randomToken = () => { const a = new Uint8Array(32); crypto.getRandomValues(a); return hex(a); };
export const sameText = (a, b) => {        // compare without leaking time
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

// the Google client ID (public) when Google login is set up, else ""
export const googleId = env =>
  /^[\w.-]{10,120}\.apps\.googleusercontent\.com$/.test(env.GOOGLE_CLIENT_ID || "") ? env.GOOGLE_CLIENT_ID : "";

// read a cookie made of hex letters (our login tokens)
export const readHexCookie = (req, name) => {
  const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + name + "=([a-f0-9]{64})"));
  return m ? m[1] : "";
};

// the JSON the page sent ({} when it is empty or broken)
export const readBody = async req => {
  let b = null;
  try { b = await req.json(); } catch (e) { /* empty body */ }
  return b && typeof b === "object" && !Array.isArray(b) ? b : {};
};

// ask only once for each request: the gateway checks the login at the door, and a server
// that runs inside the gateway checks it again (then this gives the first answer)
const asked = new WeakMap();
export const once = (req, what, get) => {
  if (!asked.has(req)) asked.set(req, {});
  const m = asked.get(req);
  return m[what] || (m[what] = get());
};
