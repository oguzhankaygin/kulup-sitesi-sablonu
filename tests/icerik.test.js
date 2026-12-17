import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { kulupDogrula, etkinlikleriDogrula, jsonOku, tarihGecerli } from '../docs/lib/dogrula.js';
import { markdownAyristir } from '../docs/lib/markdown.js';
import { guvenliUrl } from '../docs/lib/guvenli.js';

const oku = ad => readFileSync(new URL('../docs/veri/' + ad, import.meta.url), 'utf8');
const kulup = JSON.parse(oku('kulup.json'));
const etkinlikler = JSON.parse(oku('etkinlikler.json'));

test('Örnek veri üç dosyada da kullanılabilir', () => {
  assert.deepEqual(kulupDogrula(kulup), { veri: kulup, hatalar: [] });
  assert.deepEqual(etkinlikleriDogrula(etkinlikler), { veri: etkinlikler, hatalar: [] });
  assert.equal(etkinlikler.length, 4);
  assert.equal(markdownAyristir(oku('duyurular.md')).filter(blok => blok.tur === 'h3').length, 2);
});

test('Kulüp doğrulaması alanı bildirir ve geçerli içeriği korur', () => {
  const { veri, hatalar } = kulupDogrula({
    ...kulup, renk: '#fff', eposta: 'bilgi@example.org?subject=test',
    uye_formu_url: 'javascript:alert(1)',
    sosyal: [{ ad: 'Güvensiz', url: '//example.org' }, { ad: 'Kulüp', url: 'https://example.org/kulup' }],
    yonetim_kurulu: [{ ad: 'Başkan' }],
  });
  for (const alan of ['renk', 'eposta', 'uye_formu_url', 'sosyal[0].url', 'yonetim_kurulu[0].gorev']) {
    assert.ok(hatalar.some(hata => hata.startsWith('kulup.json.' + alan + ':')));
  }
  assert.equal(veri.ad, kulup.ad);
  assert.deepEqual(veri.sosyal, [{ ad: 'Kulüp', url: 'https://example.org/kulup' }]);
  assert.equal(veri.renk, undefined);
  assert.match(kulupDogrula(null).hatalar[0], /^kulup\.json:/u);
});

test('Etkinlik şeması tarih, saat, sınır, bağlantı ve kimlik hatalarını birbirinden ayırır', () => {
  const [iyi] = etkinlikler;
  const sonuc = etkinlikleriDogrula([
    iyi,
    { ...iyi, id: 'kotu', tarih: '2026-02-29', saat: '24:00', bitis_saat: null,
      baslik: 'x'.repeat(121), kayit_url: 'http://example.org', etiketler: ['x', 123] },
    { ...iyi, id: 'erken-bitis', bitis_saat: '00:01' },
    { ...iyi, id: 'gun-boyu', saat: null, bitis_saat: '17:00' },
    iyi,
    null,
  ]);
  assert.deepEqual(sonuc.veri, [iyi]);
  for (const alan of ['[1].tarih', '[1].saat', '[1].baslik', '[1].kayit_url', '[1].etiketler[1]',
    '[2].bitis_saat', '[3].bitis_saat', '[4].id', '[5]']) {
    assert.ok(sonuc.hatalar.some(hata => hata.startsWith('etkinlikler.json' + alan + ':')));
  }
  assert.match(etkinlikleriDogrula({}).hatalar[0], /^etkinlikler\.json:/u);
  assert.equal(tarihGecerli('2028-02-29'), true);
  assert.equal(tarihGecerli('2028-2-29'), false);
  assert.equal(tarihGecerli('2028-04-31'), false);
  assert.equal(tarihGecerli('0000-01-01'), false);
});

test('JSON söz dizimi hatasında satır sayısı gösterilir', () => {
  assert.throws(() => jsonOku('{\n  "ad": "Kulüp",\n}'), /satır 2, sütun 16\): Son öğeden sonra virgül/u);
  assert.deepEqual(jsonOku('{"ad":"Kulüp"}'), { ad: 'Kulüp' });
});

test('Markdown başlıkları, paragrafları, listeleri ve izinli bağlantıları ayrıştırır', () => {
  const bloklar = markdownAyristir('# Duyuru\r\n## Ayrıntı\n\n**Önemli** bilgi\naynı paragraf\n\n- [Site](https://example.org)\n- [E-posta](mailto:kulup@example.org)\n\n- Yeni liste\n\n1. İlk');
  assert.deepEqual(bloklar.map(b => b.tur), ['h3', 'h4', 'p', 'ul', 'ul', 'ol']);
  assert.deepEqual(bloklar[2].icerik, [{ tur: 'strong', metin: 'Önemli' }, { tur: 'metin', metin: ' bilgi aynı paragraf' }]);
  assert.deepEqual(bloklar[3].icerik.flat().map(p => p.url), ['https://example.org/', 'mailto:kulup@example.org']);
});

test('Markdown güvenli olmayan bağlantıları ve HTML etiketlerini metin olarak tutar', () => {
  const metin = '<img src=x onerror=alert(1)> [x](javascript:evil) [y](http://example.org)';
  const parcalar = markdownAyristir(metin)[0].icerik;
  assert.ok(parcalar.every(p => p.tur === 'metin'));
  assert.equal(parcalar.map(p => p.metin).join(''), metin);
  assert.equal(guvenliUrl('https://kisi:sifre@example.org'), null);
  assert.equal(guvenliUrl('java\tscript:evil', ['https:', 'mailto:']), null);
});

test('JSON ve Markdown veri dosyaları ayrık Türkçe karakterleri NFC biçiminde işler', () => {
  assert.deepEqual(jsonOku(oku('kulup.json').normalize('NFD')), kulup);
  assert.deepEqual(jsonOku(oku('etkinlikler.json').normalize('NFD')), etkinlikler);
  const duyurular = oku('duyurular.md');
  assert.deepEqual(markdownAyristir(duyurular.normalize('NFD')), markdownAyristir(duyurular));
});

test('Kurgusal örnek e-postası example.org alanındadır ve README değişim adımıyla başlar', () => {
  assert.match(kulup.eposta, /^[^@]+@example\.org$/u);
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const [, ilkParagraf] = readme.split(/\r?\n\r?\n/u);
  assert.match(ilkParagraf, /kurgusal.*kendi kulübünüzün verisiyle değiştirin/iu);
});
