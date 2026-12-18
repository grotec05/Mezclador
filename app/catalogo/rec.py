# Appends one mix to mezclas.tsv: python rec.py GRIDS "A" "B" p1[+p2] "28,48 24,37 0,17x6 0,13x23"
# Names come from cartas.py recognition; unknown cards are written as ? and listed with their index.
import os, sys, subprocess
from PIL import Image, ImageChops, ImageStat
sys.stdout.reconfigure(encoding="utf-8")
G, A, B, blobs, pcts = sys.argv[1:6]
HERE = os.path.dirname(os.path.abspath(__file__))
ps = blobs.split('+')
if len(ps) == 2 and ImageStat.Stat(ImageChops.difference(*(Image.open(os.path.join(G, p + '.png')).convert('L') for p in ps))).mean[0] < 2:
    ps = ps[:1]  # only one page: the "next page" capture repeated page 1
blobs = '+'.join(ps)
out = subprocess.run([sys.executable, '-I', os.path.join(HERE, 'cartas.py'), G, 'id', blobs],
                     capture_output=True, text=True, encoding='utf-8', env={**os.environ, 'PYTHONIOENCODING': 'utf-8'}, check=True).stdout
names = [l.split(' ', 1)[1] for l in out.splitlines()]
vals = []
for tok in pcts.split():
    v, _, n = tok.partition('x')
    vals += [v] * int(n or 1)
assert len(vals) == len(names), f'{len(names)} cartas pero {len(vals)} porcentajes'
total = sum(float(v.replace(',', '.')) for v in vals)
assert 99 <= total <= 101, f'suma {total}'
with open(os.path.join(HERE, 'mezclas.tsv'), 'a', encoding='utf-8') as f:
    f.write(f'{A}\t{B}\t{blobs}\t' + '|'.join(f'{n}={v}' for n, v in zip(names, vals)) + '\n')
unk = [i for i, n in enumerate(names) if n == '?']
print(f'ok {A} + {B}: {len(names)} resultados, suma {total:.2f}', 'DESCONOCIDAS:' + str(unk) if unk else '')
