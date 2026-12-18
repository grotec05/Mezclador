# Builds the final catalog: the 72 owned troops (tropas.mezclador) + every troop and mix in mezclas.tsv.
# usage: python construir.py GRIDS_DIR OUT.mezclador
import base64, hashlib, io, json, os, sys, unicodedata
from PIL import Image, ImageStat

G, OUT = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
norm = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c)).strip().lower()

d = json.load(open(os.path.join(HERE, 'tropas.mezclador'), encoding='utf-8'))
tropas, imagenes = d['tropas'], d['imagenes']
ids = {norm(t['nombre']): k for k, t in tropas.items()}

def card_png(blob, i):  # result card art without the % badge, padded to a square
    r, c = divmod(i, 6)
    im = Image.open(os.path.join(G, blob + '.png')).convert('RGB')
    art = im.crop((10 + 100 * c, 21 + 120 * r, 91 + 100 * c, 87 + 120 * r))
    sq = Image.new('RGB', (81, 81), 'white'); sq.paste(art, (0, 8))
    buf = io.BytesIO(); sq.save(buf, 'PNG'); return buf.getvalue()

def slots(grids):  # (blob, index) for every card, same order as cartas.py
    for blob in grids.split('+'):
        im = Image.open(os.path.join(G, blob + '.png')).convert('L')
        for i in range(18):
            r, c = divmod(i, 6)
            if ImageStat.Stat(im.crop((12 + 100 * c, 24 + 120 * r, 82 + 100 * c, 70 + 120 * r))).stddev[0] < 6: break
            yield blob, i

def tid(name, slot=None):
    k = norm(name)
    if k not in ids:
        assert slot, 'tropa sin imagen: ' + name
        png = card_png(*slot); f = hashlib.sha1(png).hexdigest()[:16] + '.png'
        nid = 'r' + hashlib.sha1(name.encode()).hexdigest()[:10]
        assert nid not in tropas, name
        tropas[nid] = {'nombre': name, 'img': f}; imagenes[f] = base64.b64encode(png).decode(); ids[k] = nid
    return ids[k]

mezclas = {}
for ln in open(os.path.join(HERE, 'mezclas.tsv'), encoding='utf-8'):
    if ln.startswith('#') or not ln.strip(): continue
    a, b, grids, res = ln.rstrip('\n').split('\t')
    res = [x.rsplit('=', 1) for x in res.split('|')]
    sl = list(slots(grids)); assert len(sl) == len(res), (a, b)
    out = sorted(({'t': tid(n, s), 'p': float(p.replace(',', '.'))} for (n, p), s in zip(res, sl)), key=lambda r: -r['p'])
    assert len({r['t'] for r in out}) == len(out), ('resultado repetido', a, b)
    assert 99 <= sum(r['p'] for r in out) <= 101, (a, b)
    x, y = sorted([tid(a), tid(b)])
    key = x + '+' + y; assert key not in mezclas, (a, b)
    mezclas[key] = {'a': x, 'b': y, 'res': out}

json.dump({'v': 1, 'tropas': tropas, 'mezclas': mezclas, 'imagenes': imagenes}, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
print('ok', len(tropas), 'tropas,', len(mezclas), 'mezclas,', os.path.getsize(OUT) // 1024, 'KB')
