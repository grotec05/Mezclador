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

// Lo que contestó el servidor al subir (archivo o captura).
async function hecho(donde, res) {
  if (res.nada) {
    donde.innerHTML = '<div class="caja" id="hecho"><h3>Ya está todo en la wiki</h3><p>No había nada nuevo para subir. ¡Gracias igual!</p></div>';
  } else if (res.pendiente) {
    donde.innerHTML = `<div class="caja" id="hecho"><h3>¡Gracias!</h3>
      <p>Tu aporte quedó pendiente de revisión. Cuando el admin lo apruebe, aparece en la wiki.</p></div>`;
  } else {
    donde.innerHTML = `<div class="caja" id="hecho"><h3>¡Listo, publicado!</h3><ul>
        <li>${n(res.nuevas, 'mezcla nueva', 'mezclas nuevas')}</li>
        <li>${n(res.reemplazadas || 0, 'mezcla con % nuevos', 'mezclas con % nuevos')}</li>
        <li>${n(res.tropas_nuevas, 'tropa nueva', 'tropas nuevas')}</li>
        <li>${n(res.tropas_cambiadas || 0, 'tropa con imagen o poder nuevo', 'tropas con imagen o poder nuevo')}</li>
      </ul></div>`;
    await M.recargarDatos().catch(() => {});
  }
}

// ───── Subir mezclas ─────
function subir() {
  document.title = 'Subir mezclas — Mezclador de tropas';
  if (D.modo !== 'supabase') return sinConexion();
  if (!M.yo) {
    vista.innerHTML = '<h2>Subir mezclas</h2>' + entrarCaja('Para subir mezclas tienes que entrar con tu cuenta de Discord. Para mirar no hace falta cuenta.');
    return;
  }
  vista.innerHTML = `<h2>Subir mezclas</h2>
    <div id="zonaPegar"></div>
    <h3>O desde la app del Mezclador</h3>
    <div class="caja">
      <p>1. En la app del Mezclador toca <b>Exportar catálogo</b>.<br>2. Elige acá ese archivo <b>.mezclador</b>. Antes de subir nada te muestro qué va a cambiar.</p>
      <label for="archivo">Archivo .mezclador</label>
      <input type="file" id="archivo" accept=".mezclador,.json">
    </div>
    <div id="paso"></div>`;
  const paso = document.getElementById('paso');
  window.MEZCLADOR_PEGAR(document.getElementById('zonaPegar'), hecho);
  const error = (msg) => { paso.innerHTML = `<p class="error" id="error" role="alert">${esc(msg)}</p>`; };

  document.getElementById('archivo').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 40 * 1024 * 1024) return error('El archivo es demasiado grande (máximo 40 MB).');
    let bundle;
    try { bundle = W.leerBundle(await f.text()); } catch (err) { return error(err.message); }
    const aporte = W.aAporte(bundle), r = W.resumen(M.datos, aporte);
    // Tropas que ya están y reciben imagen o poder (W.revisar sigue la misma regla que el servidor).
    const conImg = { tropas: aporte.tropas.map((t) => ({ ...t, ...(t.archivo && { img: t.archivo }) })), mezclas: [] };
    const cambiosTropa = W.revisar(M.datos, conImg).tropas.filter((t) => !t.nueva).length;
    if (!r.tropasNuevas && !r.nuevas && !r.distintas && !cambiosTropa) {
      paso.innerHTML = '<div class="caja" id="resumen"><h3>Ya está todo en la wiki</h3><p>Ese archivo no tiene nada nuevo para subir. ¡Gracias igual!</p></div>';
      return;
    }
    const lista = [
      r.tropasNuevas && `<li>${n(r.tropasNuevas, 'tropa nueva', 'tropas nuevas')}</li>`,
      cambiosTropa && `<li>${n(cambiosTropa, 'tropa con imagen o poder nuevo', 'tropas con imagen o poder nuevo')}</li>`,
      r.nuevas && `<li>${n(r.nuevas, 'mezcla nueva', 'mezclas nuevas')}</li>`,
      r.distintas && `<li>${n(r.distintas, 'mezcla con % distintos', 'mezclas con % distintos')} a los de la wiki${M.admin ? ': reemplazan a los que hay' : ''}</li>`,
      r.iguales && `<li>${n(r.iguales, 'mezcla igual', 'mezclas iguales')} a las que ya hay: no ${r.iguales === 1 ? 'cambia' : 'cambian'}</li>`,
    ].filter(Boolean).join('');
    paso.innerHTML = `<div class="caja" id="resumen"><h3>${M.admin ? 'Esto se publica al instante' : 'Esto es lo que vas a mandar'}</h3><ul>${lista}</ul>
      ${M.admin ? '' : '<p class="sub" id="aviso-revision">El admin lo revisa antes de publicarlo. Hasta entonces no aparece en la wiki.</p>'}
      <div class="fila"><button class="main" type="button" id="confirmar">${M.admin ? 'Publicar' : 'Mandar a revisión'}</button></div><p class="error" id="error" role="alert"></p></div>`;
    const btn = document.getElementById('confirmar'), texto = btn.textContent;
    btn.addEventListener('click', async () => {
      btn.disabled = true; btn.textContent = 'Subiendo…';
      try {
        const res = await D.aportar(aporte, bundle.imagenes || {});
        await hecho(paso, res);
        document.getElementById('archivo').value = '';
      } catch (err) {
        btn.disabled = false; btn.textContent = texto;
        document.getElementById('error').textContent = 'No se pudo subir: ' + err.message;
      }
    });
  });
}

