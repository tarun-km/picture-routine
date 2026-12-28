// Keeps the whole app on the phone. Online: newest files. Offline or slow: the saved copy.
// Change VERSION when the list of files changes.
const VERSION = 'picture-routine-mvp-1';
const FILES = ['./', 'index.html', 'styles.css', 'icon.svg', 'manifest.webmanifest', 'src/strings.js', 'src/pictures.js',
  'src/routines.js', 'src/model.js', 'src/device.js', 'src/app.js'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((keys) => Promise.all(keys.filter((k) => k.startsWith('picture-routine-') && k !== VERSION).map((k) => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const saved = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then((r) => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    if (!saved) return fresh;
    fresh.catch(() => {});
    return Promise.race([fresh.catch(() => saved), new Promise((r) => setTimeout(r, 2000, saved))]);
  })());
});
