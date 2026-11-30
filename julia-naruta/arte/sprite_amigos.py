"""História (2026-11-30, ideia do Helder): os chefes eram AMIGOS da Julia. No começo os 5 comem lamen;
o Hebizō joga bolas pretas e os amigos viram os ninjas malvados. No fim as bolas pretas saem deles,
voltam para o Hebizō e eles voltam a ser os amigos. Aqui: a versão AMIGA de cada um, feita a partir do
sprite de ninja aprovado (mesmo cabelo e cores, sem bandana, sem cara de malvado, roupa comum).

Gera:
  - arte/amigos.png         → Yorukage, Momohana, Iwaashi e Ginkaze amigos (64x104 cada) e a Julia normal
                              comendo lamen (3 quadros), na ordem: yoru, momo, iwa, gin, comendo0..2
  - arte/previa-amigos.png  → prévia para aprovação (amigo ao lado do ninja + a cena do lamen)

Rodar: uv run --with pillow python arte/sprite_amigos.py
"""
from pathlib import Path
from PIL import Image

import sprite_julia as sj
import sprite_ninjas as sn
import sprite_fase2 as s2
import sprite_fase3 as s3
import sprite_fase4 as s4
import sprite_fase5 as s5
from sprite_fase2 import render_grid
from sprite_fase3 import faixa

W, H = sj.W, sj.H
OUT = Path(__file__).parent
BAND = set('NPpCUoqn')                       # o que é bandana nas linhas 15..23 (placa, pano, símbolo, contorno)


def grid(px):
    g = sj.G(); g.px = [r[:] for r in px]; return g


def limpa_contorno(g):
    """Tira contornos soltos (sem nada colorido ao lado) e refaz o contorno."""
    for _ in range(3):
        src = [r[:] for r in g.px]
        for y in range(H):
            for x in range(W):
                if src[y][x] == 'o' and not any(0 <= x + dx < W and 0 <= y + dy < H and src[y + dy][x + dx] not in '.o'
                                                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1))):
                    g.px[y][x] = '.'
    g.outline()


def sem_bandana(g, cabelo, x1=47, band=BAND):
    """A bandana (linhas 15..23) vira cabelo; as pontas que voavam à direita somem."""
    for y in range(15, 24):
        for x in range(12, 58):
            if g.px[y][x] in band:
                g.px[y][x] = cabelo if x <= x1 and g.px[y][max(0, x - 1)] != '.' or (x <= x1 and x >= 15) else '.'


def rosto(g, y0, y1, x0, x1, pele='s', manter=''):
    """Limpa os traços do rosto (olhos, sobrancelhas, boca) numa caixa, deixando só a pele."""
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if g.px[y][x] in 'owieMmSuNL' and g.px[y][x] not in manter:
                g.px[y][x] = pele


def olhos_abertos(g, y, xl, xr):
    """Olhos redondos e simpáticos (como os da Momohana), com brilho."""
    for x0, flip in ((xl, False), (xr, True)):
        pat = [" oooo ", "owwiio", "owiieo", " oooo "]
        if flip:
            pat = [r[::-1] for r in pat]
        g.rows(y, x0, pat)


def pernas_normais(g):
    """Sem a faixa ninja na canela: perna normal."""
    for y in range(80, 97):
        for x in range(14, 50):
            if g.px[y][x] in 'vV':
                g.px[y][x] = 's' if x % 9 else 'S'


def sorriso(g, y, x0, larg=10, dentes=True):
    g.rows(y, x0, ["o" + " " * (larg - 2) + "o", " " + "o" * (larg - 2) + " "])
    if dentes:
        g.rows(y + 1, x0 + 2, ["w" * (larg - 4)])
        g.rows(y + 2, x0 + 2, ["o" * (larg - 4)])


