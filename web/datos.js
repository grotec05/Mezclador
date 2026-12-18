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
    const [ts, ms] = await Promise.all([todo('tropas', 'id,nombre,img', 'id'), todo('mezclas', 'clave,a,b,res', 'clave')]);
    return (ultimo = {
      tropas: Object.fromEntries(ts.map((t) => [t.id, { nombre: t.nombre, img: t.img || '' }])),
      mezclas: Object.fromEntries(ms.map((m) => [m.clave, { a: m.a, b: m.b, res: m.res }])),
    });
  }

  async function sesion() {
    if (!sb) return null;
    const { data } = await sb.auth.getSession();
    const u = data.session?.user;
    return u ? { uid: u.id, nombre: u.user_metadata?.full_name || u.user_metadata?.name || 'Sin nombre' } : null;
  }

  async function entrar() {
    if (!sb) throw new Error('La web todavía no está conectada a la base de datos.');
    sessionStorage.setItem('mezclador.volver', location.hash);
    const { error } = await sb.auth.signInWithOAuth({ provider: 'discord', options: { redirectTo: location.origin + location.pathname } });
    if (error) falla(error);
  }

  async function salir() { if (sb) await sb.auth.signOut(); }

  // Sube las imágenes que hagan falta (tropa nueva o sin imagen en la web) y después llama a aportar().
  async function aportar(aporte, imagenes) {
    const web = ultimo || (await cargar());
    const conImg = new Set(Object.values(web.tropas).filter((t) => t.img).map((t) => window.W.norm(t.nombre)));
    const tropas = [];
    for (const t of aporte.tropas) {
      const out = { nombre: t.nombre };
      const ext = (t.archivo || '').split('.').pop().toLowerCase();
      if (t.archivo && !conImg.has(window.W.norm(t.nombre)) && MIME[ext] && imagenes?.[t.archivo]) {
        const bytes = Uint8Array.from(atob(imagenes[t.archivo]), (c) => c.charCodeAt(0));
        if (bytes.length <= 2 * 1024 * 1024) {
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
    modo, storageBase, cargar, sesion, entrar, salir, aportar,
    esAdmin: async () => (sb ? rpc('es_admin') : false),
    pendientes: () => rpc('admin_pendientes'),
    aprobar: (id) => rpc('aprobar', { p_id: id }),
    rechazar: (id) => rpc('rechazar', { p_id: id }),
    aportes: () => rpc('admin_aportes', { limite: 100 }),
    deshacer: (id) => rpc('deshacer_aporte', { p_id: id }),
    bloquear: (uid, si) => rpc('bloquear', { p_uid: uid, si }),
  };
})();
