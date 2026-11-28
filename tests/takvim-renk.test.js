import assert from 'node:assert/strict';
import { test } from 'node:test';
import { etkinlikleriAyir, istanbulBugun, icsSatirKatla, takvimOlustur } from '../docs/lib/takvim.js';
import { kontrast, kontrastiDuzelt } from '../docs/lib/renk.js';

const etkinlik = {
  id: 'atolye', baslik: 'İğne, ip; düğüm \\ ' + '💡ö'.repeat(25), tarih: '2026-12-10',
  saat: '00:30', bitis_saat: '02:00', yer: 'Salon\r\nKat 1', aciklama: 'Bir\nİki\rÜç',
};

test('İstanbul gününü ve bugün dahil etkinlik sırasını belirler', () => {
  const bugun = istanbulBugun(new Date('2026-12-09T22:00:00Z'));
  assert.equal(bugun, '2026-12-10');
  const ham = [
    { id: 'sonra', tarih: '2026-12-11', saat: null },
    { id: 'gec', tarih: bugun, saat: '18:00' },
    { id: 'dun', tarih: '2026-12-09', saat: '18:00' },
    { id: 'erken', tarih: bugun, saat: '09:00' },
    { id: 'tum-gun', tarih: bugun, saat: null },
    { id: 'eski', tarih: '2026-10-15', saat: '17:00' },
  ];
  const { yaklasan, gecmis } = etkinlikleriAyir(ham, bugun);
  assert.deepEqual(yaklasan.map(e => e.id), ['tum-gun', 'erken', 'gec', 'sonra']);
  assert.deepEqual(gecmis.map(e => e.id), ['dun', 'eski']);
  assert.equal(ham[0].id, 'sonra');
});

test('ICS CRLF, UTF-8 katlama, TEXT kaçışları ve İstanbul UTC dönüşümü', () => {
  const takvim = takvimOlustur([etkinlik, { ...etkinlik, id: 'sergi', saat: null, bitis_saat: null }],
    'https://example.org/kulup/', new Date('2026-11-28T10:00:00Z'));
  assert.doesNotMatch(takvim, /(?<!\r)\n|\r(?!\n)/u);
  assert.ok(takvim.endsWith('END:VCALENDAR\r\n'));
  assert.match(takvim, /\r\n /u);
  for (const satir of takvim.split('\r\n')) assert.ok(Buffer.byteLength(satir) <= 75);
  const duz = takvim.replaceAll('\r\n ', '');
  assert.ok(duz.includes('UID:atolye@https://example.org/kulup/\r\n'));
  assert.ok(duz.includes('DTSTAMP:20261128T100000Z\r\n'));
  assert.ok(duz.includes('DTSTART:20261209T213000Z\r\nDTEND:20261209T230000Z\r\n'));
  assert.ok(duz.includes('DTSTART;VALUE=DATE:20261210\r\n'));
  assert.equal((duz.match(/DTEND:/gu) ?? []).length, 1);
  assert.ok(duz.includes('SUMMARY:İğne\\, ip\\; düğüm \\\\ ' + '💡ö'.repeat(25)));
  assert.ok(duz.includes('LOCATION:Salon\\nKat 1\r\nDESCRIPTION:Bir\\nİki\\nÜç\r\n'));
  assert.doesNotMatch(duz, /TZID/u);
  assert.equal(icsSatirKatla('a'.repeat(75)), 'a'.repeat(75));
  assert.equal(icsSatirKatla('a'.repeat(74) + 'ö'), 'a'.repeat(74) + '\r\n ö');
});

test('ICS İstanbul’un tarihsel kış saati ve bitişi bilinmeyen etkinlik', () => {
  const takvim = takvimOlustur([{ ...etkinlik, tarih: '2015-01-10', saat: '10:00', bitis_saat: null }], 'kulup');
  assert.match(takvim, /DTSTART:20150110T080000Z/u);
  assert.doesNotMatch(takvim, /DTEND:/u);
});

test('WCAG kontrastı açık ve koyu temaların her yüzeyinde düzeltilir', () => {
  assert.equal(kontrast('#ffffff', '#000000'), 21);
  assert.equal(kontrast('#123456', '#123456'), 1);
  assert.ok(Math.abs(kontrast('#777777', '#ffffff') - 4.478) < 0.001);
  for (const zemin of ['#f7f8fc', '#ffffff', '#121525', '#1b2033']) {
    for (const renk of ['#ffffff', '#000000', '#ff00ff', '#888888', zemin]) {
      assert.ok(kontrast(kontrastiDuzelt(renk, zemin), zemin) >= 4.5);
    }
  }
  assert.equal(kontrastiDuzelt('#4f46e5', '#ffffff'), '#4f46e5');
});

test('ICS SUMMARY çok baytlı karakterleri satır sınırında bölmez', () => {
  for (const karakter of ['ç', 'ş', 'ğ', '₺', '💡']) {
    const baslik = 'a'.repeat(66) + karakter + 'çşğ₺💡'.repeat(8);
    const takvim = takvimOlustur([{ ...etkinlik, baslik }], 'kulup');
    const utf8 = Buffer.from(takvim).toString('utf8');
    assert.equal(utf8, takvim);
    for (const satir of utf8.split('\r\n')) assert.ok(Buffer.byteLength(satir) <= 75);
    assert.ok(utf8.includes('SUMMARY:' + 'a'.repeat(66) + '\r\n ' + karakter));
    const summary = utf8.replaceAll('\r\n ', '').split('\r\n').find(satir => satir.startsWith('SUMMARY:'));
    assert.equal(summary, 'SUMMARY:' + baslik);
  }
});
