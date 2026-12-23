/* Service worker : met l'application en cache pour un fonctionnement hors ligne.
   Il ne touche jamais aux données (stockées dans IndexedDB). Changer VERSION à chaque mise à jour. */
const VERSION = 'pilotage-v1.3.0';
const FILES = ['./', './index.html', './css/app.css', './css/theme.css', './js/core.js', './js/schema.js', './js/ui.js', './js/views.js', './js/meetings.js', './js/app.js',
  './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', ev => { ev.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', ev => { ev.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Réseau d'abord (pour recevoir les mises à jour), cache en secours (hors ligne)
  ev.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res; }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});
