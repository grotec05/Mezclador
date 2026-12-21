// Reconoce la pantalla "Posibles resultados" del juego: dónde están las cartas, qué tropa es cada una y qué % dice.
// Global C en la página; módulo en las pruebas de Node. Una imagen es {w, h, d} con d = RGBA (como getImageData).
(function (root) {
  const N = 32;                 // lado de la huella de cada dibujo
  const ZONA = [4, 18, 77, 66]; // parte de la carta de la enciclopedia (81 px) que se compara: debajo del cartel del poder
  // Qué parte de la carta de resultados equivale a ZONA. Calibrado con capturas reales (ver supabase/generar_huellas.js).
  const ENCUADRE = { k: 0.8, dx: -0.02, dy: 0 };
  const SEGURO = 0.6, EMPATE = 0.04;
  const CORTES = [150, 130, 115]; // qué tan claro (azul) tiene que ser un píxel para ser letra; se prueban en orden

  const px = (img, x, y) => (y * img.w + x) * 4;

  // Las cartas son rectángulos blancos casi cuadrados sobre el fondo beige. Devuelve [{x, y, w, h}] en orden de lectura.
  function cartas(img) {
    const { w, h, d } = img;
    const blanco = new Uint8Array(w * h);
    for (let i = 0, j = 0; j < w * h; i += 4, j++) blanco[j] = d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235 ? 1 : 0;
    const visto = new Uint8Array(w * h), pila = new Int32Array(w * h), out = [];
    for (let s = 0; s < w * h; s++) {
      if (!blanco[s] || visto[s]) continue;
      let n = 0, top = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
      pila[top++] = s; visto[s] = 1;
      while (top) {
        const p = pila[--top], x = p % w, y = (p - x) / w;
        n++;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x > 0 && blanco[p - 1] && !visto[p - 1]) { visto[p - 1] = 1; pila[top++] = p - 1; }
        if (x < w - 1 && blanco[p + 1] && !visto[p + 1]) { visto[p + 1] = 1; pila[top++] = p + 1; }
        if (y > 0 && blanco[p - w] && !visto[p - w]) { visto[p - w] = 1; pila[top++] = p - w; }
        if (y < h - 1 && blanco[p + w] && !visto[p + w]) { visto[p + w] = 1; pila[top++] = p + w; }
      }
      const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
      if (cw >= w * 0.05 && cw <= w * 0.4 && ch / cw > 0.8 && ch / cw < 1.2 && n > cw * ch * 0.12) out.push({ x: x0, y: y0, w: cw, h: ch });
    }
    // Orden de lectura: filas (cartas con el centro a menos de media carta de altura), y en cada fila de izquierda a derecha.
    out.sort((a, b) => a.y - b.y);
    const filas = [];
    for (const c of out) {
      const f = filas.find((l) => Math.abs(l[0].y - c.y) < c.h / 2);
      if (f) f.push(c); else filas.push([c]);
    }
    filas.forEach((f) => f.sort((a, b) => a.x - b.x));
    // Una carta elegida tiene borde dorado y no se ve blanca. Las cartas van en una grilla pareja: un lugar vacío de la
    // grilla donde hay un cartel de % (verde, naranja o rojo) también es una carta.
    const pasos = filas.flatMap((f) => f.slice(1).map((c, i) => c.x - f[i].x)).sort((a, b) => a - b);
    if (out.length && pasos.length) {
      const paso = pasos[pasos.length >> 1], w0 = out[0].w;
      const lugar = (x, y, ref) => ({ x: Math.round(x), y: ref.y, w: ref.w, h: ref.h });
      for (const f of filas) {
        const nuevas = [];
        // Huecos en el medio, y lugares a la izquierda de la primera y a la derecha de la última.
        for (let i = 1; i < f.length; i++) for (let x = f[i - 1].x + paso; x < f[i].x - paso / 2; x += paso) nuevas.push(lugar(x, 0, f[i]));
        for (let x = f[0].x - paso, k = 0; x >= 0 && k < 8; x -= paso, k++) nuevas.push(lugar(x, 0, f[0]));
        for (let x = f[f.length - 1].x + paso, k = 0; x + w0 <= w && k < 8; x += paso, k++) nuevas.push(lugar(x, 0, f[f.length - 1]));
        for (const c of nuevas) if (c.x >= 0 && c.x + c.w <= w && tieneCartel(img, c)) f.push(c);
        f.sort((a, b) => a.x - b.x);
      }
    }
    return filas.flat();
  }
  // ¿Hay un cartel de % (verde, naranja o rojo, como en glifos) arriba a la derecha de esta caja?
  function tieneCartel(img, c) {
    let n = 0, t = 0;
    for (let y = Math.round(c.y); y < Math.round(c.y + c.h * 0.14); y++) for (let x = Math.round(c.x + c.w * 0.5); x < Math.round(c.x + c.w * 0.98); x++) {
      const q = px(img, x, y), r = img.d[q], g = img.d[q + 1], b = img.d[q + 2];
      t++;
      if ((g > r + 10 && g > b + 50 && r > 0.6 * g) || (g > 1.8 * r && g > 1.8 * b && g > 110)
        || (r > g + 40 && g > b + 50 && b < 100 && r > 150) || (r > 140 && r > 2.5 * g && r > 2.5 * b)) n++;
    }
    return n > t * 0.35;
  }

  // Promedio de luminancia en una grilla n×n sobre la caja [x0, y0, x1, y1] (con partes de píxel).
  function gris(img, caja, n) {
    const [x0, y0, x1, y1] = caja, sx = (x1 - x0) / n, sy = (y1 - y0) / n;
    const out = new Float64Array(n * n);
    for (let j = 0; j < n; j++) {
      const ya = y0 + j * sy, yb = ya + sy;
      for (let i = 0; i < n; i++) {
        const xa = x0 + i * sx, xb = xa + sx;
        let suma = 0, peso = 0;
        for (let y = Math.max(0, Math.floor(ya)); y < Math.min(img.h, Math.ceil(yb)); y++) {
          const wy = Math.min(yb, y + 1) - Math.max(ya, y);
          for (let x = Math.max(0, Math.floor(xa)); x < Math.min(img.w, Math.ceil(xb)); x++) {
            const wx = Math.min(xb, x + 1) - Math.max(xa, x), p = px(img, x, y), k = wx * wy;
            suma += k * (0.299 * img.d[p] + 0.587 * img.d[p + 1] + 0.114 * img.d[p + 2]);
            peso += k;
          }
        }
        out[j * n + i] = peso ? suma / peso : 0;
      }
    }
    return out;
  }

  // Huella de un dibujo: gris con el contraste igualado (así una carta en color se parece a su versión gris) más sus bordes.
  function huella(img, caja) {
    const g = gris(img, caja, N), m = N * N;
    const orden = Array.from(g.keys()).sort((a, b) => g[a] - g[b]);
    const eq = new Float64Array(m);
    for (let r = 0; r < m;) {
      let s = r;
      while (s + 1 < m && g[orden[s + 1]] === g[orden[r]]) s++;
      for (let k = r; k <= s; k++) eq[orden[k]] = (r + s) / 2 / (m - 1);
      r = s + 1;
    }
    const v = new Float64Array(2 * m), en = (x, y) => eq[Math.min(N - 1, Math.max(0, y)) * N + Math.min(N - 1, Math.max(0, x))];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      v[y * N + x] = eq[y * N + x];
      v[m + y * N + x] = 2 * (Math.abs(en(x + 1, y) - en(x - 1, y)) + Math.abs(en(x, y + 1) - en(x, y - 1)));
    }
    return normal(v);
  }
  function normal(v) {
    let media = 0;
    for (const x of v) media += x;
    media /= v.length;
    let n = 0;
    for (let i = 0; i < v.length; i++) { v[i] -= media; n += v[i] * v[i]; }
    n = Math.sqrt(n) || 1;
    for (let i = 0; i < v.length; i++) v[i] /= n;
    return v;
  }

  // La caja del dibujo de una carta de resultados que equivale a ZONA en la carta de la enciclopedia.
  function cajaDibujo(c, e = ENCUADRE) {
    const k = (c.w * e.k) / 81, cx = c.x + c.w / 2 + e.dx * c.w, cy = c.y + c.h / 2 + e.dy * c.w;
    return [cx - (40.5 - ZONA[0]) * k, cy - (40.5 - ZONA[1]) * k, cx + (ZONA[2] - 40.5) * k, cy + (ZONA[3] - 40.5) * k];
  }

  // Las huellas de referencia vienen en un Int8Array (una fila por carta de la enciclopedia).
  function referencias(bytes, nombres) {
    const largo = 2 * N * N, filas = nombres.length;
    if (bytes.length !== largo * filas) throw new Error('Las huellas de las cartas no coinciden con la lista de nombres.');
    return { nombres, filas, largo, datos: bytes };
  }
  function parecidas(refs, v, cuantas = 3) {
    const s = new Float64Array(refs.filas);
    for (let f = 0; f < refs.filas; f++) {
      let suma = 0, n = 0;
      const o = f * refs.largo;
      for (let i = 0; i < refs.largo; i++) { const q = refs.datos[o + i]; suma += q * v[i]; n += q * q; }
      s[f] = suma / (Math.sqrt(n) || 1);
    }
    // Una tropa puede tener más de una referencia (la de la enciclopedia y alguna sacada de capturas): cuenta la mejor.
    const out = [], vistos = new Set();
    for (const f of Array.from(s.keys()).sort((a, b) => s[b] - s[a])) {
      if (vistos.has(refs.nombres[f])) continue;
      vistos.add(refs.nombres[f]);
      out.push({ nombre: refs.nombres[f], s: s[f] });
      if (out.length === cuantas) break;
    }
    return out;
  }
  // Pasa una huella a bytes (para guardar las referencias).
  const aBytes = (v) => {
    let mx = 0;
    for (const x of v) mx = Math.max(mx, Math.abs(x));
    return Int8Array.from(v, (x) => Math.round((x / (mx || 1)) * 127));
  };

  // ───── El % del cartel de color (arriba a la derecha de la carta) ─────
  // Devuelve los "glifos" del número (sin el %): cada letra clara dentro del cartel, como huella chica (8×12) para comparar.
  function glifos(img, c, corte = CORTES[0]) {
    const X0 = Math.round(c.x + c.w * 0.4), X1 = Math.min(img.w - 1, Math.round(c.x + c.w * 1.02));
    const Y0 = Math.max(0, Math.round(c.y - c.h * 0.03)), Y1 = Math.min(img.h - 1, Math.round(c.y + c.h * 0.25));
    const W = X1 - X0 + 1, H = Y1 - Y0 + 1, en = (x, y) => (y - Y0) * W + (x - X0);
    const d = img.d, p = (x, y) => px(img, x, y);
    // El cartel es verde oliva, verde vivo (% altos), naranja (% medios) o rojo (resultados raros, como 0,43 %). Los
    // colores que no son el oliva se buscan solo arriba de todo, donde está el cartel, para no confundirlos con el dibujo.
    const verde = new Uint8Array(W * H), vivo = new Uint8Array(W * H), naranja = new Uint8Array(W * H), rojo = new Uint8Array(W * H);
    const arriba = c.y + c.h * 0.17;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const q = p(x, y), r = d[q], g = d[q + 1], b = d[q + 2], k = en(x, y);
      verde[k] = g > r + 10 && g > b + 50 && r > 0.6 * g ? 1 : 0;
      if (y > arriba) continue;
      vivo[k] = g > 1.8 * r && g > 1.8 * b && g > 110 ? 1 : 0;
      naranja[k] = r > g + 40 && g > b + 50 && b < 100 && r > 150 ? 1 : 0;
      rojo[k] = r > 140 && r > 2.5 * g && r > 2.5 * b ? 1 : 0;
    }
    // Manchas de un color (con o sin diagonales).
    const comps = (mask, ocho) => {
      const visto = new Uint8Array(W * H), out = [];
      for (let s = 0; s < W * H; s++) {
        if (!mask[s] || visto[s]) continue;
        const pila = [s], ps = []; visto[s] = 1;
        while (pila.length) {
          const q = pila.pop(), x = q % W, y = (q - x) / W;
          ps.push(q);
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            if ((!dx && !dy) || (!ocho && dx && dy)) continue;
            const nx = x + dx, ny = y + dy, n = ny * W + nx;
            if (nx >= 0 && nx < W && ny >= 0 && ny < H && mask[n] && !visto[n]) { visto[n] = 1; pila.push(n); }
          }
        }
        out.push(ps);
      }
      return out;
    };
    // De las manchas de los cuatro colores, la más grande que tenga forma de cartel: ancho, bajito y arriba de la carta.
    const forma = (ps) => {
      let x0 = W, x1 = 0, y0 = H, y1 = 0;
      for (const q of ps) { const x = q % W, y = (q - x) / W; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      return ps.length >= 40 && x1 - x0 + 1 >= c.w * 0.25 && y1 - y0 + 1 <= c.h * 0.24 && y0 + Y0 <= c.y + c.h * 0.1;
    };
    const cartel = [verde, vivo, naranja, rojo].flatMap((m) => comps(m, false)).filter(forma).sort((a, b) => b.length - a.length)[0];
    if (!cartel) return null;
    // Por fila, de dónde a dónde va el color del cartel: las letras están adentro.
    const izq = new Int32Array(H).fill(W), der = new Int32Array(H).fill(-1);
    for (const q of cartel) { const x = q % W, y = (q - x) / W; if (x < izq[y]) izq[y] = x; if (x > der[y]) der[y] = x; }
    // Letras: más claras que el cartel (que casi no tiene azul). En capturas borrosas (del celular) las letras son menos
    // claras: leer() prueba con cortes más bajos si con el normal no sale un número.
    const adentro = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = izq[y] + 2; x < der[y] - 1; x++) {
      const q = p(x + X0, y + Y0);
      if (d[q + 2] > corte && d[q + 1] > corte + 20) adentro[y * W + x] = 1;
    }
    // Letras: manchas claras; las que se superponen a lo ancho son la misma (el % tiene tres partes).
    const caja = (ps) => {
      let x0 = W, x1 = 0, y0 = H, y1 = 0;
      for (const q of ps) { const x = q % W, y = (q - x) / W; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      return { x0, x1, y0, y1, ps };
    };
    const gs = comps(adentro, true).filter((ps) => ps.length >= 2).map(caja).sort((a, b) => a.x0 - b.x0);
    let juntas = [];
    for (const g of gs) {
      const u = juntas[juntas.length - 1];
      if (u && g.x0 <= u.x1) juntas[juntas.length - 1] = caja(u.ps.concat(g.ps));
      else juntas.push(g);
    }
    if (juntas.length < 2) return null;
    // Una manchita al principio (el borde del cartel) no es una letra.
    {
      const alto0 = Math.max(...juntas.map((g) => g.y1 - g.y0 + 1));
      while (juntas.length > 2 && juntas[0].y1 - juntas[0].y0 + 1 < alto0 * 0.5) juntas.shift();
    }
    // El % es la última mancha (más ancha que un número). Si quedó pegado a un número, se le saca solo el ancho del %.
    const fy0 = Math.min(...juntas.map((g) => g.y0)), fy1 = Math.max(...juntas.map((g) => g.y1)), alto = fy1 - fy0 + 1;
    const ult = juntas.pop();
    if ((ult.x1 - ult.x0 + 1) / alto > 1.6) {
      const resto = ult.ps.filter((q) => (q % W) < ult.x1 - Math.round(1.2 * alto));
      if (resto.length) juntas.push(caja(resto));
    }
    // Dos números que se tocan por un píxel: más anchos que un número. Se cortan por la columna con menos letra.
    const partir = (g) => {
      const w = g.x1 - g.x0 + 1;
      if (w / alto <= 0.8) return [g];
      // Por columna: cuánta letra hay, con el brillo de verdad (no solo sí/no), y en cuántas filas. El hueco entre dos
      // números casi no tiene letra de arriba a abajo; el agujero de un 0 sí (arriba y abajo). Si ninguna columna está
      // casi vacía, se corta igual solo si es claramente ancho para un número.
      const n = new Float64Array(w), filas = new Int32Array(w);
      for (let x = 0; x < w; x++) for (let y = fy0; y <= fy1; y++) {
        const v = d[p(x + g.x0 + X0, y + Y0) + 2];
        n[x] += Math.max(0, v - 90);
        if (adentro[y * W + x + g.x0]) filas[x]++;
      }
      const centro = (w - 1) / 2;
      let m = -1;
      for (const vale of [(i) => filas[i] <= 1, () => w / alto > 1.05]) {
        for (let i = 2; i < w - 2; i++) if (vale(i) && (m < 0 || n[i] < n[m] - 1e-9 || (Math.abs(n[i] - n[m]) < 1e-9 && Math.abs(i - centro) < Math.abs(m - centro)))) m = i;
        if (m >= 0) break;
      }
      if (m < 0) return [g];
      const a = g.ps.filter((q) => (q % W) - g.x0 < m), b = g.ps.filter((q) => (q % W) - g.x0 > m);
      return a.length && b.length ? [...partir(caja(a)), ...partir(caja(b))] : [g];
    };
    juntas = juntas.flatMap(partir);
    if (!juntas.length) return null;
    return juntas.map((g) => ({
      x0: g.x0 + X0, x1: g.x1 + X0, ancho: (g.x1 - g.x0 + 1) / alto, arriba: (g.y0 - fy0) / alto,
      // Ventana del mismo tamaño para todas (proporcional al alto del texto), centrada en la letra.
      v: normal(azul(img, [X0 + (g.x0 + g.x1 + 1) / 2 - 0.45 * alto, fy0 + Y0, X0 + (g.x0 + g.x1 + 1) / 2 + 0.45 * alto, fy1 + Y0 + 1], 9, 12)),
    }));
  }
  // Promedio del canal azul (las letras son claras y el verde casi no tiene azul) en una grilla nw×nh, con partes de píxel.
  function azul(img, [x0, y0, x1, y1], nw, nh) {
    const out = new Float64Array(nw * nh), sx = (x1 - x0) / nw, sy = (y1 - y0) / nh;
    for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) {
      const xa = x0 + i * sx, xb = xa + sx, ya = y0 + j * sy, yb = ya + sy;
      let suma = 0, peso = 0;
      for (let y = Math.max(0, Math.floor(ya)); y < Math.min(img.h, Math.ceil(yb)); y++)
        for (let x = Math.max(0, Math.floor(xa)); x < Math.min(img.w, Math.ceil(xb)); x++) {
          const k = (Math.min(xb, x + 1) - Math.max(xa, x)) * (Math.min(yb, y + 1) - Math.max(ya, y));
          suma += k * img.d[px(img, x, y) + 2]; peso += k;
        }
      out[j * nw + i] = peso ? suma / peso : 0;
    }
    return out;
  }
  // Compara cada glifo con los ejemplos ({letra: [{v, ancho, arriba}]}) y arma el número. null si alguna letra no se parece
  // a nada. No hay forma confiable de saber si una letra se leyó bien: lo que avisa es que los % de la pantalla no sumen 100.
  function leerPct(gs, ejemplos) {
    if (!gs || !gs.length) return null;
    let texto = '';
    for (const g of gs) {
      const porLetra = {};   // mejor parecido con cada letra
      for (const [l, lista] of Object.entries(ejemplos)) for (const e of lista) {
        let s = 0;
        for (let i = 0; i < g.v.length; i++) s += g.v[i] * e.v[i];
        s -= 0.5 * Math.abs(g.ancho - e.ancho) + Math.abs(g.arriba - e.arriba);
        if (!(s <= porLetra[l])) porLetra[l] = s;
      }
      const [a] = Object.entries(porLetra).sort((x, y) => y[1] - x[1]);
      texto += a && a[1] > 0.55 ? a[0] : '?';
    }
    // El juego muestra hasta dos decimales ("12,82 %", "8,2 %") o ninguno si es redondo ("10 %"). A veces la coma sale
    // tan tenue que no se ve (o queda pegada al número de al lado): cuatro o cinco números seguidos son con dos decimales,
    // y un 0 adelante de otros números es "0,…" (0,43 %: los resultados raros).
    const m = /^(\d{1,3}),(\d{1,2})$/.exec(texto) || /^([1-9]\d{1,2})(\d{2})$/.exec(texto) || /^(0)(\d{1,2})$/.exec(texto)
      || /^([1-9]\d{0,2}|0)()$/.exec(texto);
    if (!m) return null;
    const p = Number(m[1] + '.' + (m[2] || '0'));
    return p >= 0 && p <= 100 ? p : null;
  }

  // Todo junto: por cada carta, su recorte, las tropas más parecidas y el %.
  function leer(img, refs, ejemplos) {
    return cartas(img).map((c) => {
      const top = refs ? parecidas(refs, huella(img, cajaDibujo(c))) : [];
      const [a, b] = top;
      const estado = !a || a.s < SEGURO ? 'desconocida' : b && a.s - b.s < EMPATE ? 'duda' : 'ok';
      let p = null;
      if (ejemplos) for (const corte of CORTES) if ((p = leerPct(glifos(img, c, corte), ejemplos)) != null) break;
      return { caja: c, top, estado, p };
    });
  }

  const C = { CORTES, N, ZONA, ENCUADRE, SEGURO, EMPATE, cartas, gris, huella, cajaDibujo, referencias, parecidas, aBytes, glifos, leerPct, leer };
  if (typeof module !== 'undefined') module.exports = C;
  else root.C = C;
})(this);
