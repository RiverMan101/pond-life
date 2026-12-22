// Pond Life service worker.
// Network first: when the iPad is online it always loads the newest version, and quietly
// refreshes the offline copy. When offline it plays from that copy. The journal save lives in
// localStorage on the same address, so updates never touch it.
const VERSION = '202612220235';
const CACHE = 'pondlife-' + VERSION;
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'version.json',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'icons/apple-touch-icon-167.png', 'icons/apple-touch-icon-152.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pondlife-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(req, { cache: 'no-cache' });
      if (fresh && fresh.ok) cache.put(req, fresh.clone());
      return fresh;
    } catch (err) {
      return (await cache.match(req, { ignoreSearch: true })) ||
        (req.mode === 'navigate' ? await cache.match('index.html') : undefined) ||
        Response.error();
    }
  })());
});
