// Offline first: the game always comes out of the cache, also from one mode to the other. The network is only asked for a new version, when the game starts and when the player comes back to it.
// VERSION is the one of js/version.js: a new one here is what makes the browser fetch all files again, in the background. New files must be added to FILES. test/offline.js checks both.
const VERSION = '2.111', CACHE = `pwned-${VERSION}`;
const FILES = ['./', 'style.css', 'manifest.json',
  ...['main', 'engine', 'levels', 'cards', 'progress', 'sprites', 'audio', 'view', 'boom', 'duel', 'guide', 'god', 'awards', 'shot', 'qr', 'versus', 'secrets', 'city', 'workshop', 'ai', 'rewind', 'trainer', 'attic', 'puzzle', 'book', 'playroom', 'surprise', 'agents', 'trail', 'data', 'themes', 'worlds', 'minis', 'memes', 'solder', 'defrag', 'scan', 'chain', 'table', 'minigame', 'log', 'map', 'mapart', 'atlas', 'replay', 'challenge', 'free', 'shapes', 'version', 'sheet', 'about', 'record', 'coach', 'office', 'hall', 'world', 'planet', 'net', 'match', 'arena', 'turns', 'news'].map(f => `js/${f}.js`),
  'fonts/jersey-10-latin-400-normal.woff2', 'fonts/pixelify-sans-latin-700-normal.woff2', 'icons/favicon-32.png', 'icons/icon-192.png'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  if (!(await (await cache.match('js/version.js')).text()).includes(`'${VERSION}'`)) { await caches.delete(CACHE); throw new Error('The server still has old files'); }   // tried again at the next start
  await self.skipWaiting();
})()));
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
  e.respondWith(caches.open(CACHE).then(c => c.match(request, { ignoreSearch: true })).then(saved => saved || fetch(request)));
});
