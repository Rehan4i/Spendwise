const CACHE = "spendwise-v1";
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/"]))); });
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE && k !== "shared") await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  // Screenshots shared from another app (Android share sheet) arrive here.
  if (e.request.method === "POST" && u.pathname === "/share-target") {
    e.respondWith((async () => {
      const fd = await e.request.formData();
      const files = fd.getAll("screenshots").filter((f) => typeof f !== "string");
      const c = await caches.open("shared");
      for (const k of await c.keys()) await c.delete(k);
      await Promise.all(files.map((f, i) => c.put("/shared/" + i, new Response(f, { headers: { "Content-Type": f.type, "X-Name": encodeURIComponent(f.name || "screenshot.png") } }))));
      return Response.redirect("/?shared=" + files.length, 303);
    })());
    return;
  }
  if (e.request.method !== "GET") return;
  // Network first, so updates show up; cached copy is used when offline.
  e.respondWith(fetch(e.request).then((r) => {
    if (u.origin === location.origin && r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request).then((r) => r || caches.match("/"))));
});
