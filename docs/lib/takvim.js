const istanbulTarihi = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit',
});
const istanbulOfseti = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Istanbul', timeZoneName: 'longOffset',
});

export function istanbulBugun(an = new Date()) {
  const { year, month, day } = Object.fromEntries(istanbulTarihi.formatToParts(an)
    .map(({ type, value }) => [type, value]));
  return `${year.padStart(4, '0')}-${month}-${day}`;
}

export function tarihKaydir(tarih, gun) {
  const an = new Date(tarih + 'T00:00:00Z');
  an.setUTCDate(an.getUTCDate() + gun);
  const sonuc = an.toISOString().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/u.test(sonuc) && !sonuc.startsWith('0000') ? sonuc : null;
}

export function etkinlikleriAyir(etkinlikler, bugun) {
  const sirali = [...etkinlikler].sort((a, b) =>
    a.tarih.localeCompare(b.tarih) || (a.saat ?? '').localeCompare(b.saat ?? ''));
  return { yaklasan: sirali.filter(e => e.tarih >= bugun), gecmis: sirali.filter(e => e.tarih < bugun).reverse() };
}

function utcMetin(an) {
  return an.toISOString().replace(/[-:]/gu, '').replace(/\.\d{3}Z$/u, 'Z');
}

function ofsetMilisaniye(an) {
  const ofset = istanbulOfseti.formatToParts(an).find(parca => parca.type === 'timeZoneName').value;
  const eslesme = /^GMT([+-])(\d{2}):(\d{2})(?::(\d{2}))?$/u.exec(ofset);
  if (!eslesme) return 0;
  const [, yon, saat, dakika, saniye = '0'] = eslesme;
  return (yon === '+' ? 1 : -1) * (Number(saat) * 3600 + Number(dakika) * 60 + Number(saniye)) * 1000;
}

function istanbulUtc(tarih, saat) {
  const duvarSaati = Date.parse(`${tarih}T${saat}:00Z`);
  const gun = 86_400_000;
  const oncekiOfset = ofsetMilisaniye(duvarSaati - gun);
  const sonrakiOfset = ofsetMilisaniye(duvarSaati + gun);
  const ilkAday = duvarSaati - oncekiOfset;
  const ikinciAday = duvarSaati - sonrakiOfset;
  // Tekrarlanan saatte ilk oluşumu, atlanan saatte geçiş öncesi ofseti kullan.
  const ikinciGecerli = ofsetMilisaniye(ilkAday) !== oncekiOfset &&
    ofsetMilisaniye(ikinciAday) === sonrakiOfset;
  return utcMetin(new Date(ikinciGecerli ? ikinciAday : ilkAday));
}

const kacir = deger => deger.replace(/\\/gu, '\\\\').replace(/\r\n|\r|\n/gu, '\\n')
  .replace(/[,;]/gu, karakter => '\\' + karakter).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/gu, '');

const kodlayici = new TextEncoder();
export function icsSatirKatla(satir) {
  let sonuc = '';
  let uzunluk = 0;
  for (const karakter of satir) {
    const bayt = kodlayici.encode(karakter).length;
    if (uzunluk + bayt > 75) {
      sonuc += '\r\n ';
      uzunluk = 1;
    }
    sonuc += karakter;
    uzunluk += bayt;
  }
  return sonuc;
}

export function takvimOlustur(etkinlikler, siteKimligi, simdi = new Date(), { alarm = false } = {}) {
  const satirlar = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//kulup-sitesi-sablonu//Etkinlik Takvimi//TR', 'CALSCALE:GREGORIAN'];
  for (const e of etkinlikler) {
    satirlar.push('BEGIN:VEVENT', `UID:${kacir(e.id + '@' + siteKimligi)}`, `DTSTAMP:${utcMetin(simdi)}`);
    if (e.saat) {
      satirlar.push(`DTSTART:${istanbulUtc(e.tarih, e.saat)}`);
      if (e.bitis_saat) satirlar.push(`DTEND:${istanbulUtc(e.tarih, e.bitis_saat)}`);
    } else {
      satirlar.push(`DTSTART;VALUE=DATE:${e.tarih.replace(/-/gu, '')}`);
    }
    satirlar.push(`SUMMARY:${kacir(e.baslik)}`, `LOCATION:${kacir(e.yer)}`, `DESCRIPTION:${kacir(e.aciklama)}`);
    if (alarm) satirlar.push('BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', `DESCRIPTION:${kacir(e.baslik)}`, 'END:VALARM');
    satirlar.push('END:VEVENT');
  }
  return [...satirlar, 'END:VCALENDAR'].map(icsSatirKatla).join('\r\n') + '\r\n';
}
