'use strict';
{
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const api = window.api;
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };

let data = { v: 1, tropas: {}, mezclas: {} }, imgBase = '', ready = false;
let selA = '', selB = '', pickCb = null, pickHad = new Set(), editId = null, pending = null, tropaAfter = null, incoming = null;
const hist = [];

try { [selA, selB] = JSON.parse(localStorage.getItem('sel') || '["",""]'); } catch {}
const saveSel = () => { try { localStorage.setItem('sel', JSON.stringify([selA, selB])); } catch {} };

const T = (id) => data.tropas[id];
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const imgUrl = (name) => imgBase + encodeURIComponent(name);
const thumb = (t, cls = 'th') => t?.img
  ? `<span class="${cls}"><img src="${esc(imgUrl(t.img))}" alt=""></span>`
  : `<span class="${cls}" aria-hidden="true">${esc((t?.nombre || '?').trim().slice(0, 1).toUpperCase())}</span>`;
const sorted = () => Object.entries(data.tropas).sort((a, b) => a[1].nombre.localeCompare(b[1].nombre, 'es'));
const match = (q) => { const n = q.trim().toLowerCase(); return sorted().filter(([, t]) => t.nombre.toLowerCase().includes(n)); };
const mix = () => (selA && selB ? data.mezclas[L.pairKey(selA, selB)] : null);
const errText = (e) => String(e?.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
const banner = (text) => { $('banner').textContent = text; };

let toastT;
function toast(text, { undo = false, err = false } = {}) {
  $('toast').className = 'show' + (err ? ' err' : '');
  $('toastText').textContent = text;
  $('toastUndo').hidden = !undo;
  clearTimeout(toastT);
  toastT = setTimeout(() => ($('toast').className = ''), undo ? 6000 : 3500);
}

// Every change goes through here: save the whole catalog first, then show it.
async function commit(next, msg) {
  if (!ready) { toast('Tus datos no se cargaron, así que no se guarda nada para no pisarlos.', { err: true }); return false; }
  try { await api.save(next); } catch (e) { toast('No se pudo guardar: ' + errText(e), { err: true }); return false; }
  hist.push(JSON.stringify(data));
  if (hist.length > 50) hist.shift();
  data = next;
  render();
  if (msg) toast(msg, { undo: true });
  return true;
}

async function undo() {
  if (!hist.length) return toast('No hay nada para deshacer.');
  const prev = JSON.parse(hist[hist.length - 1]);
  try { await api.save(prev); } catch (e) { return toast('No se pudo deshacer: ' + errText(e), { err: true }); }
  hist.pop();
  data = prev;
  render();
  toast('Cambio deshecho.');
}

function setRes(res, msg) {
  const key = L.pairKey(selA, selB), mezclas = { ...data.mezclas };
  if (res.length) { const [a, b] = [selA, selB].sort(); mezclas[key] = { a, b, res }; } else delete mezclas[key];
  return commit({ ...data, mezclas }, msg);
}

function render() {
  if (selA && !T(selA)) selA = '';
  if (selB && !T(selB)) selB = '';
  renderList();
  renderMix();
  $('undo').disabled = !hist.length;
  if ($('dlgPick').open) renderPick();
}

function renderList() {
  const all = Object.keys(data.tropas).length, list = match($('q').value);
  $('count').textContent = all ? `${all} ${all === 1 ? 'tropa' : 'tropas'} en tu catálogo` : '';
  $('list').innerHTML = list.length ? list.map(([id, t]) => `
    <div class="row${id === selA || id === selB ? ' on' : ''}">
      <button class="name" type="button" data-act="open" data-id="${esc(id)}" title="Ver o editar">${thumb(t)}<span>${esc(t.nombre)}${t.poder != null ? `<small class="pw">${L.fmtPoder(t.poder)}</small>` : ''}</span></button>
      <button class="ab${id === selA ? ' sel' : ''}" type="button" data-act="setA" data-id="${esc(id)}" aria-label="Usar ${esc(t.nombre)} como tropa A">A</button>
      <button class="ab${id === selB ? ' sel' : ''}" type="button" data-act="setB" data-id="${esc(id)}" aria-label="Usar ${esc(t.nombre)} como tropa B">B</button>
    </div>`).join('')
    : `<p class="hint" style="padding:12px 8px">${all ? 'Ninguna tropa coincide.' : 'Todavía no hay tropas.'}</p>`;
}

function slot(id, side) {
  const t = T(id);
  return t ? `${thumb(t, 'big')}<b>${esc(t.nombre)}</b><small>Tropa ${side} · cambiar</small>`
    : `<span class="big" aria-hidden="true">?</span><b>Tropa ${side}</b><small>Elegir del catálogo</small>`;
}

function renderMix() {
  const empty = !Object.keys(data.tropas).length;
  $('welcome').hidden = !empty;
  $('mix').hidden = empty;
  if (empty) return;
  $('slotA').innerHTML = slot(selA, 'A');
  $('slotB').innerHTML = slot(selB, 'B');
  const both = !!(selA && selB);
  $('addRes').hidden = !both;
  $('swap').disabled = !(selA || selB);
  $('clear').disabled = !(selA || selB);
  if (!both) {
    $('summary').innerHTML = '<p class="hint">Elige la tropa A y la tropa B: toca las ranuras o usa los botones A y B del catálogo.</p>';
    $('results').innerHTML = '';
    return;
  }
  const res = (mix()?.res || []).filter((r) => T(r.t));
  const total = L.sumPct(res), diff = Math.round((100 - total) * 100) / 100;
  $('summary').innerHTML = res.length
    ? `<h2>Pueden salir ${res.length} ${res.length === 1 ? 'tropa' : 'tropas'}</h2>
       <span class="chip${diff ? ' warn' : ''}">Suma ${L.fmtPct(total)}${diff > 0 ? ` · faltan ${L.fmtPct(diff)}` : diff < 0 ? ` · sobran ${L.fmtPct(-diff)}` : ''}</span>`
    : '<div><h2>Sin resultados cargados</h2><p class="hint" style="margin-top:6px">Agrega las tropas que pueden salir de esta pareja.</p></div>';
  // Keep focus on the % field being typed in, even though the list is rebuilt.
  const focused = document.activeElement?.classList.contains('pct') ? document.activeElement.dataset.id : null;
  $('results').innerHTML = res.map((r) => {
    const t = T(r.t);
    return `<div class="res">
      <button class="name" type="button" data-act="open" data-id="${esc(r.t)}" title="Ver o editar">${thumb(t)}<span>${esc(t.nombre)}</span></button>
      <div class="bar" aria-hidden="true"><i style="width:${Math.min(100, Math.max(0, r.p))}%"></i></div>
      <input class="pct" data-id="${esc(r.t)}" value="${esc(String(r.p).replace('.', ','))}" inputmode="decimal" autocomplete="off" aria-label="Probabilidad de ${esc(t.nombre)} en por ciento">
      <span class="unit">%</span>
      <button class="x" type="button" data-act="rmRes" data-id="${esc(r.t)}" aria-label="Quitar ${esc(t.nombre)}" title="Quitar">✕</button>
    </div>`;
  }).join('');
  if (focused) focusPct(focused, false);
}

function focusPct(id, select) {
  const el = [...document.querySelectorAll('.pct')].find((i) => i.dataset.id === id);
  if (el) { el.focus(); if (select) el.select(); }
}

function openPick(title, cb, had = new Set()) {
  pickCb = cb; pickHad = had;
  $('pickTitle').textContent = title;
  $('pickQ').value = '';
  renderPick();
  $('dlgPick').showModal();
  $('pickQ').focus();
}

function renderPick() {
  const list = match($('pickQ').value);
  $('pickGrid').innerHTML = list.length ? list.map(([id, t]) => `
    <button class="pk${pickHad.has(id) ? ' had' : ''}" type="button" data-act="pickOne" data-id="${esc(id)}">${thumb(t)}<span>${esc(t.nombre)}${pickHad.has(id) ? ' (ya está)' : ''}</span></button>`).join('')
    : `<p class="hint">${Object.keys(data.tropas).length ? 'Ninguna coincide.' : 'El catálogo está vacío.'}</p>`;
}

function showPreview(url) {
  $('tDrop').innerHTML = url ? `<img src="${esc(url)}" alt="">` : '<span>Sin imagen<br>Toca para elegir</span>';
}

function openTropa(id, after) {
  editId = id; tropaAfter = after || null; pending = null;
  const t = id ? T(id) : null;
  $('tTitle').textContent = t ? 'Editar tropa' : 'Nueva tropa';
  $('tName').value = t?.nombre || '';
  $('tPoder').value = t?.poder != null ? String(t.poder) : '';
  $('tErr').textContent = '';
  $('tFile').value = '';
  showPreview(t?.img ? imgUrl(t.img) : '');
  $('tDel').hidden = !t;
  $('tConfirm').hidden = true;
  $('tFromBox').hidden = !t;
  if (t) {
    const from = L.whereFrom(data.mezclas, id).filter((m) => T(m.a) && T(m.b));
    $('tFrom').innerHTML = from.length ? from.map((m) => `
      <button class="from" type="button" data-act="goPair" data-a="${esc(m.a)}" data-b="${esc(m.b)}">${thumb(T(m.a))}<span>${esc(T(m.a).nombre)} + ${esc(T(m.b).nombre)}</span><b>${L.fmtPct(m.p)}</b></button>`).join('')
      : '<p class="hint">Todavía no aparece como resultado de ninguna mezcla.</p>';
  }
  $('dlgTropa').showModal();
  $('tName').focus();
}

async function takeImage(file) {
  const ext = file && EXT[file.type];
  if (!ext) return toast('Esa imagen no sirve: usa PNG, JPG, WEBP o GIF.', { err: true });
  if (file.size > 20e6) return toast('La imagen es muy grande (máximo 20 MB).', { err: true });
  pending = { bytes: new Uint8Array(await file.arrayBuffer()), ext };
  showPreview(URL.createObjectURL(file));
}

async function doImport() {
  let inc;
  try { inc = await api.importFrom(); } catch (e) { return toast('No se pudo importar: ' + errText(e), { err: true }); }
  if (!inc) return;
  if (!Object.keys(data.tropas).length) return commit({ v: 1, tropas: inc.tropas, mezclas: inc.mezclas }, 'Catálogo importado.');
  incoming = inc;
  const nt = Object.keys(inc.tropas).length, nm = Object.keys(inc.mezclas).length;
  $('impText').textContent = `El archivo trae ${nt} ${nt === 1 ? 'tropa' : 'tropas'} y ${nm} ${nm === 1 ? 'mezcla' : 'mezclas'}.`;
  $('dlgImp').showModal();
}

let webInc = null, webNov = null;
async function doWeb() {
  const btn = $('web');
  btn.disabled = true;
  try {
    let inc;
    try { inc = await api.webTraer(); } catch (e) { return toast('No se pudo bajar de la web: ' + errText(e), { err: true }); }
    if (!inc) return toast('La web todavía no está configurada.');
    const nv = L.novedades(data, inc);
    if (!nv.tropas && !nv.mezclas && !nv.faltanImagen.length && !nv.poder) return toast('Ya tienes todo lo de la web.');
    webInc = inc; webNov = nv;
    const partes = [];
    if (nv.tropas) partes.push(`${nv.tropas} ${nv.tropas === 1 ? 'tropa nueva' : 'tropas nuevas'}`);
    if (nv.mezclas) partes.push(`${nv.mezclas} ${nv.mezclas === 1 ? 'mezcla nueva o cambiada' : 'mezclas nuevas o cambiadas'}`);
    if (nv.poder) partes.push(`el poder de ${nv.poder} ${nv.poder === 1 ? 'tropa' : 'tropas'}`);
    if (nv.faltanImagen.length) partes.push(`${nv.faltanImagen.length} ${nv.faltanImagen.length === 1 ? 'imagen' : 'imágenes'}`);
    $('webText').textContent = `En la web hay ${partes.join(', ').replace(/, ([^,]*)$/, ' y $1')} que no tienes. ¿Bajarlas?`;
    $('dlgWeb').showModal();
  } finally { btn.disabled = false; }
}

async function doExport() {
  try { const p = await api.exportTo(data); if (p) toast('Catálogo exportado en ' + p); }
  catch (e) { toast('No se pudo exportar: ' + errText(e), { err: true }); }
}

// ---- events ----
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const id = el.dataset.id;
  switch (el.dataset.act) {
    case 'open': openTropa(id); break;
    case 'setA': selA = id; saveSel(); render(); break;
    case 'setB': selB = id; saveSel(); render(); break;
    case 'rmRes': setRes((mix()?.res || []).filter((r) => r.t !== id), 'Resultado quitado.'); break;
    case 'pickOne': { const cb = pickCb; $('dlgPick').close(); cb?.(id); break; }
    case 'goPair': selA = el.dataset.a; selB = el.dataset.b; saveSel(); $('dlgTropa').close(); render(); break;
    case 'close': el.closest('dialog').close(); break;
  }
});