// ───── Admin ─────
const resLista = (res) => (res || []).map((r) => `<li>${esc(M.nombre(r.t))}${r.o ? ' o ' + esc(M.nombre(r.o)) : ''} — ${W.fmtPct(Number(r.p))}</li>`).join('') || '<li>(no existe)</li>';
const fecha = (s) => new Date(s).toLocaleString('es');
const ESTADO = { pendiente: 'esperando revisión', aprobado: 'aprobado', rechazado: 'rechazado' };

// Una tropa como se ve en la revisión: su imagen (la de la wiki o la que trae el aporte) y su nombre.
const foto = (id, img) => {
  const src = W.imgSrc(img, D.storageBase);
  if (src) return `<div class="pic"><img src="${esc(src)}" alt="" loading="lazy"></div>`;
  return id ? M.pic(id) : '<div class="pic" aria-hidden="true">?</div>';
};
const resRevision = (res, imgs) => `<ul class="mini">${res.map((r) => `<li>${foto(r.id, r.id ? null : imgs.get(W.norm(r.nombre)))}
  <span>${esc(r.nombre)}${r.id ? '' : ' <b class="etq">nueva</b>'}${r.o ? ` o ${esc(r.o.nombre)}${r.o.id ? '' : ' <b class="etq">nueva</b>'}` : ''}</span><b class="pct">${W.fmtPct(r.p)}</b></li>`).join('')}</ul>`;

