// Pantalla Predictor: qué puede salir de una mezcla que nadie cargó, o qué mezclar para sacar una tropa.
// Solo para quien entró con Discord: las reglas y los datos de cada tropa NO están en la web, los entrega la base (D.predictor).
// Las reglas corren en un proceso aparte (worker), sin acceso a la página ni a la sesión.
// Las mezclas ya probadas se toman de la wiki, así que siempre están al día.
{
const M = window.MEZCLADOR, W = window.W, esc = M.esc;
const vista = document.getElementById('vista'), $ = (id) => document.getElementById(id);
const num = (x) => Math.round(x).toLocaleString('es-AR');
const par = (a, b) => [a, b].sort().join('+');
const estrellas = (t) => (P.tropas[t].e ? `<span aria-label="${P.tropas[t].e} estrellas">${'★'.repeat(P.tropas[t].e)}</span> · ` : '');

let base = null, obrero = null, P = null, ids = {}; // ids: nombre → id de la wiki. Alguna tropa que puede salir todavía no tiene ficha.
const ATIENDE = `
let P;
// Todas las parejas de una tropa: lo que salió de verdad si está probada, y si no, la predicción.
const combinar = (a, con) => con.flatMap((b) => {
  if (PRED.bloqueada(P, a, b)) return [];
  const k = [a, b].sort().join('+'), real = (P.viejas || []).includes(k) ? null : P.conocidas[k];
  if (real) return [{ b, probada: true, res: real }];
  const r = PRED.predecir(P, a, b);
  return r.res.length || r.motivo === 'falta' ? [{ b, probada: false, res: r.res.map((x) => [x.t, x.p]) }] : [];
});
onmessage = (e) => {
  const m = e.data;
  if (m.datos) { P = m.datos; return; }
  try {
    const ok = m.usar ? combinar(m.usar, m.con) : m.objetivo ? PRED.buscarTropa(P, m.objetivo, { excluir: m.excluir })
      : PRED.bloqueada(P, m.a, m.b) ? { bloqueada: true }
      : { ...PRED.predecir(P, m.a, m.b), debilitadas: [m.a, m.b].filter((t) => PRED.DEBILITADAS.has(t)) };
    postMessage({ n: m.n, ok });
  } catch (err) { postMessage({ n: m.n, error: String(err) }); }
};`;
const FALLO = 'El predictor falló. Recarga la página.';
const esperan = new Map();
let turno = 0;
function abrirObrero(reglas) {
  obrero = new Worker(URL.createObjectURL(new Blob([reglas, '\n', ATIENDE], { type: 'text/javascript' })));
  obrero.onmessage = (e) => {
    const x = esperan.get(e.data.n);
    esperan.delete(e.data.n);
    if (x) { if (e.data.error) x.no(new Error(FALLO)); else x.si(e.data.ok); }
  };
  obrero.onerror = cerrar;
}
const pedir = (m) => new Promise((si, no) => { const n = ++turno; esperan.set(n, { si, no }); obrero.postMessage({ ...m, n }); });
function cerrar() {
  for (const x of esperan.values()) x.no(new Error(FALLO));
  esperan.clear();
  obrero?.terminate();
  obrero = base = P = null;
}

async function preparar() {
  if (!base) {
    const r = await D.predictor().catch(() => null);
    if (!r || !r.reglas) throw new Error('El predictor no está disponible por ahora. Prueba de nuevo en un rato.');
    abrirObrero(r.reglas);
    base = r.datos;
  }
  ids = {};
  for (const [id, t] of Object.entries(M.datos.tropas)) if (base.tropas[t.nombre]) ids[t.nombre] = id;
  const conocidas = {};
  for (const m of Object.values(M.datos.mezclas)) {
    const a = M.nombre(m.a), b = M.nombre(m.b);
    if (ids[a] && ids[b] && m.res.length) conocidas[par(a, b)] = m.res.map((r) => [M.nombre(r.t), r.p]);
  }
  P = { ...base, conocidas };
  obrero.postMessage({ datos: P });
}

const nombres = () => Object.keys(ids).sort((x, y) => x.localeCompare(y, 'es'));
const cual = (s) => Object.keys(ids).find((t) => W.norm(t) === W.norm(s));
const pic = (t) => M.pic(ids[t] || '');
const ficha = (t) => '#/tropa/' + encodeURIComponent(ids[t]);

function etiqueta(x) {
  if (x.casos >= 3 && x.conf >= 0.85) return '<small class="etq seguro">Muy probable</small>';
  if (x.casos >= 2 || x.conf >= 0.85) return '<small class="etq">Probable</small>';
  return '<small class="etq dudoso">Poco probado</small>';
}

const MOTIVO = {
  sola: 'Habría una sola tropa que puede salir, y hacen falta al menos dos.',
  sin1: 'Una es de 1★ y no hay ninguna de 1★ que pueda salir.',
  nadie: 'No hay ninguna tropa más fuerte que las dos que pueda salir. Suele pasar cuando una es mucho más débil que la otra.',
};

async function verMezcla(a, b) {
  const r = await pedir({ a, b });
  if (r.bloqueada) return '<div class="sum"><h2>No se puede mezclar</h2><p>Por ahora el juego no deja combinar dos tropas de 1★.</p></div>';
  const k = par(a, b), real = P.conocidas[k], notas = [];
  if (r.nota) notas.push(r.nota); // aviso propio de esa mezcla, lo pone la base
  else if (r.suma >= 180000) notas.push('Con tropas tan fuertes hay pocas mezclas probadas: puede fallar.');
  for (const t of new Set(r.debilitadas)) notas.push(`Vale para ${t} de ${num(P.tropas[t].p)} de poder, no para el debilitado de 2.500.`);
  const dados = real && new Set(real.map((x) => x[0]));
  let h = `<div class="par">${[a, b].map((t) => `<a class="card" href="${ficha(t)}">${pic(t)}<span>${esc(t)}</span></a>`).join('<div class="mas" aria-hidden="true">+</div>')}</div>`;
  if (r.res.length) {
    h += `<div class="sum"><h2>${r.res.length === 1 ? 'Se conoce una de las tropas que pueden salir' : `Pueden salir ${r.res.length} tropas`}</h2><p>Con entre ${num(r.desde)} y ${num(r.hasta)} de poder.</p></div>`;
  } else if (r.motivo === 'falta') h += '<div class="sum"><h2>Todavía no se sabe qué sale</h2></div>';
  else h += `<div class="sum"><h2>Seguramente el juego no te deje mezclarlas</h2><p>${MOTIVO[r.motivo] || MOTIVO.nadie}</p></div>`;
  h += notas.map((n) => `<p class="nota">${esc(n)}</p>`).join('');
  if (real) {
    const vieja = P.viejas.includes(k), pred = new Set(r.res.map((x) => x.t));
    const igual = pred.size === dados.size && [...pred].every((t) => dados.has(t));
    h += `<p class="nota probada">${vieja ? 'Esta mezcla está en la wiki, pero es de antes de que el juego cambiara las estrellas de algunas tropas.'
      : igual ? 'Esta mezcla ya está probada en el juego y salieron estas mismas tropas.' : 'Esta mezcla ya está probada en el juego y el resultado no es igual a la predicción.'}
      <a href="#/mezcla/${encodeURIComponent([ids[a], ids[b]].sort().join('+'))}">Ver el resultado real</a></p>`;
  }
  return h + `<div class="grid">${r.res.map((x) => `<${ids[x.t] ? `a href="${ficha(x.t)}"` : 'div'} class="card">${pic(x.t)}<span>${esc(x.t)}</span>
    <small class="o">${estrellas(x.t)}${num(P.tropas[x.t].p)}</small><b class="pct">${W.fmtPct(Math.round(x.p * 100) / 100)}</b>${etiqueta(x)}</${ids[x.t] ? 'a' : 'div'}>`).join('')}</div>`;
}

// ───── Buscar una tropa ─────
const PASO = 20;
let hallado = null, fuera = [], orden = 'probadas', ver = PASO;
// Por qué la búsqueda quedó vacía. Las que nunca salieron en el juego el predictor no las da.
function vacia(t, hay) {
  if (hay) return 'Hay mezclas que el predictor cree que la dan, pero ninguna está probada todavía. Quita la marca "Solo mezclas ya probadas" para verlas.';
  if (fuera.length) return 'Prueba sacando alguna de las tropas que marcaste para no usar.';
  const id = M.datos.tropas && Object.keys(M.datos.tropas).find((x) => M.nombre(x) === t), l = Object.values(M.datos.mezclas);
  if (l.some((m) => m.res.some((r) => r.t === id || r.o === id))) return 'Alguna vez salió, pero el juego cambió después de esa captura.';
  return `No salió en ninguna de las ${num(l.length)} mezclas cargadas. Puede que no salga del Mezclador, o que falte probar la mezcla que la da.`;
}
function pintarBusqueda() {
  const { t, r } = hallado;
  const solo = $('soloProbadas').checked;
  const l = r.filter((x) => !solo || x.probada).sort((x, y) => (orden === 'probadas' && y.probada - x.probada) || y.p - x.p || y.probada - x.probada);
  $('salida').innerHTML = `<div class="sum"><h2>${l.length ? `${num(l.length)} ${l.length === 1 ? 'mezcla puede' : 'mezclas pueden'} dar ${esc(t)}` : `No encontré mezclas que den ${esc(t)}`}</h2>
      ${l.length ? '<p>Las que no están probadas son predicciones: míralas en "Posibles resultados" del juego antes de mezclar.</p>' : `<p>${vacia(t, r.length > 0)}</p>`}</div>
    ${l.length ? `<div class="orden" role="group" aria-label="Ordenar mezclas">${[['probadas', 'Probadas primero'], ['pct', 'Mayor % primero']].map(([k, n]) =>
      `<button type="button" data-orden="${k}" aria-pressed="${k === orden}">${n}</button>`).join('')}</div>` : ''}
    <ul class="lista resultados">${l.slice(0, ver).map((x) => `<li><a href="#/predictor/${encodeURIComponent(ids[x.a])}+${encodeURIComponent(ids[x.b])}">${pic(x.a)}${pic(x.b)}
      <span class="n">${esc(x.a)} + ${esc(x.b)}<small class="o">${x.probada ? 'Probada en el juego' : P.tropas[x.a].p + P.tropas[x.b].p >= 180000 ? 'Predicción, puede fallar' : 'Predicción'} · ${x.n} ${x.n === 1 ? 'resultado posible' : 'resultados posibles'}</small></span>
      <b class="pct">${W.fmtPct(Math.round(x.p * 100) / 100)}</b></a></li>`).join('')}</ul>
    ${l.length > ver ? '<div class="fila centro"><button type="button" id="masMezclas">Ver más mezclas</button></div>' : ''}`;
}
function pintarFuera() {
  $('fuera').innerHTML = fuera.map((t, i) => `<button type="button" class="mini-b" data-quitar="${i}" aria-label="Volver a usar ${esc(t)}">${esc(t)} ✕</button>`).join('');
}
let pedido = 0;
async function buscar(t) {
  const este = ++pedido;
  $('salida').innerHTML = '<p class="vacio">Buscando mezclas…</p>';
  try {
    const r = await pedir({ objetivo: t, excluir: [...fuera, ...Object.keys(P.tropas).filter((x) => !ids[x])] });
    if (este !== pedido || !$('fBuscar')) return; // ya pidió otra cosa o se fue a otra página
    hallado = { t, r };
    ver = PASO; pintarBusqueda();
  } catch (e) { if (este === pedido && $('fBuscar')) $('salida').innerHTML = `<p class="vacio">${esc(e.message)}</p>`; }
}

// ───── Usar una tropa ─────
let combos = null, ordenUso = 'probadas';
const mayor = (x) => Math.max(0, ...x.res.map((r) => P.tropas[r[0]]?.p || 0));
function pintarCombos() {
  const { t, r } = combos, q = W.norm($('filtroUso').value), solo = $('soloProbadas').checked;
  const l = r.filter((x) => (!solo || x.probada) && (!q || W.norm(x.b).includes(q) || x.res.some((y) => W.norm(y[0]).includes(q))))
    .sort((x, y) => (ordenUso === 'probadas' && y.probada - x.probada) || mayor(y) - mayor(x) || x.b.localeCompare(y.b, 'es'));
  const nada = r.length ? 'Ninguna combinación coincide con lo que marcaste.' : 'Según el predictor, el juego no deja mezclar esta tropa con ninguna otra.';
  $('salida').innerHTML = `<div class="sum"><h2>${l.length ? `${num(l.length)} ${l.length === 1 ? 'combinación' : 'combinaciones'} con ${esc(t)}` : `Sin combinaciones con ${esc(t)}`}</h2>
      <p>${l.length ? 'Toca una para ver todo lo que puede salir. Las que no están probadas son predicciones.' : nada}</p></div>
    ${l.length ? `<div class="orden" role="group" aria-label="Ordenar combinaciones">${[['probadas', 'Probadas primero'], ['poder', 'Más poder primero']].map(([k, n]) =>
      `<button type="button" data-orden-uso="${k}" aria-pressed="${k === ordenUso}">${n}</button>`).join('')}</div>` : ''}
    <ul class="lista resultados">${l.slice(0, ver).map((x) => {
      const salen = x.res.slice().sort((y, z) => z[1] - y[1]).map((y) => y[0]);
      return `<li><a href="#/predictor/${[ids[t], ids[x.b]].sort().map(encodeURIComponent).join('+')}">${pic(t)}${pic(x.b)}
        <span class="n">+ ${esc(x.b)}<small class="o">${x.probada ? 'Probada en el juego' : 'Predicción'} · ${salen.length ? `${esc(salen.slice(0, 3).join(', '))}${salen.length > 3 ? ` y ${salen.length - 3} más` : ''}` : 'todavía no se sabe qué sale'}</small></span>
        <b class="pct">${x.res.length ? `${x.res.length} ${x.res.length === 1 ? 'tropa' : 'tropas'}` : '?'}</b></a></li>`;
    }).join('')}</ul>
    ${l.length > ver ? `<div class="fila centro"><button type="button" id="masCombos">Ver más (faltan ${num(l.length - ver)})</button></div>` : ''}`;
}
async function usar(r) {
  const t = r.id && M.datos.tropas[r.id] ? M.nombre(r.id) : '';
  combos = null; ver = PASO;
  vista.innerHTML = cabeza('usar') + `
    <form class="caja separa" id="fUsar">
      <label for="usarT">Tropa que quieres usar</label><input type="text" id="usarT" list="nombres" autocomplete="off" placeholder="Escribe un nombre" value="${esc(t)}">
      <div class="fila"><button class="main" type="submit">Ver combinaciones</button></div>
      <label class="separa" for="filtroUso">Filtrar por la otra tropa o por lo que sale (opcional)</label><input type="text" id="filtroUso" autocomplete="off" placeholder="Escribe un nombre">
      <label class="tilde"><input type="checkbox" id="soloProbadas"> Solo mezclas ya probadas en el juego</label>
      ${lista()}
    </form><div id="salida"></div>`;
  const repintar = () => { if (combos) { ver = PASO; pintarCombos(); } };
  $('filtroUso').addEventListener('input', repintar);
  $('soloProbadas').addEventListener('change', repintar);
  $('fUsar').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = W.norm($('usarT').value), id = Object.keys(M.datos.tropas).find((x) => W.norm(M.nombre(x)) === n);
    if (!id) return M.say('Elige una tropa de la lista.', true);
    location.hash = '#/predictor/usar/' + encodeURIComponent(id);
  });
  if (!t) return;
  if (!ids[t]) {
    $('salida').innerHTML = `<div class="sum"><h2>${esc(t)}</h2><p>El predictor no la incluye: no se conoce ninguna mezcla que la dé ni que la use.</p></div>`;
    return;
  }
  const r2 = await pedir({ usar: t, con: Object.keys(ids) });
  if (!$('fUsar') || $('usarT').value !== t) return; // ya se fue a otra página
  combos = { t, r: r2 };
  pintarCombos();
}