const pickSlot = (side) => openPick('Elegir tropa ' + side, (t) => { if (side === 'A') selA = t; else selB = t; saveSel(); render(); });
$('slotA').addEventListener('click', () => pickSlot('A'));
$('slotB').addEventListener('click', () => pickSlot('B'));
$('swap').addEventListener('click', () => { [selA, selB] = [selB, selA]; saveSel(); render(); });
$('clear').addEventListener('click', () => { selA = selB = ''; saveSel(); render(); });
$('newT').addEventListener('click', () => openTropa(null));
$('wNew').addEventListener('click', () => openTropa(null));
$('wImp').addEventListener('click', doImport);
$('imp').addEventListener('click', doImport);
$('exp').addEventListener('click', doExport);
$('web').addEventListener('click', doWeb);
$('undo').addEventListener('click', undo);
$('toastUndo').addEventListener('click', () => { $('toast').className = ''; undo(); });
$('folder').addEventListener('click', () => api.openFolder());
$('q').addEventListener('input', renderList);
$('pickQ').addEventListener('input', renderPick);
$('pickNew').addEventListener('click', () => { const cb = pickCb; $('dlgPick').close(); openTropa(null, cb); });

$('addRes').addEventListener('click', () => {
  const had = new Set((mix()?.res || []).map((r) => r.t));
  openPick('Agregar resultado', (t) => {
    if (had.has(t)) return focusPct(t, true);
    setRes([...(mix()?.res || []), { t, p: 0 }]).then((ok) => ok && focusPct(t, true));
  }, had);
});

