"""Arma la semilla de la web a partir de un catálogo .mezclador.

Uso: python3 -I supabase/generar_semilla.py app/catalogo/catalogo-completo.mezclador
Escribe supabase/semilla.sql, web/img/<archivo> y web/datos/base.json.
"""
import base64, json, os, re, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG_NAME = re.compile(r'^[a-z0-9-]+\.(png|jpe?g|webp|gif)$')
ID = re.compile(r'^r[0-9a-f]{10}$')


def q(s):
    return "'" + str(s).replace("'", "''") + "'"


def main(ruta):
    cat = json.load(open(ruta, encoding='utf-8'))
    tropas, mezclas, imgs = cat['tropas'], cat['mezclas'], cat.get('imagenes', {})
    os.makedirs(os.path.join(RAIZ, 'web', 'img'), exist_ok=True)
    os.makedirs(os.path.join(RAIZ, 'web', 'datos'), exist_ok=True)

    base = {'tropas': {}, 'mezclas': {}}
    filas_t = []
    for tid, t in tropas.items():
        assert ID.match(tid), tid
        img = t.get('img') or ''
        if img:
            assert IMG_NAME.match(img) and img in imgs, img
            with open(os.path.join(RAIZ, 'web', 'img', img), 'wb') as f:
                f.write(base64.b64decode(imgs[img]))
            img = 'img/' + img
        base['tropas'][tid] = {'nombre': t['nombre'], 'img': img}
        filas_t.append(f"({q(tid)}, {q(t['nombre'])}, {q(img) if img else 'null'})")

    filas_m = []
    for clave, m in mezclas.items():
        a, b = m['a'], m['b']
        assert a <= b and clave == a + '+' + b and a in tropas and b in tropas, clave
        res = sorted(({'t': r['t'], 'p': r['p']} for r in m['res']), key=lambda r: -r['p'])
        assert all(r['t'] in tropas and 0 <= r['p'] <= 100 for r in res), clave
        base['mezclas'][clave] = {'a': a, 'b': b, 'res': res}
        filas_m.append(f"({q(clave)}, {q(a)}, {q(b)}, {q(json.dumps(res, separators=(',', ':')))}::jsonb)")

    with open(os.path.join(RAIZ, 'supabase', 'semilla.sql'), 'w', encoding='utf-8') as f:
        f.write('-- Catálogo base (generado por generar_semilla.py). Pegar una sola vez, después de schema.sql.\n')
        f.write('insert into public.tropas(id, nombre, img) values\n' + ',\n'.join(filas_t) + '\non conflict (id) do nothing;\n')
        f.write('insert into public.mezclas(clave, a, b, res) values\n' + ',\n'.join(filas_m) + '\non conflict (clave) do nothing;\n')
    with open(os.path.join(RAIZ, 'web', 'datos', 'base.json'), 'w', encoding='utf-8') as f:
        json.dump(base, f, ensure_ascii=False, separators=(',', ':'))
    print(f'{len(filas_t)} tropas, {len(filas_m)} mezclas')


if __name__ == '__main__':
    main(sys.argv[1])
