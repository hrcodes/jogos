"""Junta os quadradinhos do logo em linhas (um path por cor) para o SVG ficar leve."""
import re, sys
from collections import defaultdict
src = open(sys.argv[1]).read()
out = []
pos = 0
# cada <g fill="..."> com só rects vira um path
pat = re.compile(r'<g fill="(#[0-9a-fA-F]+)"\s*>((?:<rect [^>]+/>)+)</g>')
def junta(m):
    fill, rects = m.group(1), m.group(2)
    rows = defaultdict(list)
    for x, y, w, h in re.findall(r'x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"', rects):
        rows[float(y)].append((float(x), float(w), float(h)))
    d = []
    for y in sorted(rows):
        xs = sorted(rows[y]); h = xs[0][2]
        x0, xe = xs[0][0], xs[0][0] + xs[0][1]
        for x, w, _ in xs[1:]:
            if x <= xe + .01: xe = max(xe, x + w)
            else: d.append(f'M{x0:g} {y:g}h{xe-x0:g}v{h:g}h{x0-xe:g}z'); x0, xe = x, x + w
        d.append(f'M{x0:g} {y:g}h{xe-x0:g}v{h:g}h{x0-xe:g}z')
    return f'<path fill="{fill}" d="{"".join(d)}"/>'
res, n = pat.subn(junta, src)
res = res.replace(' xmlns:c2pa="http://c2pa.org/manifest"', '')
res = re.sub(r'<c2pa[\s\S]*?</c2pa[^>]*>', '', res)
print(n, len(src), '->', len(res), file=sys.stderr)
sys.stdout.write(res)
