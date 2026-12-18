// Lógica pura de la web (global W en la página, módulo en las pruebas de Node).
(function (root) {
  const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  const pairKey = (a, b) => [a, b].sort().join('+');
  const fmtPct = (n) => n.toLocaleString('es', { maximumFractionDigits: 2 }) + ' %';
  const r2 = (p) => Math.round(p * 100) / 100;
  const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

  const ruta = (hash) => {
    let partes;
    try { partes = String(hash || '').replace(/^#\/?/, '').split('/').map(decodeURIComponent); }
    catch { return { pag: 'inicio' }; }
    const [pag, arg] = partes;
    if (pag === 'tropa' && arg && partes.length === 2) return { pag, id: arg };
    if (pag === 'mezcla' && partes.length === 2) {
      const [a, b] = (arg || '').split('+');
      if (a && b) return { pag, a, b };
    }
    if ((pag === 'subir' || pag === 'admin') && partes.length === 1) return { pag };
    return { pag: 'inicio' };
  };

  const porNombre = (tropas, ids) => ids.sort((x, y) => tropas[x].nombre.localeCompare(tropas[y].nombre, 'es'));

  const indice = (datos) => {
    const sale = {}, mezclaCon = {};
    for (const [clave, m] of Object.entries(datos.mezclas)) {
      for (const r of m.res) (sale[r.t] ||= []).push({ a: m.a, b: m.b, p: r.p });
      (mezclaCon[m.a] ||= []).push({ con: m.b, clave });
      if (m.a !== m.b) (mezclaCon[m.b] ||= []).push({ con: m.a, clave });
    }
    const nombre = (id) => datos.tropas[id]?.nombre || '';
    for (const l of Object.values(sale)) l.sort((x, y) => y.p - x.p);
    for (const l of Object.values(mezclaCon)) l.sort((x, y) => nombre(x.con).localeCompare(nombre(y.con), 'es'));
    return { porNombre: porNombre(datos.tropas, Object.keys(datos.tropas)), sale, mezclaCon };
  };

  const buscar = (datos, q) => {
    const n = norm(q);
    return porNombre(datos.tropas, Object.keys(datos.tropas).filter((id) => norm(datos.tropas[id].nombre).includes(n)));
  };

  const NO_ES = 'El archivo no es un catálogo del Mezclador.';
  const leerBundle = (texto) => {
    let b;
    try { b = JSON.parse(texto); } catch { throw new Error(NO_ES); }
    if (!isObj(b) || b.v !== 1 || !isObj(b.tropas) || !isObj(b.mezclas) || !isObj(b.imagenes ?? {})) throw new Error(NO_ES);
    for (const t of Object.values(b.tropas)) if (!isObj(t) || typeof t.nombre !== 'string') throw new Error(NO_ES);
    for (const m of Object.values(b.mezclas)) {
      if (!isObj(m) || !Array.isArray(m.res)) throw new Error(NO_ES);
      for (const r of m.res) if (!isObj(r) || typeof r.p !== 'number' || !(r.p >= 0 && r.p <= 100)) throw new Error('Hay un porcentaje que no está entre 0 y 100.');
    }
    return b;
  };

  const aAporte = (b) => {
    const nom = (id) => b.tropas[id]?.nombre;
    const tropas = Object.values(b.tropas).map((t) =>
      t.img && b.imagenes?.[t.img] ? { nombre: t.nombre, archivo: t.img } : { nombre: t.nombre });
    const mezclas = [];
    for (const m of Object.values(b.mezclas)) {
      if (!nom(m.a) || !nom(m.b)) continue;
      const res = m.res.filter((r) => nom(r.t)).map((r) => ({ t: nom(r.t), p: r.p }));
      if (res.length) mezclas.push({ a: nom(m.a), b: nom(m.b), res });
    }
    return { tropas, mezclas };
  };

  // Misma regla que aportar() en el servidor, para mostrar el resumen antes de confirmar.
  const resumen = (web, aporte) => {
    const ids = new Map(Object.entries(web.tropas).map(([id, t]) => [norm(t.nombre), id]));
    const nuevas = new Set();
    const id = (nombre) => {
      const n = norm(nombre);
      if (ids.has(n)) return ids.get(n);
      nuevas.add(n);
      return 'nuevo:' + n;
    };
    aporte.tropas.forEach((t) => id(t.nombre));
    const vistas = new Map();
    for (const m of aporte.mezclas) {
      const res = new Map();
      for (const r of m.res) res.set(id(r.t), r2(r.p));
      vistas.set(pairKey(id(m.a), id(m.b)), res);
    }
    const out = { tropasNuevas: nuevas.size, nuevas: 0, iguales: 0, distintas: 0 };
    for (const [clave, res] of vistas) {
      const actual = clave.includes('nuevo:') ? null : web.mezclas[clave];
      if (!actual) { out.nuevas++; continue; }
      const a = new Map(actual.res.map((r) => [r.t, r2(r.p)]));
      const igual = a.size === res.size && [...res].every(([t, p]) => a.get(t) === p);
      out[igual ? 'iguales' : 'distintas']++;
    }
    return out;
  };

  const ARCHIVO = /^(img|subidas)\/([a-z0-9-]+\.(png|jpe?g|webp|gif))$/;
  const imgSrc = (img, storageBase) => {
    const m = ARCHIVO.exec(img || '');
    if (!m) return null;
    if (m[1] === 'img') return img;
    return storageBase ? storageBase + m[2] : null;
  };

  const W = { norm, pairKey, fmtPct, ruta, indice, buscar, leerBundle, aAporte, resumen, imgSrc };
  if (typeof module !== 'undefined') module.exports = W;
  else root.W = W;
})(this);
