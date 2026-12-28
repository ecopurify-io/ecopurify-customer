// Always takes the newest app from the internet; keeps a copy so it still opens on a weak connection.
const C = 'ep-customer';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('version.txt') || /\.(apk|pdf)$/.test(u.pathname)) return;
  const key = u.origin + u.pathname;
  e.respondWith(fetch(e.request, e.request.mode === 'navigate' ? { cache: 'no-cache' } : undefined).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(C).then(x => x.put(key, c))); } return r; })
    .catch(() => caches.match(key).then(r => r || Response.error())));
});