# ---------------------------------------------------------------- os amigos
def yoru_amigo():
    g = grid(sn.yorukage())
    sem_bandana(g, 'a')
    rosto(g, 26, 41, 17, 46)
    g.mirror(28, 21, ["  ooo "])                       # sobrancelha arqueada (simpática)
    olhos_abertos(g, 30, 21, 37)
    g.mirror(36, 18, ["uuu"])                           # bochecha
    g.set(31, 36, 'S'); g.set(32, 37, 'S')              # nariz
    sorriso(g, 39, 27)
    sn.recolor(g, {'z': 'E', 'Z': 'F'})                 # camiseta azul-clara (o cachecol roxo fica)
    pernas_normais(g)
    limpa_contorno(g)
    return g.px


def momo_amiga():
    g = grid(s2.momohana('parada'))
    sem_bandana(g, 'h', x1=48)
    rosto(g, 26, 42, 17, 47, manter='')
    g.mirror(28, 21, ["  ooo "])
    olhos_abertos(g, 30, 21, 37)
    g.mirror(37, 18, ["uuu"])
    g.set(31, 37, 'S'); g.set(32, 38, 'S')
    sorriso(g, 40, 27)
    sn.recolor(g, {'G': 's', 'g': 'l'})                 # sem as luvas de luta
    pernas_normais(g)
    limpa_contorno(g)
    return g.px


def iwa_amigo():
    g = grid(s3.iwaashi('parado', False, cara='amigo'))   # sem os pesos, com o sorriso de amigo
    sn.recolor(g, {'q': 'E', 'Q': 'F', 'L': 'G', 'N': 'F', 'P': 'E', 'p': 'F', 'U': 'F', 'f': 's', 'F': 'S'})   # roupa comum vermelha
    limpa_contorno(g)
    return g.px


def gin_amiga():
    g = grid(s4.ginkaze('parada'))
    # tira a faixa do olho: dentro do rosto vira pele, fora vira cabelo
    for y in range(16, 46):
        row = g.px[y]
        pele = [x for x in range(W) if row[x] in 'sS']
        for x in range(W):
            if row[x] in 'NL' or (row[x] == 'o' and y > 21 and any(row[k] in 'NL' for k in range(max(0, x - 1), min(W, x + 2)))):
                if pele and min(pele) - 1 <= x <= max(pele) + 1 and y >= 24:
                    row[x] = 's'
                elif y >= 22:
                    row[x] = 'h'
    sem_bandana(g, 'h', x1=49, band=set('NPpUo'))
    for y in range(14, 50):                               # o lado esquerdo da cabeça vira o espelho do direito (limpo)
        for x in range(0, 32):
            g.px[y][x] = g.px[y][63 - x]
    rosto(g, 26, 42, 17, 47)
    g.mirror(28, 21, ["  ooo "])
    olhos_abertos(g, 30, 21, 37)
    g.mirror(37, 18, ["uuu"])
    g.set(31, 37, 'S'); g.set(32, 38, 'S')
    sorriso(g, 40, 27)
    pernas_normais(g)
    limpa_contorno(g)
    return g.px


# paletas: a de cada ninja + as cores da roupa comum
YPAL = dict(sn.PAL); YPAL.update({'E': (150, 190, 240), 'F': (104, 142, 200)})
MPAL = dict(s2.PAL)
IPAL = dict(s3.IPAL); IPAL.update({'E': (214, 64, 56), 'F': (160, 40, 40), 'G': (240, 120, 110)})   # vermelho (laranja lembraria o Naruto)
GPAL = dict(s4.GPAL)
AMIGOS = [(yoru_amigo, YPAL), (momo_amiga, MPAL), (iwa_amigo, IPAL), (gin_amiga, GPAL)]


