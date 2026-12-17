import { kulupDogrula, etkinlikleriDogrula, gorevDurumlari, gorevleriDogrula, jsonOku } from './lib/dogrula.js';
import { markdownAyristir } from './lib/markdown.js';
import { kontrastiDuzelt } from './lib/renk.js';
import { istanbulBugun, etkinlikleriAyir, takvimOlustur } from './lib/takvim.js';
import { claudeIstemi, claudeYanitiDogrula, kaynakTarihleri, metinSiniri } from './lib/claude.js';

import { duyuruIstemi, duyuruTaslaklari, duyuruYanitiDogrula, gunYaz, hatirlatmaOnerileri, taslakSinirlari } from './lib/duyuru-taslak.js';
import { gorevGecikti, gorevleriOner, gorevOzeti, gorevTakvimi, kisiselVeriVar } from './lib/gorevler.js';

const bul = id => document.getElementById(id);
const siteKimligi = new URL('./', location.href).href;
const tarihBicimi = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'UTC' });

function oge(tur, metin, sinif) {
  const dugum = document.createElement(tur);
  if (metin !== undefined) dugum.textContent = metin;
  if (sinif) dugum.className = sinif;
  return dugum;
}

function baglanti(metin, adres, sinif) {
  const dugum = oge('a', metin, sinif);
  dugum.href = adres;
  return dugum;
}

function durum(alan, metin, hatalar = []) {
  alan.replaceChildren();
  if (metin) alan.append(oge('p', metin));
  if (hatalar.length) {
    const liste = oge('ul', undefined, 'hatalar');
    for (const hata of hatalar) liste.append(oge('li', hata));
    alan.append(liste);
  }
}

async function dosyaOku(ad, varsayilan, oku, istegeBagli = false) {
  try {
    const yanit = await fetch('./veri/' + ad, { cache: 'no-store' });
    if (istegeBagli && yanit.status === 404) return { veri: varsayilan, hatalar: [] };
    if (!yanit.ok) return { veri: varsayilan, hatalar: [`${ad}: Dosya yüklenemedi (HTTP ${yanit.status}).`] };
    return oku(await yanit.text());
  } catch (hata) {
    const mesaj = hata instanceof TypeError ? 'Dosya yüklenemedi. Bağlantınızı kontrol edin.' : hata.message;
    return { veri: varsayilan, hatalar: [`${ad}: ${mesaj}`] };
  }
}

async function dosyalariYukle() {
  const [kulup, etkinlikler, duyurular] = await Promise.all([
    dosyaOku('kulup.json', {}, metin => kulupDogrula(jsonOku(metin))),
    dosyaOku('etkinlikler.json', [], metin => etkinlikleriDogrula(jsonOku(metin))),
    dosyaOku('duyurular.md', [], metin => ({ veri: markdownAyristir(metin), hatalar: [] })),
  ]);
  return {
    kulup: kulup.veri,
    etkinlikler: etkinlikler.veri,
    duyurular: duyurular.veri,
    hatalar: [...kulup.hatalar, ...etkinlikler.hatalar, ...duyurular.hatalar],
  };
}

function renkUygula(renk = '#4f46e5') {
  const stil = document.documentElement.style;
  stil.setProperty('--kulup-rengi', renk);
  for (const [tema, zemin, yuzey] of [
    ['acik', '#f7f8fc', '#ffffff'],
    ['koyu', '#121525', '#1b2033'],
  ]) {
    stil.setProperty(`--vurgu-${tema}-zemin`, kontrastiDuzelt(renk, zemin));
    stil.setProperty(`--vurgu-${tema}-yuzey`, kontrastiDuzelt(renk, yuzey));
  }
  document.querySelector('meta[name="theme-color"]').content = renk;
}

function markdownGoster(bloklar, alan) {
  function satirEkle(hedef, satir) {
    for (const parca of satir) {
      if (parca.tur === 'metin') hedef.append(document.createTextNode(parca.metin));
      else if (parca.tur === 'a') hedef.append(baglanti(parca.metin, parca.url));
      else hedef.append(oge('strong', parca.metin));
    }
  }
  for (const { tur, icerik } of bloklar) {
    const blok = oge(tur);
    if (tur === 'ul' || tur === 'ol') {
      for (const satir of icerik) {
        const madde = oge('li');
        satirEkle(madde, satir);
        blok.append(madde);
      }
    } else satirEkle(blok, icerik);
    alan.append(blok);
  }
  if (!bloklar.length) alan.append(oge('p', 'Henüz duyuru yok.'));
}

