"""Usa el Excel de unidades del dueño (nombre, poder y una foto en color de cada una) para:
  - poner el poder a las tropas que no lo tienen y agregar las unidades que faltan en la wiki;
  - cambiar las cartas grises por la foto en color del Excel, con el cartel del poder dibujado encima.

Qué foto es de qué tropa se decide comparando el dibujo con las cartas de la enciclopedia (las filas del Excel tienen
fotos de más y algunos nombres distintos). El poder de la enciclopedia gana si no coincide con el del Excel.

Uso (después de generar_semilla.py):
  python3 -I supabase/generar_excel.py ruta/al/excel.xlsx
Escribe app/catalogo/excel.tsv, web/img/x*.png, supabase/excel.sql y actualiza web/datos/base.json.
"""
import hashlib, io, json, sys, unicodedata
from pathlib import Path

import numpy as np
import openpyxl
from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
WEB = RAIZ / 'web'

# Unidades del Excel que no están en la wiki con ese nombre: a qué tropa de la wiki corresponden, o None si son nuevas.
# Revisado a ojo comparando las fotos (mismo dibujo) y el poder.
OTRO_NOMBRE = {
    'Trol rehabilitado': 'Trol pequeño',                                 # mismo dibujo y mismo poder (42)
    'Dragón escarcha y fuego de 2 cabezas': 'Dragón escarcha y fuego',   # mismo dibujo y mismo poder (22040)
    'Escorpión': 'Escorpión (mitológico)',                               # la fila de 1980; el Escorpión de asedio es otro
}
# Unidades nuevas: usan el dibujo de su versión grande, que es la foto de su fila.
NUEVAS = ['Espíritu ent']
# Filas repetidas en el Excel: no se usan, y si ya se cargaron se borran de la web (si ninguna mezcla las usa).
# Misma foto que otra unidad (Araña espinosa, Demonio infernal); el dueño confirmó que están repetidas.
REPETIDAS = ['Arañita espinosa', 'Esbirro infernal']
# Tropas de la wiki sin carta de la enciclopedia: su foto es la de su fila del Excel.
POR_FILA = ['Esbirro de Lythos', 'Gólem invocado'] + NUEVAS

ZONA = (4, 18, 77, 77)   # parte de la carta (81 px) que se compara: debajo del cartel


def norm(s):
    s = unicodedata.normalize('NFD', str(s).strip().lower())
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn')


def h10(nombre):
    return hashlib.sha1(norm(nombre).encode('utf-8')).hexdigest()[:10]


def huella(img, caja):
    g = np.asarray(img.convert('L').crop(caja).resize((24, 24), Image.BOX), dtype=float)
    g = (g - g.mean()) / (g.std() + 1e-6)
    v = np.concatenate([g.ravel(), np.hypot(np.diff(g, axis=1)[:-1], np.diff(g, axis=0)[:, :-1]).ravel()])
    v -= v.mean()
    return v / np.linalg.norm(v)


def fmt_poder(p):
    # Como en el juego: "1275", "32.900".
    return f'{p:,}'.replace(',', '.') if p >= 10000 else str(p)


# El cartel del poder como en las cartas del juego: óvalo oscuro arriba al centro, espadas y número claros.
# Se dibuja a 4x y se achica, para que quede suave.
FUENTE = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
ICONO = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


