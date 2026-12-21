self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const obsolete = (await caches.keys()).filter(key => key.startsWith('legacy-review-studio-offline-'));
    await Promise.all(obsolete.map((key) => caches.delete(key)));
    await self.registration.unregister();
  })());
});