$('results').addEventListener('change', (e) => {
  const inp = e.target.closest('.pct');
  if (!inp) return;
  const p = L.parsePct(inp.value);
  if (p === null) { toast('Escribe un número entre 0 y 100, por ejemplo 15,03.', { err: true }); renderMix(); return; }
  setRes(L.upsertResult(mix()?.res || [], inp.dataset.id, p));
});
$('results').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !e.target.classList.contains('pct')) return;
  const all = [...document.querySelectorAll('.pct')], next = all[all.indexOf(e.target) + 1];
  if (next) { next.focus(); next.select(); } else e.target.blur();
});

$('tDrop').addEventListener('click', () => $('tFile').click());
$('tFile').addEventListener('change', () => $('tFile').files[0] && takeImage($('tFile').files[0]));
$('tDrop').addEventListener('dragenter', () => $('tDrop').classList.add('over'));
$('tDrop').addEventListener('dragleave', () => $('tDrop').classList.remove('over'));
// Dropping a file anywhere must never navigate the window away.
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => {
  e.preventDefault();
  $('tDrop').classList.remove('over');
  if ($('dlgTropa').open && e.dataTransfer.files[0]) takeImage(e.dataTransfer.files[0]);
});
document.addEventListener('paste', (e) => {
  if (!$('dlgTropa').open) return;
  const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
  if (f) { e.preventDefault(); takeImage(f); }
});

