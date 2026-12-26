const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./logic.js');

const datos = () => ({
  tropas: {
    r1: { nombre: 'Espadachín', img: 'img/e.png' },
    r2: { nombre: 'Lancero', img: '' },
    r3: { nombre: 'Medusa', img: 'subidas/m.png' },
  },
  mezclas: {
    'r1+r2': { a: 'r1', b: 'r2', res: [{ t: 'r3', p: 60 }, { t: 'r1', p: 40 }] },
    'r2+r2': { a: 'r2', b: 'r2', res: [{ t: 'r3', p: 100 }] },
  },
});

test('norm, pairKey y fmtPct siguen las reglas de la app', () => {
  assert.equal(W.norm('  Espadachín '), 'espadachin');
  assert.equal(W.pairKey('r2', 'r1'), 'r1+r2');
  assert.equal(W.fmtPct(15.03), '15,03 %');
  assert.equal(W.fmtPct(100), '100 %');
});

test('ruta entiende cada página y manda lo desconocido al inicio', () => {
  assert.deepEqual(W.ruta(''), { pag: 'inicio' });
  assert.deepEqual(W.ruta('#/'), { pag: 'inicio' });
  assert.deepEqual(W.ruta('#/tropa/r1'), { pag: 'tropa', id: 'r1' });
  assert.deepEqual(W.ruta('#/mezcla/r1+r2'), { pag: 'mezcla', a: 'r1', b: 'r2' });
  assert.deepEqual(W.ruta('#/subir'), { pag: 'subir' });
  assert.deepEqual(W.ruta('#/admin'), { pag: 'admin' });
  assert.deepEqual(W.ruta('#/cualquier/cosa'), { pag: 'inicio' });
  assert.deepEqual(W.ruta('#/mezcla/r1'), { pag: 'inicio' });
});

test('indice: orden por nombre, de dónde sale cada tropa y con qué se mezcla', () => {
  const i = W.indice(datos());
  assert.deepEqual(i.porNombre, ['r1', 'r2', 'r3']);
  assert.deepEqual(i.sale.r3, [{ a: 'r2', b: 'r2', p: 100 }, { a: 'r1', b: 'r2', p: 60 }]);
  assert.deepEqual(i.sale.r2 || [], []);
  assert.deepEqual(i.mezclaCon.r2, [{ con: 'r1', clave: 'r1+r2' }, { con: 'r2', clave: 'r2+r2' }]);
  assert.deepEqual(i.mezclaCon.r1, [{ con: 'r2', clave: 'r1+r2' }]);
});

test('buscar ignora tildes y mayúsculas; vacío devuelve todas', () => {
  assert.deepEqual(W.buscar(datos(), 'espadachin'), ['r1']);
  assert.deepEqual(W.buscar(datos(), 'MED'), ['r3']);
  assert.deepEqual(W.buscar(datos(), ''), ['r1', 'r2', 'r3']);
  assert.deepEqual(W.buscar(datos(), 'zzz'), []);
});

const bundle = () => ({
  v: 1,
  tropas: { x1: { nombre: 'espadachin', img: 'aa.png' }, x2: { nombre: 'Lancero', img: '' }, x3: { nombre: 'Nueva', img: 'bb.png' } },
  mezclas: {
    'x1+x2': { a: 'x1', b: 'x2', res: [{ t: 'x3', p: 60 }, { t: 'x1', p: 40 }] },
    'x2+x3': { a: 'x2', b: 'x3', res: [{ t: 'x1', p: 100 }, { t: 'fantasma', p: 1 }] },
    'x2+zz': { a: 'x2', b: 'zz', res: [{ t: 'x1', p: 100 }] },
  },
  imagenes: { 'aa.png': 'QUFB' },
});

