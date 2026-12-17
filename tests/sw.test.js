import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const docs = new URL('../docs/', import.meta.url);
const kapsam = 'https://example.org/kulup/';
const pngler = ['./ikon-192.png', './ikon-512.png'];
const istegeBagliDosyalar = [...pngler, './.nojekyll', './veri/gorevler.json'];
const betik = readFileSync(new URL('sw.js', docs), 'utf8');

function calistir() {
  const dinleyiciler = new Map();
  const zorunlu = [];
  const istegeBagli = [];
  const silinen = [];
  const kayitlar = new Map();
  let cevrimici = true;
  let icerik = 'yeni';
  let devraldi = false;
  const depo = {
    async addAll(istekler) { zorunlu.push(...istekler.map(i => i.url)); },
    async add(istek) {
      istegeBagli.push(istek.url);
      throw new Error('İsteğe bağlı dosya eksik');
    },
    async put(istek, yanit) { kayitlar.set(istek.url, yanit); },
    async match(istek, secenek) {
      if (!secenek?.ignoreSearch) return kayitlar.get(istek.url)?.clone();
      const taban = url => url.split('?')[0];
      for (const [url, yanit] of kayitlar) {
        if (taban(url) === taban(istek.url)) return yanit.clone();
      }
    },
  };

  runInNewContext(betik, {
    URL, Request, Response,
    self: {
      registration: { scope: kapsam }, location: new URL(kapsam),
      addEventListener: (ad, calistir) => dinleyiciler.set(ad, calistir),
      async skipWaiting() {},
      clients: { async claim() { devraldi = true; } },
    },
    caches: {
      async open(ad) {
        assert.equal(ad, 'kulup-sitesi-sablonu-v4');
        return depo;
      },
      async keys() { return ['kulup-sitesi-sablonu-v0', 'kulup-sitesi-sablonu-v1', 'kulup-sitesi-sablonu-v2', 'kulup-sitesi-sablonu-v3', 'kulup-sitesi-sablonu-v4', 'baska-v0']; },
      async delete(ad) { silinen.push(ad); },
    },
    async fetch(istek, secenek) {
      assert.equal(secenek.cache, 'no-store');
      if (!cevrimici) throw new Error('Ağ yok');
      return new Response(icerik);
    },
  });

  async function olay(ad, request) {
    let sonuc;
    const bekleyen = [];
    dinleyiciler.get(ad)({
      request,
      waitUntil: soz => bekleyen.push(soz),
      respondWith: soz => { sonuc = soz; },
    });
    await Promise.all(bekleyen);
    return sonuc;
  }

  return { olay, zorunlu, istegeBagli, silinen, devraldi: () => devraldi,
    cevrimdisi: () => { cevrimici = false; }, icerikDegistir: metin => { icerik = metin; } };
}

test('Service worker tüm site dosyalarını listeler ve isteğe bağlı dosya eksikliğini karşılar', async () => {
  const sw = calistir();
  await sw.olay('install');
  const dosyalar = readdirSync(docs, { recursive: true, withFileTypes: true })
    .filter(girdi => girdi.isFile())
    .map(girdi => girdi.parentPath.slice(docs.pathname.length).replace(/\/$/u, '') + '/' + girdi.name)
    .map(girdi => './' + girdi.replace(/^\//u, ''));
  assert.deepEqual(sw.zorunlu.slice().sort(), ['./', ...dosyalar.filter(ad => !istegeBagliDosyalar.includes(ad))]
    .map(ad => new URL(ad, kapsam).href).sort());
  assert.deepEqual(sw.istegeBagli, istegeBagliDosyalar.map(ad => new URL(ad, kapsam).href));

  assert.ok(existsSync(new URL('.nojekyll', docs)));
  const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', docs), 'utf8'));
  for (const ikon of manifest.icons) {
    const yol = new URL(ikon.src, docs);
    if (pngler.includes(ikon.src) && !existsSync(yol)) continue;
    assert.ok(existsSync(yol));
    if (ikon.type === 'image/png') {
      const png = readFileSync(yol);
      assert.equal(png.subarray(1, 4).toString('ascii'), 'PNG');
      assert.equal(ikon.sizes, `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`);
    }
  }
  assert.ok(Array.from(manifest.short_name).length <= 15);
});

test('Service worker ağdan günceller, ağ hatasında sorgusuz önbelleğe döner ve kendi eski sürümünü temizler', async () => {
  const sw = calistir();
  const adres = kapsam + 'veri/kulup.json';
  assert.equal(await (await sw.olay('fetch', new Request(adres))).text(), 'yeni');
  sw.icerikDegistir('daha yeni');
  assert.equal(await (await sw.olay('fetch', new Request(adres))).text(), 'daha yeni');
  sw.cevrimdisi();
  assert.equal(await (await sw.olay('fetch', new Request(adres + '?yenile=1'))).text(), 'daha yeni');
  assert.equal((await sw.olay('fetch', new Request(kapsam + 'olmayan'))).type, 'error');
  assert.equal(await sw.olay('fetch', new Request('https://baska.example/')), undefined);
  assert.equal(await sw.olay('fetch', new Request(adres, { method: 'POST' })), undefined);
  await sw.olay('activate');
  assert.deepEqual(sw.silinen, ['kulup-sitesi-sablonu-v0', 'kulup-sitesi-sablonu-v1', 'kulup-sitesi-sablonu-v2', 'kulup-sitesi-sablonu-v3']);
  assert.equal(sw.devraldi(), true);
});
