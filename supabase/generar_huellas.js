// Arma lo que usa "Pegar captura" (web/captura.js), con el mismo código de la página corrido en Chromium:
//   web/datos/cartas.bin + cartas.json: la huella de cada carta de la enciclopedia (web/img/e<sha1>.png), y al final
//     huellas extra sacadas de las capturas, para tropas cuyo dibujo en los resultados no es el de la enciclopedia;
//   web/datos/digitos.json: ejemplos de cada letra del % sacados de capturas reales (.capturas/resultados + capturas.json).
// También mide el encuadre (C.ENCUADRE) con esas capturas y avisa si conviene cambiarlo.
// Uso: node supabase/generar_huellas.js   (después de generar_semilla.py)
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..'), WEB = path.join(RAIZ, 'web'), CAPS = path.join(RAIZ, '.capturas', 'resultados');
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

const unidades = fs.readFileSync(path.join(RAIZ, 'app', 'catalogo', 'enciclopedia.tsv'), 'utf8').split('\n')
  .filter((l) => l.trim() && !l.startsWith('#')).map((l) => l.split('\t')[2]);
if (unidades.length !== 558) throw new Error(unidades.length + ' unidades');
const archivo = (n) => 'img/e' + crypto.createHash('sha1').update(norm(n)).digest('hex').slice(0, 10) + '.png';
for (const n of unidades) if (!fs.existsSync(path.join(WEB, archivo(n)))) throw new Error('falta ' + archivo(n) + ' (' + n + ')');
const etiquetas = JSON.parse(fs.readFileSync(path.join(__dirname, 'capturas.json'), 'utf8'));
const caps = Object.keys(etiquetas).filter((k) => k !== 'nota' && fs.existsSync(path.join(CAPS, k)));

