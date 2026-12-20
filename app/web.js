// Baja el catálogo de la web pública (Supabase REST) y sus imágenes. Node puro: lo usa main.js.
const S = require('./store.js');

const TIPOS = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
const MAX_IMG = 2 * 1024 * 1024;
const ARCHIVO = /^(img|subidas)\/([a-z0-9-]+\.(png|jpe?g|webp|gif))$/;
const https = (u) => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };

const configurada = (cfg) => !!(cfg && cfg.anonKey && https(cfg.url) && https(cfg.sitio));

function urlImagen(cfg, img) {
  const m = ARCHIVO.exec(img || '');
  if (!m) return '';
  if (m[1] === 'img') return new URL(img, cfg.sitio.replace(/\/?$/, '/')).href;
  return cfg.url.replace(/\/+$/, '') + '/storage/v1/object/public/imagenes/' + m[2];
}

async function pedir(fetchFn, url, opt) {
  let r;
  try { r = await fetchFn(url, opt); } catch { throw new Error('No se pudo conectar con la web. Revisa tu conexión a internet.'); }
  if (!r.ok) throw new Error(`La web respondió con un error (${r.status}). Prueba de nuevo en un rato.`);
  return r;
}

async function todo(cfg, fetchFn, tabla, cols, orden) {
  const out = [], base = cfg.url.replace(/\/+$/, '') + '/rest/v1/' + tabla;
  const headers = { apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey };
  for (let off = 0; ; off += 1000) {
    const filas = await (await pedir(fetchFn, `${base}?select=${cols}&order=${orden}&limit=1000&offset=${off}`, { headers })).json();
    if (!Array.isArray(filas)) throw new Error('La web respondió algo inesperado.');
    out.push(...filas);
    if (filas.length < 1000) return out;
  }
}

async function traer(cfg, fetchFn = fetch) {
  const [ts, ms] = await Promise.all([todo(cfg, fetchFn, 'tropas', 'id,nombre,img,poder', 'id'), todo(cfg, fetchFn, 'mezclas', 'clave,a,b,res', 'clave')]);
  return {
    v: 1,
    tropas: Object.fromEntries(ts.map((t) => [t.id, { nombre: String(t.nombre), img: urlImagen(cfg, t.img),
      ...(Number.isInteger(t.poder) && { poder: t.poder }) }])),
    mezclas: Object.fromEntries(ms.filter((m) => Array.isArray(m.res)).map((m) => [m.clave, { a: m.a, b: m.b, res: m.res.map((r) => ({ t: r.t, p: Number(r.p) })) }])),
  };
}

// Devuelve { id: archivoLocal } solo para las que se pudieron bajar; las demás se saltean.
async function bajarImagenes(dir, lista, cfg, fetchFn = fetch) {
  const hosts = new Set([new URL(cfg.url).host, new URL(cfg.sitio).host]);
  const out = {};
  for (const { id, url } of lista) {
    try {
      const u = new URL(url);
      if (u.protocol !== 'https:' || !hosts.has(u.host)) continue;
      const r = await fetchFn(u.href);
      const ext = TIPOS[String(r.headers.get('content-type') || '').split(';')[0].trim()];
      if (!r.ok || !ext || Number(r.headers.get('content-length') || 0) > MAX_IMG) continue;
      const bytes = new Uint8Array(await r.arrayBuffer());
      if (!bytes.length || bytes.length > MAX_IMG) continue;
      out[id] = S.saveImage(dir, bytes, ext);
    } catch { /* una imagen que falla no frena las demás */ }
  }
  return out;
}

module.exports = { configurada, urlImagen, traer, bajarImagenes };
