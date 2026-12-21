"""Arma la semilla de la web: el catálogo .mezclador más las unidades de la enciclopedia del juego.

Uso: python3 -I supabase/generar_semilla.py app/catalogo/catalogo-completo.mezclador \
        app/catalogo/enciclopedia.tsv .capturas/enciclopedia
Escribe supabase/semilla.sql, web/img/<archivo> y web/datos/base.json.
Las capturas de la enciclopedia (pNN.png) hacen falta para recortar las cartas (unidades nuevas e imágenes sin el poder).
"""
import base64, hashlib, io, json, os, re, sys, unicodedata

import numpy as np
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG_NAME = re.compile(r'^[a-z0-9-]+\.(png|jpe?g|webp|gif)$')
ID = re.compile(r'^r[0-9a-f]{10}$')
OCULTAS = {'golem invocado', 'esbirro de lythos'}  # están en el catálogo pero no en la enciclopedia
TOTAL, EN_COLOR = 558, 89  # lo que dice el juego: "Unidades obtenidas 89 / 558"
# Imágenes aportadas en la web real que tampoco muestran el poder (revisadas a ojo el 2026-12-20).
SUBIDAS_SIN_CARTEL = {
    'caballero elfo imperial': 'subidas/f1262696-3527-41b3-b066-441aec919326.png',
    'draggy bahamut supremo': 'subidas/e93aab9b-370a-48c8-86de-af5f4d86c309.png',
}


def q(s):
    return "'" + str(s).replace("'", "''") + "'"


def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').strip().lower()


def cajas(path):
    """Cartas de una página de la enciclopedia: cuadrados de ~90 px con borde negro, en orden de lectura."""
    dark = np.asarray(Image.open(path).convert('L')).astype(int) < 80
    H, W = dark.shape
    runs = []  # bordes verticales: (x, y, largo)
    for x in range(W):
        col, y = dark[:, x], 0
        while y < H:
            if col[y]:
                s = y
                while y < H and col[y]:
                    y += 1
                if 84 <= y - s <= 96:
                    runs.append((x, s, y - s))
            else:
                y += 1
    boxes = [(x, y, x2 - x, L) for (x, y, L) in runs for (x2, y2, L2) in runs
             if 86 <= x2 - x <= 94 and abs(y2 - y) <= 3 and abs(L2 - L) <= 4]
    out = []
    for b in sorted(boxes, key=lambda b: (b[1], b[0])):
        if not any(abs(b[0] - o[0]) < 20 and abs(b[1] - o[1]) < 20 for o in out):
            out.append(b)
    # Las cartas van en columnas cada 104 px: lo oscuro de un dibujo que parece un cuadro queda afuera.
    x0 = min(b[0] for b in out)
    out = [b for b in out if min((b[0] - x0) % 104, 104 - (b[0] - x0) % 104) <= 3]
    filas = []
    for b in sorted(out, key=lambda b: b[1]):
        if filas and b[1] - filas[-1][0][1] <= 10:
            filas[-1].append(b)
        else:
            filas.append([b])
    # Cada fila empieza en la primera columna: se completan las cartas oscuras que no mostraron borde.
    res = []
    for f in filas:
        y, ultima = min(b[1] for b in f), max(round((b[0] - x0) / 104) for b in f)
        res += [(x0 + 104 * c, y, 90, 90) for c in range(ultima + 1)]
    return res