test('leerBundle acepta un .mezclador y rechaza lo que no lo es', () => {
  assert.equal(W.leerBundle(JSON.stringify(bundle())).tropas.x1.nombre, 'espadachin');
  const noEs = 'El archivo no es un catálogo del Mezclador.';
  assert.throws(() => W.leerBundle('{roto'), { message: noEs });
  assert.throws(() => W.leerBundle('{"v":2,"tropas":{},"mezclas":{}}'), { message: noEs });
  assert.throws(() => W.leerBundle('[]'), { message: noEs });
  const b = bundle(); b.mezclas['x1+x2'].res[0].p = 120;
  assert.throws(() => W.leerBundle(JSON.stringify(b)), { message: 'Hay un porcentaje que no está entre 0 y 100.' });
  const c = bundle(); c.mezclas['x1+x2'].res[0].p = '60';
  assert.throws(() => W.leerBundle(JSON.stringify(c)), { message: 'Hay un porcentaje que no está entre 0 y 100.' });
});

test('aAporte pasa ids a nombres, marca las imágenes que trae y descarta lo que no apunta a una tropa', () => {
  const a = W.aAporte(bundle());
  assert.deepEqual(a.tropas, [{ nombre: 'espadachin', archivo: 'aa.png' }, { nombre: 'Lancero' }, { nombre: 'Nueva' }]);
  assert.deepEqual(a.mezclas, [
    { a: 'espadachin', b: 'Lancero', res: [{ t: 'Nueva', p: 60 }, { t: 'espadachin', p: 40 }] },
    { a: 'Lancero', b: 'Nueva', res: [{ t: 'espadachin', p: 100 }] },
  ]);
});

test('resumen cuenta como el servidor: tilde distinta es la misma tropa, mismo % es igual', () => {
  const aporte = (mezclas, tropas = []) => ({ tropas, mezclas });
  // espadachin + Lancero con los mismos % (desordenados) → igual.
  assert.deepEqual(W.resumen(datos(), aporte([{ a: 'Lancero', b: 'espadachin', res: [{ t: 'espadachín', p: 40 }, { t: 'Medusa', p: 60 }] }])),
    { tropasNuevas: 0, nuevas: 0, iguales: 1, distintas: 0 });
  // Otro % → distinta.
  assert.deepEqual(W.resumen(datos(), aporte([{ a: 'Espadachín', b: 'Lancero', res: [{ t: 'Medusa', p: 50 }, { t: 'Espadachín', p: 50 }] }])),
    { tropasNuevas: 0, nuevas: 0, iguales: 0, distintas: 1 });
  // Tropa nueva (también una que solo aparece en res) y mezcla nueva; repetida en el archivo cuenta una vez.
  assert.deepEqual(W.resumen(datos(), aporte([
    { a: 'Nueva', b: 'Lancero', res: [{ t: 'Otra Nueva', p: 100 }] },
    { a: 'Lancero', b: 'nueva', res: [{ t: 'Otra Nueva', p: 100 }] },
    { a: 'Medusa', b: 'Lancero', res: [{ t: 'Lancero', p: 100 }] },
  ], [{ nombre: 'Nueva' }, { nombre: 'Medusa' }])), { tropasNuevas: 2, nuevas: 2, iguales: 0, distintas: 0 });
});

test('imgSrc arma la URL según de dónde viene la imagen', () => {
  const base = 'https://x.supabase.co/storage/v1/object/public/imagenes/';
  assert.equal(W.imgSrc('img/e.png', base), 'img/e.png');
  assert.equal(W.imgSrc('subidas/m.png', base), base + 'm.png');
  assert.equal(W.imgSrc('', base), null);
  assert.equal(W.imgSrc('https://mal.com/x.png', base), null);
  assert.equal(W.imgSrc('subidas/m.png', ''), null);
});

test('ruta con caracteres mal escritos no rompe: va al inicio', () => {
  assert.deepEqual(W.ruta('#/tropa/%E0'), { pag: 'inicio' });
});

