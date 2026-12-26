/* server/services/orders/index.js
   The orders server: orders, the wallet, the money report and the delivery drivers.
   It stands behind the gateway (server/src/index.js) and has no public address. */

import { serve } from "../../src/serve.js";
import { ordersGet, ordersPost } from "../../src/shop.js";
import { driverGet, driverPost } from "../../src/drivers.js";

export default serve("orders",
  async (req, env, url, me) => await driverGet(req, env, url) || ordersGet(req, env, url, me),
  async (req, env, url, body, me) => await ordersPost(req, env, url, body, me) || driverPost(req, env, url, body));
