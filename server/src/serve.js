/* server/src/serve.js
   The frame of every server behind the gateway (services/shop, services/orders, services/sellers):
   the tables, the body, "Not found." and one error format. get and post answer or give null. */

import { ensureTables } from "./tables.js";
import { ensureShop } from "./shop.js";
import { currentUser } from "./session.js";
import { fail, json, readBody } from "./util.js";

export const serve = (name, get, post) => ({
  async fetch(req, env) {
    const url = new URL(req.url), m = req.method;
    try {
      if (url.pathname === "/api/health") {          // asked by the gateway only
        await env.DB.prepare("SELECT 1 AS n").first();
        return json({ ok: true, server: name });
      }
      await ensureTables(env.DB);
      if (!url.pathname.startsWith("/api/pic/")) await ensureShop(env.DB);
      const me = () => currentUser(req, env);        // the logged-in customer or null
      let r = null;
      if (m === "GET") r = await get(req, env, url, me);
      else if (m === "POST") r = await post(req, env, url, await readBody(req), me);
      return r || fail("Not found.", 404);
    } catch (e) {
      console.error(name + " server:", e);
      return fail("Something went wrong. Please try again.", 500);
    }
  }
});
