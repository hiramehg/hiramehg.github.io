// Retire the previous Flutter site's worker at its original URL.
// The static portfolio does not register a service worker.
self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all([
      'flutter-app-cache',
      'flutter-temp-cache',
      'flutter-app-manifest'
    ].map(name => caches.delete(name)));
    await self.clients.claim();
    await self.registration.unregister();
  })());
});