function paquete(a) {
  const rv = W.revisar(M.datos, a.datos || {});
  const imgs = new Map((a.datos?.tropas || []).filter((t) => t.img).map((t) => [W.norm(t.nombre), t.img]));
  const mezclas = rv.mezclas.map((m) => `<div class="item">
      <label><input type="checkbox" checked data-m="${m.i}"> <b>${esc(m.a)} + ${esc(m.b)}</b>
        <b class="etq">${m.estado === 'nueva' ? 'mezcla nueva' : 'cambia los %'}</b></label>
      ${m.estado === 'nueva' ? resRevision(m.res, imgs)
        : `<div class="compara"><div><b>Ahora</b><ul class="lista-simple">${resLista(m.actual)}</ul></div>
            <div><b>Propuesto</b>${resRevision(m.res, imgs)}</div></div>`}</div>`).join('');
  const tropas = rv.tropas.map((t) => `<div class="item"><label class="sin-cortar"><input type="checkbox" checked data-t="${t.i}">
      <span class="tropa">${foto(t.id, t.img)}<span><b>${esc(t.nombre)}</b>
        <b class="etq">${t.nueva ? 'tropa nueva' : [t.img && 'imagen nueva', t.poder != null && 'poder nuevo'].filter(Boolean).join(' y ')}</b>
        ${t.poder != null ? `<span class="pw">${esc(W.fmtPoder(t.poder))}</span>` : ''}</span></span></label></div>`).join('');
  const nuevasT = rv.tropas.some((t) => t.nueva);
  return `<div class="caja paquete" data-aporte="${a.id}">
    <p><b>${esc(a.autor_nombre || 'sin nombre')}</b>${a.bloqueado ? ' <b class="off">(bloqueado)</b>' : ''} · ${esc(fecha(a.creado))}</p>
    ${mezclas ? `<h4>Mezclas</h4>${mezclas}` : ''}
    ${tropas ? `<h4>Tropas</h4>${tropas}` : ''}
    ${nuevasT && mezclas ? '<p class="sub">Si apruebas una mezcla que usa una tropa nueva, la tropa se crea aunque no la marques (sin su imagen ni su poder).</p>' : ''}
    ${rv.iguales ? `<p class="sub">${n(rv.iguales, 'mezcla ya estaba igual', 'mezclas ya estaban iguales')} en la wiki.</p>` : ''}
    ${!mezclas && !tropas ? '<p class="sub">Todo lo de este aporte ya está en la wiki.</p>' : ''}
    <div class="fila acciones-rev"><button class="main" type="button" data-act="aprobarAporte" data-id="${a.id}">Aprobar lo marcado</button>
      <button type="button" class="danger" data-act="preguntarRechazo" data-id="${a.id}">Rechazar todo</button>
      <button type="button" data-act="bloquear" data-uid="${esc(a.autor)}" data-si="${a.bloqueado ? '' : '1'}">${a.bloqueado ? 'Desbloquear' : 'Bloquear'} a ${esc(a.autor_nombre || 'esta persona')}</button></div></div>`;
}

function queHizo(a) {
  const r = a.resumen || {};
  const partes = [n(r.nuevas || 0, 'mezcla nueva', 'mezclas nuevas'), n(r.tropas_nuevas || 0, 'tropa nueva', 'tropas nuevas')];
  if (r.reemplazadas) partes.push(n(r.reemplazadas, 'con % nuevos', 'con % nuevos'));
  if (r.tropas_cambiadas) partes.push(n(r.tropas_cambiadas, 'tropa con imagen o poder', 'tropas con imagen o poder'));
  if (r.pendientes) partes.push(n(r.pendientes, 'pendiente', 'pendientes'));
  const estado = ESTADO[a.estado];
  return partes.join(', ') + (estado ? ` · <b class="${a.estado === 'aprobado' ? 'ok' : 'off'}">${estado}</b>` : '')
    + (a.deshecho ? ' · <b class="off">deshecho</b>' : '');
}