test('unidades agrupa como la enciclopedia y deja al final las que no tienen grupo', () => {
  const d = { tropas: {
    a: { nombre: 'Zeta', grupo: 'Dragones', orden: 5 },
    b: { nombre: 'Beta', grupo: 'Espadas', orden: 2 },
    c: { nombre: 'Alfa', grupo: 'Espadas', orden: 1 },
    d: { nombre: 'Oculta' },
    e: { nombre: 'Aaa oculta' },
  }, mezclas: {} };
  assert.deepEqual(W.unidades(d), [
    { grupo: 'Espadas', ids: ['c', 'b'] },
    { grupo: 'Dragones', ids: ['a'] },
    { grupo: 'Otras', ids: ['e', 'd'] },
  ]);
  assert.deepEqual(W.unidades({ tropas: { a: { nombre: 'A', grupo: 'G', orden: 1 } } }), [{ grupo: 'G', ids: ['a'] }]);
});

test('porPoder ordena por poder, desempata por nombre y deja al final las que no tienen poder', () => {
  const d = { tropas: {
    a: { nombre: 'Baja', poder: 100 },
    b: { nombre: 'Alta', poder: 900 },
    c: { nombre: 'Sin poder' },
    d: { nombre: 'Beta', poder: 500 },
    e: { nombre: 'Alfa', poder: 500 },
  } };
  assert.deepEqual(W.porPoder(d), ['b', 'e', 'd', 'a', 'c']);
  assert.deepEqual(W.porPoder(d, false), ['a', 'e', 'd', 'b', 'c']);
});

test('esGris mira si casi todos los píxeles son grises', () => {
  const px = (...rgb) => Uint8ClampedArray.from(Array(4).fill([...rgb, 255]).flat());
  assert.equal(W.esGris(px(120, 120, 120)), true);
  assert.equal(W.esGris(px(200, 30, 30)), false);
  assert.equal(W.esGris(px(20, 0, 0)), true); // muy oscuro: no cuenta como color
});

test('fmtPoder', () => {
  assert.equal(W.fmtPoder(32), '⚔ 32');
  assert.equal(W.fmtPoder(16000), '⚔ 16.000');
  assert.equal(W.fmtPoder(null), '');
  assert.equal(W.fmtPoder(undefined), '');
});

test('ruta entiende el predictor', () => {
  assert.deepEqual(W.ruta('#/predictor'), { pag: 'predictor' });
  assert.deepEqual(W.ruta('#/predictor/buscar'), { pag: 'predictor', buscar: true });
  assert.deepEqual(W.ruta('#/predictor/r1+r2'), { pag: 'predictor', a: 'r1', b: 'r2' });
  assert.deepEqual(W.ruta('#/predictor/usar'), { pag: 'predictor', usar: true });
  assert.deepEqual(W.ruta('#/predictor/usar/r1'), { pag: 'predictor', usar: true, id: 'r1' });
  assert.deepEqual(W.ruta('#/predictor/r1'), { pag: 'inicio' });
});

test('ruta entiende la página de unidades', () => {
  assert.deepEqual(W.ruta('#/unidades'), { pag: 'unidades' });
});

test('aAporte lleva el poder cuando es un número', () => {
  const b = { v: 1, imagenes: {}, mezclas: {}, tropas: { x: { nombre: 'Lancero', img: '', poder: 32 }, y: { nombre: 'Otra', img: '', poder: 'x' } } };
  assert.deepEqual(W.aAporte(b).tropas, [{ nombre: 'Lancero', poder: 32 }, { nombre: 'Otra' }]);
});

