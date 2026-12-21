// Arma lo que usa "Pegar captura" (web/captura.js), con el mismo código de la página corrido en Chromium:
//   web/datos/cartas.bin + cartas.json: la huella de cada carta de la enciclopedia (web/img/e<sha1>.png);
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
  const r = await p.evaluate(async ({ unidades, archivos, caps, etiquetas }) => {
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
        gs.forEach((g, j) => (ejemplos[texto[j]] ||= []).push({ carta: cap + i, v: Array.from(g.v, (x) => Math.round(x * 1000) / 1000),
          ancho: Math.round(g.ancho * 1000) / 1000, arriba: Math.round(g.arriba * 1000) / 1000 }));
      });
    }
    const fila = (n) => unidades.indexOf(n);
    const sim = (f, v) => { let s = 0, n = 0; for (let i = 0; i < refs.largo; i++) { const q = todo[f * refs.largo + i]; s += q * v[i]; n += q * q; } return s / Math.sqrt(n); };
    const puntaje = (e) => {
      let t = 0;
      for (const { img, cs, et } of datos) cs.forEach((c, i) => { if (!et[i][0].includes('|')) t += sim(fila(et[i][0]), C.huella(img, C.cajaDibujo(c, e))); });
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
      for (const [l, lista] of Object.entries(ejemplos)) otros[l] = lista.filter((e) => e.carta !== caps[datos.findIndex((d) => d.img === img)] + i);
      const r = C.leerPct(C.glifos(img, c), otros); pcts.push({ esperado: et[i][1], leido: r && r.p, seguro: r && r.seguro });
    });
    for (const l of Object.values(ejemplos)) for (const e of l) delete e.carta;
    // Aciertos con el encuadre de la página.
    const ok = [];
    for (const { img, cs, et } of datos) cs.forEach((c, i) => {
      const top = C.parecidas(refs, C.huella(img, C.cajaDibujo(c)), 3);
      ok.push({ esperado: et[i][0], top: top.map((t) => t.nombre + ' ' + t.s.toFixed(2)) });
    });
    return { pcts, bytes: Array.from(todo), informe, ejemplos, actual, mejor, ok, n: datos.reduce((a, d) => a + d.cs.length, 0) };
  }, { unidades, archivos: unidades.map(archivo), caps, etiquetas });
  await b.close(); srv.close();

  fs.writeFileSync(path.join(WEB, 'datos', 'cartas.bin'), Buffer.from(Int8Array.from(r.bytes).buffer));
  fs.writeFileSync(path.join(WEB, 'datos', 'cartas.json'), JSON.stringify({ nombres: unidades }));
  fs.writeFileSync(path.join(WEB, 'datos', 'digitos.json'), JSON.stringify(r.ejemplos));
  for (const l of r.informe) console.log('ojo: ' + l);
  for (const o of r.ok) console.log((o.top[0].startsWith(o.esperado.split('|')[0]) || o.esperado.split('|').some((x) => o.top[0].startsWith(x)) ? 'ok  ' : 'MAL ') + o.esperado + ' → ' + o.top.join(', '));
  // Lo peligroso es un % mal leído y marcado como seguro: la página no lo resaltaría.
  const malPct = r.pcts.filter((x) => x.leido !== Number(x.esperado.replace(',', '.')));
  const malSeguro = malPct.filter((x) => x.seguro);
  console.log(`% leídos bien (cada carta con los ejemplos de las demás): ${r.pcts.length - malPct.length} de ${r.pcts.length};`
    + ` mal y marcados como seguros: ${malSeguro.length}` + (malPct.length ? ' — mal: ' + JSON.stringify(malPct) : ''));
  if (malSeguro.length) process.exitCode = 1;
  console.log(`${unidades.length} cartas; ${r.n} cartas de prueba en ${caps.length} capturas; letras con ejemplos: ${Object.keys(r.ejemplos).sort().join(' ')}`);
  console.log(`encuadre de la página ${JSON.stringify(r.actual.toFixed ? r.actual.toFixed(2) : r.actual)}; mejor medido ${r.mejor.s.toFixed(2)} con ${JSON.stringify(r.mejor.e)}`);
})();
