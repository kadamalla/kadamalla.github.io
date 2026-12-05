/* sw.js
   Order alerts for drivers (Web Push). The phone runs this file in the
   background, so a new order shows even when the driver panel is closed.
   It does not save pages for offline use (no fetch handler). */

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

const ORDER_NO = /^KD\d{6}$/;
const tabs = () => self.clients.matchAll({ type: "window", includeUncontrolled: true });

self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = {}; }
  const no = ORDER_NO.test(d.no || "") ? d.no : "";
  const title = String(d.title || "Kadamalla").slice(0, 80);
  const body = String(d.body || "You have a new order.").slice(0, 200);
  e.waitUntil(Promise.all([
    self.registration.showNotification(title, {
      body, tag: no || "kd", renotify: true, data: { no },
      icon: "img/icon-192.png", badge: "img/icon-192.png", vibrate: [200, 100, 200]
    }),
    // an open driver panel loads the new order at once
    tabs().then(list => list.forEach(c => c.postMessage({ kd: "order", no })))
  ]));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const no = (e.notification.data || {}).no || "";
  e.waitUntil(tabs().then(list => {
    const c = list.find(x => "focus" in x);
    if (c) { c.postMessage({ kd: "open", no }); return c.focus(); }
    return self.clients.openWindow(new URL("./#driver" + (no ? "/" + no : ""), self.registration.scope).href);
  }));
});
