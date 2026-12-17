import { jsonTeshis } from './json-teshis.js';
import { guvenliUrl } from './guvenli.js';

const nesne = deger => deger !== null && typeof deger === 'object' && !Array.isArray(deger);

export function tarihGecerli(deger) {
  if (typeof deger !== 'string' || !/^(?!0000)\d{4}-\d{2}-\d{2}$/u.test(deger)) return false;
  const zaman = new Date(deger + 'T00:00:00Z');
  return Number.isFinite(+zaman) && zaman.toISOString().slice(0, 10) === deger;
}

const saatGecerli = deger => typeof deger === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/u.test(deger);
const metin = sinir => [deger => typeof deger === 'string' && deger.trim().length > 0 && deger.length <= sinir,
  `1–${sinir} karakterlik bir metin girin.`];
const url = [deger => deger?.length <= 2048 && guvenliUrl(deger), '2048 karakteri aşmayan bir HTTPS adresi girin.'];
const saat = [saatGecerli, 'Saati SS:DD biçiminde girin.'];
const kurallar = {
  id: [deger => typeof deger === 'string' && /^[a-zA-Z0-9_-]{1,64}$/u.test(deger), '1–64 ASCII harf, rakam, tire veya alt çizgi kullanın.'],
  baslik: metin(120),
  tarih: [tarihGecerli, 'YYYY-AA-GG biçiminde geçerli bir tarih girin.'],
  saat: [...saat, 'null'],
  bitis_saat: [...saat, 'isteğe bağlı'],
  yer: metin(160),
  aciklama: metin(2000),
  kayit_url: [...url, 'null'],
  etiketler: [deger => Array.isArray(deger) && deger.length <= 10, 'En fazla 10 etiketlik bir dizi girin.'],
};

function alanlariOku(girdi, sema, yol, hatalar) {
  const sonuc = {};
  for (const [alan, [gecerli, mesaj, secenek]] of Object.entries(sema)) {
    const deger = girdi[alan];
    if (secenek === 'isteğe bağlı' && deger === undefined) continue;
    if ((secenek && deger === null) || gecerli(deger)) sonuc[alan] = deger;
    else hatalar.push(`${yol}.${alan}: ${mesaj}`);
  }
  return sonuc;
}

