/* server/src/index.js
   The API Gateway of the Kadamalla shop (Cloudflare Worker "kadamalla").
   Every request to the website comes here first.

   - anything that is not /api/...: the shop files (index.html, css, js, img) from the folder above
   - /api/...: the gateway checks it and sends it to the right server:
       login    login.js            runs inside the gateway (the login secrets are set on this Worker)
       shop     services/shop       products, prices, categories, photos, home page settings
       orders   services/orders     orders, wallet, money report, delivery drivers
       sellers  services/sellers    outside sellers, their items and their orders

   A server runs inside the gateway until its own Worker is connected (a [[services]] line in
   wrangler.toml, see SETUP.md). The addresses and the answers are the same both ways.

   What the gateway checks, in this order:
     1. does a POST come from our site?  no -> 403 "Not allowed."
     2. is it a known address?           no -> 404 "Not found."
     3. too many requests from one network in a minute -> 429
     4. is it too big?                   -> 413
     5. is the customer or the admin logged in, when the address needs it?  no -> 401
        (drivers and sellers are checked by their own server; the servers check again themselves)
   Every refusal has one form: {ok: false, err: "text for the page", ...} and an HTTP status.

   GET /api/health -> {ok, servers: {login, shop, orders, sellers}}
     each: {ok, at: "gateway" (runs inside) | "own" (its own Worker)} */

import { ensureTables } from "./tables.js";
import { login } from "./login.js";
import { currentUser } from "./session.js";
import { currentAdmin } from "./shop.js";
import { fail, json } from "./util.js";
import shopServer from "../services/shop/index.js";
import ordersServer from "../services/orders/index.js";
import sellersServer from "../services/sellers/index.js";

// bind: the name of the [[services]] line in wrangler.toml
const SERVERS = {
  shop: { bind: "SHOP", inside: shopServer },
  orders: { bind: "ORDERS", inside: ordersServer },
  sellers: { bind: "SELLERS", inside: sellersServer }
};

// which server answers which address: [address, server, who]
// an address that ends with * means everything that starts like that; the first match counts
// who: "user" = a logged-in customer, "admin" = the shop admin, "" = no login, or the server checks it
const ROUTES = [
  ["/api/me", "login", ""],
  ["/api/login/*", "login", ""],
  ["/api/profile", "login", ""],
  ["/api/lang", "login", ""],
  ["/api/account/delete", "login", ""],
  ["/api/logout", "login", ""],
  ["/api/wa/webhook", "login", ""],
  ["/api/admin/me", "login", ""],
  ["/api/admin/login", "login", ""],
  ["/api/admin/logout", "login", ""],

  ["/api/sellers", "sellers", ""],
  ["/api/seller/*", "sellers", ""],
  ["/api/sorder", "sellers", "user"],
  ["/api/sorder/cancel", "sellers", "user"],
  ["/api/sorders/mine", "sellers", "user"],
  ["/api/admin/sellers", "sellers", "admin"],
  ["/api/admin/seller", "sellers", "admin"],
  ["/api/admin/seller/*", "sellers", "admin"],
  ["/api/admin/sorders", "sellers", "admin"],
  ["/api/admin/sorder/*", "sellers", "admin"],

  ["/api/order", "orders", "user"],
  ["/api/order/cancel", "orders", "user"],
  ["/api/orders/mine", "orders", "user"],
  ["/api/wallet", "orders", "user"],
  ["/api/driver/*", "orders", ""],
  ["/api/admin/orders", "orders", "admin"],
  ["/api/admin/order/*", "orders", "admin"],
  ["/api/admin/report", "orders", "admin"],
  ["/api/admin/report/reset", "orders", "admin"],
  ["/api/admin/cash", "orders", "admin"],
  ["/api/admin/drivers", "orders", "admin"],
  ["/api/admin/driver", "orders", "admin"],
  ["/api/admin/driver/*", "orders", "admin"],
  ["/api/admin/place/*", "orders", "admin"],

  ["/api/shop", "shop", ""],
  ["/api/pic/*", "shop", ""],
  ["/api/admin/*", "shop", "admin"]
];
const findRoute = p => ROUTES.find(([a]) => a.endsWith("*") ? p.startsWith(a.slice(0, -1)) : p === a);