test('revisar arma lo que el admin ve de un aporte pendiente, con el índice original de cada cosa', () => {
  const web = datos();
  web.tropas.r2.gris = true; web.tropas.r2.img = 'img/l.png';   // Lancero: imagen gris, sin poder
  web.tropas.r3.poder = 50;                                      // Medusa: ya tiene poder e imagen en color
  const r = W.revisar(web, {
    tropas: [
      { nombre: 'Nueva', img: 'subidas/n.png', poder: 3 },       // 0: tropa nueva
      { nombre: 'lancero', img: 'subidas/l.png', poder: 7 },     // 1: imagen para la gris y poder
      { nombre: 'Medusa', img: 'subidas/m2.png', poder: 9 },     // 2: no cambia nada → no se muestra
      { nombre: 'Espadachin', poder: 4 },                        // 3: solo poder
    ],
    mezclas: [
      { a: 'Nueva', b: 'Lancero', res: [{ t: 'Nueva', p: 100 }] },                                 // 0: pisada por la 3
      { a: 'Espadachín', b: 'Lancero', res: [{ t: 'Medusa', p: 50 }, { t: 'Espadachín', p: 50 }] }, // 1: distinta
      { a: 'lancero', b: 'Lancero', res: [{ t: 'Medusa', p: 100 }] },                              // 2: igual
      { a: 'Lancero', b: 'nueva', res: [{ t: 'Lancero', p: 30 }, { t: 'Otra', p: 70 }] },          // 3: nueva
    ],
  });
  assert.equal(r.iguales, 1);
  assert.deepEqual(r.mezclas, [
    { i: 1, estado: 'distinta', a: 'Espadachín', b: 'Lancero',
      res: [{ nombre: 'Espadachín', id: 'r1', p: 50 }, { nombre: 'Medusa', id: 'r3', p: 50 }],
      actual: [{ t: 'r3', p: 60 }, { t: 'r1', p: 40 }] },
    { i: 3, estado: 'nueva', a: 'Lancero', b: 'nueva',
      res: [{ nombre: 'Otra', p: 70 }, { nombre: 'Lancero', id: 'r2', p: 30 }], actual: null },
  ]);
  assert.deepEqual(r.tropas, [
    { i: 0, nombre: 'Nueva', nueva: true, img: 'subidas/n.png', poder: 3 },
    { i: 1, nombre: 'Lancero', id: 'r2', nueva: false, img: 'subidas/l.png', poder: 7 },
    { i: 3, nombre: 'Espadachín', id: 'r1', nueva: false, poder: 4 },
  ]);
});

test('un resultado con dos tropas posibles ("o") aparece en las dos y cuenta para saber si es igual', () => {
  const web = datos();
  web.mezclas['r1+r2'].res = [{ t: 'r3', p: 60, o: 'r2' }, { t: 'r1', p: 40 }];
  const i = W.indice(web);
  assert.deepEqual(i.sale.r3, [{ a: 'r2', b: 'r2', p: 100 }, { a: 'r1', b: 'r2', p: 60, o: 'r2' }]);
  assert.deepEqual(i.sale.r2, [{ a: 'r1', b: 'r2', p: 60, o: 'r3' }]);
  const aporte = (res) => ({ tropas: [], mezclas: [{ a: 'Lancero', b: 'Espadachín', res }] });
  assert.equal(W.resumen(web, aporte([{ t: 'medusa', p: 60, o: 'lancero' }, { t: 'Espadachín', p: 40 }])).iguales, 1);
  // Sin "o" (la app no la conoce) se mantiene la que hay; "o": null la borra.
  assert.equal(W.resumen(web, aporte([{ t: 'Medusa', p: 60 }, { t: 'Espadachín', p: 40 }])).iguales, 1);
  assert.equal(W.resumen(web, aporte([{ t: 'Medusa', p: 60, o: null }, { t: 'Espadachín', p: 40 }])).distintas, 1);
  assert.equal(W.revisar(web, aporte([{ t: 'Medusa', p: 60 }, { t: 'Espadachín', p: 40 }])).iguales, 1);
  assert.deepEqual(W.revisar(web, aporte([{ t: 'Medusa', p: 59 }, { t: 'Espadachín', p: 41 }])).mezclas[0].res[0],
    { nombre: 'Medusa', id: 'r3', p: 59, o: { nombre: 'Lancero', id: 'r2' } });
  assert.equal(W.revisar(web, aporte([{ t: 'Medusa', p: 60, o: null }, { t: 'Espadachín', p: 40 }])).mezclas.length, 1);
  assert.equal(W.resumen(web, aporte([{ t: 'Medusa', p: 60, o: 'Otra' }, { t: 'Espadachín', p: 40 }])).tropasNuevas, 1);
  assert.equal(W.revisar(web, aporte([{ t: 'Medusa', p: 60, o: 'Lancero' }, { t: 'Espadachín', p: 40 }])).iguales, 1);
  const r = W.revisar(web, aporte([{ t: 'Medusa', p: 60, o: 'Nueva' }, { t: 'Espadachín', p: 40 }]));
  assert.deepEqual(r.mezclas[0].res[0], { nombre: 'Medusa', id: 'r3', p: 60, o: { nombre: 'Nueva' } });
  // "o" igual a la misma tropa no cuenta.
  assert.equal(W.resumen(web, aporte([{ t: 'Medusa', p: 60, o: 'medusa' }, { t: 'Espadachín', p: 40 }])).distintas, 1);
  assert.equal(W.revisar(web, aporte([{ t: 'Medusa', p: 60, o: 'medusa' }, { t: 'Espadachín', p: 40 }])).mezclas.length, 1);
});

