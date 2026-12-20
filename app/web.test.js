const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Web = require('./web.js');

const cfg = { url: 'https://abc.supabase.co', anonKey: 'clave-publica', sitio: 'https://usuario.github.io/mezclador/' };
const resp = (body, { status = 200, tipo = 'application/json', largo } = {}) => ({
  ok: status >= 200 && status < 300, status,
  headers: { get: (h) => (h.toLowerCase() === 'content-type' ? tipo : h.toLowerCase() === 'content-length' ? (largo ?? null) : null) },
  json: async () => body,
  arrayBuffer: async () => (body instanceof Uint8Array ? body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength) : new ArrayBuffer(0)),
});

test('configurada pide url, anonKey y sitio con https', () => {
  assert.equal(Web.configurada(cfg), true);
  assert.equal(Web.configurada({ url: '', anonKey: '', sitio: '' }), false);
  assert.equal(Web.configurada({ ...cfg, url: 'http://abc.supabase.co' }), false);
});

test('traer pide de a 1000 hasta traer todo y arma el catálogo con URLs de imagen', async () => {
  const pedidos = [];
  const tropas = Array.from({ length: 1003 }, (_, i) => ({ id: 'r' + String(i).padStart(10, '0'), nombre: 'T' + i, img: i === 0 ? 'img/a.png' : i === 1 ? 'subidas/b.png' : null }));
  const fetchFn = async (url, opt) => {
    pedidos.push({ url, opt });
    const u = new URL(url), off = Number(u.searchParams.get('offset')), lim = Number(u.searchParams.get('limit'));
    if (u.pathname.endsWith('/tropas')) return resp(tropas.slice(off, off + lim));
    return resp(off ? [] : [{ clave: 'r0000000000+r0000000001', a: 'r0000000000', b: 'r0000000001', res: [{ t: 'r0000000002', p: 100 }] }]);
  };
  const d = await Web.traer(cfg, fetchFn);
  assert.equal(Object.keys(d.tropas).length, 1003);
  assert.equal(d.tropas.r0000000000.img, 'https://usuario.github.io/mezclador/img/a.png');
  assert.equal(d.tropas.r0000000001.img, 'https://abc.supabase.co/storage/v1/object/public/imagenes/b.png');
  assert.equal(d.tropas.r0000000002.img, '');
  assert.deepEqual(d.mezclas['r0000000000+r0000000001'].res, [{ t: 'r0000000002', p: 100 }]);
  assert.equal(pedidos.filter((p) => p.url.includes('/tropas')).length, 2);
  assert.ok(pedidos.every((p) => p.opt.headers.apikey === 'clave-publica'));
});

test('traer avisa con un mensaje claro si la web falla', async () => {
  await assert.rejects(Web.traer(cfg, async () => resp({}, { status: 503 })), { message: 'La web respondió con un error (503). Prueba de nuevo en un rato.' });
  await assert.rejects(Web.traer(cfg, async () => { throw new TypeError('fetch failed'); }), { message: 'No se pudo conectar con la web. Revisa tu conexión a internet.' });
});

test('bajarImagenes solo baja imágenes https de la web, de hasta 2 MB', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mezclador-web-'));
  fs.mkdirSync(path.join(dir, 'imagenes'));
  const png = new Uint8Array([137, 80, 78, 71]);
  const fetchFn = async (url) => {
    if (url.endsWith('grande.png')) return resp(new Uint8Array(3 * 1024 * 1024), { tipo: 'image/png' });
    if (url.endsWith('texto.png')) return resp(png, { tipo: 'text/html' });
    return resp(png, { tipo: 'image/png' });
  };
  const r = await Web.bajarImagenes(dir, [
    { id: 'ok1', url: cfg.sitio + 'img/a.png' },
    { id: 'ok2', url: cfg.url + '/storage/v1/object/public/imagenes/b.png' },
    { id: 'http', url: 'http://usuario.github.io/mezclador/img/a.png' },
    { id: 'ajeno', url: 'https://otro.com/a.png' },
    { id: 'grande', url: cfg.sitio + 'img/grande.png' },
    { id: 'texto', url: cfg.sitio + 'img/texto.png' },
  ], cfg, fetchFn);
  assert.deepEqual(Object.keys(r).sort(), ['ok1', 'ok2']);
  assert.match(r.ok1, /^[a-z0-9]+\.png$/);
  assert.deepEqual([...fs.readFileSync(path.join(dir, 'imagenes', r.ok1))], [...png]);
  assert.equal(fs.readdirSync(path.join(dir, 'imagenes')).length, 2);
});

test('traer trae el poder cuando la web lo tiene', async () => {
  const fetchFn = async (url) => (new URL(url).pathname.endsWith('/tropas')
    ? resp([{ id: 'r0000000001', nombre: 'Lancero', img: null, poder: 32 }, { id: 'r0000000002', nombre: 'Mishy', img: null, poder: null }])
    : resp([]));
  const d = await Web.traer(cfg, fetchFn);
  assert.equal(d.tropas.r0000000001.poder, 32);
  assert.ok(!('poder' in d.tropas.r0000000002));
});
