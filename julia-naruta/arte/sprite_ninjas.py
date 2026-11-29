"""Julia ninja e a rival Yorukage, de frente (64 x 104), a partir do avatar aprovado.

Julia ninja = o sol: cabelo amarelo pontudo e comprido, bandana com sol, roupa laranja e preta.
Yorukage   = a lua: cabelo azul-noite liso de franja reta, cachecol roxo, roupa azul-noite,
             bandana com lua, olhar sério e sorriso de canto.
Visual próprio, sem copiar personagem de anime.

Gera:
  - arte/julia-ninja.png, arte/yorukage.png  → sprites 1x
  - arte/previa-ninjas.png                   → prévia ampliada (casual, ninja, rival)

Rodar: uv run --with pillow python arte/sprite_ninjas.py
"""
from pathlib import Path
from PIL import Image

import sprite_julia as sj

W, H = sj.W, sj.H
PAL = dict(sj.PAL)
PAL.update({
    'y': (255, 204, 40),   # cabelo amarelo
    'Y': (255, 236, 150),  # brilho do cabelo amarelo
    'O': (214, 150, 20),   # sombra do cabelo amarelo
    'q': (255, 122, 26),   # laranja
    'U': (40, 120, 230),   # sol azul da bandana
    'Q': (214, 86, 10),    # laranja sombra
    'K': (34, 34, 42),     # preto da roupa
    'L': (66, 66, 80),     # preto brilho
    'P': (196, 202, 212),  # placa de metal
    'p': (150, 156, 170),  # placa sombra
    'a': (30, 32, 64),     # cabelo azul-noite
    'A': (70, 80, 140),    # brilho azul
    'z': (44, 48, 96),     # roupa azul-noite
    'Z': (30, 32, 66),     # roupa sombra
    'r': (128, 66, 176),   # roxo (cachecol/faixa)
    'R': (92, 44, 130),    # roxo sombra
    'i': (150, 90, 200),   # íris roxa
    'C': (255, 240, 170),  # lua
    'N': (36, 30, 40),     # bandana
})


def grid(px):
    g = sj.G()
    g.px = [r[:] for r in px]
    return g


def recolor(g, m, box=(0, 0, W, H)):
    x0, y0, x1, y1 = box
    for y in range(y0, y1):
        for x in range(x0, x1):
            c = g.px[y][x]
            if c in m:
                g.px[y][x] = m[c]


def tri(g, a, b, c, col):
    """Triângulo cheio (espeto de cabelo)."""
    xs, ys = [a[0], b[0], c[0]], [a[1], b[1], c[1]]

    def side(p, q, r):
        return (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1])
    for y in range(int(min(ys)), int(max(ys)) + 1):
        for x in range(int(min(xs)), int(max(xs)) + 1):
            pt = (x + .5, y + .5)
            d1, d2, d3 = side(pt, a, b), side(pt, b, c), side(pt, c, a)
            if not ((d1 < 0 or d2 < 0 or d3 < 0) and (d1 > 0 or d2 > 0 or d3 > 0)):
                g.set(x, y, col)


def bandana(g, simbolo):
    g.rect(16, 17, 47, 21, 'N')
    g.rect(16, 21, 47, 21, 'o')
    g.rect(16, 16, 47, 16, 'o')
    # placa
    g.rect(24, 15, 39, 23, 'o')
    g.rect(25, 16, 38, 22, 'P')
    g.rect(25, 22, 38, 22, 'p')
    if simbolo == 'sol':
        g.ellipse(31.5, 19, 2.2, 2.2, 'U')
        for x, y in [(31, 16), (32, 16), (28, 19), (35, 19), (29, 17), (34, 17), (29, 21), (34, 21)]:
            g.set(x, y, 'U')
    else:  # lua crescente
        g.rows(17, 30, [" CCC", "CC  ", "CC  ", "CC  ", " CCC"])
    # pontas da bandana esvoaçando à direita
    g.rows(17, 47, ["oooo", "NNNNoo", "oNNNNNNo", " ooNNNNNo", "   ooooo"])
    g.rows(21, 47, ["o", "NNoo", "oNNNNo", " oooo"])


