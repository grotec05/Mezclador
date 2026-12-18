// Pantallas que necesitan cuenta: Subir mezclas y Admin. Se registran en MEZCLADOR_PAGINAS (app.js).
{
const M = window.MEZCLADOR, W = window.W, esc = M.esc;
const vista = document.getElementById('vista');
const n = (k, uno, varios) => `${k} ${k === 1 ? uno : varios}`;
const entrarCaja = (texto) => `<div class="caja"><p>${texto}</p>
  <div class="fila"><button class="main" type="button" data-entrar>Entrar con Discord</button></div></div>`;
vista.addEventListener('click', (e) => {
  if (e.target.closest('[data-entrar]')) D.entrar().catch((err) => M.say(err.message, true));
});
const sinConexion = () => { vista.innerHTML = '<div class="sum"><h2>Todavía no se puede</h2><p>La web todavía no está conectada a la base de datos.</p></div>'; };

// ───── Subir mezclas ─────
function subir() {
  document.title = 'Subir mezclas — Mezclador de tropas';
  if (D.modo !== 'supabase') return sinConexion();
  if (!M.yo) {
    vista.innerHTML = '<h2>Subir mezclas</h2>' + entrarCaja('Para subir mezclas tienes que entrar con tu cuenta de Discord. Para mirar no hace falta cuenta.');
    return;
  }
  vista.innerHTML = `<h2>Subir mezclas</h2>
    <div class="caja">
      <p>1. En la app del Mezclador toca <b>Exportar catálogo</b>.<br>2. Elige acá ese archivo <b>.mezclador</b>. Antes de subir nada te muestro qué va a cambiar.</p>
      <label for="archivo">Archivo .mezclador</label>
      <input type="file" id="archivo" accept=".mezclador,.json">
    </div>
    <div id="paso"></div>`;
  const paso = document.getElementById('paso');
  const error = (msg) => { paso.innerHTML = `<p class="error" id="error" role="alert">${esc(msg)}</p>`; };

  document.getElementById('archivo').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 40 * 1024 * 1024) return error('El archivo es demasiado grande (máximo 40 MB).');
    let bundle;
    try { bundle = W.leerBundle(await f.text()); } catch (err) { return error(err.message); }
    const aporte = W.aAporte(bundle), r = W.resumen(M.datos, aporte);
    if (!r.tropasNuevas && !r.nuevas && !r.distintas) {
      paso.innerHTML = '<div class="caja" id="resumen"><h3>Ya está todo en la wiki</h3><p>Ese archivo no tiene nada nuevo para subir. ¡Gracias igual!</p></div>';
      return;
    }
    paso.innerHTML = `<div class="caja" id="resumen"><h3>Esto es lo que va a pasar</h3><ul>
        <li>${n(r.tropasNuevas, 'tropa nueva', 'tropas nuevas')}</li>
        <li>${n(r.nuevas, 'mezcla nueva', 'mezclas nuevas')}: ${r.nuevas === 1 ? 'se publica' : 'se publican'} al instante</li>
        <li>${n(r.iguales, 'mezcla igual', 'mezclas iguales')} a las que ya hay: ${r.iguales === 1 ? 'no cambia' : 'no cambian'}</li>
        <li>${n(r.distintas, 'mezcla con % distintos', 'mezclas con % distintos')}: ${r.distintas === 1 ? 'queda pendiente hasta que el admin la revise' : 'quedan pendientes hasta que el admin las revise'}</li>
      </ul><div class="fila"><button class="main" type="button" id="confirmar">Subir</button></div><p class="error" id="error" role="alert"></p></div>`;
    const btn = document.getElementById('confirmar');
    btn.addEventListener('click', async () => {
      btn.disabled = true; btn.textContent = 'Subiendo…';
      try {
        const res = await D.aportar(aporte, bundle.imagenes || {});
        paso.innerHTML = `<div class="caja" id="hecho"><h3>¡Listo, gracias!</h3><ul>
            <li>${n(res.nuevas, 'mezcla nueva publicada', 'mezclas nuevas publicadas')}</li>
            <li>${n(res.tropas_nuevas, 'tropa nueva', 'tropas nuevas')}</li>
            <li>${n(res.pendientes, 'mezcla quedó pendiente', 'mezclas quedaron pendientes')} de revisión</li>
            <li>${n(res.iguales, 'mezcla ya estaba igual', 'mezclas ya estaban iguales')}</li>
          </ul></div>`;
        document.getElementById('archivo').value = '';
        await M.recargarDatos().catch(() => {});
      } catch (err) {
        btn.disabled = false; btn.textContent = 'Subir';
        document.getElementById('error').textContent = 'No se pudo subir: ' + err.message;
      }
    });
  });
}

