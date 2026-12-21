// "Pegar captura" dentro de Subir mezclas: el usuario elige las dos tropas, pega la captura de "Posibles resultados" y la
// página arma la mezcla (captura.js reconoce las cartas y lee los %). Todo lo leído se puede corregir antes de subir.
{
const M = window.MEZCLADOR, W = window.W, esc = M.esc;

// Las huellas de las 558 cartas (1 MB) se bajan recién cuando hace falta, una sola vez.
let refsListas = null;
const cargarRefs = () => (refsListas ||= Promise.all([
  fetch('datos/cartas.bin').then((r) => { if (!r.ok) throw new Error(); return r.arrayBuffer(); }),
  fetch('datos/cartas.json').then((r) => r.json()),
  fetch('datos/digitos.json').then((r) => r.json()),
]).then(([bin, { nombres }, digitos]) => ({ refs: window.C.referencias(new Int8Array(bin), nombres), digitos }))
  .catch(() => { refsListas = null; throw new Error('No se pudieron bajar las cartas para reconocer. Prueba de nuevo.'); }));

async function aImagen(archivo) {
  const bmp = await createImageBitmap(archivo);
  const lienzo = document.createElement('canvas');
  lienzo.width = bmp.width; lienzo.height = bmp.height;
  const g = lienzo.getContext('2d', { willReadFrequently: true });
  g.drawImage(bmp, 0, 0);
  return { lienzo, img: { w: bmp.width, h: bmp.height, d: g.getImageData(0, 0, bmp.width, bmp.height).data } };
}

// contenedor: donde va la caja. hecho(res): muestra lo que contestó el servidor (lo mismo que al subir un archivo).
window.MEZCLADOR_PEGAR = function (contenedor, hecho) {
  const opciones = Object.values(M.datos.tropas).map((t) => t.nombre).sort((x, y) => x.localeCompare(y, 'es'));
  contenedor.innerHTML = `<div class="caja" id="pegar">
      <h3>Pegar una captura</h3>
      <p>1. Escribe las dos tropas que mezclaste.<br>2. En el juego abre <b>Posibles resultados</b> y saca una captura de pantalla
        (en Windows: <b>Win + Shift + S</b>).<br>3. Vuelve acá y pégala con <b>Ctrl + V</b>. Si los resultados ocupan dos páginas, pega las dos.</p>
      <div class="elegir dos">
        <div><label for="pA">Tropa A</label><input type="text" id="pA" list="pNombres" autocomplete="off" placeholder="Escribe un nombre"></div>
        <div class="mas" aria-hidden="true">+</div>
        <div><label for="pB">Tropa B</label><input type="text" id="pB" list="pNombres" autocomplete="off" placeholder="Escribe un nombre"></div>
      </div>
      <datalist id="pNombres">${opciones.map((n) => `<option value="${esc(n)}">`).join('')}</datalist>
      <p class="sub">¿Sin teclado o en el celular? <label class="enlace" for="pArchivo">Elige la captura desde un archivo</label>.</p>
      <input type="file" id="pArchivo" accept="image/*" multiple hidden>
      <p class="sub" id="pEstado" role="status"></p>
      <div id="pFilas"></div>
      <div id="pFin"></div>
    </div>`;
  const $ = (id) => contenedor.querySelector('#' + id);
  const filas = [];   // {lienzo, caja, t, o, p, dudas: {t, p}}

  const fila = (f, i) => `<li class="fcap${f.quitar ? ' quitada' : ''}" data-i="${i}">
      <canvas width="64" height="64" aria-hidden="true"></canvas>
      <div class="campos">
        <input type="text" list="pNombres" data-c="t" value="${esc(f.t)}" aria-label="Tropa de la carta ${i + 1}"
          class="${f.dudas.t ? 'dudosa' : ''}" placeholder="¿Qué tropa es?" ${f.quitar ? 'disabled' : ''}>
        ${f.conO ? `<input type="text" list="pNombres" data-c="o" value="${esc(f.o)}" aria-label="La otra tropa que puede ser la carta ${i + 1}"
          class="otra" placeholder="o también puede ser…" ${f.quitar ? 'disabled' : ''}>` : ''}
        ${f.dudas.t && f.t ? `<small class="aviso-c">${f.conO ? 'Tienen la misma imagen: no se sabe cuál es.' : 'No estoy seguro de la tropa: fíjate.'}</small>` : ''}
      </div>
      <input type="text" inputmode="decimal" data-c="p" value="${f.p == null ? '' : esc(String(f.p).replace('.', ','))}"
        aria-label="Porcentaje de la carta ${i + 1}" class="pct-in${f.dudas.p ? ' dudosa' : ''}" placeholder="%" ${f.quitar ? 'disabled' : ''}>
      <div class="acciones">
        ${f.quitar ? '' : `<button type="button" class="mini-b" data-otra>${f.conO ? 'Es una sola' : 'Puede ser otra'}</button>`}
        <button type="button" class="mini-b" data-quitar>${f.quitar ? 'Volver a poner' : 'Quitar'}</button>
      </div></li>`;

  function pintar() {
    if (!filas.length) { $('pFilas').innerHTML = ''; $('pFin').innerHTML = ''; return; }
    const dudosas = filas.filter((f) => !f.quitar && (f.dudas.t || f.dudas.p)).length;
    $('pFilas').innerHTML = `<p class="sub">Encontré ${filas.length} ${filas.length === 1 ? 'carta' : 'cartas'}.
        ${dudosas ? `Revisa lo marcado en amarillo (${dudosas}).` : 'Fíjate igual que todo esté bien.'}
        Puedes corregir cualquier cosa.</p><ul class="capturas">${filas.map(fila).join('')}</ul>`;
    $('pFilas').querySelectorAll('li.fcap').forEach((li) => {
      const f = filas[li.dataset.i], c = li.querySelector('canvas'), g = c.getContext('2d');
      g.drawImage(f.lienzo, f.caja.x, f.caja.y, f.caja.w, f.caja.h, 0, 0, c.width, c.height);
    });
    revisar();
  }

  function leerFilas() {
    return filas.map((f) => ({ t: f.t, o: f.conO ? f.o : '', quitar: f.quitar,
      p: f.p == null || f.p === '' ? null : Number(String(f.p).replace(',', '.').replace('%', '').trim()) }));
  }

  function revisar() {
    const r = W.deCaptura(M.datos, { a: $('pA').value, b: $('pB').value, filas: leerFilas().map((f) => ({ ...f, p: Number.isFinite(f.p) ? f.p : null })) });
    if (r.error) {
      $('pFin').innerHTML = `<p class="error" id="pError" role="alert">${esc(r.error)}</p>`;
      return;
    }
    const nuevas = r.nuevas.length ? `<p class="sub">No están en la wiki y se van a crear: ${r.nuevas.map(esc).join(', ')}.</p>` : '';
    $('pFin').innerHTML = `${nuevas}<p class="sub">Suma: ${W.fmtPct(r.suma)}${M.admin ? '' : ' · El admin lo revisa antes de publicarlo.'}</p>
      <div class="fila"><button class="main" type="button" id="pSubir">${M.admin ? 'Publicar' : 'Mandar a revisión'}</button></div>
      <p class="error" id="pError" role="alert"></p>`;
    const btn = $('pSubir');
    btn.addEventListener('click', async () => {
      btn.disabled = true; btn.textContent = 'Subiendo…';
      try {
        const res = await D.aportar(r.aporte, {});
        filas.length = 0;
        $('pA').value = ''; $('pB').value = '';   // la próxima captura es de otra mezcla
        $('pFilas').innerHTML = '';
        $('pEstado').textContent = '';
        hecho($('pFin'), res);
      } catch (err) {
        btn.disabled = false; btn.textContent = M.admin ? 'Publicar' : 'Mandar a revisión';
        $('pError').textContent = 'No se pudo subir: ' + err.message;
      }
    });
  }

  async function agregar(archivos) {
    const imagenes = [...archivos].filter((f) => f.type.startsWith('image/'));
    if (!imagenes.length) return;
    $('pEstado').textContent = 'Reconociendo las cartas…';
    try {
      const { refs, digitos } = await cargarRefs();
      let encontradas = 0;
      for (const archivo of imagenes) {
        if (archivo.size > 20 * 1024 * 1024) throw new Error('La imagen es demasiado grande.');
        const { lienzo, img } = await aImagen(archivo);
        for (const l of window.C.leer(img, refs, digitos)) {
          const [a, b] = l.top;
          const duda = l.estado === 'duda', nada = l.estado === 'desconocida';
          filas.push({ lienzo, caja: l.caja, t: nada ? '' : a.nombre, o: duda ? b.nombre : '', conO: duda,
            p: l.p, quitar: false, dudas: { t: l.estado !== 'ok', p: l.p == null } });
          encontradas++;
        }
      }
      // Leer una letra mal casi nunca deja la suma en 100 %. Si lo leído no suma 100 (±0,1), se marcan todos los %
      // que no se corrigieron a mano; si suma, solo pudo fallar algún centésimo.
      const leidas = filas.filter((f) => !f.quitar && !f.pTocado);
      const suma = leidas.reduce((t, f) => t + (typeof f.p === 'number' ? f.p : NaN), 0);
      const cuadra = Math.abs(suma - 100) <= 0.1;
      for (const f of leidas) f.dudas.p = f.p == null || !cuadra;
      $('pEstado').textContent = encontradas ? '' : 'No encontré cartas en esa imagen. Tiene que ser la pantalla "Posibles resultados" entera.';
      pintar();
    } catch (err) {
      $('pEstado').textContent = err.message || 'No se pudo leer la imagen.';
    }
  }

  const alPegar = (e) => {
    if (!contenedor.isConnected) return document.removeEventListener('paste', alPegar);
    const archivos = [...(e.clipboardData?.files || [])];
    if (!archivos.length) return;
    e.preventDefault();
    agregar(archivos);
  };
  document.addEventListener('paste', alPegar);
  $('pArchivo').addEventListener('change', (e) => { agregar(e.target.files); e.target.value = ''; });
  $('pA').addEventListener('input', () => filas.length && revisar());
  $('pB').addEventListener('input', () => filas.length && revisar());

  contenedor.addEventListener('input', (e) => {
    const li = e.target.closest('li.fcap'), c = e.target.dataset.c;
    if (!li || !c) return;
    const f = filas[li.dataset.i];
    f[c] = e.target.value;
    if (c !== 'o') { f.dudas[c] = false; e.target.classList.remove('dudosa'); }
    if (c === 'p') f.pTocado = true;
    revisar();
  });
  contenedor.addEventListener('click', (e) => {
    const li = e.target.closest('li.fcap');
    if (!li) return;
    const f = filas[li.dataset.i];
    if (e.target.closest('[data-quitar]')) { f.quitar = !f.quitar; pintar(); }
    if (e.target.closest('[data-otra]')) { f.conO = !f.conO; pintar(); }
  });
};
}
