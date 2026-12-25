// Install a complete release before replacing the previous one. Existing races
// keep their worker until all tabs running that release have closed.
const root = self.registration.scope;
const prefix = "pacific-rush:" + root + ":";
const version = prefix + "v4.10.0";
const files = [
  "index.html",
  "manifest.webmanifest",
  "style.css",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png",
  "audio.js",
  "feedback.js",
  "game.js",
  "weather.js",
  "sim.js",
  "pwa.js",
  "view.js",
  "vegas.js",
  "vegas.webp",
  "pnw.webp",
  "rainier.webp",
  "gorge.webp",
  "engine.js",
  "vehicles.js",
  "foliage.js",
  "forest.js",
  "lite.js",
  "world.js",
  "effects.js",
  "roadside.js",
  "living.js",
  "cockpit.js",
  "coast.webp",
  "canyon.webp",
  "finish.webp",
  "hero.webp",
  "car0.webp",
  "car1.webp",
  "car2.webp",
  "car3.webp",
  "car4.webp",
  "memorial.webp",
  "barlow-condensed-latin-400-normal.woff2",
  "barlow-condensed-latin-700-normal.woff2",
  "racing-sans-one-latin-400-normal.woff2",
  "press-start-2p-latin-400-normal.woff2",
];
const urls = new Set(files.map((name) => new URL(name, root).href));
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(version);
      await cache.addAll(
        [...urls].map((url) => new Request(url, { cache: "reload" })),
      );
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith(prefix) && k !== version)
          .map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  url.search = "";
  if (url.href === root) url.pathname += "index.html";
  if (!urls.has(url.href)) return;
  e.respondWith(
    caches
      .match(url.href, { cacheName: version })
      .then((hit) => hit || fetch(e.request)),
  );
});
