const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('./captura.js');

// Ejemplos de juguete: cada letra es un vector con un 1 en su lugar.
const LETRAS = '0123456789,';
const vec = (l) => LETRAS.split('').map((x) => (x === l ? 1 : 0));
const ejemplos = Object.fromEntries(LETRAS.split('').map((l) => [l, [{ v: vec(l), ancho: 0.5, arriba: 0 }]]));
const leer = (texto) => C.leerPct([...texto].map((l) => ({ v: vec(l), ancho: 0.5, arriba: 0 })), ejemplos);

test('leerPct entiende "12,82", "8,2", el redondo "10" y la coma que no se vio', () => {
  assert.equal(leer('12,82'), 12.82);
  assert.equal(leer('10'), 10);
  assert.equal(leer('100'), 100);
  assert.equal(leer('5'), 5);
  assert.equal(leer('1025'), 10.25);   // "10,25" sin la coma
  assert.equal(leer('12,8'), 12.8);    // el juego no escribe el 0 final: "12,8 %", "8,2 %"
  assert.equal(leer('8,2'), 8.2);
  assert.equal(leer('0,43'), 0.43);    // los resultados raros (cartel rojo)
  assert.equal(leer('043'), 0.43);     // "0,43" con la coma pegada a un número
  assert.equal(leer('0125'), null);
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

// Una carta blanca con su cartel de % de un color y "letras" blancas: rectángulos (número, número y %).
function cartaConCartel(color, letras) {
  const w = 200, h = 160, d = new Uint8ClampedArray(w * h * 4);
  const pintar = (x0, y0, x1, y1, [r, g, b]) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) d.set([r, g, b, 255], (y * w + x) * 4);
  };
  pintar(0, 0, w, h, [240, 230, 200]);
  pintar(40, 30, 147, 134, [255, 255, 255]);
  pintar(93, 32, 145, 47, color);
  for (const l of letras) pintar(...l, [255, 255, 255]);
  return { w, h, d };
}
const CARTA = { x: 40, y: 30, w: 107, h: 104 };
const NUMERO_Y_PCT = [[100, 37, 104, 43], [106, 37, 110, 43], [114, 37, 123, 43]];

test('glifos encuentra el cartel verde, naranja y rojo', () => {
  for (const color of [[122, 154, 42], [48, 152, 44], [195, 135, 45], [192, 56, 40]]) {
    const gs = C.glifos(cartaConCartel(color, NUMERO_Y_PCT), CARTA);
    assert.deepEqual(gs && gs.map((g) => [g.x0, g.x1]), [[100, 103], [106, 109]], 'color ' + color);
  }
});

test('glifos no corta un 0 por el agujero, y sí separa dos números que se tocan por un píxel', () => {
  // Un 0 chiquito: 5 de ancho, 6 de alto (más ancho que 0,8 del alto), hueco en el medio.
  const cero = [[106, 37, 111, 38], [106, 42, 111, 43], [106, 37, 107, 43], [110, 37, 111, 43]];
  let gs = C.glifos(cartaConCartel([48, 152, 44], [[100, 37, 104, 43], ...cero, [115, 37, 124, 43]]), CARTA);
  assert.deepEqual(gs && gs.map((g) => [g.x0, g.x1]), [[100, 103], [106, 110]]);
  // Dos números pegados por un píxel en el medio.
  gs = C.glifos(cartaConCartel([48, 152, 44], [[100, 37, 104, 43], [104, 40, 105, 41], [105, 37, 109, 43], [113, 37, 122, 43]]), CARTA);
  assert.equal(gs && gs.length, 2);
});

test('cartas encuentra la carta elegida también con cartel naranja o rojo', () => {
  for (const cartel of [[195, 135, 45], [192, 56, 40]]) {
    const w = 600, h = 200, d = new Uint8ClampedArray(w * h * 4);
    const pintar = (x0, y0, x1, y1, [r, g, b]) => {
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) d.set([r, g, b, 255], (y * w + x) * 4);
    };
    pintar(0, 0, w, h, [240, 230, 200]);
    for (const x of [20, 140, 260]) {
      pintar(x, 50, x + 100, 148, x === 20 ? [200, 160, 40] : [255, 255, 255]);
      pintar(x + 55, 51, x + 98, 63, cartel);
    }
    assert.deepEqual(C.cartas({ w, h, d }).map((c) => c.x), [20, 140, 260]);
  }
});
