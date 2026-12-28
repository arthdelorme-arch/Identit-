const CACHE = 'identite-maquette-v13';
const ASSETS = [
  './', './index.html', './maintenance.html', './style.css', './maintenance.css', './script.js', './manifest.json', './manifest.json?v=13',
  './assets/Marianne-Regular.otf', './assets/Marianne-Bold.otf', './assets/carte-identite.png', './assets/carte-identite.png?v=13',
  './assets/document.svg', './assets/notifications.svg', './assets/profil.svg', './assets/scanner.svg',
  './assets/cadre-pointilles.svg', './assets/icon-192-v2.png', './assets/icon-512-v2.png', './assets/icon-maskable-512-v2.png', './assets/apple-touch-icon-v2.png'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('identite-maquette-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => (await caches.match(request)) || caches.match('./index.html')));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request)));
});