// the biggest request we take (bytes). Photos come as text inside the request, so the admin needs more.
const KB = 1024, MB = 1024 * KB;
const maxSize = p => p.startsWith("/api/admin/") ? 40 * MB : p.startsWith("/api/seller/") ? 5 * MB : 256 * KB;

const tooMany = () => {
  const r = fail("Too many requests. Please wait a minute and try again.", 429);
  r.headers.set("retry-after", "60");
  return r;
};

// true when this network sent too much in the last minute. The limits are in wrangler.toml.
// No limit set there, or the counter does not answer: let the customer in.
async function overLimit(rl, req) {
  if (!rl) return false;
  try {
    const { success } = await rl.limit({ key: req.headers.get("cf-connecting-ip") || "none" });
    return !success;
  } catch (e) {
    console.error("rate limit:", e);
    return false;
  }
}

// send the request to a server: its own Worker when it is connected, else the same code in here
async function ask(name, req, env) {
  const s = SERVERS[name], own = env[s.bind];
  if (!own) return s.inside.fetch(req, env);
  const r = await own.fetch(req);
  // a server that is down answers with an error page of Cloudflare, not with our JSON
  if (r.status >= 500 && !(r.headers.get("content-type") || "").includes("json")) throw new Error(name + " server answered " + r.status);
  return r;
}

async function health(env, url) {
  const one = async name => {
    const at = env[SERVERS[name].bind] ? "own" : "gateway";
    try {
      const r = await ask(name, new Request(url.origin + "/api/health"), env);
      const d = await r.json();
      return [name, { ok: r.ok && d.server === name, at }];
    } catch (e) {
      return [name, { ok: false, at }];
    }
  };
  const all = await Promise.all(Object.keys(SERVERS).map(one));
  const servers = { login: { ok: true, at: "gateway" }, ...Object.fromEntries(all) };
  return json({ ok: all.every(([, s]) => s.ok), servers });
}

async function gateway(req, env, url) {
  if (!env.OTP_SECRET) return fail("The server is not set up yet (OTP_SECRET).", 500);
  const p = url.pathname, m = req.method;
  const hook = p === "/api/wa/webhook";      // Meta calls this one: no cookie and no origin, it is signed instead

  if (m !== "GET" && m !== "POST") return fail("Not found.", 404);
  if (m === "POST" && !hook) {
    const o = req.headers.get("origin");
    if (o && o !== url.origin) return fail("Not allowed.", 403);
  }
  const route = p === "/api/health" ? [p, "", ""] : findRoute(p);
  if (!route) return fail("Not found.", 404);
  const [, name, who] = route;

  // photos are not counted (one page can have hundreds), nor Meta's messages
  if (!hook && !p.startsWith("/api/pic/")) {
    // /api/login/wa/check is asked again and again while the customer is in WhatsApp
    const loginTry = m === "POST" && /^\/api\/(login|admin\/login|driver\/login|seller\/login)(\/|$)/.test(p) && p !== "/api/login/wa/check";
    if (await overLimit(env.RL_API, req) || (loginTry && await overLimit(env.RL_LOGIN, req))) return tooMany();
  }

  if (m === "POST" && !hook && +(req.headers.get("content-length") || 0) > maxSize(p)) return fail("This is too big to send.", 413);
  if (name === "") return m === "GET" ? health(env, url) : fail("Not found.", 404);

  if (name === "login" || who) await ensureTables(env.DB);
  if (who === "user" && !await currentUser(req, env)) return fail("Please log in again.", 401, { restart: true });
  if (who === "admin" && !await currentAdmin(req, env)) return fail("Please log in as the shop admin.", 401, { admin: true });

  return name === "login" ? login(req, env, url) : ask(name, req, env);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    try {
      return await gateway(req, env, url);
    } catch (e) {
      console.error(e);
      return fail("Something went wrong. Please try again.", 500);
    }
  }
};
