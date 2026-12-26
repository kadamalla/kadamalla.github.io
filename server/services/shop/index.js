/* server/services/shop/index.js
   The shop server: products, prices, categories, photos and the home page settings.
   It stands behind the gateway (server/src/index.js) and has no public address. */

import { serve } from "../../src/serve.js";
import { shopGet, shopPost } from "../../src/shop.js";

export default serve("shop", shopGet, shopPost);