def con_cartel(arte, poder):
    K = 4
    carta = arte.convert('RGBA').resize((81 * K, 81 * K), Image.LANCZOS)
    capa = Image.new('RGBA', carta.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(capa)
    f = ImageFont.truetype(FUENTE, 11 * K)
    fi = ImageFont.truetype(ICONO, 10 * K)
    texto = fmt_poder(poder)
    tw = d.textlength(texto, font=f)
    iw = d.textlength('⚔', font=fi)
    ancho = iw + 3 * K + tw + 12 * K
    x0 = (81 * K - ancho) / 2
    d.rounded_rectangle((x0, 1 * K, x0 + ancho, 15 * K), radius=7 * K, fill=(20, 16, 10, 215))
    crema = (240, 228, 190, 255)
    d.text((x0 + 6 * K, 8 * K), '⚔', font=fi, fill=crema, anchor='lm')
    d.text((x0 + 6 * K + iw + 3 * K, 8.5 * K), texto, font=f, fill=crema, anchor='lm')
    return Image.alpha_composite(carta, capa).resize((81, 81), Image.LANCZOS).convert('RGB')


def main(xlsx):
    hoja = openpyxl.load_workbook(xlsx).worksheets[0]
    filas = {}   # fila (1 = primera) → (nombre, poder)
    for r in range(2, hoja.max_row + 1):
        n, p = hoja.cell(r, 2).value, hoja.cell(r, 3).value
        if n and isinstance(p, int) and str(n).strip() not in REPETIDAS:
            filas[r] = (str(n).strip(), p)
    fotos = [(im.anchor._from.row + 1, Image.open(io.BytesIO(im._data())).convert('RGB')) for im in hoja._images]

    base = json.loads((WEB / 'datos' / 'base.json').read_text())
    tropas = base['tropas']
    por_norm = {norm(t['nombre']): (i, t) for i, t in tropas.items()}
    enc = [l.rstrip('\n').split('\t') for l in (RAIZ / 'app' / 'catalogo' / 'enciclopedia.tsv').open(encoding='utf-8')
           if l.strip() and not l.startswith('#')]
    nombres = [e[2] for e in enc]

    # Poder del Excel por tropa de la wiki.
    excel = []
    for r, (n, p) in sorted(filas.items()):
        excel.append((n, p))
    (RAIZ / 'app' / 'catalogo' / 'excel.tsv').write_text(
        '# Unidades del Excel del dueño (2026-12-21): nombre y poder, en el orden del Excel.\n'
        + ''.join(f'{n}\t{p}\n' for n, p in excel), encoding='utf-8')

    # Qué foto es de qué carta de la enciclopedia.
    R = np.stack([huella(Image.open(WEB / 'img' / f'e{h10(n)}.png'), ZONA) for n in nombres])
    # La foto (90 px) equivale a la carta entera (81 px).
    F = np.stack([huella(f, tuple(round(v * f.width / 81) for v in ZONA)) for _, f in fotos])
    sc = F @ R.T
    # Gana la foto de la fila con ese nombre si se parece a la carta (aunque se parezca igual a otra versión de la misma
    # familia, como Dragón negro y Jefe Dragón mortal). Si no, la foto que se parezca claramente más a esa carta que a
    # cualquier otra (las filas de arriba tienen fotos de más, de otras unidades).
    idx = {norm(n): k for k, n in enumerate(nombres)}
    por_fila, mejor = {}, {}   # nombre de la enciclopedia → (puntaje, foto)
    for i, (r, foto) in enumerate(fotos):
        o = np.argsort(-sc[i])
        fila = filas.get(r, (None,))[0]
        k = idx.get(norm(OTRO_NOMBRE.get(fila, fila))) if fila else None
        if k is not None and sc[i, k] >= 0.8 and sc[i, k] >= sc[i, o[0]] - 0.02:
            por_fila[nombres[k]] = (sc[i, k], foto)
            continue
        s, margen = sc[i, o[0]], sc[i, o[0]] - sc[i, o[1]]
        if s >= 0.8 and margen >= 0.15 and s > mejor.get(nombres[o[0]], (0,))[0]:
            mejor[nombres[o[0]]] = (s, foto)
    mejor.update(por_fila)

    def foto_de_fila(nombre):
        rs = [r for r, (n, _) in filas.items() if n == nombre]
        cand = [f for r, f in fotos if r in rs]
        if len(cand) != 1:
            sys.exit(f'{nombre}: {len(cand)} fotos en su fila')
        return cand[0]

    poder_excel = {}
    for n, p in excel:
        poder_excel.setdefault(norm(OTRO_NOMBRE.get(n, n)), p)

    cambios_img, poderes, nuevas, distintos = [], [], [], []
    for n in POR_FILA:
        p = poder_excel[norm(n)]
        archivo = f'img/x{h10(n)}.png'
        con_cartel(foto_de_fila(n), p).save(WEB / archivo, optimize=True)
        if n in NUEVAS:
            if norm(n) in por_norm:
                sys.exit(f'{n} ya está en la wiki')
            nuevas.append((n, archivo, p))
        else:
            tid, t = por_norm[norm(n)]
            cambios_img.append((n, t['img'], archivo))
            if t.get('poder') is None:
                poderes.append((n, p))
    for n, (s, foto) in sorted(mejor.items()):
        tid, t = por_norm[norm(n)]
        if not t.get('gris'):
            continue
        if t.get('poder') is None:
            continue
        archivo = f'img/x{h10(n)}.png'
        con_cartel(foto, t['poder']).save(WEB / archivo, optimize=True)
        cambios_img.append((n, t['img'], archivo))
    for n, p in excel:
        k = norm(OTRO_NOMBRE.get(n, n))
        if k in por_norm and por_norm[k][1].get('poder') not in (None, p):
            distintos.append((n, p, por_norm[k][1]['poder']))

    q = lambda s: "'" + s.replace("'", "''") + "'"
    sql = ['-- Generado por generar_excel.py con el Excel de unidades del dueño. Pegar después de semilla.sql.',
           '-- Se puede volver a pegar: solo cambia lo que todavía está como antes.', '']
    sql += ['-- Unidades nuevas (no están en la enciclopedia del juego).',
            'insert into public.tropas(id, nombre, img, poder, gris) values']
    sql.append(',\n'.join(f"({q('r' + h10(n))}, {q(n)}, {q(a)}, {p}, false)" for n, a, p in nuevas))
    sql += ['on conflict (nombre_norm) do nothing;', '',
            '-- Poder que faltaba.',
            'update public.tropas t set poder = v.poder from (values']
    sql.append(',\n'.join(f'({q(n)}, {p})' for n, p in poderes))
    sql += [') v(nombre, poder) where t.nombre_norm = public.norm(v.nombre) and t.poder is null;', '',
            '-- Cartas grises (y fotos sin cartel) → foto en color del Excel con el cartel del poder.',
            'update public.tropas t set img = v.img, gris = false from (values']
    sql.append(',\n'.join(f'({q(n)}, {q(a)}, {q(b)})' for n, a, b in cambios_img))
    sql += [') v(nombre, antes, img) where t.nombre_norm = public.norm(v.nombre) and t.img = v.antes;', '',
            '-- Filas repetidas del Excel que se habían cargado como unidades nuevas: se borran si nada las usa.',
            'delete from public.tropas t where t.id in (' + ', '.join(q('r' + h10(n)) for n in REPETIDAS) + ')',
            "  and not exists (select 1 from public.mezclas m where t.id in (m.a, m.b)",
            "    or m.res @> jsonb_build_array(jsonb_build_object('t', t.id))",
            "    or m.res @> jsonb_build_array(jsonb_build_object('o', t.id)))",
            "  and not exists (select 1 from public.pendientes p where t.id in (p.a, p.b) or p.res::text like '%' || t.id || '%');",
            '']
    (RAIZ / 'supabase' / 'excel.sql').write_text('\n'.join(sql), encoding='utf-8')

    # La demo (base.json) queda igual que la web después de pegar excel.sql.
    for n, a, b in cambios_img:
        t = por_norm[norm(n)][1]
        t['img'], t['gris'] = b, False
    for n, p in poderes:
        por_norm[norm(n)][1]['poder'] = p
    for n, a, p in nuevas:
        tropas['r' + h10(n)] = {'nombre': n, 'img': a, 'poder': p}
    for t in tropas.values():
        if not t.get('gris'):
            t.pop('gris', None)
    (WEB / 'datos' / 'base.json').write_text(json.dumps(base, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

    grises = sum(1 for t in tropas.values() if t.get('gris'))
    print(f'{len(excel)} filas en el Excel, {len(fotos)} fotos; {len(mejor)} fotos reconocidas como cartas de la enciclopedia')
    print(f'{len(cambios_img)} imágenes nuevas, {len(poderes)} poderes, {len(nuevas)} tropas nuevas; quedan {grises} grises')
    print('poder distinto (gana la enciclopedia): ' + ', '.join(f'{n} {p} (enc. {e})' for n, p, e in distintos))


if __name__ == '__main__':
    main(sys.argv[1])
