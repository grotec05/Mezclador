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
    cargar: async () => ({
      tropas: { r1aaaaaaaaaa: { nombre: 'Espadachín', img: '' }, r2aaaaaaaaaa: { nombre: 'Lancero', img: '' } },
      mezclas: {
        'r1aaaaaaaaaa+r2aaaaaaaaaa': { a: 'r1aaaaaaaaaa', b: 'r2aaaaaaaaaa', res: [{ t: 'r1aaaaaaaaaa', p: 60 }, { t: 'r2aaaaaaaaaa', p: 40 }] },
        'r2aaaaaaaaaa+r2aaaaaaaaaa': { a: 'r2aaaaaaaaaa', b: 'r2aaaaaaaaaa', res: [{ t: 'r1aaaaaaaaaa', p: 100 }] },
      },
    }),
    sesion: async () => (o.sesion ? { uid: 'u-ana', nombre: 'Ana' } : null),
    esAdmin: async () => !!o.admin,
    entrar: () => anota('entrar'), salir: () => anota('salir'),
    aportar: async (aporte, imagenes) => { llamadas.push(['aportar', aporte, imagenes]); return { aporte: 9, tropas_nuevas: 1, nuevas: 2, iguales: 0, pendientes: 1 }; },
    pendientes: async () => [{ id: 7, clave: 'r1aaaaaaaaaa+r2aaaaaaaaaa', a: 'r1aaaaaaaaaa', b: 'r2aaaaaaaaaa',
      res: [{ t: 'r2aaaaaaaaaa', p: 100 }], actual: [{ t: 'r1aaaaaaaaaa', p: 60 }, { t: 'r2aaaaaaaaaa', p: 40 }],
      autor: 'u-beto', autor_nombre: 'Beto', creado: '2026-12-18T10:00:00Z' }],
    aportes: async () => [{ id: 3, autor: 'u-beto', autor_nombre: 'Beto', creado: '2026-12-18T10:00:00Z',
      resumen: { tropas_nuevas: 0, nuevas: 1, iguales: 0, pendientes: 1 }, deshecho: false, bloqueado: false }],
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
  ok((await p.locator('#vista .card').count()) === 560, 'muestra las 560 tropas');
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
  ok((await p.locator('.grupo .card').count()) === 560, 'Unidades muestra las 560');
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
  await captura(p, 'subir');
  await p.click('#confirmar');
  await p.waitForSelector('#hecho');
  const llamadas = await p.evaluate(() => window.__llamadas);
  ok(llamadas.filter((l) => l[0] === 'aportar').length === 1, 'confirmar llama a aportar una vez');
  ok(llamadas.find((l) => l[0] === 'aportar')?.[1].mezclas.length === 3, 'manda las 3 mezclas');
  ok(llamadas.find((l) => l[0] === 'aportar')?.[2]?.['n.png'] === 'iVBORw0KGgo=', 'manda las imágenes del archivo');
  ok((await p.textContent('#hecho')).includes('2 mezclas nuevas publicadas'), 'muestra el resultado real del servidor');
  await p.close();

  console.log('Admin');
  p = await abrir('#/admin', { prueba: [falso, { sesion: true, admin: false }] });
  ok(await p.isVisible('text=Esta página es solo para el admin.'), 'quien no es admin ve el aviso');
  ok((await p.textContent('#vista')).includes('u-ana'), 'muestra su id para poder darse de alta');
  await p.close();
  p = await abrir('#/admin', { prueba: [falso, { sesion: true, admin: true }] });
  ok(await p.isVisible('#pendientes >> text=Beto'), 'el admin ve el pendiente de Beto');
  ok(await p.isVisible('#aportes >> text=Beto'), 'el admin ve el aporte de Beto');
  await captura(p, 'admin');
  await p.click('#pendientes button:has-text("Aprobar")');
  await p.waitForFunction(() => window.__llamadas.some((l) => l[0] === 'aprobar'));
  await p.click('#aportes button:has-text("Deshacer")');
  ok(!(await p.evaluate(() => window.__llamadas.some((l) => l[0] === 'deshacer'))), 'deshacer pide confirmación antes');
  await p.click('#aportes button:has-text("Sí, deshacer")');
  await p.waitForFunction(() => window.__llamadas.some((l) => l[0] === 'deshacer'));
  await p.click('#aportes button:has-text("Bloquear")');
  await p.waitForFunction(() => window.__llamadas.some((l) => l[0] === 'bloquear'));
  const ll = await p.evaluate(() => window.__llamadas);
  ok(JSON.stringify(ll.find((l) => l[0] === 'aprobar')) === '["aprobar",7]', 'Aprobar llama a aprobar(7)');
  ok(JSON.stringify(ll.find((l) => l[0] === 'deshacer')) === '["deshacer",3]', 'Deshacer llama a deshacer(3)');
  ok(JSON.stringify(ll.find((l) => l[0] === 'bloquear')) === '["bloquear","u-beto",true]', 'Bloquear llama a bloquear(u-beto, true)');
  await p.close();

  ok(errores.length === 0, 'sin errores en la consola' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''));
  await browser.close();
  srv.close();
  console.log(fallas ? `${fallas} revisiones fallaron` : 'ok revisar');
  process.exit(fallas ? 1 : 0);
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
