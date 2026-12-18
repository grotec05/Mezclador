// Pure helpers shared by the page (global L) and the Node tests.
(function (root) {
  const pairKey = (a, b) => [a, b].sort().join('+');

  const parsePct = (s) => {
    const t = String(s ?? '').trim().replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(t)) return null;
    const n = Number(t);
    return n <= 100 ? n : null;
  };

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

  const L = { pairKey, parsePct, fmtPct, sumPct, upsertResult, stripTropa };
  if (typeof module !== 'undefined') module.exports = L;
  else root.L = L;
})(this);
