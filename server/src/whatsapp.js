/* server/src/whatsapp.js
   Sends the login code with the WhatsApp Cloud API (Meta).
   Needs an approved "Authentication" template with a "Copy code" button.
   Settings (see SETUP.md):
     WA_TOKEN        secret: the permanent access token (System User)
     WA_PHONE_ID     the "Phone number ID" from WhatsApp > API Setup
     WA_TEMPLATE     template name, e.g. kadamalla_login
     WA_LANG         template language code, e.g. en or en_US
     WA_API_VERSION  Graph API version, e.g. v23.0 */

export async function sendWhatsAppCode(env, phoneKey, code) {
  if (!env.WA_TOKEN || !env.WA_PHONE_ID) {
    console.error("WhatsApp is not set up: WA_TOKEN or WA_PHONE_ID is missing");
    return { ok: false };
  }
  const to = "94" + phoneKey.slice(1);             // 0771234567 -> 94771234567
  const url = `https://graph.facebook.com/${env.WA_API_VERSION || "v23.0"}/${env.WA_PHONE_ID}/messages`;
  const body = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "template",
    template: {
      name: env.WA_TEMPLATE || "kadamalla_login",
      language: { code: env.WA_LANG || "en" },
      components: [
        // the code inside the message text
        { type: "body", parameters: [{ type: "text", text: code }] },
        // the "Copy code" button (Meta calls it a url button)
        { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] }
      ]
    }
  };
  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { authorization: "Bearer " + env.WA_TOKEN, "content-type": "application/json" },
      body: JSON.stringify(body)
    });
  } catch (e) {
    console.error("WhatsApp send failed (network)", e);
    return { ok: false };
  }
  if (!res.ok) {
    // shows in "npx wrangler tail" and the Cloudflare dashboard logs
    console.error("WhatsApp send failed", res.status, await res.text());
    return { ok: false };
  }
  return { ok: true };
}
