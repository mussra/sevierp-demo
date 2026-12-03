// Service worker de SeviERP: solo guarda la "carcasa" estática (HTML, JS, CSS, iconos) para abrir la app sin red.
// Nunca guarda datos: ni /api/, ni peticiones con credenciales, ni respuestas con cache-control no-store, ni otros orígenes.
// Los permisos por perfil los aplica siempre el servidor; sin red no hay datos que mostrar.
const CACHE = 'sevierp-shell-v2';
const SHELL = ['./', './offline.html', './manifest.webmanifest', './icon-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
const cacheable = (req, res) => res && res.status === 200 && res.type === 'basic' && !/no-store|private/i.test(res.headers.get('cache-control') || '') && !req.headers.has('authorization');
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/') || req.headers.has('range')) return;
  const put = (res) => { if (cacheable(req, res)) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; };
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(put).catch(() => caches.match(req).then((m) => m || caches.match('./')).then((m) => m || caches.match('./offline.html'))));
    return;
  }
  // Recursos estáticos: primero la copia guardada y se actualiza en segundo plano
  e.respondWith(caches.match(req).then((m) => { const net = fetch(req).then(put).catch(() => m); return m || net; }));
});
