# Kadamalla – real login with Google, WhatsApp and Facebook

This guide puts the shop on **Cloudflare (free plan)**, straight from the
GitHub repo `kadamalla/kadamalla.github.io`. The login code goes to the
customer's **WhatsApp**, and people can also **Continue with Google** or
**Continue with Facebook**.

- Cloudflare Workers: runs the site and the login server (free: 100,000 requests a day)
- Cloudflare D1: the database for customers and logins (free: 5 GB)
- Meta WhatsApp Cloud API: sends the 6-digit code
- Meta Facebook Login: "Continue with Facebook"
- Google Sign-In: "Continue with Google" (free, no business papers needed)

You only need a browser. Everything below is done on websites
(Cloudflare, GitHub, Google, Meta). No commands on your PC.

The GitHub Pages site (https://kadamalla.github.io/) now sends visitors
straight to the real shop on the Cloudflare address. Only its privacy and
delete-data pages still open there.

**Never** paste a token or secret into a file on GitHub, into a chat, or
anywhere online. Secrets go only into Cloudflare's "Secret" boxes.

---

## Part 1 – Cloudflare

### 1.1 Account

Make a free account at https://dash.cloudflare.com/sign-up
(the Kadamalla Gmail is fine) and confirm the email.

### 1.2 The database

1. Cloudflare dashboard → **Storage & Databases → D1 SQL Database → Create**.
2. Name: `kadamalla` → **Create**.
3. Copy the **Database ID** (a long code like `a1b2c3d4-...`).
4. On GitHub, open the repo → `server/wrangler.toml` → the pencil
   (**Edit this file**).
5. Replace `PUT-YOUR-DATABASE-ID-HERE` with the Database ID.
6. **Commit changes**.

The tables are made by the server itself the first time it runs.

### 1.3 Connect GitHub (the site goes online)

1. Dashboard → **Workers & Pages → Create → Workers → Import a repository**.
2. Connect your GitHub account `kadamalla` and pick
   `kadamalla.github.io`.
3. Settings:
   - Project name: `kadamalla` (must match `name` in `wrangler.toml`)
   - **Root directory** (under Advanced / Build settings): `server`
   - Build command: leave empty
   - Deploy command: `npx wrangler deploy`
4. **Save and Deploy**. Wait for the green tick.

You get an address like `https://kadamalla.<your-name>.workers.dev`.
Write it down: Meta needs it later.

From now on, every change you push to GitHub goes online by itself.

### 1.4 The first secret

Dashboard → **Workers & Pages → kadamalla → Settings → Variables and
Secrets → Add**:

| Type   | Name         | Value                                         |
|--------|--------------|-----------------------------------------------|
| Secret | `OTP_SECRET` | any long random text (40+ letters and numbers) |

**Deploy** when it asks. (Keep this text the same forever: if it changes,
all codes stop working and half-done Google or Facebook logins must start again.)

### 1.5 The shop admin (who can open `#admin`)

Only the Google accounts you name here can open the shop admin. Nobody
else can, even with the link. The email is **not** kept in GitHub.

Dashboard → **Workers & Pages → kadamalla → Settings → Variables and
Secrets → Add**:

| Type   | Name           | Value                                   |
|--------|----------------|-----------------------------------------|
| Secret | `ADMIN_EMAILS` | your Google email, e.g. `me@gmail.com`  |

More than one admin: put a comma between them
(`me@gmail.com, helper@gmail.com`). **Deploy** when it asks.

Then open `https://kadamalla.<your-name>.workers.dev/#admin` and tap
**Sign in with Google** with that account. To lock someone out, take
their email out of the secret and Deploy again (they are out at once).

Google login (Part 2) must be set up first.

### 1.6 Drivers (who can open `#driver`)

Nothing to set up in Cloudflare. In the shop admin open **Drivers** and add
each driver with their name, phone, vehicle number and **Google email**
(Gmail). Only those emails can open the driver panel. Send your drivers the
link shown on that page (`https://kadamalla.<your-name>.workers.dev/#driver`).

- The driver opens the link and taps **Sign in with Google** with that email.
- Then taps **Turn on order alerts** and allows notifications. New orders
  then come to the phone with a sound, even when the page is closed.
- **iPhone:** alerts work only after Safari → **Share → Add to Home
  Screen**, and the driver opens the shop from that home screen icon
  (iOS 16.4 or newer).
- To send an order: **Orders** → choose the driver on the order → **Send
  to driver**. The order then shows "Driver has seen it" when they open it.
- **Remove** on the Drivers page locks the driver out at once. A driver who
  still has orders to deliver cannot be removed (send those orders to
  someone else first).

---

## Part 2 – Google login (works without WhatsApp)

Google is free and needs no business registration. Google does not give
us the phone number, so the first time someone uses Google the site asks
for their phone number once. After that, "Continue with Google" logs
them in straight away.

While WhatsApp is not set up, Google is the only way to log in. The
phone number they type is not checked with a code, so call the customer
if an order looks wrong.

### 2.1 A Google Cloud project

1. Go to https://console.cloud.google.com (the Kadamalla Gmail is fine).
2. Top bar → project list → **New project** → name `Kadamalla` → **Create**.
   Make sure the new project is picked in the top bar.

### 2.2 The consent screen (what customers see)

1. Menu → **APIs & Services → OAuth consent screen** (it may be called
   **Google Auth Platform**) → **Get started**.
2. App name: `Kadamalla`. User support email: the Kadamalla Gmail.
3. Audience: **External**.
4. Contact email: the Kadamalla Gmail → **Create**.
5. **Branding** (left menu):
   - App logo: `img/icon-512.png` from the repo (you can skip it)
   - Application home page: `https://kadamalla.<your-name>.workers.dev`
   - Privacy policy link: `https://kadamalla.<your-name>.workers.dev/privacy.html`
   - Authorized domains: `workers.dev` may be refused; leave it empty if so.
   - Save.
6. **Audience** (left menu) → **Publish app** → Confirm.
   (In "Testing", only the test users you add can log in.)
   We ask only for name and ID (`openid`, `profile`), so Google does not
   need to review the app.

### 2.3 The Client ID

1. **Clients** (or **APIs & Services → Credentials**) → **Create client**
   (**Create credentials → OAuth client ID**).
2. Application type: **Web application**. Name: `Kadamalla site`.
3. **Authorized JavaScript origins** → **Add URI**:
   `https://kadamalla.<your-name>.workers.dev` (no `/` at the end).
   Leave **Authorized redirect URIs** empty.
4. **Create**. Copy the **Client ID** (ends with
   `.apps.googleusercontent.com`). It is public, like an address.
   Do **not** copy the Client secret anywhere; the site does not need it.
5. On GitHub edit `server/wrangler.toml`:
   ```
   GOOGLE_CLIENT_ID = "1234567890-abc123.apps.googleusercontent.com"
   ```
   and commit. Cloudflare puts it online in about a minute.

The Google button shows only when the Client ID is set.

**Try it:** open your workers.dev address → **Log in** →
**Continue with Google** → pick your Google account → type your name and
phone number once → done. Log out, then Google again: you are in at once.

If the button says the origin is not allowed, check 2.3 step 3: the
address must match exactly. Google can take a few minutes to accept a new
address.

---

## Part 3 – WhatsApp (Meta)

### 3.1 Make the app

1. Go to https://developers.facebook.com → **My Apps** → **Create app**.
2. Pick the use case **Connect with customers through WhatsApp**
   (and later also Facebook Login, see Part 4). Name it "Kadamalla".
3. Make or pick a **Meta Business account** when it asks.

### 3.2 The test number (free, for trying it)

1. Open **WhatsApp → API Setup**.
2. Meta gives you a **test phone number**. Copy the **Phone number ID**
   (a long number, not the phone number itself).
3. On GitHub edit `server/wrangler.toml`:
   ```
   WA_PHONE_ID = "123456789012345"
   ```
   and commit.
4. Under **To**, add your own WhatsApp number and confirm it with the code
   Meta sends. The test number can send to **5 numbers only**.

### 3.3 The login message (template)

WhatsApp only lets a business start a chat with an approved template.

1. **WhatsApp Manager → Message templates → Create template**.
2. Category: **Authentication**.
3. Name: `kadamalla_login`. Language: **English** (code `en`).
   If you pick "English (US)", set `WA_LANG = "en_US"` in `wrangler.toml`.
4. Code delivery: **Copy code**.
5. You can tick "Add security recommendation" and
   "Add expiry time" → 5 minutes.
6. Submit. Authentication templates are usually approved in a few minutes.

The message looks like: "*123456* is your verification code." with a
**Copy code** button.

### 3.4 A token that does not expire

The token on the API Setup page stops working after 24 hours.
Make a permanent one:

1. https://business.facebook.com → **Settings → Users → System users → Add**.
   Role: **Admin**.
2. **Assign assets** → your app → full control.
   Also your **WhatsApp account** → full control.
3. **Generate new token** → pick your app → tick
   `whatsapp_business_messaging` and `whatsapp_business_management`
   → expiry **Never**.
4. Copy the token (you see it only once). In Cloudflare
   (**kadamalla → Settings → Variables and Secrets → Add**):

   | Type   | Name       | Value       |
   |--------|------------|-------------|
   | Secret | `WA_TOKEN` | the token   |

If it ever leaks, delete it in Meta and make a new one.

**A real number needs one more step, once.** A new number says "Pending" in
WhatsApp Manager and cannot send until it is registered. Meta has no button
for this. Pick a 6-digit PIN, write it down somewhere safe (Meta asks for it
if the number is ever registered again), then run this in PowerShell. It asks
for the token and the PIN:

```powershell
$t = Read-Host "Token"; $p = Read-Host "6-digit PIN"
Invoke-RestMethod -Method Post -Uri "https://graph.facebook.com/v23.0/1579934681859726/register" -Headers @{ Authorization = "Bearer $t" } -ContentType "application/json" -Body (@{ messaging_product = "whatsapp"; pin = $p } | ConvertTo-Json)
```

The long number is `WA_PHONE_ID` from `server/wrangler.toml`. The answer
should be `success: True`. Do this before you add `WA_TOKEN` in Cloudflare,
because the WhatsApp login shows to customers as soon as that secret is there.

**Try it:** open your workers.dev address → **Log in** → your WhatsApp
number → the code arrives on WhatsApp.

### 3.5 Free WhatsApp login (the customer sends the code)

Meta charges for every code the shop sends (3.3, 3.4). It does not charge
for messages customers send to the shop. So the site can also do it the
other way round:

1. The customer taps **Log in with WhatsApp**, then **Open WhatsApp**.
2. Their WhatsApp opens with a message that is already written, with a code in it.
3. They press **Send** and come back to the shop. They are logged in.

You do **not** need the template (3.3), the token (3.4) or `WA_PHONE_ID`
for this. You need a login number in WhatsApp Manager: a number that is
**not** used on the WhatsApp app. Nobody reads the chats of this number, so
do not give it to customers for questions.

Do the steps in this order. The button stays hidden until the last one.

1. In the Meta app that has WhatsApp: **App settings → Basic → App secret →
   Show**, copy it. In Cloudflare
   (**kadamalla → Settings → Variables and Secrets → Add**):

   | Type   | Name              | Value                                       |
   |--------|-------------------|---------------------------------------------|
   | Secret | `WA_APP_SECRET`   | the App secret                              |
   | Secret | `WA_VERIFY_TOKEN` | any long random text (you make it up)       |

2. In the same Meta app: **WhatsApp → Configuration → Webhook**.
   - Callback URL: `https://kadamallastores.lk/api/wa/webhook`
   - Verify token: the same text as `WA_VERIFY_TOKEN`
   - Press **Verify and save**, then turn on the **messages** field.
3. In `server/wrangler.toml` put the login number and commit:
   ```
   WA_LOGIN_NUMBER = "0771234567"
   ```

**Try it:** Log in → **Log in with WhatsApp** → **Open WhatsApp** → Send →
back to the shop. If the page keeps waiting, the message did not reach the
site: check that the **messages** field is on, that the app secret is from
the same Meta app, and that the number is written correctly. To turn this
login off, make `WA_LOGIN_NUMBER` empty again.

Good to know:

- It works only with Sri Lankan mobile numbers.
- A customer who hides their number with a WhatsApp username must use Google.
- When this is on, the shop does not send codes any more, even if the token
  from 3.4 is still there.

---

## Part 4 – Facebook login

Facebook does not give us the phone number. So the first time someone
uses Facebook, the site asks for their WhatsApp number once (with a code).
After that, "Continue with Facebook" logs them in straight away.

### 4.1 Add Facebook Login to the same app

1. https://developers.facebook.com → your Kadamalla app →
   **Use cases → Add use case → Authenticate and request data from users
   with Facebook Login**.
2. Open that use case → **Customize** → keep only `public_profile`
   (we need nothing else).
3. **Settings** of Facebook Login:
   - **Login with the JavaScript SDK**: Yes
   - **Allowed Domains for the JavaScript SDK**:
     `https://kadamalla.<your-name>.workers.dev`
   - **Valid OAuth Redirect URIs**: the same address with `/` at the end
   - Save.

### 4.2 App settings → Basic

| Field                            | What to put                                                   |
|----------------------------------|---------------------------------------------------------------|
| App domains                      | `kadamalla.<your-name>.workers.dev`                           |
| Privacy Policy URL               | `https://kadamalla.<your-name>.workers.dev/privacy.html`      |
| User data deletion → Instructions URL | `https://kadamalla.<your-name>.workers.dev/delete-data.html` |
| Category                         | Shopping                                                      |
| App icon                         | `img/icon-512.png` from the repo                             |

Save.

### 4.3 Give the App ID and App secret to Cloudflare

1. Copy the **App ID** (top of App settings → Basic). It is public.
   On GitHub edit `server/wrangler.toml`:
   ```
   FB_APP_ID = "1234567890123456"
   ```
   and commit.
2. Next to **App secret** press **Show**, copy it. In Cloudflare add:

   | Type   | Name            | Value          |
   |--------|-----------------|----------------|
   | Secret | `FB_APP_SECRET` | the App secret |

The Facebook button shows only when both are set.

### 4.4 Go live

While the app is in **Development** mode, only you (and people you add
under **App roles**) can log in with Facebook. When it works:
top of the app page → **App Mode: Live** (or **Publish**).
`public_profile` needs no App Review.

**Try it:** Log in → **Continue with Facebook** → it asks your WhatsApp
number once → code on WhatsApp → done. Log out, then Facebook again:
you are in at once.

---

## Part 5 – Before real customers use it

- **Your own WhatsApp number**: in WhatsApp Manager add a real business
  number (one that is not used on the WhatsApp app), verify it, and put
  its new **Phone number ID** in `wrangler.toml`.
- **Verify the business** in Meta Business settings, so you can send to
  more people each day.
- **Cost**: Meta charges a small fee for each login message **the shop
  sends** once you go live (not for the free login in 3.5). Add a payment method in WhatsApp Manager. See Meta's
  "WhatsApp Business Platform pricing" page for the Sri Lanka price.
- **Your own domain** later (for example kadamalla.lk): Cloudflare →
  **kadamalla → Settings → Domains & Routes**. Then add the new address in
  Google (2.3) and Facebook Login (4.1, 4.2) too.
- **Never** set `DEV_SHOW_CODE` in Cloudflare. It is only for testing on a PC.

To see errors: Cloudflare → **kadamalla → Logs** (turn on "Workers Logs").

---

## Part 6 – Test on a PC (optional, for a developer)

Needs Node.js 18+. In the `server` folder:

```
npm install
copy .dev.vars.example .dev.vars
npm run db:local
npm run dev
```

Open http://localhost:8787. `.dev.vars` has `DEV_SHOW_CODE=1`, so the code
is shown on the page and nothing is sent. Facebook only works on an
address you added in 4.1.

**Tip (Windows):** if `npm run db:local` says "internal error", the folder
path is too long. Move the project to a short folder like `C:\kadamalla`.

---

## Part 7 – The API Gateway and the servers behind it

```
customer's phone -> kadamalla (API Gateway + login + the shop files)
                      |-> kadamalla-shop      products, prices, categories, photos, home page
                      |-> kadamalla-orders    orders, wallet, money report, drivers
                      |-> kadamalla-sellers   outside sellers and their orders
                    all four use the same database (D1)
```

The website addresses (`/api/...`) are the same as before. The three Workers were made and
connected on 2026-12-27 (steps 7.1 and 7.2 are done). Without them the three servers run
**inside** the gateway, so the shop also works that way.

**7.1 Make the three Workers** (Cloudflare dashboard, once for each). First the code
must be on `main`. Workers & Pages → Create → import the shop's GitHub repository:

| Project name | Root directory |
|---|---|
| `kadamalla-shop` | `server/services/shop` |
| `kadamalla-orders` | `server/services/orders` |
| `kadamalla-sellers` | `server/services/sellers` |

Production branch `main`, build command empty, deploy command `npx wrangler deploy`.
Turn off builds for other branches. The name must be exactly the same as in the table.
They need no secrets and get no public address. Do not change the `kadamalla` project:
its secrets stay where they are.

To save build time, set the build watch paths of each one to `server/src/*` and
its own folder (for example `server/services/shop/*`).

**7.2 Connect them.** When all three are deployed, take away the `#` in front of the
nine `[[services]]`, `binding` and `service` lines in `server/wrangler.toml` and deploy.

**7.3 Check.** Open `https://kadamallastores.lk/api/health`. Each server must say
`"ok":true`, and shop, orders and sellers must say `"at":"own"` (`"gateway"` = still inside).

**To go back:** put the `#` in again and deploy. No data moves, so nothing is lost.

Keep in mind: one push to `main` can now start four builds, one after the other. For a
few minutes a new gateway can talk to an older server, so new code must work with both.

---

## What is where

```
server/wrangler.toml       Cloudflare settings (database id, limits, servers, WhatsApp phone id, FB App ID, Google Client ID)
server/src/index.js        The API Gateway: checks every /api/... request and sends it to the right server
server/src/login.js        Customer login and shop admin login (runs in the gateway)
server/src/session.js      Who is logged in (customer)
server/src/serve.js        The common part of the servers behind the gateway
server/services/shop/      The shop server and its Cloudflare settings
server/services/orders/    The orders server and its Cloudflare settings
server/services/sellers/   The sellers server and its Cloudflare settings
server/src/shop.js         The shop: products, packs, home page, delivery, orders, shop admin
server/src/sellers.js      Outside sellers: their page, items, orders and report
server/src/seed.js         The first products and settings (copied into the database once)
server/src/whatsapp.js     Sends the code with the WhatsApp Cloud API
server/src/walogin.js      Free WhatsApp login: the customer sends the code to us
server/src/facebook.js     Checks the Facebook login with Facebook
server/src/google.js       Checks the Google login (Google's signature on it)
server/src/drivers.js      Drivers: the admin list, driver login, their orders, house locations
server/src/push.js         Order alerts to the driver's phone (Web Push)
server/src/tables.js       Makes the database tables (also in schema.sql)
server/.dev.vars.example   Settings for testing on a PC
.assetsignore              Files Cloudflare must not put online
js/auth.js                 Login in the browser: uses the server, or the demo
js/login.js                The login page
js/live.js                 Gets the shop data and orders from the server (the demo site skips it)
js/drivers.js              Shop admin: Drivers page and "Send to driver" on orders
js/driver-panel.js         The driver panel (#driver)
sw.js                      Shows the order alert on the driver's phone
privacy.html               Privacy policy (Meta needs it)
delete-data.html           How to delete your data (Meta needs it)
```

### Safety built in

- The code is made on the server and only a hash of it is kept.
- A code works for 5 minutes and for 5 tries.
- Max 5 codes for one number in 15 minutes, 20 codes from one network in an hour,
  and 30 seconds between codes.
- Free WhatsApp login (3.5): the number comes from WhatsApp, not from what
  someone types. Every message is checked with Meta's signature. A code works
  once, for 10 minutes, and only in the browser that asked for it. Forwarded
  messages do not count. One risk stays: someone could trick a customer into
  sending **their** code. That is why the message and the page say not to send
  it if someone else asked. Admin, driver and seller pages do not open with it.
- The login is an HttpOnly cookie (page scripts cannot read it), kept for 30 days.
- Other websites cannot call the login server (it checks where the request comes from).
- Facebook: the server asks Facebook if the login is real and made for
  **our** app, using the App secret. A Facebook account is linked to a
  number only after a WhatsApp code for that number.
- Google: the server checks Google's signature on the login and that it
  was made for **our** Client ID and has not expired. A Google account is
  linked to one number, and only to a number that has no account yet.
- Customers can delete their account themselves (Account → Delete my account).
- The gateway limits how many requests one network can send in a minute (600, and 60
  login tries), refuses very big requests, and checks the customer or admin login
  before a request goes to a server. The servers check the login again themselves.
- The three servers behind the gateway have no public address.
- Shop admin: only a verified Google email that is in `ADMIN_EMAILS`. The
  server checks it on every admin action, not only on the login page.
- Drivers: only a verified Google email that the admin added. Each driver
  sees only the orders sent to them. Removing a driver ends their login at
  once. Order alerts carry only the order number, area and time, and are
  sent encrypted (Web Push), only to real push services.
- Orders: the server works out the prices and the total itself (from the
  database), so a changed page cannot make an order cheaper. Cash on delivery only.

### On the server now

Products (price, old price, stock, favorites, photos), ready packs, the
home page, delivery areas, fees and time slots, orders, drivers and saved
house locations. The tables and
the first products are made by themselves the first time the server runs.

### Still in the browser only (next steps)

Saved addresses and profile photos. Order updates
to the customer: the admin taps **WhatsApp** on the order (nothing is sent by itself).
