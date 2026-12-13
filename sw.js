// Service worker: guarda la app en caché para que abra sin conexión.
const CACHE = 'amedida-v4';
const FILES = ['./', 'index.html', 'styles.css', 'manifest.json', 'icon.svg'];
addEventListener('install', (e) => { skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); });
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => clients.claim())));
// Red primero (siempre la versión nueva); si no hay conexión, usa la caché.
addEventListener('fetch', (e) => e.respondWith(fetch(e.request).catch(() => caches.match(e.request))));
