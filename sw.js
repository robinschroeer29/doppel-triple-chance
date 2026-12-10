
const CACHE = 'dtc-v10-stable';

const CORE_FILES = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(async cache => {
      await Promise.all(
        CORE_FILES.map(file =>
          cache.add(file).catch(error =>
            console.warn('Datei konnte nicht vorgeladen werden:', file, error)
          )
        )
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key !== CACHE).map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Audiodateien immer zuerst frisch laden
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
        .catch(async () => {
          return (await caches.match(request)) || Response.error();
        })
    );
    return;
  }

  // HTML und JavaScript bevorzugt frisch laden
  if (
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.webmanifest')
  ) {
    event.respondWith(
      fetch(new Request(request, { cache: 'no-store' }))
        .then(async response => {
          if (response.ok) {
            const cache = await caches.open(CACHE);
            await cache.put(request, response.clone());
          }
          return response;
        })
        .catch(async () => {
          return (await caches.match(request)) ||
            (request.mode === 'navigate'
              ? await caches.match('./index.html')
              : Response.error());
        })
    );
    return;
  }

  // Sonstige Dateien aus dem Cache laden
  event.respondWith(
    caches.match(request).then(cached =>
      cached || fetch(request)
    )
  );
});
