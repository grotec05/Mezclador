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
    if (pag === 'predictor') {
      if (partes.length === 1) return { pag };
      if (partes.length === 2 && arg === 'buscar') return { pag, buscar: true };
      if (arg === 'usar' && partes.length <= 3) return { pag, usar: true, ...(partes[2] && { id: partes[2] }) };
      const [a, b] = (arg || '').split('+');
      if (partes.length === 2 && a && b) return { pag, a, b };
    }
    if ((pag === 'subir' || pag === 'admin' || pag === 'unidades') && partes.length === 1) return { pag };
    return { pag: 'inicio' };
  };

  const porNombre = (tropas, ids) => ids.sort((x, y) => tropas[x].nombre.localeCompare(tropas[y].nombre, 'es'));

  const indice = (datos) => {
    const sale = {}, mezclaCon = {};
    for (const [clave, m] of Object.entries(datos.mezclas)) {
      for (const r of m.res) {
        (sale[r.t] ||= []).push({ a: m.a, b: m.b, p: r.p, ...(r.o && { o: r.o }) });
        if (r.o) (sale[r.o] ||= []).push({ a: m.a, b: m.b, p: r.p, o: r.t });
      }
      (mezclaCon[m.a] ||= []).push({ con: m.b, clave });
      if (m.a !== m.b) (mezclaCon[m.b] ||= []).push({ con: m.a, clave });
    }
    const nombre = (id) => datos.tropas[id]?.nombre || '';
    for (const l of Object.values(sale)) l.sort((x, y) => y.p - x.p);
    for (const l of Object.values(mezclaCon)) l.sort((x, y) => nombre(x.con).localeCompare(nombre(y.con), 'es'));
    return { porNombre: porNombre(datos.tropas, Object.keys(datos.tropas)), sale, mezclaCon };
  };

  // Como la enciclopedia del juego: grupos en su orden, y al final las que no tienen grupo (ocultas o aportadas).
  const unidades = (datos) => {
    const grupos = new Map(), otras = [];
    const ids = Object.keys(datos.tropas).sort((x, y) => (datos.tropas[x].orden ?? Infinity) - (datos.tropas[y].orden ?? Infinity));
    for (const id of ids) {
      const g = datos.tropas[id].grupo;
      if (g && datos.tropas[id].orden != null) (grupos.get(g) || grupos.set(g, []).get(g)).push(id);
      else otras.push(id);
    }
    const out = [...grupos].map(([grupo, l]) => ({ grupo, ids: l }));
    if (otras.length) out.push({ grupo: 'Otras', ids: porNombre(datos.tropas, otras) });
    return out;
  };

  // De más a menos poder (o al revés); las que no tienen poder cargado van al final.
  const porPoder = (datos, mayorPrimero = true) => Object.keys(datos.tropas).sort((x, y) => {
    const px = datos.tropas[x].poder, py = datos.tropas[y].poder;
    if ((px == null) !== (py == null)) return px == null ? 1 : -1;
    return (mayorPrimero ? py - px : px - py) || datos.tropas[x].nombre.localeCompare(datos.tropas[y].nombre, 'es');
  });

  // Misma regla que generar_semilla.py: gris si como mucho el 5 % de los píxeles tiene color.
  const esGris = (rgba) => {
    let color = 0, n = 0;
    for (let i = 0; i < rgba.length; i += 4, n++) {
      const mx = Math.max(rgba[i], rgba[i + 1], rgba[i + 2]), mn = Math.min(rgba[i], rgba[i + 1], rgba[i + 2]);
      if (mx > 60 && (mx - mn) * 255 > 25 * mx) color++;
    }
    return !n || color / n <= 0.05;
  };

  const fmtPoder = (n) => (typeof n === 'number' && Number.isFinite(n) ? '⚔ ' + n.toLocaleString('es') : '');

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
      ({ nombre: t.nombre, ...(t.img && b.imagenes?.[t.img] && { archivo: t.img }),
        ...(Number.isInteger(t.poder) && t.poder >= 0 && { poder: t.poder }) }));
    const mezclas = [];
    for (const m of Object.values(b.mezclas)) {
      if (!nom(m.a) || !nom(m.b)) continue;
      const res = m.res.filter((r) => nom(r.t)).map((r) => ({ t: nom(r.t), p: r.p }));
      if (res.length) mezclas.push({ a: nom(m.a), b: nom(m.b), res });
    }
    return { tropas, mezclas };
  };

  // Misma regla que aportar() en el servidor, para mostrar el resumen antes de confirmar.
  const oPublicada = (web, clave, t) => web.mezclas[clave]?.res.find((r) => r.t === t)?.o || null;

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
    // Lo que se compara de cada resultado: el % y la otra tropa posible ("o"), si hay.
    // Sin "o" (la app no la conoce) se mantiene la que ya está publicada; "o": null la borra. Igual que _aplicar().
    const valor = (t, p, o) => r2(p) + (o && o !== t ? '|' + o : '');
    const vistas = new Map();
    for (const m of aporte.mezclas) {
      const res = new Map(), clave = pairKey(id(m.a), id(m.b));
      for (const r of m.res) {
        const t = id(r.t), o = 'o' in r ? (r.o ? id(r.o) : null) : oPublicada(web, clave, t);
        res.set(t, valor(t, r.p, o));
      }
      vistas.set(clave, res);
    }
    const out = { tropasNuevas: nuevas.size, nuevas: 0, iguales: 0, distintas: 0 };
    for (const [clave, res] of vistas) {
      const actual = clave.includes('nuevo:') ? null : web.mezclas[clave];
      if (!actual) { out.nuevas++; continue; }
      const a = new Map(actual.res.map((r) => [r.t, valor(r.t, r.p, r.o)]));
      const igual = a.size === res.size && [...res].every(([t, p]) => a.get(t) === p);
      out[igual ? 'iguales' : 'distintas']++;
    }
    return out;
  };

  // Lo que el admin ve de un aporte pendiente (datos con nombres, como lo guardó el servidor). Cada cosa lleva su índice
  // original (i), que es lo que se manda al aprobar. Misma regla que _aplicar(): gana la última mezcla repetida; una tropa
  // que ya está solo recibe imagen si no tiene o es gris, y poder si no tiene. Lo que no cambia nada no se muestra.
  const revisar = (web, datos) => {
    const ids = new Map(Object.entries(web.tropas).map(([id, t]) => [norm(t.nombre), id]));
    const quien = (nombre) => {
      const id = ids.get(norm(nombre));
      return id ? { nombre: web.tropas[id].nombre, id } : { nombre: String(nombre ?? '').trim() };
    };
    const clave = (x) => x.id || 'nuevo:' + norm(x.nombre);
    const vistas = new Map();
    (datos.mezclas || []).forEach((m, i) => {
      const a = quien(m.a), b = quien(m.b);
      const res = new Map();
      for (const r of m.res || []) {
        const t = quien(r.t);
        const ya = 'o' in r ? null : a.id && b.id && t.id && oPublicada(web, pairKey(a.id, b.id), t.id);
        const o = typeof r.o === 'string' ? quien(r.o) : ya ? { nombre: web.tropas[ya]?.nombre || ya, id: ya } : null;
        res.set(clave(t), { ...t, p: r2(Number(r.p)), ...(o && clave(o) !== clave(t) && { o }) });
      }
      const k = pairKey(clave(a), clave(b));
      vistas.delete(k);
      vistas.set(k, { i, a, b, res: [...res.values()] });
    });
    const out = { mezclas: [], tropas: [], iguales: 0 };
    for (const [k, v] of vistas) {
      const actual = v.a.id && v.b.id ? web.mezclas[k] : null;
      const res = v.res.sort((x, y) => y.p - x.p || x.nombre.localeCompare(y.nombre, 'es'));
      if (actual) {
        const ya = new Map(actual.res.map((r) => [r.t, r2(r.p) + '|' + (r.o || '')]));
        if (ya.size === res.length && res.every((r) => ya.get(r.id) === r.p + '|' + (r.o ? r.o.id || 'nuevo' : ''))) { out.iguales++; continue; }
      }
      out.mezclas.push({ i: v.i, estado: actual ? 'distinta' : 'nueva', a: v.a.nombre, b: v.b.nombre, res, actual: actual ? actual.res : null });
    }
    out.mezclas.sort((x, y) => x.i - y.i);
    const vistasT = new Set();
    (datos.tropas || []).forEach((t, i) => {
      const q = quien(t.nombre), n = norm(t.nombre);
      if (vistasT.has(n)) return;
      vistasT.add(n);
      const ya = q.id ? web.tropas[q.id] : null;
      const img = t.img && (!ya || !ya.img || ya.gris) ? t.img : null;
      const poder = Number.isInteger(t.poder) && (!ya || ya.poder == null) ? t.poder : null;
      if (ya && img == null && poder == null) return;
      out.tropas.push({ i, nombre: q.nombre, ...(q.id && { id: q.id }), nueva: !ya, ...(img && { img }), ...(poder != null && { poder }) });
    });
    return out;
  };

  // De las filas que el usuario revisó en "Pegar captura" ({t, o?, p, quitar?}) a un aporte. Los % pueden sumar 100 con
  // una diferencia chica, porque el juego los redondea. Devuelve {error} o {aporte, suma, nuevas}.
  const deCaptura = (web, { a, b, filas }) => {
    const ids = new Map(Object.entries(web.tropas).map(([id, t]) => [norm(t.nombre), id]));
    const deLaWeb = (x) => web.tropas[ids.get(norm(x))]?.nombre;
    const A = deLaWeb(a || ''), B = deLaWeb(b || '');
    if (!A || !B) return { error: 'Elige de la lista las dos tropas que mezclaste.' };
    const usar = filas.filter((f) => !f.quitar);
    if (!usar.length) return { error: 'No hay ninguna carta.' };
    const res = [], vistas = new Map(), nuevas = [];
    for (const [i, f] of usar.entries()) {
      const t = String(f.t ?? '').trim(), o = String(f.o ?? '').trim();
      if (!t) return { error: `Falta la tropa de la carta ${i + 1}.` };
      const nombre = deLaWeb(t) || t;
      if (typeof f.p !== 'number' || !(f.p > 0 && f.p <= 100)) return { error: `Falta el % de la carta ${i + 1} (${nombre}).` };
      if (vistas.has(norm(t))) return { error: `${nombre} está dos veces (cartas ${vistas.get(norm(t)) + 1} y ${i + 1}). Si pegaste dos páginas, fíjate que no se repita ninguna carta.` };
      vistas.set(norm(t), i);
      if (!deLaWeb(t) && !nuevas.includes(t)) nuevas.push(t);
      const otra = o && norm(o) !== norm(t) ? deLaWeb(o) || o : null;
      if (otra && !deLaWeb(o) && !nuevas.includes(o)) nuevas.push(o);
      res.push({ t: nombre, p: r2(f.p), o: otra });
    }
    const suma = r2(res.reduce((s, r) => s + r.p, 0));
    if (suma < 99.9) return { error: `Faltan ${fmtPct(r2(100 - suma))} para llegar a 100 %. Si hay otra página de resultados, pégala también, o revisa los números marcados.` };
    if (suma > 100.1) return { error: `Los % suman ${fmtPct(suma)}, más de 100 %. Revisa los números marcados.` };
    return { suma, nuevas, aporte: { tropas: [], mezclas: [{ a: A, b: B, res }] } };
  };

  const ARCHIVO = /^(img|subidas)\/([a-z0-9-]+\.(png|jpe?g|webp|gif))$/;
  const imgSrc = (img, storageBase) => {
    const m = ARCHIVO.exec(img || '');
    if (!m) return null;
    if (m[1] === 'img') return img;
    return storageBase ? storageBase + m[2] : null;
  };

  const W = { norm, pairKey, fmtPct, fmtPoder, ruta, indice, unidades, porPoder, buscar, esGris, leerBundle, aAporte, resumen, revisar, deCaptura, imgSrc };
  if (typeof module !== 'undefined') module.exports = W;
  else root.W = W;
})(this);