test('deCaptura arma la mezcla de lo que se leyó de la captura y avisa lo que falta', () => {
  const web = datos();
  const ok = W.deCaptura(web, { a: 'lancero', b: 'Espadachin', filas: [
    { t: 'medusa', p: 59.99, o: 'Lancero' }, { t: 'Espadachín', p: 40 }, { t: '', p: null, quitar: true }] });
  assert.deepEqual(ok, { suma: 99.99, nuevas: [], aporte: { tropas: [], mezclas: [{ a: 'Lancero', b: 'Espadachín',
    res: [{ t: 'Medusa', p: 59.99, o: 'Lancero' }, { t: 'Espadachín', p: 40, o: null }] }] } });
  const error = (x) => W.deCaptura(web, x).error;
  assert.equal(error({ a: 'Lancero', b: 'Nadie', filas: [{ t: 'Medusa', p: 100 }] }), 'Elige de la lista las dos tropas que mezclaste.');
  assert.equal(error({ a: 'Lancero', b: 'Lancero', filas: [] }), 'No hay ninguna carta.');
  assert.equal(error({ a: 'Lancero', b: 'Lancero', filas: [{ t: 'Medusa', p: 60 }, { t: ' ', p: 40 }] }), 'Falta la tropa de la carta 2.');
  assert.equal(error({ a: 'Lancero', b: 'Lancero', filas: [{ t: 'Medusa', p: null }] }), 'Falta el % de la carta 1 (Medusa).');
  assert.equal(error({ a: 'Lancero', b: 'Lancero', filas: [{ t: 'Medusa', p: 50 }, { t: 'medusa', p: 50 }] }),
    'Medusa está dos veces (cartas 1 y 2). Si pegaste dos páginas, fíjate que no se repita ninguna carta.');
  assert.equal(error({ a: 'Lancero', b: 'Lancero', filas: [{ t: 'Medusa', p: 60 }] }),
    'Faltan 40 % para llegar a 100 %. Si hay otra página de resultados, pégala también, o revisa los números marcados.');
  assert.equal(error({ a: 'Lancero', b: 'Lancero', filas: [{ t: 'Medusa', p: 60 }, { t: 'Lancero', p: 60 }] }),
    'Los % suman 120 %, más de 100 %. Revisa los números marcados.');
  // Tropa que no está en la wiki: se puede, pero se avisa. La "o" igual a la tropa no cuenta. Sin "o" se manda
  // "o": null, para que la captura (que el usuario revisó carta por carta) pueda sacar una "o" que ya no va.
  const nueva = W.deCaptura(web, { a: 'Lancero', b: 'Lancero', filas: [{ t: 'Otra Nueva', p: 100, o: 'otra nueva' }] });
  assert.deepEqual(nueva.nuevas, ['Otra Nueva']);
  assert.deepEqual(nueva.aporte.mezclas[0].res, [{ t: 'Otra Nueva', p: 100, o: null }]);
});