// Cuánta gente entró. Los días vienen como "2026-12-25": se arman a mano para que no los corra el huso horario.
function visitas(v) {
  if (!v) return '<p class="vacio">No se pudieron cargar las visitas.</p>';
  const num = (x) => Number(x).toLocaleString('es-AR');
  const dia = (d) => new Date(d + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' });
  return `<dl class="cifras">${[['Hoy', v.hoy], ['Últimos 7 días', v.semana], ['Últimos 30 días', v.mes], ['Total', v.total]]
      .map(([t, x]) => `<div><dt>${t}</dt><dd>${num(x)}</dd></div>`).join('')}</dl>
    <p class="sub">Personas distintas, aproximado: el celular y la computadora cuentan aparte. Tus visitas no suman.</p>
    <table><tr><th>Día</th><th>Personas</th><th>Entradas</th></tr>${v.dias.map((d) =>
      `<tr><td>${esc(dia(d.dia))}</td><td>${num(d.personas)}</td><td>${num(d.entradas)}</td></tr>`).join('')}</table>`;
}

async function admin() {
  document.title = 'Admin — Mezclador de tropas';
  if (D.modo !== 'supabase') return sinConexion();
  if (!M.yo) { vista.innerHTML = '<h2>Admin</h2>' + entrarCaja('Entra con Discord para ver esta página.'); return; }
  if (!M.admin) {
    vista.innerHTML = `<h2>Admin</h2><div class="caja"><p>Esta página es solo para el admin.</p>
      <p class="sub">Si eres el dueño de la wiki, este es tu id para darte de alta: <code>${esc(M.yo.uid)}</code></p></div>`;
    return;
  }
  const [rev, pend, aps, vis] = await Promise.all([M.contarRevision(), D.pendientes(), D.aportes(), D.visitas?.().catch(() => null)]);
  vista.innerHTML = `<div id="admin"><h2>Admin</h2>
    <h3>Visitas</h3>
    <div id="visitas">${visitas(vis)}</div>
    <h3>Para revisar (${rev.length})</h3>
    <div id="revisar">${rev.length ? rev.map(paquete).join('') : '<p class="vacio">No hay nada para revisar.</p>'}</div>
    ${pend.length ? `<h3>Mezclas con % distintos de antes (${pend.length})</h3>
    <div id="pendientes">${pend.map((p) => `<div class="caja">
        <p><b>${esc(M.nombre(p.a))} + ${esc(M.nombre(p.b))}</b> · propuesto por ${esc(p.autor_nombre || 'sin nombre')} · ${esc(fecha(p.creado))}</p>
        <table><tr><th>Ahora</th><th>Propuesto</th></tr><tr><td><ul class="lista-simple">${resLista(p.actual)}</ul></td><td><ul class="lista-simple">${resLista(p.res)}</ul></td></tr></table>
        <div class="fila"><button class="main" type="button" data-act="aprobar" data-id="${p.id}">Aprobar</button>
          <button type="button" data-act="rechazar" data-id="${p.id}">Rechazar</button></div></div>`).join('')}</div>` : ''}
    <h3>Últimos aportes</h3>
    <div id="aportes">${aps.length ? `<table><tr><th>Fecha</th><th>Quién</th><th>Qué hizo</th><th></th></tr>${aps.map((a) => {
      const sePuede = !a.deshecho && a.estado !== 'pendiente' && a.estado !== 'rechazado';
      return `<tr><td>${esc(fecha(a.creado))}</td><td>${esc(a.autor_nombre || 'sin nombre')}${a.bloqueado ? ' <b class="off">(bloqueado)</b>' : ''}</td>
        <td>${queHizo(a)}</td>
        <td class="acciones">${sePuede ? `<button type="button" class="danger" data-act="preguntar" data-id="${a.id}">Deshacer</button>` : ''}
          <button type="button" data-act="bloquear" data-uid="${esc(a.autor)}" data-si="${a.bloqueado ? '' : '1'}">${a.bloqueado ? 'Desbloquear' : 'Bloquear'}</button></td></tr>`;
    }).join('')}</table>` : '<p class="vacio">Todavía no hay aportes.</p>'}</div></div>`;

  document.getElementById('admin').addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const act = b.dataset.act, id = Number(b.dataset.id);
    if (act === 'preguntar') {
      b.parentNode.innerHTML = `<span>¿Deshacer este aporte? Se borran sus mezclas y tropas nuevas, y vuelve lo que había antes.</span>
        <button type="button" class="danger" data-act="deshacer" data-id="${id}">Sí, deshacer</button>
        <button type="button" data-act="no">No</button>`;
      return;
    }
    if (act === 'preguntarRechazo') {
      b.parentNode.innerHTML = `<span>¿Rechazar todo este aporte? No se publica nada de él.</span>
        <button type="button" class="danger" data-act="rechazarAporte" data-id="${id}">Sí, rechazar</button>
        <button type="button" data-act="no">No</button>`;
      return;
    }
    if (act === 'no') return M.render();
    let marcadas;
    if (act === 'aprobarAporte') {
      const caja = b.closest('.paquete');
      marcadas = ['m', 't'].map((k) => [...caja.querySelectorAll(`input[data-${k}]:checked`)].map((x) => Number(x.dataset[k])));
      if (!marcadas[0].length && !marcadas[1].length) return M.say('No marcaste nada. Si no quieres nada de este aporte, toca Rechazar todo.', true);
    }
    b.disabled = true;
    try {
      if (act === 'aprobarAporte') { await D.aprobarAporte(id, marcadas[0], marcadas[1]); M.say('Aprobado: lo marcado ya está en la wiki.'); }
      else if (act === 'rechazarAporte') { await D.rechazarAporte(id); M.say('Aporte rechazado.'); }
      else if (act === 'aprobar') { await D.aprobar(id); M.say('Mezcla aprobada.'); }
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
