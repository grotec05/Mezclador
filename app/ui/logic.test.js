const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('./logic.js');

test('existing helpers', () => {
  assert.equal(L.pairKey('b', 'a'), 'a+b');
  assert.equal(L.parsePct('15,03'), 15.03);
  assert.equal(L.parsePct('abc'), null);
  assert.equal(L.parsePct('101'), null);
  assert.equal(L.fmtPct(15.03), '15,03 %');
  assert.equal(L.sumPct([{ t: 'x', p: 60 }, { t: 'y', p: 40 }]), 100);
  assert.deepEqual(L.upsertResult([{ t: 'x', p: 10 }], 'y', 30), [{ t: 'y', p: 30 }, { t: 'x', p: 10 }]);
});

const data = () => ({
  v: 1,
  tropas: { a: { nombre: 'Ballestero', img: '' }, b: { nombre: 'Supremo', img: '' }, g: { nombre: 'Gladiador', img: 'g.png' }, h: { nombre: 'Hidra', img: '' } },
  mezclas: {
    'a+b': { a: 'a', b: 'b', res: [{ t: 'g', p: 15.03 }, { t: 'h', p: 0.43 }] },
    'b+h': { a: 'b', b: 'h', res: [{ t: 'g', p: 40 }] },
  },
});

test('whereFrom lists the mixes that can give a troop, best first', () => {
  assert.deepEqual(L.whereFrom(data().mezclas, 'g'), [{ a: 'b', b: 'h', p: 40 }, { a: 'a', b: 'b', p: 15.03 }]);
  assert.deepEqual(L.whereFrom(data().mezclas, 'a'), []);
});

test('deleteTropa removes its mixes and strips it from results', () => {
  const d = L.deleteTropa(data(), 'h');
  assert.ok(!d.tropas.h);
  assert.ok(!d.mezclas['b+h']);
  assert.deepEqual(d.mezclas['a+b'].res, [{ t: 'g', p: 15.03 }]);
  assert.equal(data().tropas.h.nombre, 'Hidra'); // input untouched
});

test('mergeImport joins troops by name and remaps mixes', () => {
  const inc = {
    v: 1,
    tropas: { x1: { nombre: ' gladiadór ', img: 'z.png' }, x2: { nombre: 'Ballestero', img: '' }, x3: { nombre: 'Dragón', img: 'd.png' }, x4: { nombre: 'Supremo', img: '' } },
    mezclas: {
      'x2+x4': { a: 'x2', b: 'x4', res: [{ t: 'x1', p: 20 }, { t: 'x3', p: 5 }] },
      'x1+x3': { a: 'x1', b: 'x3', res: [{ t: 'x2', p: 100 }] },
    },
  };
  const m = L.mergeImport(data(), inc);
  assert.equal(Object.keys(m.tropas).length, 5);
  assert.deepEqual(m.tropas.x3, { nombre: 'Dragón', img: 'd.png' });
  assert.equal(m.tropas.g.img, 'g.png'); // keeps own image
  assert.deepEqual(m.mezclas['a+b'].res, [{ t: 'g', p: 20 }, { t: 'x3', p: 5 }, { t: 'h', p: 0.43 }]);
  assert.deepEqual(m.mezclas[L.pairKey('g', 'x3')], { a: 'g', b: 'x3', res: [{ t: 'a', p: 100 }] });
});

test('mergeImport fills a missing image and avoids id clashes', () => {
  const cur = { v: 1, tropas: { a: { nombre: 'Uno', img: '' } }, mezclas: {} };
  const inc = { v: 1, tropas: { a: { nombre: 'Otro', img: '' }, b: { nombre: 'uno', img: 'u.png' } }, mezclas: {} };
  const m = L.mergeImport(cur, inc);
  assert.equal(m.tropas.a.nombre, 'Uno');
  assert.equal(m.tropas.a.img, 'u.png');
  const otro = Object.entries(m.tropas).find(([, t]) => t.nombre === 'Otro');
  assert.ok(otro && otro[0] !== 'a');
});

test('novedades: qué traería "Bajar de la web" (tilde distinta no es nueva, mismos % no cuentan)', () => {
  const cur = {
    v: 1,
    tropas: { a: { nombre: 'Espadachín', img: 'e.png' }, b: { nombre: 'Lancero', img: '' } },
    mezclas: { 'a+b': { a: 'a', b: 'b', res: [{ t: 'a', p: 60 }, { t: 'b', p: 40 }] } },
  };
  const U = 'https://web.example/img/';
  const inc = (p) => ({
    tropas: { x1: { nombre: 'espadachin', img: U + 'e2.png' }, x2: { nombre: 'Lancero', img: U + 'l.png' }, x3: { nombre: 'Nueva', img: U + 'n.png' } },
    mezclas: {
      'x1+x2': { a: 'x1', b: 'x2', res: [{ t: 'x2', p: 40 }, { t: 'x1', p }] },
      'x2+x3': { a: 'x2', b: 'x3', res: [{ t: 'x3', p: 100 }] },
    },
  });
  assert.deepEqual(L.novedades(cur, inc(60)), { tropas: 1, mezclas: 1, faltanImagen: ['x2', 'x3'] });
  assert.deepEqual(L.novedades(cur, inc(55)), { tropas: 1, mezclas: 2, faltanImagen: ['x2', 'x3'] });
  const igual = { tropas: { x1: { nombre: 'Espadachín', img: '' } }, mezclas: {} };
  assert.deepEqual(L.novedades(cur, igual), { tropas: 0, mezclas: 0, faltanImagen: [] });
});
