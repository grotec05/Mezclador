// Pure helpers shared by the page (global L) and the Node tests.
(function (root) {
  const pairKey = (a, b) => [a, b].sort().join('+');

  const parsePct = (s) => {
    const t = String(s ?? '').trim().replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(t)) return null;
    const n = Number(t);
    return n <= 100 ? n : null;
  };

  // '' → null (sin poder); '1500' o '1.500' → 1500; cualquier otra cosa → undefined (error).
  const parsePoder = (s) => {
    const t = String(s ?? '').trim();
    if (!t) return null;
    if (!/^\d{1,3}(\.\d{3})*$|^\d+$/.test(t)) return undefined;
    const n = Number(t.replace(/\./g, ''));
    return n <= 10000000 ? n : undefined;
  };

  const fmtPoder = (n) => (Number.isInteger(n) ? '⚔ ' + n.toLocaleString('es') : '');

  const fmtPct = (n) => n.toLocaleString('es', { maximumFractionDigits: 2 }) + ' %';

  // Rounded so 15.03 + 14.81 + ... doesn't show float noise.
  const sumPct = (res) => Math.round(res.reduce((s, r) => s + r.p, 0) * 100) / 100;

  const upsertResult = (res, t, p) =>
    [...res.filter((r) => r.t !== t), { t, p }].sort((x, y) => y.p - x.p);

  const stripTropa = (mezclas, t) => {
    const del = [], upd = [];
    for (const m of mezclas) {
      if (m.a === t || m.b === t) del.push(m.id);
      else if (m.res.some((r) => r.t === t)) upd.push({ id: m.id, res: m.res.filter((r) => r.t !== t) });
    }
    return { del, upd };
  };

  const whereFrom = (mezclas, t) => Object.values(mezclas)
    .flatMap((m) => m.res.filter((r) => r.t === t).map((r) => ({ a: m.a, b: m.b, p: r.p })))
    .sort((x, y) => y.p - x.p);

  const deleteTropa = (data, id) => {
    const { del, upd } = stripTropa(Object.entries(data.mezclas).map(([k, m]) => ({ id: k, ...m })), id);
    const mezclas = { ...data.mezclas };
    del.forEach((k) => delete mezclas[k]);
    upd.forEach((u) => (mezclas[u.id] = { ...mezclas[u.id], res: u.res }));
    const { [id]: _gone, ...tropas } = data.tropas;
    return { ...data, tropas, mezclas };
  };

  const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

  // Another person's catalog into mine: same-name troops become one, their mixes point at mine.
  const mergeImport = (cur, inc) => {
    const out = { v: 1, tropas: { ...cur.tropas }, mezclas: { ...cur.mezclas } };
    const byName = new Map(Object.entries(cur.tropas).map(([id, t]) => [norm(t.nombre), id]));
    const map = {};
    for (const [id, t] of Object.entries(inc.tropas)) {
      const hit = byName.get(norm(t.nombre));
      if (hit) {
        map[id] = hit;
        if (!out.tropas[hit].img && t.img) out.tropas[hit] = { ...out.tropas[hit], img: t.img };
        if (out.tropas[hit].poder == null && Number.isInteger(t.poder)) out.tropas[hit] = { ...out.tropas[hit], poder: t.poder };
        continue;
      }
      let nid = id;
      while (out.tropas[nid]) nid = id + '-' + Math.random().toString(36).slice(2, 6);
      out.tropas[nid] = { ...t };
      map[id] = nid;
      byName.set(norm(t.nombre), nid);
    }
    for (const m of Object.values(inc.mezclas)) {
      const a = map[m.a], b = map[m.b];
      if (!a || !b) continue;
      const key = pairKey(a, b);
      let res = out.mezclas[key]?.res || [];
      for (const r of m.res) if (map[r.t]) res = upsertResult(res, map[r.t], r.p);
      const [x, y] = [a, b].sort();
      out.mezclas[key] = { a: x, b: y, res };
    }
    return out;
  };

  // Qué traería combinar el catálogo de la web: tropas y mezclas nuevas o con otros %, e imágenes que me faltan.
  const novedades = (cur, inc) => {
    const merged = mergeImport(cur, inc);
    const canon = (m) => JSON.stringify((m?.res || []).map((r) => [r.t, r.p]).sort());
    const mine = new Map(Object.values(cur.tropas).map((t) => [norm(t.nombre), t]));
    return {
      tropas: Object.keys(merged.tropas).length - Object.keys(cur.tropas).length,
      mezclas: Object.keys(merged.mezclas).filter((k) => canon(merged.mezclas[k]) !== canon(cur.mezclas[k])).length,
      faltanImagen: Object.entries(inc.tropas).filter(([, t]) => t.img && !mine.get(norm(t.nombre))?.img).map(([id]) => id),
      poder: Object.values(inc.tropas).filter((t) => Number.isInteger(t.poder) && mine.has(norm(t.nombre)) && mine.get(norm(t.nombre)).poder == null).length,
    };
  };

  const L = { pairKey, parsePct, parsePoder, fmtPoder, fmtPct, sumPct, upsertResult, stripTropa, whereFrom, deleteTropa, mergeImport, novedades };
  if (typeof module !== 'undefined') module.exports = L;
  else root.L = L;
})(this);
