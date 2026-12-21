const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('./captura.js');

// Ejemplos de juguete: cada letra es un vector con un 1 en su lugar.
const LETRAS = '0123456789,';
const vec = (l) => LETRAS.split('').map((x) => (x === l ? 1 : 0));
const ejemplos = Object.fromEntries(LETRAS.split('').map((l) => [l, [{ v: vec(l), ancho: 0.5, arriba: 0 }]]));
const leer = (texto) => C.leerPct([...texto].map((l) => ({ v: vec(l), ancho: 0.5, arriba: 0 })), ejemplos);

test('leerPct entiende "12,82", el redondo "10" y la coma que no se vio', () => {
  assert.equal(leer('12,82'), 12.82);
  assert.equal(leer('10'), 10);
  assert.equal(leer('100'), 100);
  assert.equal(leer('5'), 5);
  assert.equal(leer('1025'), 10.25);   // "10,25" sin la coma
  assert.equal(leer('12,8'), null);
  assert.equal(leer('101'), null);     // más de 100
  assert.equal(leer(''), null);
});

test('parecidas cuenta una sola vez cada tropa aunque tenga varias referencias', () => {
  const refs = C.referencias(Int8Array.from([...Array(2 * C.N * C.N).fill(1), ...Array(2 * C.N * C.N).fill(1), ...Array(2 * C.N * C.N).fill(-1)]), ['A', 'A', 'B']);
  const top = C.parecidas(refs, new Float64Array(2 * C.N * C.N).fill(1), 3);
  assert.deepEqual(top.map((t) => t.nombre), ['A', 'B']);
});

test('cartas encuentra la carta elegida (borde dorado, sin blanco) por su lugar en la grilla y su cartel verde', () => {
  const w = 600, h = 200, d = new Uint8ClampedArray(w * h * 4);
  const pintar = (x0, y0, x1, y1, [r, g, b]) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) d.set([r, g, b, 255], (y * w + x) * 4);
  };
  pintar(0, 0, w, h, [240, 230, 200]);                           // fondo beige
  for (const x of [20, 140, 260, 380]) {
    pintar(x, 50, x + 100, 148, x === 20 ? [200, 160, 40] : [255, 255, 255]); // la primera: dorada
    pintar(x + 55, 51, x + 98, 63, [122, 154, 42]);                // cartel del %
  }
  pintar(500, 50, 580, 128, [200, 160, 40]);                       // algo dorado sin cartel: no es carta
  const cs = C.cartas({ w, h, d });
  assert.deepEqual(cs.map((c) => c.x), [20, 140, 260, 380]);
});
