// Todo lo que la página pide a Supabase pasa por acá (global D). Sin configuración: modo demo con datos/base.json.
(function () {
  if (window.D_PRUEBA) { window.D = window.D_PRUEBA; return; }
  const cfg = window.MEZCLADOR_CONFIG || {};
  const modo = cfg.url && cfg.anonKey ? 'supabase' : 'demo';
  const url = String(cfg.url || '').replace(/\/+$/, '');
  const sb = modo === 'supabase' ? window.supabase.createClient(url, cfg.anonKey, { auth: { flowType: 'pkce' } }) : null;
  const storageBase = modo === 'supabase' ? url + '/storage/v1/object/public/imagenes/' : '';
  const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };
  let ultimo = null;

  const falla = (error) => { throw new Error(error.message || String(error)); };
  const rpc = async (fn, args) => { const { data, error } = await sb.rpc(fn, args); if (error) falla(error); return data; };

  async function todo(tabla, cols, orden) {
    const out = [];
    for (let i = 0; ; i += 1000) {
      const { data, error } = await sb.from(tabla).select(cols).order(orden).range(i, i + 999);
      if (error) falla(error);
      out.push(...data);
      if (data.length < 1000) return out;
    }
  }

  async function cargar() {
    if (modo === 'demo') {
      const r = await fetch('datos/base.json');
      if (!r.ok) throw new Error('No se pudo leer el catálogo base.');
      return (ultimo = await r.json());
    }
    const [ts, ms] = await Promise.all([todo('tropas', 'id,nombre,img,poder,grupo,orden,gris', 'id'), todo('mezclas', 'clave,a,b,res', 'clave')]);
    const extra = (t) => ({ ...(t.poder != null && { poder: t.poder }), ...(t.grupo && { grupo: t.grupo }),
      ...(t.orden != null && { orden: t.orden }), ...(t.gris && { gris: true }) });
    return (ultimo = {
      tropas: Object.fromEntries(ts.map((t) => [t.id, { nombre: t.nombre, img: t.img || '', ...extra(t) }])),
      mezclas: Object.fromEntries(ms.map((m) => [m.clave, { a: m.a, b: m.b, res: m.res }])),
    });
  }

  // El ingreso sin correo trae el nombre visible en nickname y el usuario en preferred_username.
  const nombreDe = (m) => m.full_name || m.name || m.nickname || m.preferred_username || 'Sin nombre';
  async function sesion() {
    if (!sb) return null;
    const { data } = await sb.auth.getSession();
    const u = data.session?.user;
    return u ? { uid: u.id, nombre: nombreDe(u.user_metadata || {}) } : null;
  }

  async function entrar() {
    if (!sb) throw new Error('La web todavía no está conectada a la base de datos.');
    sessionStorage.setItem('mezclador.volver', location.hash);
    const { error } = await sb.auth.signInWithOAuth({ provider: 'custom:discord', options: { redirectTo: location.origin + location.pathname } });
    if (error) falla(error);
  }

  async function salir() { if (sb) await sb.auth.signOut(); }

  // Suma una entrada a la página. Cada navegador tiene un número al azar; no se manda nada más. Si falla, no pasa nada.
  async function contarVisita() {
    if (!sb || navigator.webdriver) return; // los navegadores automáticos no son gente
    let id = localStorage.getItem('mezclador.visitante');
    if (!/^[0-9a-f-]{36}$/.test(id || '')) localStorage.setItem('mezclador.visitante', (id = crypto.randomUUID()));
    await rpc('registrar_visita', { p_visitante: id });
  }

  // ¿La imagen es gris? Se mira igual que en generar_semilla.py: a 81×81, debajo del cartel del poder.
  async function imagenGris(bytes, tipo) {
    try {
      const bmp = await createImageBitmap(new Blob([bytes], { type: tipo }));
      const c = document.createElement('canvas'); c.width = c.height = 81;
      const g = c.getContext('2d'); g.drawImage(bmp, 0, 0, 81, 81);
      return window.W.esGris(g.getImageData(3, 20, 75, 58).data);
    } catch { return true; } // si no se puede leer, mejor no reemplazar
  }

  // Sube las imágenes que hagan falta (tropa nueva, sin imagen o con imagen gris en la web) y después llama a aportar().
  // A una imagen gris solo la reemplaza otra en color: así no vuelve una copia gris bajada de la misma web.
  async function aportar(aporte, imagenes) {
    const web = ultimo || (await cargar());
    const conImg = new Set(Object.values(web.tropas).filter((t) => t.img && !t.gris).map((t) => window.W.norm(t.nombre)));
    const gris = new Set(Object.values(web.tropas).filter((t) => t.img && t.gris).map((t) => window.W.norm(t.nombre)));
    const tropas = [];
    for (const t of aporte.tropas) {
      const out = { nombre: t.nombre, ...(t.poder != null && { poder: t.poder }) };
      const ext = (t.archivo || '').split('.').pop().toLowerCase();
      if (t.archivo && !conImg.has(window.W.norm(t.nombre)) && MIME[ext] && imagenes?.[t.archivo]) {
        const bytes = Uint8Array.from(atob(imagenes[t.archivo]), (c) => c.charCodeAt(0));
        if (bytes.length <= 2 * 1024 * 1024 && !(gris.has(window.W.norm(t.nombre)) && (await imagenGris(bytes, MIME[ext])))) {
          const nombre = crypto.randomUUID() + '.' + (ext === 'jpeg' ? 'jpg' : ext);
          const { error } = await sb.storage.from('imagenes').upload(nombre, new Blob([bytes], { type: MIME[ext] }), { contentType: MIME[ext] });
          if (error) falla(error);
          out.img = 'subidas/' + nombre;
          conImg.add(window.W.norm(t.nombre));
        }
      }
      tropas.push(out);
    }
    return rpc('aportar', { datos: { tropas, mezclas: aporte.mezclas } });
  }

  window.D = {
    modo, storageBase, cargar, sesion, entrar, salir, aportar, imagenGris, contarVisita,
    esAdmin: async () => (sb ? rpc('es_admin') : false),
    revisar: () => rpc('admin_revisar'),
    aprobarAporte: (id, mezclas, tropas) => rpc('aprobar_aporte', { p_id: id, p_mezclas: mezclas, p_tropas: tropas }),
    rechazarAporte: (id) => rpc('rechazar_aporte', { p_id: id }),
    pendientes: () => rpc('admin_pendientes'),
    aprobar: (id) => rpc('aprobar', { p_id: id }),
    rechazar: (id) => rpc('rechazar', { p_id: id }),
    visitas: () => rpc('admin_visitas'),
    predictor: () => rpc('predictor'), // la base lo da solo a quien entró con Discord
    aportes: () => rpc('admin_aportes', { limite: 100 }),
    deshacer: (id) => rpc('deshacer_aporte', { p_id: id }),
    bloquear: (uid, si) => rpc('bloquear', { p_uid: uid, si }),
  };
})();