export function kulupDogrula(girdi) {
  const yol = 'kulup.json';
  const hatalar = [];
  if (!nesne(girdi)) return { veri: {}, hatalar: [`${yol}: Bir JSON nesnesi girin.`] };
  const veri = alanlariOku(girdi, {
    ad: metin(120), kisa_ad: metin(30), slogan: metin(200), universite: metin(120), aciklama: metin(3000),
    renk: [deger => typeof deger === 'string' && /^#[\da-fA-F]{6}$/u.test(deger), '#RRGGBB biçiminde bir renk girin.'],
    eposta: [deger => typeof deger === 'string' && deger.length <= 254 && /^[a-zA-Z0-9._+-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/u.test(deger), 'Geçerli bir e-posta adresi girin.'],
    uye_formu_url: [...url, 'isteğe bağlı'],
  }, yol, hatalar);
  for (const [alan, sema] of [
    ['sosyal', { ad: metin(60), url }],
    ['yonetim_kurulu', { ad: metin(100), gorev: metin(100) }],
  ]) {
    if (alan === 'yonetim_kurulu' && girdi[alan] === undefined) continue;
    if (!Array.isArray(girdi[alan])) {
      hatalar.push(`${yol}.${alan}: Bir dizi girin.`);
      continue;
    }
    veri[alan] = girdi[alan].flatMap((oge, i) => {
      const adres = `${yol}.${alan}[${i}]`;
      if (!nesne(oge)) {
        hatalar.push(`${adres}: Bir nesne girin.`);
        return [];
      }
      const satir = alanlariOku(oge, sema, adres, hatalar);
      return Object.keys(satir).length === Object.keys(sema).length ? [satir] : [];
    });
  }
  return { veri, hatalar };
}

export function etkinlikleriDogrula(girdi, kullanilanKimlikler = [], yol = 'etkinlikler.json') {
  if (!Array.isArray(girdi)) return { veri: [], hatalar: [`${yol}: Bir etkinlik dizisi girin.`] };
  const hatalar = [];
  const kimlikler = new Set(kullanilanKimlikler);
  const veri = girdi.flatMap((oge, i) => {
    const adres = `${yol}[${i}]`;
    if (!nesne(oge)) {
      hatalar.push(`${adres}: Bir etkinlik nesnesi girin.`);
      return [];
    }
    const once = hatalar.length;
    const etkinlik = alanlariOku(oge, kurallar, adres, hatalar);
    etkinlik.etiketler?.forEach((etiket, sira) => {
      const [gecerli, mesaj] = metin(32);
      if (!gecerli(etiket)) hatalar.push(`${adres}.etiketler[${sira}]: ${mesaj}`);
    });
    if (etkinlik.bitis_saat && (!etkinlik.saat || etkinlik.bitis_saat <= etkinlik.saat)) {
      hatalar.push(`${adres}.bitis_saat: Bitiş aynı gün ve başlangıç saatinden sonra olmalı.`);
    }
    if (etkinlik.id && kimlikler.has(etkinlik.id)) hatalar.push(`${adres}.id: Kimlik benzersiz olmalı.`);
    if (hatalar.length !== once) return [];
    kimlikler.add(etkinlik.id);
    return [etkinlik];
  });
  return { veri, hatalar };
}

export function jsonOku(metin) {
  metin = metin.normalize('NFC');
  try {
    return JSON.parse(metin);
  } catch (hata) {
    if (metin.length <= 200_000) {
      const { sorunlar, onarilmis } = jsonTeshis(metin);
      if (sorunlar.length) {
        const ilk = sorunlar[0];
        const ek = sorunlar.length > 1 ? ` Toplam ${sorunlar.length} benzer sorun bulundu.` : '';
        const hataNesnesi = new Error(`Geçersiz JSON (satır ${ilk.satir}, sütun ${ilk.sutun}): ${ilk.ipucu} Satır: ${ilk.alinti}${ek}`);
        hataNesnesi.sorunlar = sorunlar;
        hataNesnesi.onarilmis = onarilmis;
        throw hataNesnesi;
      }
    }
    const konum = /position (\d+)/u.exec(hata.message);
    const satir = /line (\d+)/u.exec(hata.message)?.[1] ??
      (konum ? metin.slice(0, Number(konum[1])).split(/\r\n|\r|\n/u).length : metin.split(/\r\n|\r|\n/u).length);
    throw new Error(`Geçersiz JSON (satır ${satir}). Tırnakları, virgülleri ve parantezleri kontrol edin.`);
  }
}

export const gorevDurumlari = ['yapılacak', 'sürüyor', 'bitti'];

export function gorevleriDogrula(girdi, etkinlikKimlikleri, yol = 'gorevler.json') {
  if (!Array.isArray(girdi)) return { veri: [], hatalar: [`${yol}: Bir görev dizisi girin.`] };
  const hatalar = [];
  const kimlikler = new Set();
  const etkinlikler = etkinlikKimlikleri && new Set(etkinlikKimlikleri);
  const sema = {
    id: kurallar.id,
    etkinlik_id: kurallar.id,
    baslik: metin(120),
    sorumlu: metin(80),
    son_tarih: kurallar.tarih,
    durum: [deger => gorevDurumlari.includes(deger), 'yapılacak, sürüyor veya bitti durumunu kullanın.'],
  };
  const veri = girdi.flatMap((gorev, i) => {
    const adres = `${yol}[${i}]`;
    if (!nesne(gorev)) {
      hatalar.push(`${adres}: Bir görev nesnesi girin.`);
      return [];
    }
    const once = hatalar.length;
    const satir = alanlariOku(gorev, sema, adres, hatalar);
    if (satir.etkinlik_id && etkinlikler && !etkinlikler.has(satir.etkinlik_id)) {
      hatalar.push(`${adres}.etkinlik_id: Yayımlanan bir etkinliğin kimliğini kullanın.`);
    }
    const kimlik = `${satir.etkinlik_id}/${satir.id}`;
    if (kimlikler.has(kimlik)) hatalar.push(`${adres}.id: Kimlik etkinlik içinde benzersiz olmalı.`);
    if (hatalar.length !== once) return [];
    kimlikler.add(kimlik);
    return [satir];
  });
  return { veri, hatalar };
}
