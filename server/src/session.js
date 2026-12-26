/* server/src/session.js
   Who is logged in (the customer). Used by the gateway and by every server behind it. */

import { now, fmt, sha256, readHexCookie, once } from "./util.js";

export const COOKIE = "kd_ses";     // the login cookie

// lang: the language the customer chose for the site ("en" English, "si" Sinhala, "" not chosen yet)
export const LANGS = ["en", "si"];
export const userOut = (k, name, lang) => ({ key: k, name: name || "", phone: fmt(k), lang: LANGS.includes(lang) ? lang : "" });

export const currentUser = (req, env) => once(req, "user", async () => {
  const token = readHexCookie(req, COOKIE);
  if (!token) return null;
  const row = await env.DB.prepare(
    "SELECT s.phone, s.exp, u.name, u.lang FROM sessions s JOIN users u ON u.phone = s.phone WHERE s.token = ?"
  ).bind(await sha256(token)).first();
  if (!row || row.exp < now()) return null;
  return userOut(row.phone, row.name, row.lang);
});