def es_gris(img):
    """Gris si como mucho el 5 % de los píxeles (debajo del cartel del poder) tiene color."""
    w, h = img.size
    zona = img.convert('RGB').crop((3, 20 * h // 81, w - 3, h - 3)) if h == 81 else img.convert('RGB')
    a = np.asarray(zona).astype(int)
    mx, mn = a.max(axis=2), a.min(axis=2)
    color = (mx > 60) & ((mx - mn) * 255 > 25 * np.maximum(mx, 1))
    return color.mean() <= 0.05


def tiene_cartel(img):
    """¿Muestra arriba al centro el cartel oscuro del poder? Las imágenes de la pantalla de resultados no lo tienen
    (tienen estrellas abajo). Revisado a ojo: sin cartel dan hasta 0,30; con cartel, desde 0,34."""
    a = np.asarray(img.convert('RGB').resize((87, 87)))[2:12, 28:59]
    return (a.max(axis=2) < 90).mean() >= 0.32


def leer_enciclopedia(ruta_tsv):
    filas = []
    for linea in open(ruta_tsv, encoding='utf-8'):
        if linea.startswith('#') or not linea.strip():
            continue
        c = linea.rstrip('\n').split('\t')
        filas.append({'pagina': int(c[0]), 'grupo': c[1], 'nombre': c[2], 'poder': int(c[3]) if len(c) > 3 and c[3] else None})
    return filas


def main(ruta_cat, ruta_tsv, capturas):
    cat = json.load(open(ruta_cat, encoding='utf-8'))
    tropas, mezclas, imgs = cat['tropas'], cat['mezclas'], cat.get('imagenes', {})
    enc = leer_enciclopedia(ruta_tsv)

    # Controles antes de escribir nada.
    assert len(enc) == TOTAL, f'{len(enc)} unidades en el TSV'
    nombres = [norm(u['nombre']) for u in enc]
    assert len(set(nombres)) == TOTAL, 'nombres repetidos en el TSV'
    por_pagina = {}
    for u in enc:
        por_pagina.setdefault(u['pagina'], []).append(u)
    color = 0
    for p, us in sorted(por_pagina.items()):
        pagina = Image.open(os.path.join(capturas, f'p{p:02d}.png')).convert('RGB')
        bs = cajas(os.path.join(capturas, f'p{p:02d}.png'))
        assert len(bs) == len(us), f'página {p}: {len(bs)} cartas y {len(us)} filas en el TSV'
        for u, (x, y, w, h) in zip(us, bs):
            u['carta'] = pagina.crop((x + 1, y + 1, x + 89, y + 89)).resize((81, 81), Image.LANCZOS)
            u['gris'] = es_gris(u['carta'])
            color += not u['gris']
    assert color == EN_COLOR, f'{color} cartas en color'
    enc_por_nombre = {norm(u['nombre']): (i + 1, u) for i, u in enumerate(enc)}
    faltan = {norm(t['nombre']) for t in tropas.values()} - set(enc_por_nombre)
    assert faltan <= OCULTAS, f'tropas del catálogo que no están en la enciclopedia: {faltan}'

    os.makedirs(os.path.join(RAIZ, 'web', 'img'), exist_ok=True)
    os.makedirs(os.path.join(RAIZ, 'web', 'datos'), exist_ok=True)
    base = {'tropas': {}, 'mezclas': {}}
    filas_t = []

    def agregar(tid, nombre, img, poder, grupo, orden, gris):
        t = {'nombre': nombre, 'img': img}
        if poder is not None: t['poder'] = poder
        if grupo: t['grupo'] = grupo
        if orden: t['orden'] = orden
        if gris: t['gris'] = True
        base['tropas'][tid] = t
        sql = lambda v: 'null' if v is None or v == '' else (str(v) if isinstance(v, int) else q(v))
        filas_t.append(f"({q(tid)}, {q(nombre)}, {sql(img)}, {sql(poder)}, {sql(grupo)}, {sql(orden)}, {'true' if gris else 'false'})")

    del_catalogo = set()
    sin_cartel = []  # (nombre_norm, imagen de antes, carta, gris)

    def carta(u):
        archivo = 'e' + hashlib.sha1(norm(u['nombre']).encode('utf-8')).hexdigest()[:10] + '.png'
        u['carta'].save(os.path.join(RAIZ, 'web', 'img', archivo), optimize=True)
        return 'img/' + archivo

    for u in enc:  # todas las cartas quedan en web/img: Pegar captura las usa para reconocer tropas
        carta(u)
    for tid, t in tropas.items():
        assert ID.match(tid), tid
        img = t.get('img') or ''
        if img:
            assert IMG_NAME.match(img) and img in imgs, img
            with open(os.path.join(RAIZ, 'web', 'img', img), 'wb') as f:
                f.write(base64.b64decode(imgs[img]))
            img = 'img/' + img
        orden, u = enc_por_nombre.get(norm(t['nombre']), (None, None))
        gris = False
        # Sin el cartel del poder: mejor la carta de la enciclopedia, aunque sea gris (lo pidió el dueño).
        if img and u and u['poder'] is not None and not tiene_cartel(Image.open(io.BytesIO(base64.b64decode(imgs[t['img']])))):
            antes, img, gris = img, carta(u), u['gris']
            sin_cartel.append((norm(t['nombre']), antes, img, gris))
        agregar(tid, t['nombre'], img, u and u['poder'], u and u['grupo'], orden, gris)
        del_catalogo.add(norm(t['nombre']))
    for n, antes in SUBIDAS_SIN_CARTEL.items():
        u = enc_por_nombre[n][1]
        sin_cartel.append((n, antes, carta(u), u['gris']))

    nuevas = grises = 0
    for orden, u in enumerate(enc, 1):
        if norm(u['nombre']) in del_catalogo:
            continue
        h = hashlib.sha1(norm(u['nombre']).encode('utf-8')).hexdigest()[:10]
        tid, archivo = 'r' + h, 'e' + h + '.png'
        assert tid not in tropas and tid not in base['tropas'], tid
        u['carta'].save(os.path.join(RAIZ, 'web', 'img', archivo), optimize=True)
        agregar(tid, u['nombre'], 'img/' + archivo, u['poder'], u['grupo'], orden, u['gris'])
        nuevas += 1
        grises += u['gris']

    filas_m = []
    for clave, m in mezclas.items():
        a, b = m['a'], m['b']
        assert a <= b and clave == a + '+' + b and a in tropas and b in tropas, clave
        res = sorted(({'t': r['t'], 'p': r['p']} for r in m['res']), key=lambda r: -r['p'])
        assert all(r['t'] in tropas and 0 <= r['p'] <= 100 for r in res), clave
        base['mezclas'][clave] = {'a': a, 'b': b, 'res': res}
        filas_m.append(f"({q(clave)}, {q(a)}, {q(b)}, {q(json.dumps(res, separators=(',', ':')))}::jsonb)")

    with open(os.path.join(RAIZ, 'supabase', 'semilla.sql'), 'w', encoding='utf-8') as f:
        f.write('-- Catálogo base (generado por generar_semilla.py). Pegar después de schema.sql.\n'
                '-- Se puede volver a pegar: une las tropas por nombre, les pone poder, grupo y orden,\n'
                '-- y no toca ids, imágenes ya puestas ni lo que aportaron los usuarios.\n')
        f.write('insert into public.tropas(id, nombre, img, poder, grupo, orden, gris) values\n' + ',\n'.join(filas_t) +
                '\non conflict (nombre_norm) do update set poder = coalesce(excluded.poder, tropas.poder),'
                ' grupo = excluded.grupo, orden = excluded.orden, img = coalesce(tropas.img, excluded.img),'
                ' gris = case when tropas.img is null then excluded.gris else tropas.gris end;\n')
        f.write('-- Imágenes sin el cartel del poder: pasan a la carta de la enciclopedia, solo si la tropa todavía tiene esa imagen.\n'
                'update public.tropas t set img = v.img, gris = v.gris from (values\n'
                + ',\n'.join(f"({q(n)}, {q(a)}, {q(c)}, {'true' if g else 'false'})" for n, a, c, g in sin_cartel)
                + '\n) v(nombre_norm, antes, img, gris) where t.nombre_norm = v.nombre_norm and t.img = v.antes;\n')
        f.write('insert into public.mezclas(clave, a, b, res) values\n' + ',\n'.join(filas_m) + '\non conflict (clave) do nothing;\n')
    with open(os.path.join(RAIZ, 'web', 'datos', 'base.json'), 'w', encoding='utf-8') as f:
        json.dump(base, f, ensure_ascii=False, separators=(',', ':'))
    print(f'{len(filas_t)} tropas ({nuevas} nuevas, {grises} grises), {len(filas_m)} mezclas;'
          f' {len(sin_cartel)} imágenes sin cartel pasan a la carta ({sum(g for *_, g in sin_cartel)} grises)')


if __name__ == '__main__':
    main(*sys.argv[1:4])
