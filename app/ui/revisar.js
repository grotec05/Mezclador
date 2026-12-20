// Revisa "Bajar de la web" en la pantalla de la app, con una window.api falsa. Uso: node app/ui/revisar.js
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

let fallas = 0;
const ok = (cond, msg) => { if (cond) console.log('  ✓ ' + msg); else { fallas++; console.log('  ✗ ' + msg); } };

function apiFalsa(modo) {
  const llamadas = (window.__llamadas = []);
  let guardado = {
    v: 1,
    tropas: { a: { nombre: 'Espadachín', img: '' }, b: { nombre: 'Lancero', img: '' } },
    mezclas: { 'a+b': { a: 'a', b: 'b', res: [{ t: 'a', p: 60 }, { t: 'b', p: 40 }] } },
  };
  const web = {
    v: 1,
    tropas: { x1: { nombre: 'espadachin', img: '' }, x2: { nombre: 'Lancero', img: '' }, x3: { nombre: 'Nueva', img: 'https://web.example/img/n.png' } },
    mezclas: {
      'x1+x2': { a: 'x1', b: 'x2', res: [{ t: 'x1', p: 60 }, { t: 'x2', p: 40 }] },
      'x2+x3': { a: 'x2', b: 'x3', res: [{ t: 'x3', p: 100 }] },
    },
  };
  window.api = {
    load: async () => ({ data: JSON.parse(JSON.stringify(guardado)), warning: null, imgBase: 'about:blank#' }),
    save: async (d) => { llamadas.push(['save']); guardado = d; window.__guardado = d; },
    backup: async () => { llamadas.push(['backup']); return 'copia.json'; },
    saveImage: async () => 'x.png', openFolder: async () => {}, exportTo: async () => null, importFrom: async () => null,
    webTraer: async () => {
      llamadas.push(['webTraer']);
      if (modo === 'sin-config') return null;
      if (modo === 'caida') throw new Error('No se pudo conectar con la web. Revisa tu conexión a internet.');
      if (modo === 'igual') return { v: 1, tropas: { x1: { nombre: 'Espadachín', img: '' } }, mezclas: {} };
      if (modo === 'poder') return { v: 1, tropas: { x1: { nombre: 'Espadachín', img: '', poder: 54 } }, mezclas: {} };
      return web;
    },
    webImagenes: async (lista) => { llamadas.push(['webImagenes', lista]); return { x3: 'n.png' }; },
  };
}

(async () => {
  const browser = await chromium.launch();
  const url = pathToFileURL(path.join(__dirname, 'index.html')).href;
  const abrir = async (modo) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });
    const errores = [];
    page.on('pageerror', (e) => errores.push(e.message));
    await page.addInitScript(apiFalsa, modo);
    await page.goto(url);
    await page.waitForSelector('#list .row');
    page.errores = errores;
    return page;
  };
  const toast = (p) => p.waitForSelector('#toast.show').then(() => p.textContent('#toastText'));

  console.log('Bajar de la web');
  let p = await abrir('normal');
  await p.click('#web');
  await p.waitForSelector('#dlgWeb[open]');
  const texto = await p.textContent('#webText');
  ok(/1 tropa nueva/.test(texto) && /1 mezcla nueva o cambiada/.test(texto), 'el aviso cuenta 1 tropa y 1 mezcla: ' + texto);
  await p.screenshot({ path: path.join(process.argv[2] || '.', 'app-bajar.png') }).catch(() => {});
  await p.click('#webSi');
  await p.waitForFunction(() => window.__guardado);
  const ll = await p.evaluate(() => window.__llamadas.map((l) => l[0]));
  ok(ll.indexOf('backup') > -1 && ll.indexOf('backup') < ll.indexOf('save'), 'guarda una copia antes de cambiar nada');
  ok(JSON.stringify(await p.evaluate(() => window.__llamadas.find((l) => l[0] === 'webImagenes')[1])) === '[{"id":"x3","url":"https://web.example/img/n.png"}]',
    'pide solo la imagen que falta');
  const g = await p.evaluate(() => window.__guardado);
  const nueva = Object.values(g.tropas).find((t) => t.nombre === 'Nueva');
  ok(Object.keys(g.tropas).length === 3 && nueva?.img === 'n.png', 'agrega la tropa nueva con su imagen local');
  ok(Object.keys(g.mezclas).length === 2, 'agrega la mezcla nueva');
  ok((await toast(p)).includes('Listo'), 'avisa que terminó');
  await p.keyboard.press('Control+z');
  await p.waitForFunction(() => Object.keys(window.__guardado.tropas).length === 2);
  ok(true, 'Ctrl+Z deshace la bajada');
  ok(!p.errores.length, 'sin errores: ' + p.errores.join(' | '));
  await p.close();

  for (const [modo, esperado] of [['sin-config', 'La web todavía no está configurada.'], ['igual', 'Ya tienes todo lo de la web.'], ['caida', 'No se pudo conectar con la web']]) {
    p = await abrir(modo);
    await p.click('#web');
    ok((await toast(p)).includes(esperado), `${modo}: "${esperado}"`);
    ok(!(await p.isVisible('#dlgWeb[open]')), `${modo}: no abre el aviso`);
    await p.close();
  }

  console.log('Poder');
  p = await abrir('poder');
  await p.click('#web');
  await p.waitForSelector('#dlgWeb[open]');
  ok((await p.textContent('#webText')).includes('el poder de 1 tropa'), 'si lo único nuevo es el poder, igual lo ofrece');
  await p.click('#webSi');
  await toast(p);
  ok((await p.evaluate(() => window.__guardado.tropas.a.poder)) === 54, 'baja el poder de Espadachín');
  ok((await p.textContent('#list')).includes('⚔ 54'), 'la lista muestra ⚔ 54');
  await p.click('[data-act="open"][data-id="b"]');
  await p.waitForSelector('#dlgTropa[open]');
  ok(await p.isVisible('#tPoder'), 'el diálogo de tropa tiene Poder');
  await p.fill('#tPoder', 'abc');
  await p.click('#tSave');
  ok((await p.textContent('#tErr')).includes('número entero'), 'un poder que no es número muestra el error');
  await p.fill('#tPoder', '1.500');
  await p.click('#tSave');
  await p.waitForSelector('#dlgTropa', { state: 'hidden' });
  ok((await p.evaluate(() => window.__guardado.tropas.b.poder)) === 1500, 'guarda el poder 1500');
  ok((await p.textContent('#list')).includes('⚔ 1500'), 'la lista muestra ⚔ 1500');
  await p.click('[data-act="open"][data-id="b"]');
  await p.waitForSelector('#dlgTropa[open]');
  await p.fill('#tName', 'Lancero bueno');
  await p.click('#tSave');
  await p.waitForSelector('#dlgTropa', { state: 'hidden' });
  ok((await p.evaluate(() => window.__guardado.tropas.b)).poder === 1500, 'cambiar el nombre no borra el poder');
  await p.click('[data-act="open"][data-id="b"]');
  await p.waitForSelector('#dlgTropa[open]');
  await p.fill('#tPoder', '');
  await p.click('#tSave');
  await p.waitForSelector('#dlgTropa', { state: 'hidden' });
  ok(!('poder' in (await p.evaluate(() => window.__guardado.tropas.b))), 'dejarlo vacío lo saca');
  ok(!p.errores.length, 'sin errores: ' + p.errores.join(' | '));
  await p.close();

  await browser.close();
  console.log(fallas ? `${fallas} revisiones fallaron` : 'ok revisar');
  process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
