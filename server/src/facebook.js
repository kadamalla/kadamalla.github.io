/* server/src/facebook.js
   Checks the access token that "Continue with Facebook" gives the page.
   We ask Facebook itself: is the token real, and was it made for OUR app?
   (a token made for another app must not log in here). Then we read the
   person's Facebook id and name. Facebook does not give the phone number.
   Settings (see SETUP.md):
     FB_APP_ID       the App ID (public, in wrangler.toml)
     FB_APP_SECRET   secret: the App secret (Meta app > App settings > Basic)
     WA_API_VERSION  Graph API version, e.g. v23.0 (same as WhatsApp) */

const enc = s => new TextEncoder().encode(s);
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");

async function graph(env, path, params) {
  const url = `https://graph.facebook.com/${env.WA_API_VERSION || "v23.0"}/${path}?` + new URLSearchParams(params);
  try {
    const res = await fetch(url);
    const j = await res.json().catch(() => null);
    if (!res.ok || !j) {
      console.error("Facebook check failed", path, res.status, j && j.error && j.error.message);
      return null;
    }
    return j;
  } catch (e) {
    console.error("Facebook check failed (network)", path, e);
    return null;
  }
}

// returns {id, name} or null
export async function checkFacebookToken(env, token) {
  if (!token || token.length > 1000 || !/^[A-Za-z0-9_|.-]+$/.test(token)) return null;
  const appId = String(env.FB_APP_ID);

  // 1. is it a real, live token for our app?
  const dbg = await graph(env, "debug_token", { input_token: token, access_token: appId + "|" + env.FB_APP_SECRET });
  const d = dbg && dbg.data;
  if (!d || !d.is_valid || String(d.app_id) !== appId || !d.user_id) return null;
  if (d.expires_at && d.expires_at * 1000 < Date.now()) return null;

  // 2. the name (appsecret_proof proves the call comes from our server)
  const k = await crypto.subtle.importKey("raw", enc(env.FB_APP_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const proof = hex(await crypto.subtle.sign("HMAC", k, enc(token)));
  const me = await graph(env, "me", { fields: "id,name", access_token: token, appsecret_proof: proof });
  if (!me || String(me.id) !== String(d.user_id)) return null;
  return { id: String(me.id), name: String(me.name || "") };
}