$('fTropa').addEventListener('submit', async (e) => {
  e.preventDefault();
  const nombre = $('tName').value.trim();
  if (!nombre) return $('tName').focus();
  if (Object.entries(data.tropas).some(([id, t]) => id !== editId && t.nombre.trim().toLowerCase() === nombre.toLowerCase())) {
    $('tErr').textContent = 'Ya existe una tropa con ese nombre.';
    return $('tName').focus();
  }
  const poder = L.parsePoder($('tPoder').value);
  if (poder === undefined) {
    $('tErr').textContent = 'El poder tiene que ser un número entero, por ejemplo 1500.';
    return $('tPoder').focus();
  }
  $('tSave').disabled = true;
  try {
    let img = editId ? T(editId).img : '';
    if (pending) img = await api.saveImage(pending.bytes, pending.ext);
    const id = editId || newId();
    const ok = await commit({ ...data, tropas: { ...data.tropas, [id]: { nombre, img, ...(poder != null && { poder }) } } }, editId ? 'Tropa guardada.' : 'Tropa creada.');
    if (ok) { $('dlgTropa').close(); const cb = tropaAfter; tropaAfter = null; cb?.(id); }
  } catch (err) {
    toast('No se pudo guardar la imagen: ' + errText(err), { err: true });
  } finally { $('tSave').disabled = false; }
});

