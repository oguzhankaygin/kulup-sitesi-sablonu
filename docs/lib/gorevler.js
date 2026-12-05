import { takvimOlustur, tarihKaydir } from './takvim.js';

const gorevSablonu = [
  ['salon', 'Salon rezervasyonu', 'Lojistik', -14],
  ['afis', 'Afiş hazırla', 'Tasarım', -10],
  ['duyuru', 'Duyuruyu paylaş', 'İletişim', -7],
  ['hatirlatma', 'Hatırlatmayı paylaş', 'İletişim', -1],
  ['yoklama', 'Yoklama al', 'Etkinlik ekibi', 0],
  ['tesekkur', 'Teşekkür mesajını paylaş', 'İletişim', 1],
];

export function gorevleriOner(etkinlik) {
  return gorevSablonu.flatMap(([id, baslik, sorumlu, gun]) => {
    const son_tarih = tarihKaydir(etkinlik.tarih, gun);
    return son_tarih ? [{ id, etkinlik_id: etkinlik.id, baslik, sorumlu, son_tarih, durum: 'yapılacak' }] : [];
  });
}

export function gorevGecikti(gorev, bugun) {
  return gorev.durum !== 'bitti' && Boolean(gorev.son_tarih) && gorev.son_tarih < bugun;
}

export function kisiselVeriVar(metin) {
  const eposta = /[\p{L}\d._%+-]@[\p{L}\d-]{1,63}\.[\p{L}]{2,63}/u;
  const telefon = /(?<!\d)(?:\+?\d[ .()-]{0,4}){9,14}\d(?!\d)/u;
  return eposta.test(metin) || telefon.test(metin);
}

export function gorevOzeti(etkinlik, gorevler) {
  return [
    `*${etkinlik.baslik} · Görevler*`,
    ...gorevler.map(g => `- ${g.baslik} · ${g.sorumlu} · ${g.son_tarih} · ${g.durum}`),
  ].join('\n');
}

export function gorevTakvimi(etkinlik, gorevler, siteKimligi, simdi) {
  return takvimOlustur(gorevler.map(g => ({
    id: `gorev/${g.etkinlik_id}/${g.id}`,
    tarih: g.son_tarih,
    saat: '09:00',
    baslik: g.baslik,
    yer: etkinlik.yer,
    aciklama: `${etkinlik.baslik}\nSorumlu: ${g.sorumlu}\nDurum: ${g.durum}`,
  })), siteKimligi, simdi, { alarm: true });
}
