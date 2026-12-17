// GitHub'da elle (çoğu zaman telefondan) düzenlenen JSON'daki yaygın hataları adıyla bulur ve güvenli olanları onarır.
// Tek geçişli doğrusal tarama; düz tırnaklı dizgelerin içine dokunmaz.
const EGIK_CIFT = new Set(['“', '”', '„', '‟', '″']);
const EGIK_TEK = new Set(['‘', '’', '‚', '‛']);
const BOSLUK = new Set([' ', '\t', '\n', '\r', ' ', '﻿']);

function konum(metin, i) {
  let satir = 1, bas = 0;
  for (let j = 0; j < i; j++) if (metin[j] === '\n') { satir++; bas = j + 1; }
  const son = metin.indexOf('\n', i);
  return { satir, sutun: i - bas + 1, alinti: metin.slice(bas, son < 0 ? undefined : son).trim().slice(0, 120) };
}

function sonrakiDolu(metin, i) {
  while (i < metin.length && BOSLUK.has(metin[i])) i++;
  return i;
}

// Bulunan sorunlar ve onarılmış metin. Sorunlar kaynaktaki konumlarıyla verilir.
export function jsonTeshis(metin) {
  const sorunlar = [];
  let cikti = '';
  let dizgede = false, egikDizge = false, onceki = '';
  for (let i = 0; i < metin.length; i++) {
    const c = metin[i];
    if (dizgede) {
      if (c === '\\' && !egikDizge) { cikti += c + (metin[i + 1] ?? ''); i++; continue; }
      if (egikDizge && EGIK_CIFT.has(c)) { cikti += '"'; dizgede = false; onceki = '"'; continue; }
      if (!egikDizge && c === '"') { dizgede = false; onceki = '"'; cikti += c; continue; }
      if (egikDizge && c === '"') { cikti += '\\"'; continue; }
      cikti += c;
      continue;
    }
    if (c === '"' || EGIK_CIFT.has(c)) {
      if (EGIK_CIFT.has(c)) sorunlar.push({ tur: 'egik-tirnak', i, ipucu: 'Eğik tırnak (“ ”) kullanılmış. Telefon klavyesi düz tırnağı eğik tırnağa çevirebilir; düz çift tırnak (") yazın.' });
      if ((onceki && '"}]'.includes(onceki)) || /[\d\p{L}]/u.test(onceki)) sorunlar.push({ tur: 'eksik-virgul', i, ipucu: 'İki değer arasında virgül eksik.' });
      dizgede = true;
      egikDizge = EGIK_CIFT.has(c);
      cikti += '"';
      continue;
    }
    if (c === "'" || EGIK_TEK.has(c)) {
      sorunlar.push({ tur: 'tek-tirnak', i, ipucu: 'Ad ve metinler tek tırnakla değil, düz çift tırnakla (") yazılmalı.' });
      cikti += c;
      onceki = c;
      continue;
    }
    if (c === ',') {
      const j = sonrakiDolu(metin, i + 1);
      if (metin[j] === ']' || metin[j] === '}') {
        sorunlar.push({ tur: 'son-virgul', i, ipucu: 'Son öğeden sonra virgül var. Kapanış parantezinden önceki virgülü silin.' });
        continue;
      }
    }
    if ((c === '{' || c === '[') && onceki && '"}]'.includes(onceki)) {
      sorunlar.push({ tur: 'eksik-virgul', i, ipucu: 'İki öğe arasında virgül eksik. Önceki öğenin kapanışından sonra virgül koyun.' });
    }
    if (!BOSLUK.has(c)) onceki = c;
    cikti += c;
  }
  if (dizgede) sorunlar.push({ tur: 'kapanmayan-tirnak', i: metin.length - 1, ipucu: 'Bir tırnak açılmış ama kapatılmamış.' });
  const onarilabilir = sorunlar.length > 0 && sorunlar.every(s => s.tur === 'egik-tirnak' || s.tur === 'son-virgul');
  return {
    sorunlar: sorunlar.slice(0, 20).map(s => ({ ...s, ...konum(metin, s.i) })),
    onarilmis: onarilabilir ? cikti : null,
  };
}