// ───── Admin ─────
const resLista = (res) => (res || []).map((r) => `<li>${esc(M.nombre(r.t))} — ${W.fmtPct(Number(r.p))}</li>`).join('') || '<li>(no existe)</li>';
const fecha = (s) => new Date(s).toLocaleString('es');

async function admin() {
  document.title = 'Admin — Mezclador de tropas';
  if (D.modo !== 'supabase') return sinConexion();
  if (!M.yo) { vista.innerHTML = '<h2>Admin</h2>' + entrarCaja('Entra con Discord para ver esta página.'); return; }
  if (!M.admin) {
    vista.innerHTML = `<h2>Admin</h2><div class="caja"><p>Esta página es solo para el admin.</p>
      <p class="sub">Si eres el dueño de la wiki, este es tu id para darte de alta: <code>${esc(M.yo.uid)}</code></p></div>`;
    return;
  }
  const [pend, aps] = await Promise.all([D.pendientes(), D.aportes()]);
  vista.innerHTML = `<div id="admin"><h2>Admin</h2>
    <h3>Pendientes (${pend.length})</h3>
    <div id="pendientes">${pend.length ? pend.map((p) => `<div class="caja">
        <p><b>${esc(M.nombre(p.a))} + ${esc(M.nombre(p.b))}</b> · propuesto por ${esc(p.autor_nombre || 'sin nombre')} · ${esc(fecha(p.creado))}</p>
        <table><tr><th>Ahora</th><th>Propuesto</th></tr><tr><td><ul class="lista-simple">${resLista(p.actual)}</ul></td><td><ul class="lista-simple">${resLista(p.res)}</ul></td></tr></table>
        <div class="fila"><button class="main" type="button" data-act="aprobar" data-id="${p.id}">Aprobar</button>
          <button type="button" data-act="rechazar" data-id="${p.id}">Rechazar</button></div></div>`).join('')
      : '<p class="vacio">No hay pendientes.</p>'}</div>
    <h3>Últimos aportes</h3>
    <div id="aportes">${aps.length ? `<table><tr><th>Fecha</th><th>Quién</th><th>Qué hizo</th><th></th></tr>${aps.map((a) => {
      const r = a.resumen || {};
      return `<tr><td>${esc(fecha(a.creado))}</td><td>${esc(a.autor_nombre || 'sin nombre')}${a.bloqueado ? ' <b class="off">(bloqueado)</b>' : ''}</td>
        <td>${n(r.nuevas || 0, 'mezcla nueva', 'mezclas nuevas')}, ${n(r.tropas_nuevas || 0, 'tropa nueva', 'tropas nuevas')}, ${n(r.pendientes || 0, 'pendiente', 'pendientes')}${a.deshecho ? ' · <b class="off">deshecho</b>' : ''}</td>
        <td class="acciones">${a.deshecho ? '' : `<button type="button" class="danger" data-act="preguntar" data-id="${a.id}">Deshacer</button>`}
          <button type="button" data-act="bloquear" data-uid="${esc(a.autor)}" data-si="${a.bloqueado ? '' : '1'}">${a.bloqueado ? 'Desbloquear' : 'Bloquear'}</button></td></tr>`;
    }).join('')}</table>` : '<p class="vacio">Todavía no hay aportes.</p>'}</div></div>`;

  document.getElementById('admin').addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const act = b.dataset.act, id = Number(b.dataset.id);
    if (act === 'preguntar') {
      b.parentNode.innerHTML = `<span>¿Deshacer este aporte? Se borran sus mezclas y tropas nuevas.</span>
        <button type="button" class="danger" data-act="deshacer" data-id="${id}">Sí, deshacer</button>
        <button type="button" data-act="no">No</button>`;
      return;
    }
    if (act === 'no') return M.render();
    b.disabled = true;
    try {
      if (act === 'aprobar') { await D.aprobar(id); M.say('Mezcla aprobada.'); }
      else if (act === 'rechazar') { await D.rechazar(id); M.say('Pendiente rechazado.'); }
      else if (act === 'deshacer') { await D.deshacer(id); M.say('Aporte deshecho.'); }
      else if (act === 'bloquear') { const si = !!b.dataset.si; await D.bloquear(b.dataset.uid, si); M.say(si ? 'Usuario bloqueado.' : 'Usuario desbloqueado.'); }
      await M.recargarDatos().catch(() => {});
      M.render();
    } catch (err) { b.disabled = false; M.say('No se pudo: ' + err.message, true); }
  });
}

Object.assign(window.MEZCLADOR_PAGINAS, { subir, admin });
}
