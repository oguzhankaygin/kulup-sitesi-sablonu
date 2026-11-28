import { kulupDogrula, etkinlikleriDogrula, jsonOku } from './lib/dogrula.js';
import { markdownAyristir } from './lib/markdown.js';
import { kontrastiDuzelt } from './lib/renk.js';
import { istanbulBugun, etkinlikleriAyir, takvimOlustur } from './lib/takvim.js';
import { claudeIstemi, claudeYanitiDogrula, kaynakTarihleri, metinSiniri } from './lib/claude.js';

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

async function dosyaOku(ad, varsayilan, oku) {
  try {
    const yanit = await fetch('./veri/' + ad, { cache: 'no-store' });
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
  const url = URL.createObjectURL(new Blob([takvimOlustur(etkinlikler, siteKimligi)], { type: 'text/calendar;charset=utf-8' }));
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

function kontroluBaslat() {
  const notlar = bul('notlar');
  const yanit = bul('yanit');
  const hatirla = bul('hatirla');
  const kayitAnahtari = siteKimligi + 'icerik-taslagi';
  let kimlikler = [];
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
    ciktiyiTemizle();
    renkUygula(veriler.kulup.renk);
    durum(bul('dosya-durumu'), veriler.hatalar.length ? 'Düzeltilmesi gereken alanlar var.' : 'Üç veri dosyası da okunabildi. JSON alanları geçerli.', veriler.hatalar);
    onizlemeGoster(veriler);
    bul('yenile').disabled = false;
    for (const dugme of dogrulamaDugmeleri) dugme.disabled = false;
  }

  function kaydet() {
    try {
      if (hatirla.checked) localStorage.setItem(kayitAnahtari, JSON.stringify({ notlar: notlar.value, yanit: yanit.value }));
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
    for (const alan of [notlar, yanit, bul('istem')]) alan.value = '';
    bul('istem-kutusu').hidden = true;
    bul('istem-durumu').textContent = '';
    ciktiyiTemizle();
    kaydet();
    if (!bul('gizlilik-durumu').textContent) bul('gizlilik-durumu').textContent = 'Taslak ve tarayıcıdaki kayıt silindi.';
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
    try {
      await navigator.clipboard.writeText(istem.value);
      window.open('https://claude.ai/new', '_blank', 'noopener');
      bul('istem-durumu').replaceChildren('İstem kopyalandı. Claude açılmadıysa ', baglanti('Claude’u açın', 'https://claude.ai/new'), '.');
    } catch {
      istem.focus();
      istem.select();
      bul('istem-durumu').replaceChildren('Panoya erişilemedi. Seçili istemi kopyalayıp ', baglanti('Claude’u açın', 'https://claude.ai/new'), '.');
    }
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