def julia_ninja():
    g = grid(sj.julia())
    # cabelo vira amarelo
    recolor(g, {'h': 'y', 'H': 'Y', 'J': 'Y'})
    # espetos no topo (cabelo pontudo)
    for a, b, tip in [((16, 16), (26, 11), (12, 2)),
                      ((23, 12), (33, 11), (25, 0)), ((31, 11), (41, 12), (41, 1)),
                      ((38, 12), (48, 16), (53, 4))]:
        tri(g, a, b, tip, 'y')
        # fio de brilho em cada espeto
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        for t in (.35, .5, .65):
            g.set(int(mx + (tip[0] - mx) * t), int(my + (tip[1] - my) * t), 'Y')
    # espetos nas laterais, descendo pelo cabelo comprido
    for y in (36, 49, 62):
        tri(g, (13, y), (14, y + 8), (6 - (y > 50), y + 6), 'y')
        tri(g, (50, y), (49, y + 8), (57 + (y > 50), y + 6), 'y')
    # pontas de baixo em bico
    tri(g, (12, 70), (19, 70), (14, 78), 'y')
    tri(g, (44, 70), (51, 70), (49, 78), 'y')
    # sombra nos espetos (lado de baixo)
    for y in range(H):
        for x in range(W):
            if g.px[y][x] == 'y' and g.get(x, y + 1) in '.o' and y > 30:
                g.px[y][x] = 'O'

    # roupa: blusa laranja com ombros e gola pretos, short preto
    recolor(g, {'t': 'q', 'd': 'q', 'T': 'Q'})
    for y in range(50, 58):
        for x in range(W):
            if g.px[y][x] in 'qQ' and (x < 25 or x > 38 or y < 54):
                g.px[y][x] = 'K'
    recolor(g, {'n': 'K'})
    g.rect(31, 54, 32, 69, 'W')            # zíper
    recolor(g, {'j': 'K', 'k': 'L', 'f': 'L'}, (0, 70, W, 82))
    # relógio sai, xuxinha fica
    recolor(g, {'v': 's'}, (40, 70, 50, 76))
    # canela enfaixada (faixa branca) e sandália preta
    for x0 in (22, 33):
        for y in range(84, 96):
            for x in range(x0, x0 + 9):
                if g.px[y][x] in 'sSlvV':
                    g.px[y][x] = 'v' if (y + x // 3) % 3 else 'V'
    # cabelo da frente (mecha no ombro) por cima da roupa preta continua amarelo
    bandana(g, 'sol')
    g.outline()
    return g.px


def yorukage():
    g = grid(sj.julia())
    # cabelo azul-noite
    recolor(g, {'h': 'a', 'H': 'A', 'J': 'A'})
    # sem óculos
    recolor(g, {'g': 's', 'c': 's'}, (14, 24, 50, 42))
    # rosto: limpa olhos/boca/bochecha e redesenha sério
    recolor(g, {'o': 's', 'w': 's', 'm': 's', 'M': 's', 'u': 's', 'a': 's'}, (18, 27, 46, 46))
    # franja reta
    g.rect(17, 18, 46, 25, 'a')
    for x in range(17, 47, 4):
        g.set(x, 25, 'A')
    g.rows(26, 16, ["aaa", "aa", "aa", "aa", "a", "a"])
    g.rows(26, 45, ["aaa", " aa", " aa", " aa", "  a", "  a"])
    # sobrancelhas em V (malvada)
    g.mirror(26, 19, ["oo      ", "oooo    ", "  oooo  ", "    oooo"])
    # olhos semicerrados, pálpebra pesada, íris roxa
    g.mirror(30, 20, ["  oooooo", " owwiieo", "  ooooo "])
    g.mirror(33, 21, [" SSS  "])                     # olheira
    # sorriso de canto
    g.rows(38, 27, ["          o", "         o ", " oooooooo  ", "   w       "])
    g.set(38, 40, 'S')
    g.mirror(36, 20, ["S"])
    g.set(31, 37, 'S'); g.set(32, 38, 'S')

    # roupa azul-noite com faixa roxa
    recolor(g, {'t': 'z', 'd': 'z', 'T': 'Z', 'n': 'z'})
    recolor(g, {'j': 'Z', 'k': 'Z', 'f': 'Z'}, (0, 70, W, 82))
    g.rect(20, 67, 43, 69, 'r'); g.rect(20, 69, 43, 69, 'R')
    g.rows(69, 36, ["rr", "rrr", " Rrr", "  RR"])        # nó da faixa
    recolor(g, {'x': 'r', 'X': 'R'})                       # faixa no pulso
    recolor(g, {'v': 'z'}, (40, 70, 50, 76))
    # cachecol roxo no pescoço, com ponta caindo e voando para a esquerda
    g.rect(22, 47, 42, 53, 'r'); g.rect(22, 52, 42, 53, 'R')
    g.rows(53, 20, ["rrrr", "rrrR", "rrrR", "rrR", "rrR", "rR", "rR", "R"])
    g.rows(48, 6, ["    ooooooooo", "  oorrrrrrrrr", " orrrrrrRRRR", "orrrRRR", "oRRo", " oo"])
    # canela enfaixada e sapatilha escura
    for x0 in (22, 33):
        for y in range(84, 96):
            for x in range(x0, x0 + 9):
                if g.px[y][x] in 'sSlvV':
                    g.px[y][x] = 'v' if (y + x // 3) % 3 else 'V'
    bandana(g, 'lua')
    recolor(g, {'q': 'a'}, (40, 14, 60, 26))  # nada laranja na rival
    g.outline()
    return g.px


def render(G, scale):
    img = Image.new('RGBA', (W * scale, H * scale), (0, 0, 0, 0))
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
    jn, yk = julia_ninja(), yorukage()
    render(jn, 1).save(out / 'julia-ninja.png')
    render(yk, 1).save(out / 'yorukage.png')
    figs = [render(sj.julia(), 5), render(jn, 5), render(yk, 5)]
    sheet = Image.new('RGBA', (sum(f.width for f in figs) + 40 * 4, figs[0].height + 60), (255, 159, 28, 255))
    x = 40
    for f in figs:
        sheet.alpha_composite(f, (x, 30)); x += f.width + 40
    sheet.save(out / 'previa-ninjas.png')
    print('ok', sheet.size)
