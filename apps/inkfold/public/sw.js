// Offline cache, plus the security headers for hosts that cannot send their own (such as GitHub Pages).
// Offline cache. Pages are network-first so updates arrive; hashed assets and engines are cache-first.
const CACHE = 'inkfold-dev';
const HEADERS = __HEADERS__;
const HOME = new URL('./', self.location).pathname;

function secure(response) {
  if (!response || response.status === 0) return response;
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(HEADERS)) headers.set(name, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name.startsWith('inkfold-') && name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(HOME)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const home = request.mode === 'navigate' && url.pathname === HOME;
      const key = home ? HOME : request;
      const cached = await cache.match(key, { ignoreSearch: true });
      const fresh = home;
      if (cached && !fresh) return secure(cached);
      try {
        // Revalidate, so an update is never filled from the browser's stale HTTP cache.
        const response = await fetch(request, { cache: 'no-cache' });
        if (response.status === 200) cache.put(key, response.clone());
        return secure(response);
      } catch (error) {
        if (cached) return secure(cached);
        throw error;
      }
    })(),
  );
});