const srv = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const f = u.startsWith('/_caps/') ? path.join(CAPS, path.basename(u)) : path.join(WEB, path.normalize(u));
  if (u === '/') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html><script src="captura.js"></script>'); }
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200); fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch(), p = await b.newPage();
  await p.goto(`http://127.0.0.1:${srv.address().port}/`);
  const r = await p.evaluate(async ({ unidades, archivos, caps, etiquetas, SINTETICOS }) => {
    const leerImg = async (url) => {
      const bmp = await createImageBitmap(await (await fetch(url)).blob());
      const c = new OffscreenCanvas(bmp.width, bmp.height), g = c.getContext('2d');
      g.drawImage(bmp, 0, 0);
      return { w: bmp.width, h: bmp.height, d: g.getImageData(0, 0, bmp.width, bmp.height).data };
    };
    // 1. Huellas de las cartas.
    const filas = [];
    for (const a of archivos) {
      const img = await leerImg(a);
      const k = img.w / 81;
      filas.push(C.aBytes(C.huella(img, C.ZONA.map((z) => z * k))));
    }
    const todo = new Int8Array(filas.length * filas[0].length);
    filas.forEach((f, i) => todo.set(f, i * f.length));
    const refs = C.referencias(todo, unidades);
    // 2. Capturas: encuadre, aciertos y ejemplos de letras.
    const informe = [], ejemplos = {};
    let sinteticosMal = 0;
    const datos = [];
    for (const cap of caps) {
      const img = await leerImg('/_caps/' + cap), cs = C.cartas(img), et = etiquetas[cap];
      if (cs.length !== et.length) { informe.push(`${cap}: ${cs.length} cartas y ${et.length} etiquetas`); continue; }
      datos.push({ img, cs, et });
      cs.forEach((c, i) => {
        const gs = C.glifos(img, c);
        let texto = et[i][1];
        if (gs && gs.length === texto.length - 1) texto = texto.replace(',', ''); // coma tenue que no se vio
        if (!gs || gs.length !== texto.length) { informe.push(`${cap} carta ${i + 1}: ${gs ? gs.length : 0} letras para "${texto}"`); return; }
        gs.forEach((g, j) => (ejemplos[texto[j]] ||= []).push({ carta: cap + i, cap, v: Array.from(g.v, (x) => Math.round(x * 100) / 100),
          ancho: Math.round(g.ancho * 1000) / 1000, arriba: Math.round(g.arriba * 1000) / 1000 }));
      });
    }
    // Ejemplos dibujados: cada dígito con una letra parecida a la del juego, sobre un cartel como el de las capturas.
    // Así hay ejemplos de todos los dígitos aunque no hayan salido en ninguna captura.
    if (SINTETICOS) {
      const textos = ['10,23', '45,67', '89,01', '23,45', '67,89', '98,76', '54,32', '31,59', '76,04'];
      for (const fuente of ['Liberation Sans', 'DejaVu Sans']) for (const tam of [12, 12.5, 13]) for (const dx of [0, 0.33, 0.66])
        for (const fondo of ['rgb(122,154,42)', 'rgb(48,152,44)']) for (const borroso of [0, 0.7]) for (const texto of textos) {
          const cv = new OffscreenCanvas(200, 160), g = cv.getContext('2d');
          g.fillStyle = 'rgb(240,230,200)'; g.fillRect(0, 0, 200, 160);
          g.fillStyle = '#fff'; g.fillRect(40, 30, 107, 104);
          g.fillStyle = fondo;
          g.beginPath(); g.roundRect(93, 32, 52, 15, 7); g.fill();
          // Las capturas del celular salen achicadas y borrosas.
          g.filter = borroso ? `blur(${borroso}px)` : 'none';
          g.fillStyle = '#fff'; g.font = `bold ${tam}px "${fuente}"`; g.textBaseline = 'alphabetic';
          g.fillText(texto + ' %', 97 + dx, 44);
          const img = { w: 200, h: 160, d: g.getImageData(0, 0, 200, 160).data };
          const gs = C.glifos(img, { x: 40, y: 30, w: 107, h: 104 });
          let t = texto;
          if (gs && gs.length === t.length - 1) t = t.replace(',', '');
          if (!gs || gs.length !== t.length) { sinteticosMal++; continue; }
          gs.forEach((gl, j) => (ejemplos[t[j]] ||= []).push({ cap: 'dibujado', v: Array.from(gl.v, (x) => Math.round(x * 100) / 100),
            ancho: Math.round(gl.ancho * 1000) / 1000, arriba: Math.round(gl.arriba * 1000) / 1000 }));
        }
      informe.push(`ejemplos dibujados que no se pudieron separar en letras: ${sinteticosMal}`);
    }
    const fila = (n) => unidades.indexOf(n);
    // Cartas que la enciclopedia no reconoce (otro dibujo): su huella se agrega como referencia extra con su nombre.
    const extras = [];
    for (const { img, cs, et } of datos) cs.forEach((c, i) => {
      if (et[i][0].includes('|')) return;
      const v = C.huella(img, C.cajaDibujo(c)), top = C.parecidas(refs, v, 1)[0];
      if (top.nombre !== et[i][0] || top.s < C.SEGURO) { extras.push({ nombre: et[i][0], v: C.aBytes(v), img, c }); informe.push(`referencia extra: ${et[i][0]} (la enciclopedia daba ${top.nombre} ${top.s.toFixed(2)})`); }
    });
    const esExtra = (img, c) => extras.some((x) => x.img === img && x.c === c);
    const sim = (f, v) => { let s = 0, n = 0; for (let i = 0; i < refs.largo; i++) { const q = todo[f * refs.largo + i]; s += q * v[i]; n += q * q; } return s / Math.sqrt(n); };
    const puntaje = (e) => {
      let t = 0;
      for (const { img, cs, et } of datos) cs.forEach((c, i) => { if (!et[i][0].includes('|') && !esExtra(img, c)) t += sim(fila(et[i][0]), C.huella(img, C.cajaDibujo(c, e))); });
      return t;
    };
    let mejor = { e: C.ENCUADRE, s: puntaje(C.ENCUADRE) };
    const actual = mejor.s;
    for (let k = 0.7; k <= 0.95; k += 0.025) for (let dx = -0.05; dx <= 0.05; dx += 0.01) for (let dy = -0.05; dy <= 0.05; dy += 0.01) {
      const e = { k, dx, dy }, s = puntaje(e);
      if (s > mejor.s) mejor = { e, s };
    }
    // Lectura del %: cada carta se lee con los ejemplos de las demás.
    const pcts = [];
    for (const { img, cs, et } of datos) cs.forEach((c, i) => {
      const otros = {};
      for (const [l, lista] of Object.entries(ejemplos)) otros[l] = lista.filter((e) => e.cap !== caps[datos.findIndex((d) => d.img === img)]);
      pcts.push({ cap: datos.indexOf(datos.find((d) => d.img === img)), esperado: et[i][1], leido: C.CORTES.reduce((r, k) => r ?? C.leerPct(C.glifos(img, c, k), otros), null) });
    });
    for (const l of Object.values(ejemplos)) for (const e of l) { delete e.carta; delete e.cap; }
    // Aciertos con el encuadre de la página, solo con la enciclopedia (las extras se reconocerían a sí mismas).
    const ok = [];
    for (const { img, cs, et } of datos) cs.forEach((c, i) => {
      if (esExtra(img, c)) return;
      const top = C.parecidas(refs, C.huella(img, C.cajaDibujo(c)), 3);
      ok.push({ esperado: et[i][0], top: top.map((t) => t.nombre + ' ' + t.s.toFixed(2)) });
    });
    const conExtras = new Int8Array(todo.length + extras.length * refs.largo);
    conExtras.set(todo);
    extras.forEach((x, i) => conExtras.set(x.v, todo.length + i * refs.largo));
    return { pcts, bytes: Array.from(conExtras), nombres: [...unidades, ...extras.map((x) => x.nombre)], informe, ejemplos, actual, mejor, ok, n: datos.reduce((a, d) => a + d.cs.length, 0) };
  }, { unidades, archivos: unidades.map(archivo), caps, etiquetas, SINTETICOS: process.env.SINTETICOS !== '0' });
  await b.close(); srv.close();

  fs.writeFileSync(path.join(WEB, 'datos', 'cartas.bin'), Buffer.from(Int8Array.from(r.bytes).buffer));
  fs.writeFileSync(path.join(WEB, 'datos', 'cartas.json'), JSON.stringify({ nombres: r.nombres }));
  fs.writeFileSync(path.join(WEB, 'datos', 'digitos.json'), JSON.stringify(r.ejemplos));
  for (const l of r.informe) console.log('ojo: ' + l);
  for (const o of r.ok) console.log((o.top[0].startsWith(o.esperado.split('|')[0]) || o.esperado.split('|').some((x) => o.top[0].startsWith(x)) ? 'ok  ' : 'MAL ') + o.esperado + ' → ' + o.top.join(', '));
  // Lo peligroso: una captura cuyos % leídos suman 100 (la página no marcaría nada) con algún % errado por más de 0,1.
  const malPct = r.pcts.filter((x) => x.leido !== Number(x.esperado.replace(',', '.')));
  const porCap = new Map();
  for (const x of r.pcts) (porCap.get(x.cap) || porCap.set(x.cap, []).get(x.cap)).push(x);
  const sinAviso = [...porCap.values()].filter((l) => l.every((x) => x.leido != null)
    && Math.abs(l.reduce((t, x) => t + x.leido, 0) - 100) <= 0.1
    && l.some((x) => Math.abs(x.leido - Number(x.esperado.replace(',', '.'))) > 0.1)).length;
  console.log(`% leídos bien (cada captura con los ejemplos de las otras): ${r.pcts.length - malPct.length} de ${r.pcts.length};`
    + ` capturas que suman 100 con un % mal (no se avisaría): ${sinAviso}` + (malPct.length ? ' — mal: ' + JSON.stringify(malPct.map((x) => x.esperado + '→' + x.leido)) : ''));
  if (sinAviso) process.exitCode = 1;
  console.log(`${unidades.length} cartas; ${r.n} cartas de prueba en ${caps.length} capturas; letras con ejemplos: ${Object.keys(r.ejemplos).sort().join(' ')}`);
  console.log(`encuadre de la página ${JSON.stringify(r.actual.toFixed ? r.actual.toFixed(2) : r.actual)}; mejor medido ${r.mejor.s.toFixed(2)} con ${JSON.stringify(r.mejor.e)}`);
})();
