import { guvenliUrl } from './guvenli.js';

function satirIci(metin) {
  const sonuc = [];
  let once = 0;
  for (const eslesme of metin.matchAll(/\*\*([^*]+)\*\*|\[([^\[\]]+)\]\(([^()]+)\)/gu)) {
    if (eslesme.index > once) sonuc.push({ tur: 'metin', metin: metin.slice(once, eslesme.index) });
    const [tam, kalin, etiket, adres] = eslesme;
    const url = guvenliUrl(adres, ['https:', 'mailto:']);
    if (kalin) sonuc.push({ tur: 'strong', metin: kalin });
    else if (url) sonuc.push({ tur: 'a', metin: etiket, url });
    else sonuc.push({ tur: 'metin', metin: tam });
    once = eslesme.index + tam.length;
  }
  if (once < metin.length) sonuc.push({ tur: 'metin', metin: metin.slice(once) });
  return sonuc;
}

export function markdownAyristir(metin) {
  const bloklar = [];
  let paragraf = [];
  function paragrafEkle() {
    if (paragraf.length) bloklar.push({ tur: 'p', icerik: satirIci(paragraf.join(' ')) });
    paragraf = [];
  }
  for (const hamSatir of metin.normalize('NFC').split(/\r?\n/u)) {
    const satir = hamSatir.trim();
    const baslik = /^(#{1,2})\s+(.+)$/u.exec(satir);
    const madde = /^([-*]|\d+\.)\s+(.+)$/u.exec(satir);
    if (!satir || baslik || madde) paragrafEkle();
    if (baslik) {
      bloklar.push({ tur: baslik[1].length === 1 ? 'h3' : 'h4', icerik: satirIci(baslik[2]) });
    } else if (madde) {
      const tur = madde[1].endsWith('.') ? 'ol' : 'ul';
      const son = bloklar.at(-1);
      if (son?.tur === tur && !son.kapali) son.icerik.push(satirIci(madde[2]));
      else bloklar.push({ tur, icerik: [satirIci(madde[2])] });
    } else if (satir) {
      paragraf.push(satir);
    } else if (bloklar.length) {
      bloklar.at(-1).kapali = true;
    }
  }
  paragrafEkle();
  return bloklar.map(({ tur, icerik }) => ({ tur, icerik }));
}
