"""Fase 4 "Amarrada no tronco": a chefona Ginkaze, a Julia amarrada e os objetos da clareira.

Ginkaze = o vento prateado (inspirada no Kakashi sem ser ele): mulher, cabelo cinza-prata
comprido e pontudo, faixa preta na DIAGONAL tapando um olho (a boca fica à mostra), roupa
azul-ardósia com faixa verde-água, bandana com redemoinho de vento. Sem máscara na boca, sem
colete verde, sem olho vermelho.
Quadros (64 x 104): parada (braços cruzados), torcendo 1 e 2, rindo, nervosa, triste,
entregando o prato; e caída (deitada, 104 x 64).

Julia amarrada (64 x 104, de frente, braços para trás do tronco): séria, fazendo força,
aflita (no erro) e solta (braços para cima, sorrindo).

Gera:
  - arte/ginkaze.png          → parada, torce1, torce2, rindo, nervosa, triste, prato, caida
  - arte/julia-amarrada.png   → amarrada, forca, aflita, solta
  - arte/fase4-objetos.png    → tronco, corda, corda rompida, lamen
  - arte/previa-fase4.png     → prévia para aprovação (cena no celular + quadros ampliados)

Rodar: uv run --with pillow python arte/sprite_fase4.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

import sprite_julia as sj
import sprite_ninjas as sn
import sprite_costas as sc
import sprite_fase3 as s3
from sprite_fase2 import SG, poly, render_grid

W, H = sj.W, sj.H
thick = s3.thick

# ---------------------------------------------------------------- Ginkaze
GPAL = dict(sj.PAL)
GPAL.update({
    'h': (196, 202, 214),  # cabelo prata
    'H': (238, 242, 248),  # brilho
    'J': (132, 140, 158),  # sombra
    'q': (78, 96, 128),    # roupa azul-ardósia
    'Q': (52, 66, 92),     # sombra
    'K': (40, 44, 58),     # calça
    'L': (66, 72, 90),
    'r': (70, 190, 178),   # faixa verde-água (vento)
    'R': (40, 130, 124),
    'U': (40, 150, 150),   # redemoinho na placa
    'P': (196, 202, 212), 'p': (150, 156, 170),
    'N': (30, 30, 38),     # pano da bandana e da faixa do olho
    'i': (90, 120, 160),   # íris cinza-azulada
    'd': (150, 200, 255),  # lágrima / suor
    'y': (250, 214, 120),  # macarrão do lamen
    'Y': (226, 150, 60),   # caldo
    'b': (30, 30, 36), 'B': (70, 72, 82),
})


def gk_braco(g, ombro, cotovelo, mao):
    thick(g, ombro, cotovelo, 3.8, 'o'); thick(g, cotovelo, mao, 3.3, 'o')   # contorno separa os braços
    g.ellipse(mao[0], mao[1], 3.9, 3.8, 'o')
    thick(g, ombro, cotovelo, 3.0, 'q')
    thick(g, cotovelo, mao, 2.5, 's')
    mx, my = mao
    ex, ey = cotovelo
    thick(g, ((mx * 3 + ex) / 4, (my * 3 + ey) / 4), ((mx * 2 + ex * 2) / 4, (my * 2 + ey * 2) / 4), 2.5, 'p')
    g.ellipse(mx, my, 3.1, 3.0, 's')
    g.set(int(mx) - 1, int(my) - 1, 'l')


def gk_rosto(g, expr):
    """Só o olho direito (da tela) aparece; o outro fica embaixo da faixa."""
    if expr == 'firme':
        g.rows(27, 35, ["  oooo", "oo    "])
        g.rows(30, 35, ["ooooooo", "oiiwwo", " oooo"])
        g.rows(40, 27, ["         o", "  ooooooo "])               # sorriso de canto
    elif expr == 'grito':
        g.rows(26, 35, [" oooo ", "o    o"])
        g.rows(29, 35, [" oooo ", "oiiwwo", "oeiwwo", " oooo "])
        g.rows(39, 28, ["MMMMMMMM", "MwwwwwwM", "MmmmmmmM", " MMMMMM "])
    elif expr == 'rindo':
        g.rows(26, 35, [" oooo ", "o    o"])
        g.rows(31, 35, [" oooo ", "o    o"])                       # olho fechado de rir
        g.rows(38, 26, ["MMMMMMMMMMMM", "MwwwwwwwwwwM", "MmmmmmmmmmmM", " MmmmmmmmmM ", "  MMMMMMMM  "])
    elif expr == 'nervosa':
        g.rows(27, 35, ["oo    ", "  oooo"])
        g.rows(30, 37, [" oo ", "oieo", " oo "])
        g.rows(41, 27, [" oo  oo  o", "o  oo  oo "])
        g.rows(22, 50, ["d", "dd", "dd"])
    elif expr == 'triste':
        g.rows(27, 35, ["oo    ", "  oooo"])
        g.rows(31, 35, ["oooooo", " oiio "])
        g.rows(34, 38, ["d", "d", "dd"])                             # lágrima
        g.rows(40, 28, ["  oooooo  ", " o      o "])
    elif expr == 'caida':
        g.ellipse(39, 32, 4.4, 4.4, 'w')
        g.rows(29, 36, [" ooo ", "o   o", "o oo ", "o  o ", " oo  "])
        g.rows(41, 27, [" oo  oo  o", "o  oo  oo "])
    g.rows(37, 40, ["uu"])


def ginkaze(pose='parada'):
    g = sj.G()
    # cabelo comprido atrás, com pontas nos lados e embaixo
    g.ellipse(32, 44, 18, 28, 'h')
    for y in (40, 56):                                                  # poucas pontas: cabelo, não juba
        sn.tri(g, (15, y), (16, y + 9), (8, y + 8), 'h')
        sn.tri(g, (49, y), (48, y + 9), (56, y + 8), 'h')
    for a, b, tip in [((14, 64), (22, 68), (13, 80)), ((22, 70), (30, 70), (24, 82)),
                      ((34, 70), (42, 70), (40, 82)), ((42, 68), (50, 64), (51, 80))]:
        sn.tri(g, a, b, tip, 'h')
    for y in range(H):
        for x in range(W):
            if g.px[y][x] == 'h' and g.get(x, y + 1) == '.' and y > 28:
                g.px[y][x] = 'J'
    for x0 in (18, 46):                                                 # mechas de brilho
        for k in range(14):
            if g.get(x0 + (k // 5) * (1 if x0 < 30 else -1), 40 + k * 2) == 'h':
                g.set(x0 + (k // 5) * (1 if x0 < 30 else -1), 40 + k * 2, 'H')

    # pernas: calça escura, canela enfaixada, sandália
    g.rect(22, 80, 30, 92, 'K'); g.rect(33, 80, 41, 92, 'K')
    g.rect(22, 80, 23, 92, 'L')
    for x0 in (22, 33):
        for y in range(86, 96):
            for x in range(x0, x0 + 9):
                g.set(x, y, 'v' if (y + x // 3) % 3 else 'V')
    for x0 in (20, 32):
        g.rows(96, x0, [" bbbbbbbbb ", "bbBbbbbBbbb", "bBbbbbbbbbbb", "WWWWWWWWWWWW"])

    # tronco: blusa azul-ardósia transpassada, faixa verde-água com ponta voando
    g.rect(28, 47, 35, 52, 's'); g.rect(28, 47, 29, 50, 'S')
    g.ellipse(32, 56, 13, 6, 'q')
    g.rect(20, 54, 43, 70, 'q')
    g.rows(52, 17, ["  qqq", " qqqq", "qqqqq", "qqqq"])
    g.rows(52, 42, ["qqq  ", "qqqq ", "qqqqq", " qqqq"])
    g.rect(20, 54, 21, 69, 'Q'); g.rect(42, 54, 43, 69, 'Q')
    g.rows(49, 27, ["ss    ss", "sss  sss", " ssssss ", "  ssss  ", "   ss   "])
    for i in range(10):
        g.set(26 + i, 50 + i, 'Q'); g.set(27 + i, 50 + i, 'P')        # gola transpassada clara
    for i in range(6):
        g.set(37 - i, 50 + i, 'Q')
    g.rect(20, 70, 43, 80, 'K'); g.rect(20, 70, 43, 70, 'L')
    for y in range(75, 81):
        g.set(31, y, 'o'); g.set(32, y, 'o')
    g.rect(20, 66, 43, 69, 'r'); g.rect(20, 66, 43, 66, 'H')
    g.rows(66, 17, ["rrr", "rRrr", " rRrr", "  rRrr", "   rRr", "    rR"])   # ponta da faixa

    # braços
    oe, od = (19, 57), (45, 57)
    if pose in ('parada', 'nervosa'):                                   # braços cruzados
        gk_braco(g, od, (48, 66), (25, 63))
        gk_braco(g, oe, (16, 66), (39, 62))
    elif pose == 'torce1':                                              # um punho para cima
        gk_braco(g, oe, (17, 67), (16, 77))
        gk_braco(g, od, (54, 47), (52, 33))
    elif pose == 'torce2':                                              # dois punhos para cima
        gk_braco(g, oe, (10, 47), (12, 33))
        gk_braco(g, od, (54, 47), (52, 33))
    elif pose == 'rindo':                                               # mãos na barriga
        gk_braco(g, oe, (16, 66), (27, 70))
        gk_braco(g, od, (48, 66), (37, 70))
    elif pose == 'prato':                                               # estende o lamen
        gk_braco(g, oe, (17, 67), (16, 77))
        gk_braco(g, od, (51, 64), (55, 67))
    else:                                                               # triste/caída: caídos
        gk_braco(g, oe, (17, 67), (16, 77))
        gk_braco(g, od, (47, 67), (48, 77))

    # cabeça
    g.ellipse(32, 32, 16, 17, 's')
    g.ellipse(32, 44, 9, 3, 'S')
    for y in range(40, 49):
        for x in range(16, 48):
            if ((x + .5 - 32) / 15) ** 2 + ((y + .5 - 32) / 15.5) ** 2 <= 1:
                g.set(x, y, 's')
    # cabelo da frente: topo, cortinas dos lados, franja pontuda
    g.ellipse(32, 19, 17.5, 8, 'h')
    g.mirror(22, 15, ["hhhh", "hhh", "hhh", "hhh", "hh", "hh", "hh", "h", "h", "h", "h", "h"])
    for a, b, tip in [((18, 22), (26, 22), (20, 31)), ((26, 22), (32, 22), (28, 27)),
                      ((39, 22), (47, 22), (46, 29))]:
        sn.tri(g, a, b, tip, 'h')
    # espetos do topo (pontudinho), com fio de brilho
    for a, b, tip in [((14, 19), (22, 13), (6, 3)), ((20, 14), (30, 11), (20, 0)),
                      ((28, 11), (38, 11), (33, 0)), ((36, 12), (46, 14), (46, 1)),
                      ((43, 15), (50, 21), (58, 7))]:
        sn.tri(g, a, b, tip, 'h')
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        for t in (.35, .5, .65):
            g.set(int(mx + (tip[0] - mx) * t), int(my + (tip[1] - my) * t), 'H')
    g.rows(12, 21, ["  HHHH", " H", "H"])
    # bandana com o redemoinho de vento
    g.rect(16, 16, 47, 16, 'o'); g.rect(16, 17, 47, 20, 'N'); g.rect(16, 21, 47, 21, 'o')
    g.rect(24, 15, 39, 22, 'o'); g.rect(25, 16, 38, 21, 'P'); g.rect(25, 21, 38, 21, 'p')
    g.rows(16, 28, ["  UUUUU ", " U     U", "U  UUU U", "U U   U ", " U UUU  "])
    g.rows(17, 47, ["oooo", "NNNNoo", "oNNNNNNo", " ooNNNNNo", "   ooooo"])
    # faixa preta na diagonal, tapando o olho esquerdo (da tela)
    thick(g, (36, 22), (14, 43), 2.7, 'o')
    thick(g, (36, 22), (14, 43), 1.8, 'N')
    for k in range(4, 18, 5):                                           # dobrinha do pano
        g.set(36 - k, 22 + k, 'L')
    gk_rosto(g, {'parada': 'firme', 'torce1': 'grito', 'torce2': 'grito', 'rindo': 'rindo',
                 'nervosa': 'nervosa', 'triste': 'triste', 'prato': 'triste',
                 'caida': 'caida'}[pose])
    if pose == 'prato':                                                 # tigela de lamen na mão
        g.rows(57, 48, ["   yyyyyy   ", " yyYyyyyYyy ", "xxxxxxxxxxxx", " xWxxWxxWxx ", "  xxxxxxxx  ", "    XXXX    "])
        g.rows(52, 50, ["  d  d", " d  d", "  d  d"])                   # fumacinha
    g.outline()
    return g.px


GK_POSES = ['parada', 'torce1', 'torce2', 'rindo', 'nervosa', 'triste', 'prato']


def ginkaze_caida():
    """Deitada no chão (104 x 64): a pose de braços caídos com olho em espiral, girada."""
    img = render_grid(ginkaze('caida'), GPAL)
    return img.rotate(90, expand=True)


# ---------------------------------------------------------------- Julia amarrada
JPAL = dict(s3.JPAL)
JPAL['D'] = (150, 200, 255)


def limpa_rosto(g):
    for cx in (25, 39):                                                # dentro das lentes
        for y in range(27, 40):
            for x in range(cx - 6, cx + 7):
                if ((x + .5 - cx) ** 2 + (y + .5 - 33) ** 2) ** .5 < 5.4 and g.px[y][x] != 'c':
                    g.px[y][x] = 's'
    for y in range(38, 46):
        for x in range(24, 41):
            if g.px[y][x] in 'MmwW':
                g.px[y][x] = 's'


def sem_bracos(g):
    for y in range(54, 84):
        for x in list(range(4, 22)) + list(range(42, 60)):
            if g.px[y][x] in 'sSlxXvVo':
                g.px[y][x] = '.'


def julia_amarrada(expr='seria'):
    base = sn.julia_ninja() if expr == 'solta' else s3.seria(sn.julia_ninja())
    g = sn.grid(base)
    sem_bracos(g)
    if expr == 'solta':                                                # braços para cima: livre!
        for om, cot, mao in [((19, 56), (12, 46), (10, 36)), ((45, 56), (52, 46), (54, 36))]:
            thick(g, om, cot, 2.8, 's'); thick(g, cot, mao, 2.5, 's')
            g.ellipse(mao[0], mao[1], 3.2, 3.1, 's')
        g.rect(9, 40, 12, 41, 'x')                                     # xuxinha no pulso
    else:                                                              # braços para trás do tronco
        thick(g, (19, 56), (17, 66), 2.6, 'S'); thick(g, (45, 56), (47, 66), 2.6, 'S')
        if expr != 'seria':
            limpa_rosto(g)
        if expr == 'forca':                                            # força: olhos apertados, dentes
            g.mirror(27, 20, ["ooo   ", "   oo "])
            g.mirror(31, 22, ["oo  ", "  oo", "oo  "])
            g.rows(40, 27, ["MMMMMMMMMM", "MwMwMwMwMM", "MMMMMMMMMM"])
            g.rows(22, 52, ["D", "DD"])
        elif expr == 'aflita':                                         # errou: aflita, suando
            g.mirror(27, 21, ["   oo", "ooo  "])
            g.mirror(31, 23, [" oo ", "oweo", " oo "])
            g.rows(41, 28, [" oo  oo ", "o  oo  o"])
            g.rows(22, 52, ["D", "DD", "DD"])
            g.rows(24, 8, ["D", "DD"])
    return sc.tidy(g.px)


JU_FRAMES = ['seria', 'forca', 'aflita', 'solta']

# ---------------------------------------------------------------- objetos
OPAL = dict(s3.OPAL)
OPAL.update({
    'G': (110, 170, 84),   # grama
    'g': (70, 124, 60),
    'x': (204, 40, 52), 'X': (140, 24, 36),   # tigela
    'n': (250, 216, 120), 'N': (214, 170, 80),  # macarrão
    'b': (226, 150, 60),   # caldo
    'E': (252, 250, 240), 'F': (255, 180, 40),  # ovo
    'k': (34, 60, 40),     # alga
    'P': (252, 246, 246), 'p': (255, 140, 170),  # bolinho de peixe
    'c': (214, 170, 110), 'C': (160, 120, 70),  # hashi
    'W': (106, 62, 32),
})


def tronco():
    g = SG(56, 172)
    g.rect(5, 6, 50, 164, 'w')
    for x in range(5, 51):                                             # casca: listras verticais
        if x % 7 in (0, 1):
            for y in range(8, 164):
                if (y // 9 + x) % 5:
                    g.set(x + (y // 23) % 2, y, 'W')
    g.rect(7, 8, 9, 162, 'Y'); g.rect(46, 8, 50, 164, 'W')
    for y, x0 in [(40, 14), (96, 30), (130, 18)]:                      # nós da madeira
        g.ellipse(x0, y, 3, 4, 'W'); g.ellipse(x0, y, 1.5, 2, 'Y')
    g.ellipse(27.5, 6, 23, 6, 'Y')                                     # topo cortado com anéis
    g.ellipse(27.5, 6, 16, 4, 'w'); g.ellipse(27.5, 6, 9, 2.3, 'Y'); g.ellipse(27.5, 6, 3, 1, 'w')
    poly(g, [(0, 171), (6, 154), (12, 171)], 'w')                       # raízes
    poly(g, [(43, 171), (50, 152), (56, 171)], 'W')
    for x in range(0, 56, 4):                                          # tufos de grama
        g.rows(166 + (x % 3), x, ["G ", "GG", "gG"])
    g.outline()
    return g


def corda():
    g = SG(64, 9)
    g.ellipse(32, 4.5, 31, 3.6, 'r')
    for y in range(9):
        for x in range(64):
            if g.px[y][x] == 'r' and (x + y) % 4 == 0:
                g.px[y][x] = 'R'
            if g.px[y][x] == 'r' and (x < 5 or x > 58):
                g.px[y][x] = 'R'                                       # dando a volta no tronco
    g.outline()
    return g


def corda_rompida():
    g = SG(64, 20)
    for p0, p1 in [((3, 5), (24, 12)), ((60, 5), (40, 12))]:
        thick(g, p0, p1, 2.4, 'r')
    for y in range(20):
        for x in range(64):
            if g.px[y][x] == 'r' and (x + y) % 4 == 0:
                g.px[y][x] = 'R'
    for x, y in [(26, 10), (27, 13), (26, 16), (28, 11), (37, 10), (36, 14), (38, 16), (35, 12)]:
        g.set(x, y, 'r')                                               # fios desfiados
    g.rows(2, 30, ["Y  Y", " YY ", "Y  Y"])                            # TEC! (estalo)
    g.outline()
    return g


def lamen():
    g = SG(32, 26)
    thick(g, (21, 1), (28, 13), .8, 'c'); thick(g, (24, 0), (30, 12), .8, 'C')   # hashis
    g.ellipse(15, 11, 13, 4.2, 'b')                                    # caldo
    for x in range(4, 27):                                             # macarrão
        g.set(x, 10 + (x // 2) % 2, 'n'); g.set(x, 12 - (x // 3) % 2, 'N')
    g.ellipse(9, 10, 3.2, 2.2, 'E'); g.ellipse(9, 10, 1.4, 1.1, 'F')    # ovo
    g.ellipse(20, 10, 2.6, 1.8, 'P'); g.set(20, 10, 'p'); g.set(21, 10, 'p')   # bolinho
    g.rect(13, 7, 15, 11, 'k')                                         # alga
    for y in range(12, 24):                                            # tigela
        for x in range(1, 31):
            if ((x + .5 - 15.5) / 14.5) ** 2 + ((y + .5 - 12) / 11) ** 2 <= 1:
                g.set(x, y, 'x')
    g.rect(2, 12, 29, 13, 'X')
    for x in (6, 12, 18, 24):
        g.rows(16, x, ["PP", " P"])
    g.rect(10, 23, 21, 24, 'X')
    g.outline()
    return g


OBJ_ORDEM = [('tronco', tronco), ('corda', corda), ('rompida', corda_rompida), ('lamen', lamen)]


# ---------------------------------------------------------------- prévia
def fonte(sz):
    try:
        return ImageFont.load_default(size=sz)
    except Exception:
        return ImageFont.load_default()


def seta(d, cx, cy, dirc, cor, r=12):
    pts = {'R': [(cx - r, cy - r), (cx + r, cy), (cx - r, cy + r)],
           'L': [(cx + r, cy - r), (cx - r, cy), (cx + r, cy + r)],
           'U': [(cx - r, cy + r), (cx, cy - r), (cx + r, cy + r)],
           'D': [(cx - r, cy - r), (cx, cy + r), (cx + r, cy - r)]}
    if dirc == 'A':
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=cor)
    else:
        d.polygon(pts[dirc], fill=cor)


def cena(gk, ju, objs):
    """Maquete 360x640 da fase, como fica no celular em pé."""
    S = 360, 640
    img = Image.new('RGBA', S)
    d = ImageDraw.Draw(img)
    for y in range(220):                                               # céu do fim da tarde
        t = y / 220
        d.line([(0, y), (360, y)], fill=(int(96 + 160 * t), int(90 + 80 * t), int(150 - 60 * t), 255))
    for y in range(220, 640):                                          # grama da clareira
        t = (y - 220) / 420
        d.line([(0, y), (360, y)], fill=(int(120 - 40 * t), int(168 - 40 * t), int(96 - 30 * t), 255))
    for i in range(9):                                                 # árvores ao fundo
        x = i * 46 - 10
        d.polygon([(x, 236), (x + 30, 120 + (i % 3) * 22), (x + 60, 236)], fill=(46, 74, 70, 255))
        d.polygon([(x + 10, 236), (x + 30, 150 + (i % 3) * 22), (x + 50, 236)], fill=(58, 92, 82, 255))
    for i in range(80):                                                # tufos de grama
        x, y = (i * 83) % 360, 250 + (i * 47) % 380
        d.line([(x, y), (x - 2, y - 6)], fill=(70, 124, 60, 255), width=2)
        d.line([(x + 3, y), (x + 4, y - 5)], fill=(150, 200, 100, 255), width=1)
    fx = Image.new('RGBA', S, (0, 0, 0, 0))                            # neblina prateada
    e = ImageDraw.Draw(fx)
    for y, a in [(240, 90), (300, 60), (520, 50)]:
        e.ellipse([-80, y - 18, 440, y + 18], fill=(226, 232, 244, a))
    img.alpha_composite(fx)

    cx, chao = 180, 470
    t = objs['tronco']
    img.alpha_composite(t, (cx - t.width // 2, chao - t.height + 6))
    j = ju[1]
    jx, jy = cx - 32, chao - 100
    img.alpha_composite(j, (jx, jy))
    for k, dy in enumerate((58, 68, 80)):                              # 3 voltas inteiras...
        img.alpha_composite(objs['corda'], (jx, jy + dy))
    img.alpha_composite(objs['rompida'], (jx, jy + 84))                # ...e uma arrebentando
    img.alpha_composite(gk[1], (272, 230))                              # Ginkaze torcendo

    d = ImageDraw.Draw(img)
    f = fonte(11)
    for k in range(3):                                                 # chances (2 de 3)
        x = 16 + k * 22
        cor = (255, 70, 90, 255) if k < 2 else (90, 60, 70, 255)
        d.ellipse([x, 14, x + 9, 23], fill=cor); d.ellipse([x + 8, 14, x + 17, 23], fill=cor)
        d.polygon([(x, 19), (x + 17, 19), (x + 8.5, 30)], fill=cor)
    d.text((262, 16), 'RODADA 4/10', fill=(255, 243, 176, 255), font=f)
    seq = ['R', 'L', 'U', 'A', 'D']                                    # a sequência pedida
    d.rounded_rectangle([20, 46, 340, 118], 10, fill=(20, 22, 40, 200))
    for k, s in enumerate(seq):
        x = 40 + k * 60
        feito = k < 2
        d.rounded_rectangle([x, 56, x + 44, 100], 8,
                            fill=(255, 210, 63, 255) if feito else (60, 64, 90, 255),
                            outline=(255, 255, 255, 255) if k == 2 else None, width=3)
        seta(d, x + 22, 78, s, (40, 30, 20, 255) if feito else (240, 240, 250, 255))
    d.rounded_rectangle([30, 106, 330, 112], 3, fill=(60, 64, 90, 255))
    d.rounded_rectangle([30, 106, 30 + 300 * .58, 112], 3, fill=(255, 140, 30, 255))
    d.text((150, 126), 'SOLTE-SE!', fill=(255, 255, 255, 255), font=fonte(14))
    # controles do celular: cruz à esquerda, AÇÃO à direita
    for dx, dy, s in [(0, -38, 'U'), (0, 38, 'D'), (-38, 0, 'L'), (38, 0, 'R')]:
        bx, by = 80 + dx, 568 + dy
        d.ellipse([bx - 20, by - 20, bx + 20, by + 20], fill=(255, 255, 255, 70))
        seta(d, bx, by, s, (255, 255, 255, 220), 8)
    d.ellipse([256, 528, 336, 608], fill=(255, 140, 30, 200))
    d.text((274, 561), 'ACAO', fill=(255, 255, 255, 255), font=fonte(16))
    return img


def rotulo(im, txt):
    out = Image.new('RGBA', (im.width, im.height + 22), (0, 0, 0, 0))
    out.alpha_composite(im, (0, 0))
    ImageDraw.Draw(out).text((4, im.height + 4), txt, fill=(60, 30, 10, 255), font=fonte(14))
    return out


if __name__ == '__main__':
    out = Path(__file__).parent

    gk = [render_grid(ginkaze(p), GPAL) for p in GK_POSES]
    caida = ginkaze_caida()
    sheet = Image.new('RGBA', (W * len(gk) + caida.width, H), (0, 0, 0, 0))
    for i, im in enumerate(gk):
        sheet.alpha_composite(im, (i * W, 0))
    sheet.alpha_composite(caida, (W * len(gk), H - caida.height))
    sheet.save(out / 'ginkaze.png')
    print('ginkaze: quadros de 64x104 em x=0..', W * (len(gk) - 1), '; caida', caida.size, 'em x=', W * len(gk))

    ju = [render_grid(julia_amarrada(e), JPAL) for e in JU_FRAMES]
    js = Image.new('RGBA', (W * len(ju), H), (0, 0, 0, 0))
    for i, im in enumerate(ju):
        js.alpha_composite(im, (i * W, 0))
    js.save(out / 'julia-amarrada.png')

    objs = {n: render_grid(f().px, OPAL) for n, f in OBJ_ORDEM}
    ow = sum(o.width for o in objs.values()); oh = max(o.height for o in objs.values())
    osheet = Image.new('RGBA', (ow, oh), (0, 0, 0, 0))
    x = 0
    for n, o in objs.items():
        osheet.alpha_composite(o, (x, oh - o.height))   # alinhado embaixo, como o main.js lê
        print(f'  {n}: [{x}, {o.width}, {o.height}],')
        x += o.width
    osheet.save(out / 'fase4-objetos.png')

    # prévia: cena (1,5x) à esquerda; Ginkaze, Julia e objetos ampliados à direita
    fundo = (255, 159, 28, 255)
    big = lambda im, s: im.resize((im.width * s, im.height * s), Image.NEAREST)
    sc_img = big(cena(gk, ju, objs), 1) .resize((540, 960), Image.NEAREST)
    nomes = ['parada', 'torcendo', 'torcendo 2', 'rindo (erro)', 'nervosa', 'triste', 'entrega o lamen']
    linhas = [
        [rotulo(big(gk[i], 3), nomes[i]) for i in range(4)],
        [rotulo(big(gk[i], 3), nomes[i]) for i in range(4, 7)],
        [rotulo(big(caida, 3), 'caida')] + [rotulo(big(objs['lamen'], 4), 'lamen'),
                                            rotulo(big(objs['corda'], 3), 'corda'),
                                            rotulo(big(objs['rompida'], 3), 'arrebentou')],
        [rotulo(big(ju[i], 3), n) for i, n in enumerate(['amarrada', 'forca', 'errou', 'solta!'])],
    ]
    gap = 24
    rw = max(sum(i.width for i in l) + gap * (len(l) + 1) for l in linhas)
    rh = sum(max(i.height for i in l) + gap for l in linhas) + gap
    prev = Image.new('RGBA', (40 + 540 + rw, max(1000, rh)), fundo)
    prev.alpha_composite(sc_img, (20, 20))
    y = gap
    for l in linhas:
        x = 580 + gap
        hmax = max(i.height for i in l)
        for im in l:
            prev.alpha_composite(im, (x, y + hmax - im.height)); x += im.width + gap
        y += hmax + gap
    prev.save(out / 'previa-fase4.png')
    print('ok', prev.size)