function takvimIndir(etkinlikler, ad) {
  indir(takvimOlustur(etkinlikler, siteKimligi), ad, 'text/calendar;charset=utf-8');
}

function indir(metin, ad, type) {
  const url = URL.createObjectURL(new Blob([metin], { type }));
  const indirme = baglanti('', url);
  indirme.download = ad;
  indirme.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function kart(etkinlik) {
  const dugum = oge('article', undefined, 'kart');
  const tarih = oge('time', tarihBicimi.format(new Date(etkinlik.tarih + 'T00:00:00Z')));
  tarih.dateTime = etkinlik.tarih;
  const zaman = oge('p', undefined, 'tarih');
  zaman.append(tarih, etkinlik.saat ? ` · ${etkinlik.saat}${etkinlik.bitis_saat ? '–' + etkinlik.bitis_saat : ''}` : ' · Gün boyu');
  dugum.append(zaman, oge('h3', etkinlik.baslik), oge('p', etkinlik.yer, 'yer'), oge('p', etkinlik.aciklama));
  if (etkinlik.etiketler.length) {
    const etiketler = oge('ul', undefined, 'etiketler');
    etiketler.append(...etkinlik.etiketler.map(etiket => oge('li', etiket)));
    dugum.append(etiketler);
  }
  const eylemler = oge('div', undefined, 'eylemler');
  const indir = oge('button', '.ics olarak ekle', 'ikincil');
  indir.type = 'button';
  indir.setAttribute('aria-label', `${etkinlik.baslik} etkinliğini .ics olarak ekle`);
  indir.addEventListener('click', () => takvimIndir([etkinlik], etkinlik.id + '.ics'));
  if (etkinlik.kayit_url) eylemler.append(baglanti('Kayıt ol', etkinlik.kayit_url));
  eylemler.append(indir);
  dugum.append(eylemler);
  return dugum;
}

function yonetimGoster(kulup, alan) {
  if (!kulup.yonetim_kurulu?.length) return;
  const liste = oge('ul');
  for (const { ad, gorev } of kulup.yonetim_kurulu) liste.append(oge('li', `${ad} · ${gorev}`));
  alan.append(oge('h3', 'Yönetim kurulu'), liste);
}

function iletisimGoster(kulup, alan) {
  const baglantilar = [...(kulup.sosyal ?? [])];
  if (kulup.eposta) baglantilar.unshift({ ad: kulup.eposta, url: 'mailto:' + kulup.eposta });
  for (const { ad, url } of baglantilar) {
    const madde = oge('li');
    madde.append(baglanti(ad, url));
    alan.append(madde);
  }
}

function siteyiGoster({ kulup, etkinlikler, duyurular, hatalar }) {
  durum(bul('dosya-durumu'), hatalar.length ? 'Bazı içerik alanları kontrol edilmeli.' : '', hatalar);
  renkUygula(kulup.renk);
  document.title = kulup.ad ?? 'Öğrenci kulübü';
  for (const [id, deger] of Object.entries({
    'kulup-adi': document.title, marka: kulup.kisa_ad ?? document.title,
    universite: kulup.universite, slogan: kulup.slogan, aciklama: kulup.aciklama,
  })) {
    bul(id).textContent = deger ?? '';
    bul(id).hidden = !deger;
  }
  if (kulup.uye_formu_url) bul('hero-eylemler').prepend(baglanti('Üye ol', kulup.uye_formu_url, 'dugme'));
  const { yaklasan, gecmis } = etkinlikleriAyir(etkinlikler, istanbulBugun());
  bul('yaklasan').append(...(yaklasan.length ? yaklasan.map(kart) : [oge('p', 'Henüz yaklaşan etkinlik yok.')]));
  bul('gecmis').append(...gecmis.map(kart));
  bul('gecmis-kutusu').hidden = !gecmis.length;
  bul('takvim-indir').disabled = !etkinlikler.length;
  bul('takvim-indir').addEventListener('click', () => takvimIndir([...yaklasan, ...gecmis], 'takvim.ics'));
  markdownGoster(duyurular, bul('duyuru-icerik'));
  yonetimGoster(kulup, bul('yonetim'));
  iletisimGoster(kulup, bul('baglantilar'));
  bul('baglantilar').parentElement.hidden = !bul('baglantilar').childElementCount;
  document.querySelector('nav a[href="#iletisim"]').hidden = bul('baglantilar').parentElement.hidden;
}

function onizlemeGoster({ kulup, etkinlikler, duyurular }) {
  const alan = bul('onizleme');
  const bilgi = oge('section');
  bilgi.append(oge('h2', kulup.ad ?? 'Kulüp bilgileri'));
  for (const deger of [kulup.kisa_ad, kulup.universite, kulup.slogan, kulup.aciklama]) {
    if (deger) bilgi.append(oge('p', deger));
  }
  if (kulup.uye_formu_url) bilgi.append(baglanti('Üyelik formu', kulup.uye_formu_url));
  yonetimGoster(kulup, bilgi);
  const baglantilar = oge('ul', undefined, 'baglantilar');
  iletisimGoster(kulup, baglantilar);
  if (baglantilar.childElementCount) bilgi.append(baglantilar);

  const etkinlikBolumu = oge('section');
  const kartlar = oge('div', undefined, 'kartlar');
  const { yaklasan, gecmis } = etkinlikleriAyir(etkinlikler, istanbulBugun());
  kartlar.append(...[...yaklasan, ...gecmis].map(kart));
  etkinlikBolumu.append(oge('h2', 'Etkinlikler'), etkinlikler.length ? kartlar : oge('p', 'Gösterilecek etkinlik yok.'));

  const duyuruBolumu = oge('section');
  const duyuruIcerik = oge('div', undefined, 'duyuru-icerik');
  markdownGoster(duyurular, duyuruIcerik);
  duyuruBolumu.append(oge('h2', 'Duyurular'), duyuruIcerik);
  alan.replaceChildren(bilgi, etkinlikBolumu, duyuruBolumu);
}

function etiketliAlan(id, ad, alan) {
  const etiket = oge('label', ad);
  etiket.htmlFor = id;
  alan.id = id;
  return [etiket, alan];
}

function dugme(ad, eylem) {
  const alan = oge('button', ad, 'ikincil');
  alan.type = 'button';
  alan.addEventListener('click', eylem);
  return alan;
}

async function kopyala(metin, alan, bilgi) {
  try {
    await navigator.clipboard.writeText(metin);
    bilgi.textContent = 'Panoya kopyalandı.';
  } catch {
    alan.focus();
    alan.select();
    bilgi.textContent = 'Panoya erişilemedi. Seçili metni elle kopyalayın.';
  }
}

function planlamayiBaslat(kaydet) {
  const secim = bul('plan-etkinlik');
  const panoDurumu = bul('pano-durumu');
  const alanlar = {};
  const taslaklar = new Map();
  let etkinlikler = new Map();
  let yayinlanan = new Map();
  let pano = new Map();
  let etkinlik;
  let oncekiEtkinlik;
  const gorevler = () => pano.get(etkinlik.id) ?? yayinlanan.get(etkinlik.id) ?? [];
  const panoYaz = liste => {
    pano.set(etkinlik.id, liste);
    bul('gorev-ozeti-kutusu').hidden = true;
    panoDurumu.textContent = '';
    kaydet();
  };

  for (const [anahtar, ad, satir] of [
    ['instagram', 'Instagram', 6], ['whatsapp', 'WhatsApp', 5],
    ['eposta_konu', 'E-posta konusu', 2], ['eposta_govde', 'E-posta gövdesi', 6],
  ]) {
    const alan = oge('textarea');
    alan.rows = satir;
    alan.maxLength = taslakSinirlari[anahtar];
    const grup = oge('div');
    grup.append(...etiketliAlan('taslak-' + anahtar, ad, alan));
    if (anahtar !== 'eposta_konu') {
      grup.append(dugme(anahtar === 'eposta_govde' ? 'E-postayı kopyala' : ad + ' metnini kopyala', () => {
        if (anahtar === 'eposta_govde') {
          const kutu = bul('eposta-kopya-kutusu');
          const cikti = bul('eposta-kopya');
          cikti.value = 'Konu: ' + alanlar.eposta_konu.value + '\n\n' + alan.value;
          kutu.hidden = false;
          kopyala(cikti.value, cikti, bul('duyuru-kopya-durumu'));
        } else kopyala(alan.value, alan, bul('duyuru-kopya-durumu'));
      }));
    }
    alan.addEventListener('input', () => {
      bul('eposta-kopya-kutusu').hidden = true;
      bul('duyuru-kopya-durumu').textContent = '';
      taslaklar.set(etkinlik.id, Object.fromEntries(Object.entries(alanlar).map(([ad, girdi]) => [ad, girdi.value])));
    });
    alanlar[anahtar] = alan;
    bul('kanallar').append(grup);
  }

  function gorevSatiri(gorev, sira) {
    const grup = oge('fieldset', undefined, 'gorev-satiri');
    grup.append(oge('legend', `Görev ${sira + 1}`));
    const alanlar = oge('div', undefined, 'gorev-alanlari');
    const uyari = oge('p', '', 'hatalar');
    const gecikme = oge('p', '', 'hatalar');
    uyari.setAttribute('role', 'status');
    gecikme.setAttribute('role', 'status');
    const kontrol = () => {
      gecikme.textContent = gorevGecikti(gorev, istanbulBugun()) ? 'Gecikmiş görev' : '';
      uyari.textContent = [gorev.baslik, gorev.sorumlu].some(kisiselVeriVar) ?
        'Telefon veya e-posta algılandı. Takma ad ya da rol kullanın.' : '';
    };
    for (const [alan, ad, tur, sinir] of [
      ['baslik', 'Başlık', 'text', 120], ['sorumlu', 'Sorumlu', 'text', 80],
      ['son_tarih', 'Son tarih', 'date'], ['durum', 'Durum', 'select'],
    ]) {
      const girdi = oge(tur === 'select' ? 'select' : 'input');
      if (tur === 'select') {
        for (const secenek of gorevDurumlari) girdi.append(oge('option', secenek));
      } else {
        girdi.type = tur;
        if (sinir) girdi.maxLength = sinir;
        girdi.autocomplete = 'off';
      }
      if (alan === 'sorumlu') girdi.setAttribute('aria-describedby', 'pano-gizlilik');
      girdi.value = gorev[alan];
      const kutu = oge('div');
      kutu.append(...etiketliAlan(`gorev-${sira}-${alan}`, ad, girdi));
      alanlar.append(kutu);
      girdi.addEventListener('input', () => {
        const liste = gorevler().map(satir => satir.id === gorev.id ? gorev : satir);
        gorev[alan] = girdi.value;
        kontrol();
        panoYaz(liste);
      });
    }
    kontrol();
    const sil = dugme('Görevi sil', () => {
      panoYaz(gorevler().filter(satir => satir.id !== gorev.id));
      panoGoster();
      (bul(`gorev-${sira}-baslik`) ?? bul('gorev-ekle')).focus();
      panoDurumu.textContent = 'Görev silindi.';
    });
    sil.setAttribute('aria-label', `Görevi sil: Görev ${sira + 1}`);
    grup.append(alanlar, gecikme, uyari, sil);
    return grup;
  }

  function panoGoster() {
    if (!etkinlik) return;
    const liste = gorevler();
    bul('gorev-listesi').replaceChildren(...liste.map((gorev, sira) => gorevSatiri({ ...gorev }, sira)));
    bul('gorev-bos').hidden = Boolean(liste.length);
    bul('gorev-takvim').disabled = bul('gorev-whatsapp').disabled = !liste.length;
  }

  function etkinlikGoster() {
    etkinlik = etkinlikler.get(secim.value);
    bul('taslak-alanlari').hidden = bul('pano-alanlari').hidden = !etkinlik;
    bul('pano-bos').hidden = Boolean(etkinlik);
    if (etkinlik !== oncekiEtkinlik) {
      for (const id of ['duyuru-yanit', 'duyuru-istem', 'eposta-kopya']) bul(id).value = '';
      for (const id of ['duyuru-istem-kutusu', 'eposta-kopya-kutusu', 'gorev-ozeti-kutusu']) bul(id).hidden = true;
      for (const id of ['duyuru-istem-durumu', 'duyuru-yanit-durumu', 'duyuru-kopya-durumu', 'pano-durumu']) durum(bul(id), '');
    }
    oncekiEtkinlik = etkinlik;
    if (!etkinlik) return;
    const taslak = taslaklar.get(etkinlik.id) ?? duyuruTaslaklari(etkinlik);
    for (const [ad, alan] of Object.entries(alanlar)) alan.value = taslak[ad];
    bul('hatirlatma-tarihleri').replaceChildren(...hatirlatmaOnerileri(etkinlik).map(({ ad, tarih, saat }) =>
      oge('li', `${ad} · ${gunYaz(tarih)} ${tarih.slice(0, 4)}${saat ? ', ' + saat.replace(':', '.') : ''}`)));
    bul('pano-etkinlik').textContent = etkinlik.baslik;
    panoGoster();
  }

  secim.addEventListener('change', etkinlikGoster);
  bul('gorev-ekle').addEventListener('click', () => {
    const liste = gorevler();
    panoYaz([...liste, {
      id: crypto.randomUUID(), etkinlik_id: etkinlik.id, baslik: '', sorumlu: '',
      son_tarih: etkinlik.tarih, durum: 'yapılacak',
    }]);
    panoGoster();
    bul(`gorev-${liste.length}-baslik`).focus();
  });
  bul('gorev-oner').addEventListener('click', () => {
    const liste = gorevler();
    const kimlikler = new Set(liste.map(g => g.id));
    const oneriler = gorevleriOner(etkinlik).filter(g => !kimlikler.has(g.id));
    if (oneriler.length) {
      panoYaz([...liste, ...oneriler]);
      panoGoster();
    }
    panoDurumu.textContent = oneriler.length ? `${oneriler.length} görev eklendi.` : 'Eklenebilecek yeni öneri yok.';
  });

  function disariAktar(tumPano, aktar) {
    const liste = tumPano ? [...etkinlikler.keys()].flatMap(id => pano.get(id) ?? yayinlanan.get(id) ?? []) : gorevler();
    const { veri, hatalar } = gorevleriDogrula(liste, etkinlikler.keys(), 'Görev panosu');
    if (hatalar.length) durum(panoDurumu, 'Dışa aktarmadan önce görevleri düzeltin.', hatalar);
    else {
      durum(panoDurumu, '');
      aktar(veri);
    }
  }

  bul('gorev-takvim').addEventListener('click', () => disariAktar(false, liste => {
    indir(gorevTakvimi(etkinlik, liste, siteKimligi), etkinlik.id + '-gorevler.ics', 'text/calendar;charset=utf-8');
  }));
  bul('gorev-json').addEventListener('click', () => disariAktar(true, liste => {
    indir(JSON.stringify(liste, null, 2) + '\n', 'gorevler.json', 'application/json;charset=utf-8');
  }));
  bul('gorev-whatsapp').addEventListener('click', () => disariAktar(false, liste => {
    const ozet = bul('gorev-ozeti');
    ozet.value = gorevOzeti(etkinlik, liste);
    bul('gorev-ozeti-kutusu').hidden = false;
    kopyala(ozet.value, ozet, panoDurumu);
  }));

  bul('duyuru-claude-ac').addEventListener('click', () => {
    const alan = bul('duyuru-istem');
    alan.value = duyuruIstemi(etkinlik);
    bul('duyuru-istem-kutusu').hidden = false;
    istemiAc(alan, bul('duyuru-istem-durumu'));
  });
  bul('duyuru-dogrula').addEventListener('click', () => {
    const sonuc = duyuruYanitiDogrula(bul('duyuru-yanit').value, etkinlik);
    for (const [ad, deger] of Object.entries(sonuc.veri)) alanlar[ad].value = deger;
    bul('eposta-kopya-kutusu').hidden = true;
    taslaklar.set(etkinlik.id, Object.fromEntries(Object.entries(alanlar).map(([ad, alan]) => [ad, alan.value])));
    durum(bul('duyuru-yanit-durumu'), `${4 - sonuc.atilan} alan uygulandı. ${sonuc.atilan} alan atıldı.`, sonuc.hatalar);
  });

  return {
    yukle(liste, gorevListesi) {
      etkinlikler = new Map(liste.map(e => [e.id, e]));
      yayinlanan = new Map();
      for (const gorev of gorevListesi) {
        if (!yayinlanan.has(gorev.etkinlik_id)) yayinlanan.set(gorev.etkinlik_id, []);
        yayinlanan.get(gorev.etkinlik_id).push(gorev);
      }
      const onceki = secim.value;
      secim.replaceChildren(...(liste.length ? liste.map(e => {
        const secenek = oge('option', `${e.baslik} · ${e.tarih}`);
        secenek.value = e.id;
        return secenek;
      }) : [oge('option', 'Etkinlik bulunamadı')]));
      secim.disabled = !liste.length;
      if (etkinlikler.has(onceki)) secim.value = onceki;
      etkinlikGoster();
    },
    kayit: () => [...pano],
    geriYukle(kayit) {
      if (!Array.isArray(kayit)) return;
      pano = new Map(kayit.filter(satir => Array.isArray(satir) && typeof satir[0] === 'string' && Array.isArray(satir[1]))
        .map(([id, liste]) => [id, liste.filter(g => g && g.etkinlik_id === id &&
          ['id', 'baslik', 'sorumlu', 'son_tarih', 'durum'].every(alan => typeof g[alan] === 'string'))]));
    },
    temizle() {
      pano.clear();
      taslaklar.clear();
      oncekiEtkinlik = undefined;
      bul('gorev-ozeti').value = '';
      etkinlikGoster();
    },
  };
}

async function istemiAc(istem, bilgi) {
  const adres = 'https://claude.ai/new';
  const bag = baglanti('Claude’u açın', adres);
  bag.target = '_blank';
  bag.rel = 'noopener';
  try {
    await navigator.clipboard.writeText(istem.value);
    window.open(adres, '_blank', 'noopener');
    bilgi.replaceChildren('İstem kopyalandı. Claude açılmadıysa ', bag, '.');
  } catch {
    istem.focus();
    istem.select();
    bilgi.replaceChildren('Panoya erişilemedi. Seçili istemi kopyalayıp ', bag, '.');
  }
}

function kontroluBaslat() {
  const notlar = bul('notlar');
  const yanit = bul('yanit');
  const hatirla = bul('hatirla');
  const kayitAnahtari = siteKimligi + 'icerik-taslagi';
  let kimlikler = [];
  const plan = planlamayiBaslat(kaydet);
  const dogrulamaDugmeleri = [bul('yanit-kontrol'), bul('json-kontrol')];
  function ciktiyiTemizle() {
    bul('cikti').value = '';
    bul('cikti-kutusu').hidden = true;
    bul('kopya-durumu').textContent = '';
    durum(bul('yanit-durumu'), '');
  }

  async function yenile() {
    for (const dugme of dogrulamaDugmeleri) dugme.disabled = true;
    bul('yenile').disabled = true;
    durum(bul('dosya-durumu'), 'Dosyalar kontrol ediliyor…');
    const veriler = await dosyalariYukle();
    kimlikler = veriler.etkinlikler.map(e => e.id);
    const gorevler = await dosyaOku('gorevler.json', [], metin => gorevleriDogrula(jsonOku(metin), kimlikler), true);
    veriler.hatalar.push(...gorevler.hatalar);
    plan.yukle(veriler.etkinlikler, gorevler.veri);
    ciktiyiTemizle();
    renkUygula(veriler.kulup.renk);
    durum(bul('dosya-durumu'), veriler.hatalar.length ? 'Düzeltilmesi gereken alanlar var.' : 'Veri dosyaları kontrol edildi. JSON alanları geçerli.', veriler.hatalar);
    onizlemeGoster(veriler);
    bul('yenile').disabled = false;
    for (const dugme of dogrulamaDugmeleri) dugme.disabled = false;
  }

  function kaydet() {
    try {
      if (hatirla.checked) localStorage.setItem(kayitAnahtari, JSON.stringify({ notlar: notlar.value, yanit: yanit.value, pano: plan.kayit() }));
      else localStorage.removeItem(kayitAnahtari);
      bul('gizlilik-durumu').textContent = '';
    } catch {
      bul('gizlilik-durumu').textContent = 'Tarayıcı kalıcı depolamaya erişim vermedi.';
    }
  }

  try {
    const kayit = JSON.parse(localStorage.getItem(kayitAnahtari));
    if (typeof kayit?.notlar === 'string' && typeof kayit.yanit === 'string') {
      hatirla.checked = true;
      notlar.value = kayit.notlar;
      yanit.value = kayit.yanit;
      plan.geriYukle(kayit.pano);
    }
  } catch {
    bul('gizlilik-durumu').textContent = 'Kayıtlı taslak okunamadı.';
  }

  for (const alan of [notlar, yanit]) {
    alan.addEventListener('input', () => {
      ciktiyiTemizle();
      if (hatirla.checked) kaydet();
    });
  }
  hatirla.addEventListener('change', kaydet);
  bul('verileri-sil').addEventListener('click', () => {
    hatirla.checked = false;
    plan.temizle();
    for (const alan of [notlar, yanit, bul('istem')]) alan.value = '';
    bul('istem-kutusu').hidden = true;
    bul('istem-durumu').textContent = '';
    ciktiyiTemizle();
    kaydet();
    if (!bul('gizlilik-durumu').textContent) bul('gizlilik-durumu').textContent = 'Taslaklar ve görev panosu düzenlemeleri silindi.';
  });
  bul('tarih-kontrol').addEventListener('click', () => {
    const tarihler = kaynakTarihleri(notlar.value);
    bul('istem-durumu').textContent = tarihler.length ? 'Bulunan tarihler: ' + tarihler.join(', ') :
      'Geçerli bir tam tarih bulunamadı. Örneğin 10 Aralık 2026 veya 2026-12-10 yazın.';
  });
  bul('claude-ac').addEventListener('click', async () => {
    if (!notlar.value.trim() || notlar.value.length > metinSiniri) {
      bul('istem-durumu').textContent = 'Önce en fazla 100.000 karakterlik etkinlik notu girin.';
      return;
    }
    const istem = bul('istem');
    istem.value = claudeIstemi(notlar.value);
    bul('istem-kutusu').hidden = false;
    await istemiAc(istem, bul('istem-durumu'));
  });

  function sonucuGoster(sonuc) {
    ciktiyiTemizle();
    durum(bul('yanit-durumu'), `${sonuc.veri.length} etkinlik hazır. ${sonuc.atilan ?? 0} öğe atıldı.`, sonuc.hatalar);
    if (!sonuc.veri.length) return;
    bul('cikti').value = JSON.stringify(sonuc.veri, null, 2);
    bul('cikti-kutusu').hidden = false;
  }

  bul('yanit-kontrol').addEventListener('click', () => sonucuGoster(claudeYanitiDogrula(yanit.value, notlar.value, kimlikler)));
  bul('json-kontrol').addEventListener('click', () => {
    try {
      if (yanit.value.length > metinSiniri) throw new Error('Etkinlik JSON’u en fazla 100.000 karakter olabilir.');
      const girdi = jsonOku(yanit.value);
      const sonuc = etkinlikleriDogrula(girdi, kimlikler);
      sonucuGoster({ ...sonuc, atilan: Array.isArray(girdi) ? girdi.length - sonuc.veri.length : 0 });
    } catch (hata) {
      if (hata.onarilmis) {
        try {
          const girdi = JSON.parse(hata.onarilmis);
          const sonuc = etkinlikleriDogrula(girdi, kimlikler);
          const turler = new Set(hata.sorunlar.map(s => s.tur));
          const yapilan = [turler.has('egik-tirnak') && 'eğik tırnaklar düz tırnağa çevrildi', turler.has('son-virgul') && 'sondaki fazla virgüller silindi'].filter(Boolean).join(', ');
          sonucuGoster({ ...sonuc, atilan: Array.isArray(girdi) ? girdi.length - sonuc.veri.length : 0,
            hatalar: [`${hata.message} Otomatik onarım: ${yapilan}. Aşağıdaki JSON’u kopyalayıp dosyadaki metnin yerine yapıştırın.`, ...sonuc.hatalar] });
          return;
        } catch { /* onarım da geçersizse özgün hatayı göster */ }
      }
      sonucuGoster({ veri: [], hatalar: [hata.message] });
    }
  });
  bul('cikti-kopyala').addEventListener('click', async () => {
    const cikti = bul('cikti');
    try {
      await navigator.clipboard.writeText(cikti.value);
      bul('kopya-durumu').textContent = 'JSON panoya kopyalandı.';
    } catch {
      cikti.focus();
      cikti.select();
      bul('kopya-durumu').textContent = 'Panoya erişilemedi. Seçili JSON’u elle kopyalayın.';
    }
  });
  bul('yenile').addEventListener('click', yenile);
  return yenile();
}

if (document.body.dataset.sayfa === 'kontrol') kontroluBaslat();
else dosyalariYukle().then(siteyiGoster);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(hata => console.warn('Çevrimdışı kullanım etkinleştirilemedi.', hata));
}
