/* Service worker: deixa o app funcionando offline (academia sem sinal) e se atualizando sozinho.
 * Ao publicar uma nova versão, aumente o número em CACHE e em APP_VERSION (app.js). */
const CACHE = 'treino-v14';
try { importScripts('imagens.js'); } catch { /* sem lista de imagens */ }
const IMAGES = Object.values(self.IMAGENS || {}).map(p => './' + p);
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './plano.js',
  './equipamento.js',
  './imagens.js',
  './musculos.js',
  './app.js',
  './manifest.webmanifest',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];
const NETWORK_TIMEOUT = 3500; // sinal fraco na academia: depois disso usa a cópia guardada

// Baixa direto do servidor, ignorando o cache HTTP do aparelho (evita guardar arquivo velho).
const fresh = u => new Request(u, { cache: 'reload' });

async function precache() {
  const c = await caches.open(CACHE);
  await c.addAll(ASSETS.map(fresh));
  // ilustrações: uma imagem com problema não impede a instalação
  await Promise.all(IMAGES.map(u => c.add(fresh(u)).catch(() => {})));
}

self.addEventListener('install', e => {
  e.waitUntil(precache().then(() => self.skipWaiting()));
});

// Botão "Forçar atualização": baixa tudo de novo do servidor e avisa a página quando terminar.
self.addEventListener('message', e => {
  if (e.data !== 'refresh') return;
  e.waitUntil(precache().catch(() => {}).then(() => e.source && e.source.postMessage('refreshed')));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const isImage = url => /\.(webp|png|jpe?g|svg|ico)$/i.test(url.pathname);

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(isImage(url) ? cacheFirst(req) : networkFirst(e, req, url));
});

/** Imagens não mudam de conteúdo: responde do aparelho e só baixa o que faltar. */
async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req, { ignoreSearch: true });
  if (cached) return cached;
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    return Response.error();
  }
}

/** Páginas, scripts e estilos: com internet, sempre a versão mais nova; sem internet, a cópia guardada. */
async function networkFirst(e, req, url) {
  const cache = await caches.open(CACHE);
  const net = fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' })
    .then(res => { if (res.ok) cache.put(req, res.clone()); return res; });
  try { e.waitUntil(net.catch(() => {})); } catch { /* ok */ }
  try {
    const res = await Promise.race([
      net,
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), NETWORK_TIMEOUT))
    ]);
    if (res.ok) return res;
  } catch { /* offline ou lento: usa a cópia */ }
  const cached = await cache.match(req, { ignoreSearch: true })
    || (req.mode === 'navigate' ? await cache.match('./index.html') || await cache.match('./') : null);
  return cached || net.catch(() => Response.error());
}
