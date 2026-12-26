// Revisa las páginas en un Chromium real. Uso: node web/revisar.js [carpeta-de-capturas]
// Sirve web/ en local con la configuración vacía, así la página usa el modo demo (datos/base.json).
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const RAIZ = __dirname;
const CAPTURAS = process.argv[2] || path.join(RAIZ, '..', '.capturas');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2' };

function servir() {
  const srv = http.createServer((req, res) => {
    const p = path.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    // La revisión no se conecta a Supabase: siempre sirve la configuración vacía (modo demo).
    if (p === '/config.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end("window.MEZCLADOR_CONFIG = { url: '', anonKey: '' };"); }
    const f = path.join(RAIZ, p.endsWith('/') ? p + 'index.html' : p);
    if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv)));
}

// Base de datos falsa para las pantallas que necesitan sesión. Anota cada llamada en window.__llamadas.
function falso(o) {
  const llamadas = (window.__llamadas = []);
  const anota = (...a) => { llamadas.push(a); return Promise.resolve(); };
  window.D_PRUEBA = {
    modo: 'supabase', storageBase: '',
    cargar: async () => (o.base ? (await fetch('datos/base.json')).json() : {
      tropas: { r1aaaaaaaaaa: { nombre: 'Espadachín', img: '' }, r2aaaaaaaaaa: { nombre: 'Lancero', img: '' } },
      mezclas: {
        'r1aaaaaaaaaa+r2aaaaaaaaaa': { a: 'r1aaaaaaaaaa', b: 'r2aaaaaaaaaa', res: [{ t: 'r1aaaaaaaaaa', p: 60, ...(o.conO && { o: 'r2aaaaaaaaaa' }) }, { t: 'r2aaaaaaaaaa', p: 40 }] },
        'r2aaaaaaaaaa+r2aaaaaaaaaa': { a: 'r2aaaaaaaaaa', b: 'r2aaaaaaaaaa', res: [{ t: 'r1aaaaaaaaaa', p: 100 }] },
      },
    }),
    sesion: async () => (o.sesion ? { uid: 'u-ana', nombre: 'Ana' } : null),
    esAdmin: async () => !!o.admin,
    contarVisita: () => { llamadas.push(['contarVisita']); return o.sinContador ? Promise.reject(new Error('sin contador')) : Promise.resolve(); },
    visitas: async () => { if (o.sinContador) throw new Error('sin contador'); return { hoy: 14, semana: 63, mes: 180, total: 1412,
      dias: [[14, 31], [22, 40], [9, 12], [0, 0], [11, 15], [8, 9], [12, 20]].map(([personas, entradas], i) => ({ dia: `2026-12-${25 - i}`, personas, entradas })) }; },
    // Reglas de juguete: las de verdad no están en el repositorio, las entrega la base.
    predictor: async () => {
      llamadas.push(['predictor']);
      if (o.sinPredictor) throw new Error('sin predictor');
      const T = { p: 100, e: 5, r: 1 };
      return { datos: { tropas: { 'Espadachín': T, Lancero: T }, viejas: [], cambio: [] },
        reglas: `self.PRED = { DEBILITADAS: new Set(), bloqueada: () => false,
          predecir: () => ({ suma: 200, desde: 100, hasta: 150, motivo: null, res: [{ t: 'Espadachín', p: 60, casos: 3, conf: 0.9 }, { t: 'Lancero', p: 40, casos: 1, conf: 0.5 }] }),
          buscarTropa: (D, t, op) => [{ a: 'Espadachín', b: 'Lancero', p: 40, n: 2, probada: true }, { a: 'Lancero', b: 'Lancero', p: 30, n: 2, probada: false }].filter((x) => !op.excluir.includes(x.a)) };` };
    },
    entrar: () => anota('entrar'), salir: () => anota('salir'),
    aportar: async (aporte, imagenes) => {
      llamadas.push(['aportar', aporte, imagenes]);
      return o.admin ? { aporte: 9, pendiente: false, tropas_nuevas: 1, tropas_cambiadas: 0, nuevas: 2, reemplazadas: 1, iguales: 1 }
        : { aporte: 9, pendiente: true, tropas_nuevas: 1, tropas_cambiadas: 0, nuevas: 1, reemplazadas: 1, iguales: 1 };
    },
    revisar: async () => [{ id: 11, autor: 'u-beto', autor_nombre: 'Beto', creado: '2026-12-19T10:00:00Z', bloqueado: false,
      resumen: { nuevas: 1, reemplazadas: 1, tropas_nuevas: 1, tropas_cambiadas: 1, iguales: 1 },
      datos: {
        tropas: [{ nombre: 'Nueva Beto', img: 'subidas/nb.png', poder: 12 }, { nombre: 'lancero', poder: 5 }],
        mezclas: [
          { a: 'Espadachín', b: 'Lancero', res: [{ t: 'Lancero', p: 100 }] },
          { a: 'Lancero', b: 'Nueva Beto', res: [{ t: 'Nueva Beto', p: 100 }] },
          { a: 'Lancero', b: 'Lancero', res: [{ t: 'Espadachín', p: 100 }] },
        ],
      } }],
    aprobarAporte: (id, m, t) => anota('aprobarAporte', id, m, t), rechazarAporte: (id) => anota('rechazarAporte', id),
    pendientes: async () => [{ id: 7, clave: 'r1aaaaaaaaaa+r2aaaaaaaaaa', a: 'r1aaaaaaaaaa', b: 'r2aaaaaaaaaa',
      res: [{ t: 'r2aaaaaaaaaa', p: 100 }], actual: [{ t: 'r1aaaaaaaaaa', p: 60 }, { t: 'r2aaaaaaaaaa', p: 40 }],
      autor: 'u-beto', autor_nombre: 'Beto', creado: '2026-12-18T10:00:00Z' }],
    aportes: async () => [{ id: 3, autor: 'u-beto', autor_nombre: 'Beto', creado: '2026-12-18T10:00:00Z',
      resumen: { tropas_nuevas: 0, nuevas: 1, iguales: 0, pendientes: 1 }, deshecho: false, bloqueado: false, estado: 'publicado' },
      { id: 11, autor: 'u-beto', autor_nombre: 'Beto', creado: '2026-12-19T10:00:00Z',
        resumen: { tropas_nuevas: 1, nuevas: 1, iguales: 1, reemplazadas: 1 }, deshecho: false, bloqueado: false, estado: 'pendiente' }],
    aprobar: (id) => anota('aprobar', id), rechazar: (id) => anota('rechazar', id),
    deshacer: (id) => anota('deshacer', id), bloquear: (uid, si) => anota('bloquear', uid, si),
  };
}

