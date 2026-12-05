/* server/src/google.js
   Checks the sign-in that "Continue with Google" gives the page.
   Google's own button (accounts.google.com/gsi/client) gives the page an
   "ID token": a JWT signed by Google. We check it here, on the server:
   - the signature, with Google's public keys (googleapis.com/oauth2/v3/certs)
   - it was made by Google (iss) for OUR client ID (aud), and is not too old (exp)
   Then we read the Google account id (sub), the name and the email. Google does not give
   the phone number, so the customer types it once (see index.js).
   Settings (see SETUP.md):
     GOOGLE_CLIENT_ID   the OAuth client ID (public, in wrangler.toml).
                        No secret is needed for this kind of login. */

const CERTS = "https://www.googleapis.com/oauth2/v3/certs";
const ISSUERS = ["accounts.google.com", "https://accounts.google.com"];
const SKEW = 300;   // allow 5 minutes of clock difference

let keys = null, keysUntil = 0;   // Google's keys, kept while Google says they are good

async function googleKeys(force) {
  if (!force && keys && Date.now() < keysUntil) return keys;
  try {
    const res = await fetch(CERTS);
    const j = await res.json().catch(() => null);
    if (!res.ok || !j || !Array.isArray(j.keys)) {
      console.error("Google keys failed", res.status);
      return keys;   // keep the old keys if we had them
    }
    const age = /max-age=(\d+)/.exec(res.headers.get("cache-control") || "");
    keys = j.keys;
    keysUntil = Date.now() + Math.min(age ? +age[1] : 3600, 86400) * 1000;
    return keys;
  } catch (e) {
    console.error("Google keys failed (network)", e);
    return keys;
  }
}

const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const readPart = s => JSON.parse(new TextDecoder().decode(unb64(s)));

// returns {id, name, email, emailOk} or null
// (email is used only for the shop admin login, see shop.js)
export async function checkGoogleToken(env, token) {
  const clientId = String(env.GOOGLE_CLIENT_ID || "");
  if (!clientId || !token || token.length > 4096) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || !parts.every(p => /^[A-Za-z0-9_-]+$/.test(p))) return null;

  let head, body;
  try { head = readPart(parts[0]); body = readPart(parts[1]); } catch (e) { return null; }
  if (!head || head.alg !== "RS256" || typeof head.kid !== "string") return null;

  // the key Google signed it with (Google changes keys now and then: look again once)
  let jwk = ((await googleKeys(false)) || []).find(k => k.kid === head.kid);
  if (!jwk) jwk = ((await googleKeys(true)) || []).find(k => k.kid === head.kid);
  if (!jwk || jwk.kty !== "RSA") return null;

  let good = false;
  try {
    const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    good = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, unb64(parts[2]),
      new TextEncoder().encode(parts[0] + "." + parts[1]));
  } catch (e) { return null; }
  if (!good) return null;

  // made by Google, for our app, still good
  const t = Math.floor(Date.now() / 1000);
  const aud = Array.isArray(body.aud) ? body.aud : [body.aud];
  if (!ISSUERS.includes(body.iss) || !aud.includes(clientId)) return null;
  if (typeof body.exp !== "number" || body.exp + SKEW < t) return null;
  if (typeof body.iat === "number" && body.iat - SKEW > t) return null;
  if (typeof body.sub !== "string" || !/^\d{5,40}$/.test(body.sub)) return null;
  return {
    id: body.sub, name: String(body.name || "").slice(0, 80),
    email: String(body.email || "").toLowerCase().slice(0, 200),
    emailOk: body.email_verified === true || body.email_verified === "true"
  };
}
