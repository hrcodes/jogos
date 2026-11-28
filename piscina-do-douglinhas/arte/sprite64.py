"""Douglinhas em 64 px de largura: parte do desenho de 32 px, dobra, afina o contorno
e acrescenta detalhe (olhos, barba mais leve, fios do cabelo, fade lateral).

Rodar: uv run --with pillow python arte/sprite64.py
"""
from pathlib import Path
from PIL import Image

import sprite_douglinhas as s32

PAL = dict(s32.PAL)
PAL.update({
    'b': (78, 56, 43),     # barba (mais clara que o cabelo)
    'B': (110, 82, 63),    # fio claro da barba
    'z': (150, 108, 84),   # barba rala sobre a pele
    'Z': (192, 142, 112),  # barba bem rala
    'D': (128, 98, 84),    # fade mais baixo
    't': (214, 214, 208),  # divisão dos dentes
})
SKIN = set('slSu')
FILL_ORDER = 'sSlpPkKgGWrRyYqQfFhHdbBwmncu'


def up2(g):
    out = []
    for row in g:
        r2 = [c for c in row for _ in (0, 1)]
        out.append(list(r2)); out.append(list(r2))
    return out


def at(G, y, x):
    if 0 <= y < len(G) and 0 <= x < len(G[0]):
        return G[y][x]
    return '.'


def thin_outline(G):
    """Contorno de 2 px vira 1 px: fica o pixel de fora, o de dentro assume a cor vizinha."""
    H, W = len(G), len(G[0])
    src = [r[:] for r in G]
    for y in range(H):
        for x in range(W):
            if src[y][x] != 'o':
                continue
            n4 = [(y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)]
            if any(at(src, a, b) == '.' for a, b in n4):
                continue  # borda externa: fica
            # linha interna grossa: mantém só o lado de cima/esquerda
            for (a1, b1), (a2, b2) in [((y - 1, x), (y + 1, x)), ((y, x - 1), (y, x + 1))]:
                if at(src, a1, b1) == 'o' and at(src, a2, b2) not in 'o.':
                    G[y][x] = at(src, a2, b2)
                    break
            else:
                # contorno externo do lado de dentro: vira a cor de dentro
                near_out = any(at(src, a, b) == 'o' and any(at(src, a + da, b + db) == '.'
                               for da, db in ((-1, 0), (1, 0), (0, -1), (0, 1))) for a, b in n4)
                inner = [at(src, a, b) for a, b in n4 if at(src, a, b) not in 'o.']
                if near_out and inner:
                    G[y][x] = sorted(inner, key=FILL_ORDER.find)[0]
    return G


def h(x, y):
    return (x * 73856093 ^ y * 19349663) & 0xff


def lighter_beard(G, top, bottom):
    H, W = len(G), len(G[0])
    src = [r[:] for r in G]
    for y in range(top, bottom):
        for x in range(W):
            c = src[y][x]
            if c not in 'bB':
                continue
            near_skin = sum(at(src, y + dy, x + dx) in SKIN
                            for dy in (-2, -1, 0, 1, 2) for dx in (-2, -1, 0, 1, 2))
            if near_skin >= 8:
                G[y][x] = 'Z'
            elif near_skin >= 3:
                G[y][x] = 'z'
            elif h(x, y) % 5 == 0:
                G[y][x] = 'B'


def put(G, y, x, s):
    for i, ch in enumerate(s):
        if ch != ' ':
            G[y][x + i] = ch


def put_m(G, y, x, s):
    """Desenha e espelha no eixo central (64 colunas)."""
    put(G, y, x, s)
    put(G, y, 64 - x - len(s), s[::-1])


def face_details(G, cap=False, expr='feliz'):
    # olhos sorrindo (arco fino)
    for y in range(20, 28):
        for x in list(range(14, 26)) + list(range(38, 50)):
            if G[y][x] in 'eb' and y >= 23:
                G[y][x] = 's'
    put_m(G, 24, 17, "oooo")
    put_m(G, 25, 16, "o    o")
    put_m(G, 26, 15, "o      o")
    put_m(G, 23, 18, "  ")
    # sobrancelha mais fina e arqueada
    for y in range(20, 24):
        for x in list(range(14, 26)) + list(range(38, 50)):
            if G[y][x] == 'b':
                G[y][x] = 's'
    put_m(G, 20, 18, "bbbbb")
    put_m(G, 21, 16, "bbbbbbb")
    put_m(G, 22, 15, "bb")
    if expr == 'susto':
        for y in range(18, 29):
            for x in list(range(14, 26)) + list(range(38, 50)):
                if G[y][x] in 'ebo':
                    G[y][x] = 's'
        put_m(G, 20, 21, "eeee")       # sobrancelha de preocupação:
        put_m(G, 21, 17, "eeee")       # ponta de dentro levantada
        put_m(G, 22, 17, "oooooo")
        put_m(G, 23, 16, "owwwwwwo")
        put_m(G, 24, 16, "owwweewo")
        put_m(G, 25, 16, "owwweewo")
        put_m(G, 26, 16, "owwwwwwo")
        put_m(G, 27, 17, "oooooo")
        # gota de suor
        for y, row in [(8, "  o  "), (9, " oco "), (10, " oco "), (11, "occco"),
                       (12, "ocwco"), (13, "occco"), (14, " ooo ")]:
            put(G, y, 54, row)
    # dentes com divisão sutil
    for x in (26, 29, 32, 35, 38):
        if G[30][x] == 'w':
            G[31][x] = 't'
    # bochechas
    put_m(G, 28, 16, "uuu")


def hair_details(G):
    # fios do topete
    for y, x in [(3, 30), (4, 28), (5, 26), (4, 34), (5, 32), (6, 30), (6, 38), (7, 36),
                 (8, 34), (7, 24), (8, 22), (9, 40), (10, 38)]:
        if G[y][x] in 'hH':
            G[y][x] = 'H'
            if G[y][x + 1] in 'h':
                G[y][x + 1] = 'H'
    # fade lateral: mistura com a pele
    for y in range(10, 28):
        for x in range(64):
            if G[y][x] == 'd' and y > 17:
                G[y][x] = 'D'


def build(g32, cap=False, expr='feliz'):
    G = thin_outline(up2(g32))
    lighter_beard(G, 26, 42)
    if not cap:
        hair_details(G)
    face_details(G, cap, expr)
    return G


def render(G, scale):
    W = max(len(r) for r in G)
    img = Image.new('RGBA', (W * scale, len(G) * scale), (0, 0, 0, 0))
    px = img.load()
    for y, row in enumerate(G):
        for x, ch in enumerate(row):
            if ch in PAL:
                for dy in range(scale):
                    for dx in range(scale):
                        px[x * scale + dx, y * scale + dy] = PAL[ch] + (255,)
    return img


if __name__ == '__main__':
    out = Path(__file__).parent
    sheets = [build(s32.casual()), build(s32.sunga()), build(s32.completo(), cap=True)]
    big = [render(G, 5) for G in sheets]
    small = [render(G, 1) for G in sheets]
    W = sum(i.width for i in big) + 40 * 4
    Hh = big[0].height + small[0].height + 110
    sheet = Image.new('RGBA', (W, Hh), (8, 52, 82, 255))
    x = 40
    for b, sm in zip(big, small):
        sheet.alpha_composite(b, (x, 30))
        sheet.alpha_composite(sm, (x + (b.width - sm.width) // 2, 30 + b.height + 50))
        x += b.width + 40
    sheet.save(out / 'previa-douglinhas-64.png')
    print('ok', sheet.size)
