const CACHE = "kanaele-v11";
const FILES = ["./", "index.html", "kompass-start.js", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: "reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const seite = e.request.mode === "navigate";
  const key = seite ? "index.html" : e.request;      // geteilte Links (?url=…) nicht einzeln speichern
  const netz = fetch(e.request).then(async r => {
    if (r.ok) { const copy = r.clone(); const c = await caches.open(CACHE); await c.put(key, copy); }
    return r;
  });
  e.waitUntil(netz.catch(() => {}));
  // Netz zuerst; dauert es länger als 2 Sekunden oder klappt es nicht, sofort die gespeicherte Version zeigen
  e.respondWith((async () => {
    const alt = await caches.match(key);
    if (!alt) return netz;
    const warten = new Promise(res => setTimeout(() => res(null), 2000));
    try {
      const r = await Promise.race([netz, warten]);
      return r && r.ok ? r : alt;
    } catch (err) { return alt; }
  })());
});