const lista = () => `<datalist id="nombres">${nombres().map((t) => `<option value="${esc(t)}">`).join('')}</datalist>`;
const cabeza = (modo) => `<h2>Predictor</h2>
  <p class="sub">Calcula qué puede salir de una mezcla aunque nadie la haya probado. No es un dato oficial del juego y puede equivocarse.</p>
  <div class="orden" role="group" aria-label="Qué quieres hacer">
    <button type="button" data-ir="#/predictor" aria-pressed="${modo === 'mezclar'}">Mezclar dos tropas</button>
    <button type="button" data-ir="#/predictor/buscar" aria-pressed="${modo === 'buscar'}">Buscar una tropa</button>
    <button type="button" data-ir="#/predictor/usar" aria-pressed="${modo === 'usar'}">Usar una tropa</button></div>`;

async function predictor(r) {
  // Sin sesión la sección no existe: se va al inicio, sin pedir nada a la base.
  if (!M.yo) { cerrar(); location.replace('#/'); return window.MEZCLADOR_PAGINAS.inicio(); }
  document.title = 'Predictor — Mezclador de tropas';
  await preparar();
  if (r.usar) return usar(r);
  if (r.buscar) {
    hallado = null; fuera = [];
    vista.innerHTML = cabeza('buscar') + `
      <form class="caja separa" id="fBuscar">
        <label for="objetivo">Tropa que quieres sacar</label><input type="text" id="objetivo" list="nombres" autocomplete="off" placeholder="Escribe un nombre">
        <div class="fila"><button class="main" type="submit">Buscar mezclas</button></div>
        <label class="separa" for="noUsar">Tropas que no quieres usar (opcional)</label>
        <div class="con-boton"><input type="text" id="noUsar" list="nombres" autocomplete="off" placeholder="Escribe un nombre"><button type="button" id="agregarFuera">No usar</button></div>
        <div class="fila" id="fuera"></div>
        <label class="tilde"><input type="checkbox" id="soloProbadas"> Solo mezclas ya probadas en el juego</label>
        ${lista()}
      </form><div id="salida"></div>`;
    $('fBuscar').addEventListener('submit', (e) => {
      e.preventDefault();
      const t = cual($('objetivo').value);
      const otra = !t && Object.values(M.datos.tropas).find((x) => W.norm(x.nombre) === W.norm($('objetivo').value));
      if (otra) { pedido++; hallado = null; $('salida').innerHTML = `<div class="sum"><h2>${esc(otra.nombre)}</h2><p>El predictor no la incluye: no se conoce ninguna mezcla que la dé ni que la use.</p></div>`; return; }
      if (!t) return M.say('Elige una tropa de la lista.', true);
      buscar(t);
    });
    const agregar = () => {
      const t = cual($('noUsar').value);
      if (!t) return M.say('Elige una tropa de la lista.', true);
      if (!fuera.includes(t)) fuera.push(t);
      $('noUsar').value = ''; pintarFuera();
      if (hallado) buscar(hallado.t);
    };
    $('agregarFuera').addEventListener('click', agregar);
    $('noUsar').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); agregar(); } });
    $('soloProbadas').addEventListener('change', () => { if (hallado) { ver = PASO; pintarBusqueda(); } });
    return;
  }
  const a = r.a && M.datos.tropas[r.a] ? M.nombre(r.a) : '', b = r.b && M.datos.tropas[r.b] ? M.nombre(r.b) : '';
  vista.innerHTML = cabeza('mezclar') + `
    <form class="elegir separa" id="fPredecir">
      <div><label for="predA">Tropa A</label><input type="text" id="predA" list="nombres" autocomplete="off" placeholder="Escribe un nombre" value="${esc(a)}"></div>
      <div class="mas" aria-hidden="true">+</div>
      <div><label for="predB">Tropa B</label><input type="text" id="predB" list="nombres" autocomplete="off" placeholder="Escribe un nombre" value="${esc(b)}"></div>
      <button class="main" type="submit">Predecir</button>${lista()}
    </form><div id="salida">${!a || !b ? '' : ids[a] && ids[b] ? await verMezcla(a, b) : '<div class="sum"><h2>No se puede predecir</h2><p>Falta el poder de una de esas tropas.</p></div>'}</div>`;
  $('fPredecir').addEventListener('submit', (e) => {
    e.preventDefault();
    const x = cual($('predA').value), y = cual($('predB').value);
    if (!x || !y) return M.say('Elige dos tropas de la lista.', true);
    location.hash = '#/predictor/' + [ids[x], ids[y]].sort().map(encodeURIComponent).join('+');
  });
}

vista.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.ir) location.hash = b.dataset.ir;
  if (b.dataset.ordenUso) { ordenUso = b.dataset.ordenUso; ver = PASO; pintarCombos(); }
  if (b.id === 'masCombos') { ver += PASO; pintarCombos(); }
  if (!$('fBuscar')) return;
  if (b.dataset.quitar) { fuera.splice(+b.dataset.quitar, 1); pintarFuera(); if (hallado) buscar(hallado.t); }
  if (b.dataset.orden) { orden = b.dataset.orden; ver = PASO; pintarBusqueda(); }
  if (b.id === 'masMezclas') { ver += PASO; pintarBusqueda(); }
});

window.MEZCLADOR_PAGINAS.predictor = predictor;
}