$('tDel').addEventListener('click', () => {
  const n = Object.values(data.mezclas).filter((m) => m.a === editId || m.b === editId || m.res.some((r) => r.t === editId)).length;
  $('tConfirmText').textContent = n
    ? `¿Borrar esta tropa? Está en ${n} ${n === 1 ? 'mezcla' : 'mezclas'} y se quitará de ${n === 1 ? 'ella' : 'ellas'}. Puedes deshacerlo después.`
    : '¿Borrar esta tropa? Puedes deshacerlo después.';
  $('tConfirm').hidden = false;
  $('delNo').focus();
});
$('delNo').addEventListener('click', () => { $('tConfirm').hidden = true; });
$('delYes').addEventListener('click', async () => {
  if (await commit(L.deleteTropa(data, editId), 'Tropa borrada.')) $('dlgTropa').close();
});

$('webSi').addEventListener('click', async () => {
  $('dlgWeb').close();
  try { await api.backup(); } catch (e) { return toast('No se pudo guardar la copia, así que no se bajó nada: ' + errText(e), { err: true }); }
  let imgs = {};
  try { imgs = await api.webImagenes(webNov.faltanImagen.map((id) => ({ id, url: webInc.tropas[id].img }))); }
  catch (e) { toast('No se pudieron bajar las imágenes; se baja lo demás: ' + errText(e), { err: true }); }
  const tropas = Object.fromEntries(Object.entries(webInc.tropas).map(([id, t]) => [id, { ...t, img: imgs[id] || '' }]));
  commit(L.mergeImport(data, { ...webInc, tropas }), 'Listo: bajaste lo nuevo de la web. El catálogo anterior quedó en la carpeta "copias".');
});
$('impMerge').addEventListener('click', async () => {
  $('dlgImp').close();
  try { await api.backup(); } catch (e) { return toast('No se pudo guardar la copia, así que no se combinó nada: ' + errText(e), { err: true }); }
  commit(L.mergeImport(data, incoming), 'Catálogo combinado. El anterior quedó en la carpeta "copias".');
});
$('impReplace').addEventListener('click', async () => {
  $('dlgImp').close();
  try { await api.backup(); } catch (e) { return toast('No se pudo guardar la copia, así que no se reemplazó nada: ' + errText(e), { err: true }); }
  commit({ v: 1, tropas: incoming.tropas, mezclas: incoming.mezclas }, 'Catálogo reemplazado. El anterior quedó en la carpeta "copias".');
});

document.addEventListener('keydown', (e) => {
  const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName);
  if (e.ctrlKey && e.key.toLowerCase() === 'z' && !typing && !document.querySelector('dialog[open]')) { e.preventDefault(); undo(); }
  if (e.ctrlKey && e.key.toLowerCase() === 'f' && !document.querySelector('dialog[open]')) { e.preventDefault(); $('q').focus(); $('q').select(); }
});

render();
(async () => {
  if (!api) { banner('Esta pantalla solo funciona dentro de la app Mezclador de tropas.'); return; }
  try {
    const r = await api.load();
    data = r.data; imgBase = r.imgBase; ready = true;
    if (r.warning) banner(r.warning);
  } catch (e) { banner('No se pudieron cargar tus datos: ' + errText(e)); }
  render();
})();
}
