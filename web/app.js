// Pantallas de la wiki. Datos: D (datos.js). Lógica: W (logic.js).
{
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const vista = $('vista');
let datos = null, idx = null, yo = null, admin = false;

let msgT;
const say = (text, err) => {
  const m = $('msg'); m.textContent = text; m.className = 'show' + (err ? ' err' : '');
  clearTimeout(msgT); msgT = setTimeout(() => (m.className = ''), 4000);
};

const nombre = (id) => datos.tropas[id]?.nombre || '?';
const pic = (id) => {
  const t = datos.tropas[id], src = window.W.imgSrc(t?.img, D.storageBase);
  return src ? `<div class="pic"><img src="${esc(src)}" alt="" loading="lazy"></div>`
    : `<div class="pic" aria-hidden="true">${esc((t?.nombre || '?').slice(0, 1).toUpperCase())}</div>`;
};
const linkTropa = (id, extra = '') => `<a class="card" href="#/tropa/${encodeURIComponent(id)}">${pic(id)}<span>${esc(nombre(id))}</span>${extra}</a>`;
const linkMezcla = (a, b) => '#/mezcla/' + encodeURIComponent(a) + '+' + encodeURIComponent(b);
const listo = () => vista.setAttribute('data-listo', '');

// ───── Inicio ─────
function inicio() {
  document.title = 'Mezclador de tropas — wiki';
  vista.innerHTML = `
    <form class="elegir" id="fElegir">
      <div><label for="elegirA">Tropa A</label><input type="text" id="elegirA" list="nombres" autocomplete="off" placeholder="Escribe un nombre"></div>
      <div class="mas" aria-hidden="true">+</div>
      <div><label for="elegirB">Tropa B</label><input type="text" id="elegirB" list="nombres" autocomplete="off" placeholder="Escribe un nombre"></div>
      <button class="main" id="verMezcla" type="submit">Ver mezcla</button>
      <datalist id="nombres">${idx.porNombre.map((id) => `<option value="${esc(nombre(id))}">`).join('')}</datalist>
    </form>
    <div class="buscar"><label for="q">Buscar tropa (${idx.porNombre.length})</label><input type="search" id="q" autocomplete="off" placeholder="Ej.: medusa"></div>
    <div id="lista"></div>`;
  const pintar = () => {
    const ids = window.W.buscar(datos, $('q').value);
    $('lista').innerHTML = ids.length ? `<div class="grid">${ids.map((id) => linkTropa(id)).join('')}</div>` : '<p class="vacio">Ninguna tropa coincide con la búsqueda.</p>';
  };
  $('q').addEventListener('input', pintar);
  $('fElegir').addEventListener('submit', (e) => {
    e.preventDefault();
    const porNombre = (s) => idx.porNombre.find((id) => window.W.norm(nombre(id)) === window.W.norm(s));
    const a = porNombre($('elegirA').value), b = porNombre($('elegirB').value);
    if (!a || !b) return say('Elige dos tropas de la lista.', true);
    location.hash = linkMezcla(...[a, b].sort());
  });
  pintar();
}

// ───── Ficha de tropa ─────
function tropa(id) {
  if (!datos.tropas[id]) return noExiste();
  document.title = nombre(id) + ' — Mezclador de tropas';
  const sale = idx.sale[id] || [], con = idx.mezclaCon[id] || [];
  vista.innerHTML = `
    <div class="ficha">${pic(id)}<div><h2>${esc(nombre(id))}</h2>
      ${datos.tropas[id].poder != null || datos.tropas[id].grupo ? `<p class="poder">${[window.W.fmtPoder(datos.tropas[id].poder), esc(datos.tropas[id].grupo || '')].filter(Boolean).join(' · ')}</p>` : ''}
      <p class="sub">Sale de ${sale.length} ${sale.length === 1 ? 'mezcla' : 'mezclas'} · se mezcla con ${con.length} ${con.length === 1 ? 'tropa' : 'tropas'}</p></div></div>
    <h3>Sale de</h3>
    ${sale.length ? `<ul class="lista" id="sale">${sale.map((s) => `<li><a href="${linkMezcla(s.a, s.b)}">${pic(s.a)}${pic(s.b)}<span class="n">${esc(nombre(s.a))} + ${esc(nombre(s.b))}${s.o ? `<small class="o">Puede ser esta o ${esc(nombre(s.o))}</small>` : ''}</span><b class="pct">${window.W.fmtPct(s.p)}</b></a></li>`).join('')}</ul>`
      : '<p class="vacio" id="sale">Ninguna mezcla cargada da esta tropa.</p>'}
    <h3>Se mezcla con</h3>
    ${con.length ? `<div class="grid" id="con">${con.map((c) => `<a class="card" href="#/mezcla/${encodeURIComponent(c.clave)}">${pic(c.con)}<span>${esc(nombre(c.con))}</span></a>`).join('')}</div>`
      : '<p class="vacio" id="con">Todavía no hay mezclas cargadas con esta tropa.</p>'}`;
}

// ───── Ficha de mezcla ─────
function mezcla(a, b) {
  if (!datos.tropas[a] || !datos.tropas[b]) return noExiste();
  const m = datos.mezclas[window.W.pairKey(a, b)];
  document.title = nombre(a) + ' + ' + nombre(b) + ' — Mezclador de tropas';
  const par = `<div class="par">${linkTropa(a)}<div class="mas" aria-hidden="true">+</div>${linkTropa(b)}</div>`;
  if (!m) {
    vista.innerHTML = par + `<div class="sum"><h2>Todavía nadie cargó esta mezcla</h2><p>Si la conoces, cárgala en tu app y subila desde "Subir mezclas".</p>
      ${yo ? `<p><a href="#/predictor/${encodeURIComponent(a)}+${encodeURIComponent(b)}">Ver qué predice el predictor</a></p>` : ''}</div>`;
    return;
  }
  const total = Math.round(m.res.reduce((s, r) => s + r.p, 0) * 100) / 100, diff = Math.round((100 - total) * 100) / 100;
  vista.innerHTML = par + `
    <div class="sum"><h2>Pueden salir ${m.res.length} ${m.res.length === 1 ? 'tropa' : 'tropas'}</h2>
      <p>Suma de probabilidades: <span class="${diff ? 'off' : ''}">${window.W.fmtPct(total)}${diff > 0 ? ` · faltan ${window.W.fmtPct(diff)}` : diff < 0 ? ` · sobran ${window.W.fmtPct(-diff)}` : ''}</span></p></div>
    <div class="grid">${m.res.map((r) => linkTropa(r.t, (r.o ? `<small class="o">o ${esc(nombre(r.o))}</small>` : '') + `<b class="pct">${window.W.fmtPct(r.p)}</b>`)).join('')}</div>`;
}

// ───── Unidades (como la enciclopedia del juego) ─────
function unidades() {
  document.title = 'Unidades — Mezclador de tropas';
  const modos = { enciclopedia: 'Como el juego', mas: 'Más poder primero', menos: 'Menos poder primero' };
  let modo = 'enciclopedia';
  try { if (modos[localStorage.getItem('ordenUnidades')]) modo = localStorage.getItem('ordenUnidades'); } catch {}
  const carta = (id) => linkTropa(id, datos.tropas[id].poder != null ? `<b class="pw">${window.W.fmtPoder(datos.tropas[id].poder)}</b>` : '');
  const lista = modo === 'enciclopedia'
    ? window.W.unidades(datos).map((g) => `<section class="grupo"><h3>${esc(g.grupo)}</h3><div class="grid">${g.ids.map(carta).join('')}</div></section>`).join('')
    : `<div class="grid">${window.W.porPoder(datos, modo === 'mas').map(carta).join('')}</div>`;
  vista.innerHTML = `<h2>Unidades (${idx.porNombre.length})</h2>
    <div class="orden" role="group" aria-label="Ordenar unidades">${Object.entries(modos).map(([k, t]) =>
      `<button type="button" data-orden="${k}" aria-pressed="${k === modo}">${t}</button>`).join('')}</div>
    <p class="sub">${modo === 'enciclopedia' ? 'En el orden de la enciclopedia del juego.' : 'Ordenadas por poder; las que no tienen poder cargado van al final.'} Las imágenes en gris son de unidades que todavía nadie subió en color.</p>
    ${lista}`;
  vista.querySelectorAll('[data-orden]').forEach((b) => b.addEventListener('click', () => {
    try { localStorage.setItem('ordenUnidades', b.dataset.orden); } catch {}
    unidades();
    listo();
  }));
}

function noExiste() {
  vista.innerHTML = '<div class="sum"><h2>No existe</h2><p>Esa tropa o mezcla no está en la wiki. <a href="#/">Volver al inicio</a></p></div>';
}

// ───── Navegación ─────
const paginas = { inicio, unidades, tropa: (r) => tropa(r.id), mezcla: (r) => mezcla(r.a, r.b) };
window.MEZCLADOR_PAGINAS = paginas; // otras pantallas se agregan acá

async function render() {
  const r = window.W.ruta(location.hash);
  vista.removeAttribute('data-listo');
  try { await (paginas[r.pag] || inicio)(r); }
  catch (e) { vista.innerHTML = `<div class="sum"><h2>Algo salió mal</h2><p>${esc(e.message)}</p></div>`; }
  listo();
  window.scrollTo(0, 0);
}

async function cabecera() {
  yo = await D.sesion().catch(() => null);
  admin = yo ? await D.esAdmin().catch(() => false) : false;
  const conectada = D.modo === 'supabase';
  $('entrar').hidden = !conectada || !!yo;
  $('salir').hidden = !yo;
  $('yo').hidden = !yo;
  $('yo').textContent = yo ? yo.nombre : '';
  $('navPredictor').hidden = !yo;
  $('navSubir').hidden = !conectada;
  $('navAdmin').hidden = !admin;
  if (admin) contarRevision().catch(() => {});
}
// Lo que espera revisión; de paso pone la cuenta en el menú: "Admin (N)".
async function contarRevision() {
  const l = await D.revisar();
  $('navAdmin').textContent = l.length ? `Admin (${l.length})` : 'Admin';
  return l;
}
window.MEZCLADOR = { get datos() { return datos; }, get yo() { return yo; }, get admin() { return admin; }, say, esc, pic, nombre, render, contarRevision,
  recargarDatos: async () => { datos = await D.cargar(); idx = window.W.indice(datos); } };

async function arrancar() {
  vista.removeAttribute('data-listo');
  vista.innerHTML = '<p class="vacio">Cargando…</p>';
  $('aviso-demo').hidden = D.modo !== 'demo';
  try {
    datos = await D.cargar();
  } catch (e) {
    vista.innerHTML = `<div class="sum"><h2>No se pudo cargar la wiki</h2>
      <p>La base de datos puede estar en pausa o sin conexión. Prueba de nuevo en un minuto.</p>
      <div class="fila centro"><button class="main" id="reintentar" type="button">Reintentar</button></div></div>`;
    $('reintentar').addEventListener('click', arrancar);
    listo();
    return;
  }
  idx = window.W.indice(datos);
  await cabecera();
  D.contarVisita?.().catch(() => {}); // sin esperar: si el contador falla, la página sigue igual
  const volver = sessionStorage.getItem('mezclador.volver');
  if (yo && volver !== null) { sessionStorage.removeItem('mezclador.volver'); if (volver && volver !== location.hash) { location.hash = volver; return; } }
  render();
}

$('entrar').addEventListener('click', () => D.entrar().catch((e) => say(e.message, true)));
$('salir').addEventListener('click', async () => { await D.salir(); await cabecera(); render(); });
window.addEventListener('hashchange', () => { if (datos) render(); });
document.addEventListener("DOMContentLoaded", arrancar);
}
