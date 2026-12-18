const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const S = require('./store.js');

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'mezclador-'));
const sample = (img) => ({ v: 1, tropas: { t1: { nombre: 'Gladiador', img } }, mezclas: { 't1+t1': { a: 't1', b: 't1', res: [{ t: 't1', p: 15.03 }] } } });

test('save then load round-trips', () => {
  const d = tmp();
  S.save(d, sample(''));
  assert.deepEqual(S.load(d), { data: sample(''), warning: null });
  assert.ok(!fs.existsSync(path.join(d, 'datos.json.tmp')));
});

test('load with no file gives empty data and creates folders', () => {
  const d = path.join(tmp(), 'nueva');
  assert.deepEqual(S.load(d), { data: { v: 1, tropas: {}, mezclas: {} }, warning: null });
  assert.ok(fs.existsSync(path.join(d, 'imagenes')));
});

test('corrupt file is renamed, never overwritten', () => {
  const d = tmp();
  fs.writeFileSync(path.join(d, 'datos.json'), '{roto');
  const r = S.load(d);
  assert.deepEqual(r.data, { v: 1, tropas: {}, mezclas: {} });
  assert.match(r.warning, /datos-danado-/);
  const bad = fs.readdirSync(d).find((f) => f.startsWith('datos-danado-'));
  assert.equal(fs.readFileSync(path.join(d, bad), 'utf8'), '{roto');
  assert.ok(!fs.existsSync(path.join(d, 'datos.json')));
});

test('saveImage rejects other extensions', () => {
  const d = tmp(); S.load(d);
  assert.throws(() => S.saveImage(d, new Uint8Array([1]), 'exe'));
  const name = S.saveImage(d, new Uint8Array([1, 2, 3]), 'PNG');
  assert.match(name, /\.png$/);
  assert.deepEqual([...fs.readFileSync(path.join(d, 'imagenes', name))], [1, 2, 3]);
});

test('gcImages removes only unreferenced images', () => {
  const d = tmp(); S.load(d);
  const keep = S.saveImage(d, new Uint8Array([1]), 'png');
  S.saveImage(d, new Uint8Array([2]), 'png');
  assert.equal(S.gcImages(d, sample(keep)), 1);
  assert.deepEqual(fs.readdirSync(path.join(d, 'imagenes')), [keep]);
});

test('backup copies datos.json into copias', () => {
  const d = tmp();
  assert.equal(S.backup(d), null);
  S.save(d, sample(''));
  const f = S.backup(d);
  assert.deepEqual(JSON.parse(fs.readFileSync(f, 'utf8')), sample(''));
});

test('export then readBundle reproduces data and image bytes', () => {
  const a = tmp(); S.load(a);
  const img = S.saveImage(a, new Uint8Array([9, 8, 7]), 'webp');
  const bundle = JSON.parse(JSON.stringify(S.exportBundle(a, sample(img))));
  const b = tmp(); S.load(b);
  assert.deepEqual(S.readBundle(b, bundle), sample(img));
  assert.deepEqual([...fs.readFileSync(path.join(b, 'imagenes', img))], [9, 8, 7]);
});

test('readBundle rejects invalid bundles', () => {
  const d = tmp(); S.load(d);
  assert.throws(() => S.readBundle(d, { v: 2 }));
  assert.throws(() => S.readBundle(d, null));
  assert.throws(() => S.readBundle(d, { v: 1, tropas: {}, mezclas: {}, imagenes: { '../x.png': 'AA==' } }));
});
