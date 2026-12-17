const ONEK = 'kulup-sitesi-sablonu-';
const ONBELLEK = ONEK + 'v4';
const DOSYALAR = [
  './',
  './index.html',
  './kontrol.html',
  './stil.css',
  './app.js',
  './sw.js',
  './manifest.webmanifest',
  './ikon.svg',
  './veri/kulup.json',
  './veri/etkinlikler.json',
  './veri/duyurular.md',
  './lib/guvenli.js',
  './lib/dogrula.js',
  './lib/json-teshis.js',
  './lib/markdown.js',
  './lib/renk.js',
  './lib/takvim.js',
  './lib/claude.js',
  './lib/duyuru-taslak.js',
  './lib/gorevler.js',
];
const ISTEGE_BAGLI_DOSYALAR = ['./ikon-192.png', './ikon-512.png', './.nojekyll', './veri/gorevler.json'];

self.addEventListener('install', olay => {
  olay.waitUntil((async () => {
    const onbellek = await caches.open(ONBELLEK);
    await onbellek.addAll(DOSYALAR.map(ad => new Request(new URL(ad, self.registration.scope), { cache: 'reload' })));
    // İsteğe bağlı dosyalardan biri eksikse site yine önbelleğe alınır.
    await Promise.allSettled(ISTEGE_BAGLI_DOSYALAR.map(ad =>
      onbellek.add(new Request(new URL(ad, self.registration.scope), { cache: 'reload' }))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', olay => {
  olay.waitUntil((async () => {
    const anahtarlar = await caches.keys();
    await Promise.all(anahtarlar
      .filter(ad => ad.startsWith(ONEK) && ad !== ONBELLEK)
      .map(ad => caches.delete(ad)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', olay => {
  const istek = olay.request;
  if (istek.method !== 'GET' || new URL(istek.url).origin !== self.location.origin) return;
  const onbellek = caches.open(ONBELLEK);
  const ag = fetch(istek, { cache: 'no-store' });
  olay.waitUntil(ag.then(yanit => {
    if (yanit.ok && yanit.status !== 206) {
      const kopya = yanit.clone();
      return onbellek.then(depo => depo.put(istek, kopya));
    }
  }).catch(() => {}));
  olay.respondWith(ag.catch(async () => {
    const depo = await onbellek;
    return await depo.match(istek) ?? await depo.match(istek, { ignoreSearch: true }) ?? Response.error();
  }));
});
