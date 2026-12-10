const CACHE = 'dtc-v8-all-field-voices';
const FIELD_FILES = [
  ...Array.from({ length: 20 }, (_, i) => `./audio/doppel/doppel_${String(i + 1).padStart(2, '0')}.m4a`),
  ...Array.from({ length: 20 }, (_, i) => `./audio/triple/triple_${String(i + 1).padStart(2, '0')}.m4a`),
  './audio/bullseye/bullseye.m4a'
];
const OLD_VOICE_FILES = ['treffer', 'lead', 'sieg'].flatMap(folder =>
  Array.from({ length: 8 }, (_, i) => `./audio/${folder}/${folder}_${String(i + 1).padStart(2, '0')}.m4a`)
);
const FILES = [
  './', './index.html', './style.css', './app.js', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', ...FIELD_FILES, ...OLD_VOICE_FILES
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (url.pathname.includes('/audio/')) {
    event.respondWith(
      fetch(new Request(request, { cache: 'no-store' }))
        .then(async response => {
          if (response.ok) {
            const cache = await caches.open(CACHE);
            await cache.put(request, response.clone());
          }
          return response;
        })
        .catch(async () => (await caches.match(request)) || Response.error())
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).catch(() =>
      request.mode === 'navigate' ? caches.match('./index.html') : Response.error()
    ))
  );
});
