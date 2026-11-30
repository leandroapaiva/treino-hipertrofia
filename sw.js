/* Service worker: deixa o app funcionando offline (academia sem sinal).
 * Ao publicar uma nova versão, aumente o número em CACHE. */
const CACHE = 'treino-v7';
try { importScripts('imagens.js'); } catch { /* sem lista de imagens */ }
const IMAGES = Object.values(self.IMAGENS || {}).map(p => './' + p);
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './plano.js',
  './equipamento.js',
  './imagens.js',
  './app.js',
  './manifest.webmanifest',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS)
        // ilustrações: uma imagem com problema não impede a instalação
        .then(() => Promise.all(IMAGES.map(u => c.add(u).catch(() => {})))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Responde do cache na hora e atualiza em segundo plano (stale-while-revalidate).
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async cache => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const network = fetch(req)
        .then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; })
        .catch(() => null);
      if (cached) { try { e.waitUntil(network); } catch { /* ok */ } return cached; }
      const res = await network;
      return res || (req.mode === 'navigate' ? cache.match('./index.html') : Response.error());
    })
  );
});
