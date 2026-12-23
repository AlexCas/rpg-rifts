// Service worker: guarda el juego para jugar sin conexión.
// Al publicar una versión nueva, sube VERSION para que los jugadores reciban los archivos nuevos.
const VERSION = 'umbra-v50';
const CORE = [
  './', 'index.html', 'style.css', 'manifest.webmanifest',
  'src/main.js', 'src/rift.js', 'src/camp.js', 'src/loot.js', 'src/save.js', 'src/config.js',
  'src/map.js', 'src/sprites.js', 'src/talents.js', 'src/assault.js', 'src/caballero.js', 'src/horda.js', 'src/gemas.js', 'src/necromancer.js', 'src/druida.js', 'src/sets.js',
  'src/atlas.js', 'src/atlasmapa.js', 'src/atlasvista.js', 'src/mascotas.js', 'src/mascotavista.js',
  'assets/art.png', 'assets/art.json', 'assets/icon-192.png', 'assets/icon-512.png',
  'assets/loading-bg.png', 'assets/loading-rift.png', 'assets/loading-hero.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Red primero para los archivos del juego (así llegan las actualizaciones); si no hay red, la copia guardada.
// La fuente de Google se guarda la primera vez que se descarga.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !font) return;
  if (font) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); return res;
    })));
    return;
  }
  e.respondWith(fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html'))));
});
