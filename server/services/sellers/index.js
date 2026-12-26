/* server/services/sellers/index.js
   The sellers server: outside sellers, their items and their orders.
   It stands behind the gateway (server/src/index.js) and has no public address. */

import { serve } from "../../src/serve.js";
import { sellerGet, sellerPost } from "../../src/sellers.js";

export default serve("sellers", sellerGet, sellerPost);