# ---------------------------------------------------------------- a Julia normal comendo lamen
def julia_normal_comendo(fr):
    g = grid(sj.julia())
    for y in range(54, 84):                               # tira os braços do lado
        for x in list(range(6, 22)) + list(range(42, 58)):
            if g.px[y][x] in 'sSlxXvVo':
                g.px[y][x] = '.'
    s3.thick(g, (19, 56), (21, 64), 3, 't'); s3.thick(g, (45, 56), (43, 64), 3, 't')   # manguinha da blusa
    for y in range(38, 46):
        for x in range(23, 42):
            if g.px[y][x] in 'MmwW':
                g.px[y][x] = 's'
    if fr == 0:
        s3.thick(g, (22, 64), (24, 52), 2.4, 's'); s3.thick(g, (42, 64), (40, 50), 2.4, 's')
        s5.tigela(g, 27, 50)
        s3.thick(g, (41, 49), (33, 40), .6, 'I'); s3.thick(g, (43, 49), (35, 40), .6, 'I')
        for x in (32, 34):
            for y in range(41, 48):
                g.set(x + (y % 2), y, 'G')
        g.rows(40, 29, [" MM ", "MmmM", " MM "])
    else:
        s3.thick(g, (22, 64), (26, 70), 2.4, 's'); s3.thick(g, (42, 64), (38, 70), 2.4, 's')
        s5.tigela(g, 32, 70)
        if fr == 1:
            g.ellipse(19, 40, 3.5, 3.5, 's'); g.ellipse(45, 40, 3.5, 3.5, 's')
            g.rows(41, 27, ["MM  MM", "  MM  "])
        else:
            g.rows(39, 25, ["MMMMMMMMMMMMMM", "MwwwwwwwwwwwwM", " MmmmmmmmmmmM ", "  MMMMMMMMMM  "])
            for x, y in [(4, 8), (56, 12), (10, 0)]:
                g.rows(y, x, ["x x", "xxx", " x "])
        g.mirror(38, 17, ["uuuu", "uuu"])
    g.outline()
    return g.px


JNPAL = dict(sj.PAL); JNPAL.update({'E': (232, 84, 40), 'F': (252, 248, 238), 'G': (252, 222, 120), 'I': (184, 124, 64)})


if __name__ == '__main__':
    amigos = [render_grid(f(), pal) for f, pal in AMIGOS]
    comendo = [render_grid(julia_normal_comendo(k), JNPAL) for k in (0, 1, 2)]
    faixa(amigos + comendo).save(OUT / 'amigos.png')

    # prévia: cada amigo ao lado do ninja (4x), a Julia normal comendo (4x) e a cena do lamen com os 5
    fundo = (56, 44, 90, 255)
    ninjas = [Image.open(OUT / n).convert('RGBA').crop((0, 0, W, H)) for n in ('yorukage.png', 'momohana.png', 'iwaashi.png', 'ginkaze.png')]
    z = lambda im, k: im.resize((im.width * k, im.height * k), Image.NEAREST)
    l1 = faixa(sum([[z(a, 4), z(n, 4)] for a, n in zip(amigos[:2], ninjas[:2])], []), fundo, 24)
    l2 = faixa(sum([[z(a, 4), z(n, 4)] for a, n in zip(amigos[2:], ninjas[2:])], []), fundo, 24)
    l3 = faixa([z(c, 4) for c in comendo], fundo, 24)
    # cena: barraca à noite com os 5 sentados
    cena = Image.new('RGBA', (360, 640), (30, 28, 70, 255))
    barr = Image.open(OUT / 'fase5-final.png').convert('RGBA').crop((0, 0, 240, 180)).resize((360, 270), Image.NEAREST)
    cena.alpha_composite(barr, (0, 200))
    balc = 380
    def sent(im, cx, sc):
        im = im.resize((int(W * sc), int(H * sc)), Image.NEAREST)
        h = int(74 * sc); cena.alpha_composite(im.crop((0, 0, im.width, h)), (cx - im.width // 2, balc - h + 6))
    for im, cx in zip(amigos, (46, 104, 262, 318)):
        sent(im, cx, 1.2)
    sent(comendo[2], 182, 1.5)
    cena.alpha_composite(barr.crop((0, 180, 360, 270)), (0, balc))
    linhas = [l1, l2, faixa([l3, cena], fundo, 0)]
    big = Image.new('RGBA', (max(l.width for l in linhas), sum(l.height for l in linhas)), fundo)
    y = 0
    for l in linhas:
        big.alpha_composite(l, (0, y)); y += l.height
    big.save(OUT / 'previa-amigos.png')
    print('ok', big.size)
