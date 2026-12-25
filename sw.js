// Offline mode: network first, so updates arrive at once; the cache answers when there is no connection.
// New files that the game needs at start must be added to FILES.
const CACHE = 'pwned-1';
const FILES = ['./', 'style.css', 'manifest.json',
  ...['main', 'engine', 'levels', 'cards', 'progress', 'sprites', 'audio', 'view', 'boom', 'duel', 'guide', 'god', 'awards', 'shot', 'qr', 'versus', 'secrets', 'city', 'workshop', 'ai', 'rewind', 'trainer', 'attic', 'puzzle', 'book', 'themes', 'worlds', 'minis', 'solder', 'defrag', 'scan', 'chain', 'table', 'minigame', 'log', 'map', 'mapart', 'atlas', 'replay', 'challenge', 'free', 'shapes', 'version', 'sheet', 'about', 'record', 'coach', 'office', 'hall', 'world', 'planet', 'net', 'match', 'arena', 'turns'].map(f => `js/${f}.js`),
  'fonts/jersey-10-latin-400-normal.woff2', 'fonts/pixelify-sans-latin-700-normal.woff2', 'icons/favicon-32.png', 'icons/icon-192.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE)
  .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith('pwned-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// A duel: the other player is there, or has made a move. The message itself is empty, see worker/push.js.
self.addEventListener('push', e => e.waitUntil(self.registration.showNotification('Pwned', { body: 'Your duel: somebody is waiting for you.', icon: 'icons/icon-192.png', tag: 'duel', renotify: true })));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async all => {
    const there = all.find(c => new URL(c.url).hash.startsWith('#duel'));
    return there ? there.focus() : self.clients.openWindow('./#duel');
  }));
});
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const answer = await fetch(request, request.mode === 'navigate' ? {} : { cache: 'no-cache' });
      if (answer.ok) e.waitUntil(cache.put(request, answer.clone()));
      return answer;
    } catch (error) {
      const saved = await cache.match(request, { ignoreSearch: true });
      if (saved) return saved;
      throw error;
    }
  })());
});