let fallas = 0;
const ok = (cond, msg) => { if (cond) console.log('  ✓ ' + msg); else { fallas++; console.log('  ✗ ' + msg); } };

async function main() {
  fs.mkdirSync(CAPTURAS, { recursive: true });
  const srv = await servir();
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch();
  const errores = [];
  const abrir = async (hash, { ancho = 1280, prueba = null } = {}) => {
    const page = await browser.newPage({ viewport: { width: ancho, height: 900 } });
    page.on('pageerror', (e) => errores.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
    if (prueba) await (Array.isArray(prueba) ? page.addInitScript(prueba[0], prueba[1]) : page.addInitScript(prueba));
    await page.goto(base + hash);
    await page.waitForSelector('#vista[data-listo]', { timeout: 10000 }).catch(() => {});
    return page;
  };
  const captura = (page, nombre) => page.screenshot({ path: path.join(CAPTURAS, nombre + '.png'), fullPage: true });
  const sinScrollLateral = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

  console.log('Inicio y búsqueda');
  let p = await abrir('#/');
  ok(await p.isVisible('#aviso-demo'), 'muestra el aviso de modo demo');
  ok(!(await p.isVisible('#entrar')), 'en modo demo no muestra "Entrar con Discord"');
  ok((await p.locator('#vista .card').count()) === 561, 'muestra las 561 tropas');
  await p.fill('#q', 'medusa');
  ok((await p.locator('#vista .card').count()) === 1, 'buscar "medusa" deja una sola tropa');
  await captura(p, 'inicio');
  await p.click('#vista .card');
  await p.waitForSelector('h2');
  ok((await p.textContent('h2')).trim() === 'Medusa', 'abre la ficha de Medusa');
  ok(await p.isVisible('text=Sale de'), 'la ficha tiene "Sale de"');
  ok(await p.isVisible('text=Se mezcla con'), 'la ficha tiene "Se mezcla con"');
  ok((await p.locator('#sale li').count()) === 25, 'lista las 25 mezclas de donde sale');
  await captura(p, 'tropa');
  await p.click('#con a >> nth=0');
  await p.waitForSelector('text=Pueden salir');
  ok(/#\/mezcla\//.test(p.url()), 'abre una ficha de mezcla');
  ok(await p.isVisible('text=Suma de probabilidades'), 'la mezcla muestra la suma de %');
  await captura(p, 'mezcla');
  await p.close();

  console.log('Unidades y poder');
  p = await abrir('#/unidades');
  ok((await p.locator('.grupo h3').first().textContent()).trim() === 'Espadas', 'el primer grupo es Espadas');
  ok((await p.locator('.grupo .card').first().textContent()).includes('Lancero'), 'la primera unidad es Lancero');
  ok((await p.locator('.grupo .card .pw').first().textContent()).trim() === '⚔ 32', 'Lancero muestra ⚔ 32');
  ok((await p.locator('.grupo .card').count()) === 561, 'Unidades muestra las 561');
  ok((await p.locator('.grupo h3').last().textContent()).trim() === 'Otras', 'las ocultas van en "Otras"');
  ok(await sinScrollLateral(await p.setViewportSize({ width: 390, height: 900 }).then(() => p)), 'Unidades sin scroll lateral a 390 px');
  await captura(p, 'unidades');
  await p.close();
  p = await abrir('#/tropa/r2e777172f6');
  ok((await p.textContent('.poder')).includes('⚔ 32') && (await p.textContent('.poder')).includes('Espadas'), 'la ficha de Lancero muestra poder y grupo');
  await p.close();
  p = await abrir('#/tropa/r5022fcae78');
  ok((await p.textContent('h2')).trim() === 'Mishy', 'abre una tropa gris sin poder');
  const gris = (img) => p.evaluate(async (u) => window.D.imagenGris(new Uint8Array(await (await fetch(u)).arrayBuffer()), 'image/png'), img);
  ok(await gris('img/e5022fcae78.png'), 'la imagen de Mishy se ve gris');
  ok(!(await gris('img/67ea399f3b2f7ead.png')), 'la de Lancero se ve en color');
  ok(!(await p.isVisible('.poder')) || !(await p.textContent('.poder')).includes('⚔'), 'Mishy no muestra poder');
  await p.close();

  console.log('Elegir dos tropas desde el inicio');
  p = await abrir('#/');
  await p.fill('#elegirA', 'Medusa');
  await p.fill('#elegirB', 'Espadachín real');
  await p.click('#verMezcla');
  ok(/#\/mezcla\//.test(p.url()), 'va a la ficha de la mezcla elegida');
  await p.close();

  console.log('Rutas inválidas');
  p = await abrir('#/tropa/rnoexiste00');
  ok(await p.isVisible('text=No existe'), 'tropa inexistente muestra "No existe"');
  await p.close();
  p = await abrir('#/mezcla/r6fd5c64a29+rb0d2806ea7');
  ok(await p.isVisible('text=Todavía nadie cargó esta mezcla') || await p.isVisible('text=Pueden salir'), 'mezcla entre tropas existentes se muestra o avisa que falta');
  await p.close();

  console.log('Base de datos caída');
  p = await abrir('#/', { prueba: () => { window.D_PRUEBA = { modo: 'supabase', storageBase: '', cargar: async () => { throw new Error('caída'); }, sesion: async () => null, esAdmin: async () => false }; } });
  await p.waitForSelector('text=No se pudo cargar', { timeout: 5000 }).catch(() => {});
  ok(await p.isVisible('text=No se pudo cargar'), 'muestra el aviso de que no se pudo cargar');
  ok(await p.isVisible('#reintentar'), 'ofrece reintentar');
  await captura(p, 'caida');
  await p.close();

  console.log('Celular (390 px)');
  for (const h of ['#/', '#/tropa/r6fd5c64a29', '#/mezcla/' + (await (async () => {
    const d = JSON.parse(fs.readFileSync(path.join(RAIZ, 'datos', 'base.json'), 'utf8'));
    return Object.keys(d.mezclas)[0];
  })())]) {
    p = await abrir(h, { ancho: 390 });
    ok(await sinScrollLateral(p), 'sin desplazamiento lateral en ' + h);
    await captura(p, 'celular-' + (h.split('/')[1] || 'inicio'));
    await p.close();
  }

  console.log('Subir mezclas');
  const bundle = {
    v: 1,
    tropas: { x1: { nombre: 'espadachin', img: '' }, x2: { nombre: 'Lancero', img: '' }, x3: { nombre: 'Nueva', img: 'n.png' } },
    mezclas: {
      'x1+x2': { a: 'x1', b: 'x2', res: [{ t: 'x1', p: 60 }, { t: 'x2', p: 40 }] },
      'x1+x3': { a: 'x1', b: 'x3', res: [{ t: 'x3', p: 100 }] },
      'x2+x2': { a: 'x2', b: 'x2', res: [{ t: 'x2', p: 100 }] },
    },
    imagenes: { 'n.png': 'iVBORw0KGgo=' },
  };
  const archivo = (texto) => ({ name: 'mio.mezclador', mimeType: 'application/json', buffer: Buffer.from(texto) });
  p = await abrir('#/subir', { prueba: [falso, { sesion: false }] });
  ok(await p.isVisible('#vista >> text=Entrar con Discord'), 'sin sesión pide entrar con Discord');
  await p.close();
  p = await abrir('#/subir', { prueba: [falso, { sesion: true }] });
  ok((await p.textContent('#yo')) === 'Ana', 'muestra el nombre de quien entró');
  await p.setInputFiles('#archivo', archivo('hola'));
  await p.waitForSelector('#error');
  ok((await p.textContent('#error')).includes('El archivo no es un catálogo del Mezclador.'), 'archivo inválido muestra el error');
  ok(!(await p.isVisible('#confirmar')), 'archivo inválido no deja confirmar');
  await p.setInputFiles('#archivo', archivo(JSON.stringify(bundle)));
  await p.waitForSelector('#resumen');
  const resumen = await p.textContent('#resumen');
  ok(/1 tropa nueva/.test(resumen) && /1 mezcla nueva/.test(resumen) && /1 mezcla igual/.test(resumen) && /1 mezcla con % distintos/.test(resumen),
    'el resumen cuenta 1 tropa nueva, 1 nueva, 1 igual y 1 distinta: ' + resumen.replace(/\s+/g, ' '));
  ok(resumen.includes('Esto es lo que vas a mandar') && await p.isVisible('#aviso-revision'), 'avisa que el admin lo revisa antes de publicarlo');
  ok((await p.textContent('#confirmar')).trim() === 'Mandar a revisión', 'el botón dice "Mandar a revisión"');
  await captura(p, 'subir');
  await p.click('#confirmar');
  await p.waitForSelector('#hecho');
  const llamadas = await p.evaluate(() => window.__llamadas);
  ok(llamadas.filter((l) => l[0] === 'aportar').length === 1, 'confirmar llama a aportar una vez');
  ok(llamadas.find((l) => l[0] === 'aportar')?.[1].mezclas.length === 3, 'manda las 3 mezclas');
  ok(llamadas.find((l) => l[0] === 'aportar')?.[2]?.['n.png'] === 'iVBORw0KGgo=', 'manda las imágenes del archivo');
  ok((await p.textContent('#hecho')).includes('Tu aporte quedó pendiente de revisión'), 'al que sube le dice que quedó pendiente');
  await p.close();
  // El admin publica directo.
  p = await abrir('#/subir', { prueba: [falso, { sesion: true, admin: true }] });
  await p.setInputFiles('#archivo', archivo(JSON.stringify(bundle)));
  await p.waitForSelector('#resumen');
  ok((await p.textContent('#resumen')).includes('Esto se publica al instante') && !(await p.isVisible('#aviso-revision')),
    'al admin le dice que se publica al instante');
  await p.click('#confirmar');
  await p.waitForSelector('#hecho');
  const hecho = await p.textContent('#hecho');
  ok(hecho.includes('¡Listo, publicado!') && hecho.includes('2 mezclas nuevas') && hecho.includes('1 mezcla con % nuevos'),
    'al admin le muestra lo publicado: ' + hecho.replace(/\s+/g, ' '));
  await p.close();

  console.log('Pegar captura');
  p = await abrir('#/subir', { prueba: [falso, { sesion: true, base: true }] });
  ok(await p.isVisible('#pegar >> text=Ctrl + V'), 'Subir explica cómo pegar la captura');
  const fotos = path.join(RAIZ, '..', '.capturas', 'resultados');
  const etiquetas = JSON.parse(fs.readFileSync(path.join(RAIZ, '..', 'supabase', 'capturas.json'), 'utf8'));
  const leidas = async () => p.$$eval('li.fcap', (lis) => lis.map((li) => ({
    t: li.querySelector('[data-c=t]').value, o: li.querySelector('[data-c=o]')?.value || '', p: li.querySelector('[data-c=p]').value,
    duda: !!li.querySelector('.dudosa') })));
  const comparar = (filas, et) => filas.length === et.length && filas.every((f, i) => {
    const [t, pct] = et[i], nombres = t.split('|');
    return (nombres.length === 1 ? f.t === t && !f.o : nombres.includes(f.t) && nombres.includes(f.o) && f.t !== f.o) && f.p === pct;
  });
  const archivo1 = 'dragon-orco+yeti-negro.webp', archivo2 = 'dragon-furioso+draggy-epico-nebulosa.webp';
  if (!fs.existsSync(path.join(fotos, archivo1)) || !fs.existsSync(path.join(fotos, archivo2))) {
    console.log('  (sin las capturas del juego en .capturas/resultados: no se revisa el reconocimiento)');
  } else {
    await p.setInputFiles('#pArchivo', path.join(fotos, archivo1));
    await p.waitForSelector('li.fcap', { timeout: 20000 });
    let filas = await leidas();
    ok(comparar(filas, etiquetas[archivo1]), 'reconoce las 8 cartas y sus %: ' + JSON.stringify(filas));
    ok(filas.at(-1).duda && (await p.textContent('#pFilas')).includes('Tienen la misma imagen'), 'la carta que no se distingue queda marcada con las dos tropas');
    ok((await p.locator('.pct-in.dudosa').count()) === 0, 'los % leídos suman 100: no marca ninguno');
    ok((await p.textContent('#pError')).includes('Elige de la lista las dos tropas'), 'sin las dos tropas no deja subir');
    await p.fill('#pA', 'Dragón orco');
    await p.fill('#pB', 'yeti negro');
    await p.waitForSelector('#pSubir');
    ok((await p.textContent('#pFin')).includes('Suma: 100 %'), 'la suma da 100 %');
    await captura(p, 'pegar');
    await p.setViewportSize({ width: 390, height: 900 });
    ok(await sinScrollLateral(p), 'Pegar captura sin scroll lateral a 390 px');
    await captura(p, 'pegar-celular');
    await p.setViewportSize({ width: 1280, height: 900 });
    // Corregir un % a mano rompe la suma; volver a ponerlo la arregla.
    await p.fill('li.fcap >> nth=0 >> [data-c=p]', '2,82');
    ok((await p.textContent('#pError')).includes('Faltan 10 %'), 'un % mal escrito avisa cuánto falta');
    await p.fill('li.fcap >> nth=0 >> [data-c=p]', '12,82');
    await p.click('#pSubir');
    await p.waitForSelector('#hecho');
    const subida = (await p.evaluate(() => window.__llamadas)).find((l) => l[0] === 'aportar');
    const m = subida?.[1].mezclas[0];
    ok(m && m.a === 'Dragón orco' && m.b === 'Yeti negro' && m.res.length === 8 && m.res.filter((r) => r.o).length === 1
       && m.res[0].p === 12.82 && subida[1].tropas.length === 0, 'sube la mezcla con 8 resultados, uno con "o": ' + JSON.stringify(m));
    ok((await p.textContent('#hecho')).includes('pendiente de revisión'), 'al terminar dice que quedó pendiente');
    // Pegar con Ctrl+V (evento paste con la imagen).
    const b64 = fs.readFileSync(path.join(fotos, archivo2)).toString('base64');
    await p.evaluate((b) => {
      const bytes = Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
      const dt = new DataTransfer();
      dt.items.add(new File([bytes], 'captura.webp', { type: 'image/webp' }));
      document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true }));
    }, b64);
    await p.waitForSelector('li.fcap', { timeout: 20000 });
    filas = await leidas();
    ok(comparar(filas, etiquetas[archivo2]), 'pegar con Ctrl+V reconoce las 9 cartas: ' + JSON.stringify(filas));
    ok((await p.inputValue('#pA')) === '' && (await p.inputValue('#pB')) === '', 'después de subir, las tropas quedan vacías para la próxima mezcla');
    await p.fill('#pA', 'Dragón furioso');
    await p.fill('#pB', 'Draggy épico nebulosa');
    ok((await p.textContent('#pFin')).includes('Suma: 99,97 %'), 'el juego redondea: 99,97 % también vale');
    await p.click('li.fcap >> nth=0 >> [data-quitar]');
    ok((await p.textContent('#pError')).includes('Faltan 14,14 %'), 'quitar una carta descuenta su %');
  }
  await p.close();

  console.log('Resultado con dos tropas posibles');
  p = await abrir('#/mezcla/r1aaaaaaaaaa+r2aaaaaaaaaa', { prueba: [falso, { sesion: false, conO: true }] });
  ok((await p.textContent('#vista .grid')).includes('o Lancero'), 'la mezcla muestra "Espadachín o Lancero"');
  await p.goto(base + '#/tropa/r2aaaaaaaaaa');
  await p.waitForSelector('#sale');
  ok((await p.textContent('#sale')).includes('Puede ser esta o Espadachín'), 'Lancero dice que sale de esa mezcla: "Puede ser esta o Espadachín"');
  await captura(p, 'tropa-con-o');
  await p.close();

  console.log('Admin');
  p = await abrir('#/admin', { prueba: [falso, { sesion: true, admin: false }] });
  ok(await p.isVisible('text=Esta página es solo para el admin.'), 'quien no es admin ve el aviso');
  ok((await p.textContent('#vista')).includes('u-ana'), 'muestra su id para poder darse de alta');
  await p.close();
  p = await abrir('#/admin', { prueba: [falso, { sesion: true, admin: true }] });
  ok((await p.textContent('#navAdmin')).trim() === 'Admin (1)', 'el menú dice cuántos aportes esperan: Admin (1)');
  const vis = (await p.textContent('#visitas')).replace(/\s+/g, ' ');
  ok(/Hoy\s*14/.test(vis) && /7 días\s*63/.test(vis) && /30 días\s*180/.test(vis) && /Total\s*1\.412/.test(vis), 'el admin ve cuánta gente entró: ' + vis);
  ok((await p.locator('#visitas tr').count()) === 8 && /25/.test(await p.textContent('#visitas tr >> nth=1')), 'la tabla tiene 7 días y empieza por hoy');
  ok((await p.evaluate(() => window.__llamadas.filter((l) => l[0] === 'contarVisita').length)) === 1, 'abrir la página suma una sola entrada');
  await p.evaluate(() => { location.hash = '#/unidades'; }); await p.waitForSelector('#vista[data-listo] .grupo');
  ok((await p.evaluate(() => window.__llamadas.filter((l) => l[0] === 'contarVisita').length)) === 1, 'cambiar de pantalla no suma otra');
  await p.evaluate(() => { location.hash = '#/admin'; }); await p.waitForSelector('#vista[data-listo] #revisar');
  const rev = await p.textContent('#revisar');
  ok(rev.includes('Beto') && rev.includes('cambia los %') && rev.includes('mezcla nueva') && rev.includes('tropa nueva')
     && rev.includes('poder nuevo') && rev.includes('1 mezcla ya estaba igual'), 'el paquete de Beto muestra todo: ' + rev.replace(/\s+/g, ' '));
  ok((await p.locator('#revisar input[type=checkbox]').count()) === 4, '2 mezclas y 2 tropas para marcar (la igual no se muestra)');
  ok((await p.locator('#revisar input:checked').count()) === 4, 'todo arranca marcado');
  ok(await p.isVisible('#revisar .compara >> text=Ahora'), 'la mezcla que cambia muestra lo de ahora al lado de lo propuesto');
  ok(!(await p.isVisible('#aportes tr:has-text("esperando revisión") button:has-text("Deshacer")')), 'un aporte pendiente no se puede deshacer');
  await captura(p, 'admin-revisar');
  await p.setViewportSize({ width: 390, height: 900 });
  ok(await sinScrollLateral(p), 'Admin sin scroll lateral a 390 px');
  await captura(p, 'admin-revisar-celular');
  await p.setViewportSize({ width: 1280, height: 900 });
  await p.uncheck('#revisar input[data-m="0"]');
  await p.click('#revisar button:has-text("Aprobar lo marcado")');
  await p.waitForFunction(() => window.__llamadas.some((l) => l[0] === 'aprobarAporte'));
  ok(JSON.stringify((await p.evaluate(() => window.__llamadas)).find((l) => l[0] === 'aprobarAporte')) === '["aprobarAporte",11,[1],[0,1]]',
    'Aprobar lo marcado manda solo lo marcado');
  await p.waitForSelector('#vista[data-listo] #revisar');
  await p.click('#revisar button:has-text("Rechazar todo")');
  ok(!(await p.evaluate(() => window.__llamadas.some((l) => l[0] === 'rechazarAporte'))), 'rechazar pide confirmación antes');
  await p.click('#revisar button:has-text("Sí, rechazar")');
  await p.waitForFunction(() => window.__llamadas.some((l) => l[0] === 'rechazarAporte'));
  ok(JSON.stringify((await p.evaluate(() => window.__llamadas)).find((l) => l[0] === 'rechazarAporte')) === '["rechazarAporte",11]', 'Rechazar todo llama a rechazarAporte(11)');
  await p.waitForSelector('#vista[data-listo] #revisar');
  ok(await p.isVisible('#pendientes >> text=Beto'), 'el admin ve el pendiente viejo de Beto');
  ok(await p.isVisible('#aportes >> text=Beto'), 'el admin ve el aporte de Beto');
  await captura(p, 'admin');
  await p.click('#pendientes button:has-text("Aprobar")');
  await p.waitForFunction(() => window.__llamadas.some((l) => l[0] === 'aprobar'));
  await p.click('#aportes button:has-text("Deshacer")');
  ok(!(await p.evaluate(() => window.__llamadas.some((l) => l[0] === 'deshacer'))), 'deshacer pide confirmación antes');
  await p.click('#aportes button:has-text("Sí, deshacer")');
  await p.waitForFunction(() => window.__llamadas.some((l) => l[0] === 'deshacer'));
  await p.click('#aportes button:has-text("Bloquear") >> nth=0');
  await p.waitForFunction(() => window.__llamadas.some((l) => l[0] === 'bloquear'));
  const ll = await p.evaluate(() => window.__llamadas);
  ok(JSON.stringify(ll.find((l) => l[0] === 'aprobar')) === '["aprobar",7]', 'Aprobar llama a aprobar(7)');
  ok(JSON.stringify(ll.find((l) => l[0] === 'deshacer')) === '["deshacer",3]', 'Deshacer llama a deshacer(3)');
  ok(JSON.stringify(ll.find((l) => l[0] === 'bloquear')) === '["bloquear","u-beto",true]', 'Bloquear llama a bloquear(u-beto, true)');
  await p.close();

  p = await abrir('#/admin', { prueba: [falso, { sesion: true, admin: true, sinContador: true }] });
  ok(await p.isVisible('text=No se pudieron cargar las visitas.') && await p.isVisible('#revisar'), 'si el contador falla, Admin anda igual');
  await p.close();
  p = await abrir('#/admin', { prueba: [falso, { sesion: true, admin: false }] });
  ok(!(await p.isVisible('#visitas')), 'quien no es admin no ve las visitas');
  await p.close();

  console.log('Predictor');
  p = await abrir('#/predictor', { prueba: [falso, { sesion: false }] });
  ok(!(await p.isVisible('#navPredictor')) && !(await p.$('#predA')) && await p.isVisible('#fElegir'), 'sin entrar con Discord no aparece, y su dirección lleva al inicio');
  ok(!(await p.evaluate(() => window.__llamadas.some((l) => l[0] === 'predictor'))), 'y no se piden las reglas');
  await p.goto(base + '#/mezcla/r1aaaaaaaaaa+r1aaaaaaaaaa'); await p.waitForSelector('text=Todavía nadie cargó esta mezcla');
  ok(!(await p.isVisible('text=Ver qué predice')), 'tampoco se ofrece en una mezcla sin cargar');
  await p.close();
  p = await abrir('#/predictor', { prueba: [falso, { sesion: true }] });
  ok(await p.isVisible('#navPredictor'), 'con sesión aparece en el menú');
  await p.fill('#predA', 'espadachin'); await p.fill('#predB', 'Lancero'); await p.click('#fPredecir button[type=submit]');
  await p.waitForSelector('#salida .grid .card');
  ok((await p.textContent('#salida .grid')).includes('Lancero') && await p.isVisible('.nota.probada'), 'predice y avisa que la mezcla está probada');
  await captura(p, 'predictor');
  await p.click('[data-ir="#/predictor/buscar"]'); await p.waitForSelector('#fBuscar');
  await p.fill('#objetivo', 'Lancero'); await p.click('#fBuscar button[type=submit]');
  await p.waitForSelector('.resultados li');
  ok((await p.$$('.resultados li')).length === 2, 'busca qué mezclar para sacar una tropa');
  await p.check('#soloProbadas');
  ok((await p.$$('.resultados li')).length === 1, 'puede mostrar solo las probadas');
  await p.uncheck('#soloProbadas');
  await p.fill('#noUsar', 'Espadachín'); await p.click('#agregarFuera');
  await p.waitForFunction(() => document.querySelectorAll('.resultados li').length === 1);
  ok(true, 'no usa las tropas excluidas');
  await p.check('#soloProbadas');
  ok((await p.textContent('#salida')).includes('ninguna está probada todavía'), 'si el filtro deja la lista vacía, explica por qué');
  await p.uncheck('#soloProbadas');
  await p.evaluate(() => { window.MEZCLADOR.datos.tropas.r3aaaaaaaaaa = { nombre: 'Cañón', img: '' }; });
  await p.fill('#objetivo', 'Cañón'); await p.click('#fBuscar button[type=submit]');
  await p.waitForSelector('text=El predictor no la incluye');
  ok(true, 'explica cuando la tropa no está en el predictor');
  await captura(p, 'predictor-buscar');
  await p.close();
  p = await abrir('#/predictor/usar', { prueba: [falso, { sesion: true }] });
  await p.fill('#usarT', 'espadachin'); await p.click('#fUsar button[type=submit]');
  await p.waitForSelector('.resultados li');
  ok((await p.$$('.resultados li')).length === 2 && (await p.textContent('.resultados')).includes('Probada en el juego'), 'Usar una tropa muestra todas sus combinaciones');
  await p.check('#soloProbadas');
  ok((await p.$$('.resultados li')).length === 1, 'y se pueden dejar solo las probadas');
  await captura(p, 'predictor-usar');
  await p.click('.resultados a'); await p.waitForSelector('#fPredecir'); await p.goBack(); await p.waitForSelector('.resultados li');
  ok(await p.inputValue('#usarT') === 'Espadachín', 'al volver sigue la misma tropa');
  await p.close();
  p = await abrir('#/predictor', { prueba: [falso, { sesion: true, sinPredictor: true }] });
  ok(await p.isVisible('text=El predictor no está disponible por ahora.'), 'si la base no lo entrega, lo dice');
  await p.close();
  for (const h of ['#/predictor', '#/predictor/buscar', '#/predictor/usar/r1aaaaaaaaaa']) { p = await abrir(h, { ancho: 375, prueba: [falso, { sesion: true }] }); ok(await sinScrollLateral(p), h + ' entra en el celular'); await p.close(); }

  ok(errores.length === 0, 'sin errores en la consola' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''));
  await browser.close();
  srv.close();
  console.log(fallas ? `${fallas} revisiones fallaron` : 'ok revisar');
  process.exit(fallas ? 1 : 0);
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
