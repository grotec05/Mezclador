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
