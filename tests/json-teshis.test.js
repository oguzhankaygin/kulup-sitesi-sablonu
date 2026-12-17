import test from 'node:test';
import assert from 'node:assert/strict';
import { jsonOku } from '../docs/lib/dogrula.js';
import { jsonTeshis } from '../docs/lib/json-teshis.js';

const hataAl = metin => { try { jsonOku(metin); } catch (hata) { return hata; } assert.fail('hata bekleniyordu'); };

test('Telefonun eğik tırnakları adıyla bildirilir ve onarılır; düz dizgedeki eğik tırnaklar korunur', () => {
  const hata = hataAl('{\n  “ad”: “Bilim Kulübü”,\n  "slogan": "“Merak et” diyoruz"\n}');
  assert.match(hata.message, /satır 2, sütun 3\): Eğik tırnak/);
  assert.deepEqual(JSON.parse(hata.onarilmis), { ad: 'Bilim Kulübü', slogan: '“Merak et” diyoruz' });
});

test('Sondaki virgül bulunur ve silinir; dizge içindeki virgül-parantez dokunulmaz', () => {
  const hata = hataAl('[\n  {"id": "a", "baslik": "Tanışma, ]"},\n]');
  assert.match(hata.message, /satır 2, sütun \d+\): Son öğeden sonra virgül var/);
  assert.deepEqual(JSON.parse(hata.onarilmis), [{ id: 'a', baslik: 'Tanışma, ]' }]);
});

test('Eksik virgül ve tek tırnak bildirilir ama otomatik onarılmaz', () => {
  const eksik = hataAl('[{"id":"a"}\n{"id":"b"}]');
  assert.match(eksik.message, /satır 2, sütun 1\): İki öğe arasında virgül eksik/);
  assert.equal(eksik.onarilmis, null);
  assert.match(hataAl('{"ad":"X"\n"b":2}').message, /satır 2.*virgül eksik/);
  const tek = hataAl("{'ad':'X'}");
  assert.match(tek.message, /tek tırnakla/);
  assert.equal(tek.onarilmis, null);
});

test('Geçerli JSON ve tanınmayan hata eski davranışta', () => {
  assert.deepEqual(jsonOku('[1, "a, ]", {"b": "“c”"}]'), [1, 'a, ]', { b: '“c”' }]);
  assert.equal(jsonTeshis('[1, "a, ]"]').sorunlar.length, 0);
  assert.match(hataAl('{"ad": "X"').message, /^Geçersiz JSON \(satır 1\)\. Tırnakları/);
});

test('100 KB kötü niyetli girdi 200 ms altında', () => {
  const girdiler = ['“'.repeat(100_000), ','.repeat(50_000) + ']'.repeat(50_000), '{"a":"' + 'x'.repeat(100_000), '\n'.repeat(100_000) + ',]'];
  for (const g of girdiler) jsonTeshis(g);
  for (const g of girdiler) {
    const bas = performance.now();
    try { jsonOku(g); } catch { /* beklenen */ }
    assert.ok(performance.now() - bas < 200, g.slice(0, 5));
  }
});
