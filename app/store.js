// File storage for one person's catalog: datos.json + imagenes/ + copias/. Plain Node, no Electron.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const EXT = ['png', 'jpg', 'jpeg', 'webp', 'gif'];
const IMG_NAME = /^[a-z0-9-]+\.(png|jpe?g|webp|gif)$/;
const empty = () => ({ v: 1, tropas: {}, mezclas: {} });
const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const valid = (d) => isObj(d) && d.v === 1 && isObj(d.tropas) && isObj(d.mezclas);
const stamp = () => {
  const d = new Date(), p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
};
const file = (dir) => path.join(dir, 'datos.json');
const imgDir = (dir) => path.join(dir, 'imagenes');

function load(dir) {
  fs.mkdirSync(imgDir(dir), { recursive: true });
  if (!fs.existsSync(file(dir))) return { data: empty(), warning: null };
  let data = null;
  try { data = JSON.parse(fs.readFileSync(file(dir), 'utf8')); } catch {}
  if (valid(data)) return { data, warning: null };
  // Never overwrite a file we can't read: move it aside so nothing is lost.
  const bad = `datos-danado-${stamp()}.json`;
  fs.renameSync(file(dir), path.join(dir, bad));
  return { data: empty(), warning: `No se pudo leer datos.json. Se guardó aparte como ${bad} y la app empezó vacía.` };
}

function save(dir, data) {
  if (!valid(data)) throw new Error('datos inválidos');
  const tmp = file(dir) + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, file(dir));
}

function saveImage(dir, bytes, ext) {
  ext = String(ext).toLowerCase();
  if (!EXT.includes(ext)) throw new Error('Formato de imagen no permitido: ' + ext);
  const name = crypto.randomUUID().replace(/-/g, '').slice(0, 16) + '.' + ext;
  fs.writeFileSync(path.join(imgDir(dir), name), Buffer.from(bytes));
  return name;
}

function gcImages(dir, data) {
  const used = new Set(Object.values(data.tropas).map((t) => t.img));
  let n = 0;
  for (const f of fs.readdirSync(imgDir(dir))) if (!used.has(f)) { fs.unlinkSync(path.join(imgDir(dir), f)); n++; }
  return n;
}

function backup(dir) {
  if (!fs.existsSync(file(dir))) return null;
  const to = path.join(dir, 'copias', `datos-${stamp()}.json`);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(file(dir), to);
  return to;
}

function exportBundle(dir, data) {
  const imagenes = {};
  for (const t of Object.values(data.tropas)) {
    const f = t.img && path.join(imgDir(dir), t.img);
    if (f && fs.existsSync(f)) imagenes[t.img] = fs.readFileSync(f).toString('base64');
  }
  return { ...data, imagenes };
}

function readBundle(dir, bundle) {
  if (!valid(bundle) || !isObj(bundle.imagenes ?? {})) throw new Error('El archivo no es un catálogo del Mezclador.');
  const imgs = Object.entries(bundle.imagenes || {});
  if (imgs.some(([name]) => !IMG_NAME.test(name))) throw new Error('El archivo tiene imágenes con nombres no válidos.');
  for (const [name, b64] of imgs) fs.writeFileSync(path.join(imgDir(dir), name), Buffer.from(String(b64), 'base64'));
  const { imagenes, ...data } = bundle;
  return data;
}

module.exports = { load, save, saveImage, gcImages, backup, exportBundle, readBundle };
