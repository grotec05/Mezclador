# Recognises result cards in "Posibles resultados" captures (600x380 zoom of region 415,180-1015,560).
# usage: python cartas.py GRIDS_DIR check            -> consistency of names in mezclas.tsv
#        python cartas.py GRIDS_DIR id BLOB[+BLOB2]  -> name (or ?) for every card in a new capture
import os, sys
from PIL import Image, ImageChops, ImageStat
sys.stdout.reconfigure(encoding="utf-8")

G = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))

def card(blob, i):
    r, c = divmod(i, 6)
    im = Image.open(os.path.join(G, blob + '.png')).convert('L')
    return im.crop((12 + 100 * c, 24 + 120 * r, 82 + 100 * c, 70 + 120 * r))

def empty(cr):  # beige background, no card
    return ImageStat.Stat(cr).stddev[0] < 6

def diff(a, b):
    return ImageStat.Stat(ImageChops.difference(a, b)).mean[0]

def cards(grids):
    out = []
    for blob in grids.split('+'):
        for i in range(18):
            cr = card(blob, i)
            if empty(cr): break
            out.append(cr)
    return out

def records():
    for ln in open(os.path.join(HERE, 'mezclas.tsv'), encoding='utf-8'):
        if ln.startswith('#') or not ln.strip(): continue
        a, b, grids, res = ln.rstrip('\n').split('\t')
        yield a, b, grids, [x.rsplit('=', 1) for x in res.split('|')]

def known():
    d = {}
    for a, b, grids, res in records():
        cs = cards(grids)
        assert len(cs) == len(res), (a, b, len(cs), len(res))
        for cr, (name, _) in zip(cs, res):
            if name != '?': d.setdefault(name, []).append(cr)
    return d

def match(d, cr):
    best = min(((diff(cr, v[0]), n) for n, v in d.items()), default=(99, '?'))
    return best[1] if best[0] < 3 else '?'

if sys.argv[2] == 'check':
    d = known()
    bad = [(n, round(diff(v[0], x), 1)) for n, v in d.items() for x in v[1:] if diff(v[0], x) >= 3]
    names = list(d)
    clash = [(p, q) for i, p in enumerate(names) for q in names[i + 1:] if diff(d[p][0], d[q][0]) < 3]
    print(len(d), 'nombres conocidos; inconsistentes:', bad, '; choques:', clash)
elif sys.argv[2] == 'id':
    d = known()
    for i, cr in enumerate(cards(sys.argv[3])):
        print(i, match(d, cr))

def fill(a, b, names):
    # names the ? cards of mix a+b in order, then re-recognises every ? left in the file
    p = os.path.join(HERE, 'mezclas.tsv')
    lines = open(p, encoding='utf-8').read().split('\n')
    for k, ln in enumerate(lines):
        if ln.startswith(f'{a}\t{b}\t'):
            it = iter(names)
            parts = ln.split('\t')
            parts[3] = '|'.join((next(it) if r.rsplit('=', 1)[0] == '?' else r.rsplit('=', 1)[0]) + '=' + r.rsplit('=', 1)[1] for r in parts[3].split('|'))
            lines[k] = '\t'.join(parts)
    open(p, 'w', encoding='utf-8').write('\n'.join(lines))
    d = known()
    for k, ln in enumerate(lines):
        if ln.startswith('#') or '\t?=' not in '\t' + ln.replace('|', '\t'): continue
        parts = ln.split('\t')
        res = [r.rsplit('=', 1) for r in parts[3].split('|')]
        cs = cards(parts[2])
        parts[3] = '|'.join((match(d, cr) if n == '?' else n) + '=' + v for cr, (n, v) in zip(cs, res))
        lines[k] = '\t'.join(parts)
    open(p, 'w', encoding='utf-8').write('\n'.join(lines))
    print('quedan ?:', [ln.split('\t')[:2] for ln in lines if '?=' in ln])

if sys.argv[2] == 'fill':
    fill(sys.argv[3], sys.argv[4], sys.argv[5:])
