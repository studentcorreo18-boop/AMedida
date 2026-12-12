// Service worker: guarda la app en caché para que abra sin conexión.
const CACHE = 'amedida-v2';
const FILES = ['./', 'index.html', 'styles.css', 'manifest.json', 'icon.svg', 'js/app.js', 'js/domain.js', 'js/data.js'];
addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))));
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x))))));
addEventListener('fetch', (e) => e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request))));
