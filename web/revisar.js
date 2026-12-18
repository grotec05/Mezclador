// Revisa las páginas en un Chromium real. Uso: node web/revisar.js [carpeta-de-capturas]
// Sirve web/ en local; sin configuración la página usa el modo demo (datos/base.json).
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
    const f = path.join(RAIZ, p.endsWith('/') ? p + 'index.html' : p);
    if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv)));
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
    if (prueba) await page.addInitScript(prueba);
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
  ok((await p.locator('#vista .card').count()) === 194, 'muestra las 194 tropas');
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

  ok(errores.length === 0, 'sin errores en la consola' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''));
  await browser.close();
  srv.close();
  console.log(fallas ? `${fallas} revisiones fallaron` : 'ok revisar');
  process.exit(fallas ? 1 : 0);
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
