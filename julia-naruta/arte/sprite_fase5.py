"""Fase 5 "Ruínas da Cobra": o chefão Hebizō, a cobra gigante, os objetos das ruínas e o final.

Hebizō = a cobra (inspirado no Orochimaru sem ser ele): pele branca, olhos amarelos de fenda
com sombra roxa, cabelo curto preto penteado para trás, roupa creme com corda roxa grossa na
cintura, calça escura e uma cobra verde enrolada na cintura com a cabeça levantada no quadril.
Bandana com uma cobra em "S".

Gera:
  - arte/hebizo.png          → parado1, parado2, anda1, anda2, lança, rindo, machucado, pele, preso
  - arte/cobra-gigante.png   → cabeça vista de cima: fechada, meio aberta, aberta (120 x 112)
  - arte/fase5-objetos.png   → raiz, coluna, buraco, arco, estátua (apagada/acesa), muro da curva,
                               pedra do teto, cobrinha (2), pele velha, jaula, portão, língua
  - arte/fase5-final.png     → barraca de lamen, pote vazio, pote cheio, Julia comendo (3),
                               Julia sorrindo
  - arte/previa-fase5.png    → prévia para aprovação (personagens ampliados + maquetes das cenas)

Rodar: uv run --with pillow python arte/sprite_fase5.py
"""
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

import sprite_julia as sj
import sprite_ninjas as sn
from sprite_fase2 import SG, poly, render_grid
from sprite_fase3 import thick, faixa

W, H = sj.W, sj.H
OUT = Path(__file__).parent

# ---------------------------------------------------------------- Hebizō
HPAL = dict(sj.PAL)
HPAL.update({
    'Z': (238, 238, 230),  # pele branca
    'z': (196, 196, 210),  # sombra da pele (lavanda)
    'a': (24, 24, 32),     # cabelo preto
    'A': (78, 84, 112),    # brilho do cabelo
    'y': (250, 214, 40),   # olho amarelo
    'i': (16, 16, 16),     # pupila em fenda
    'v': (150, 84, 172),   # sombra roxa dos olhos
    'c': (236, 224, 190),  # roupa creme
    'C': (194, 178, 138),  # sombra da roupa
    'L': (252, 246, 226),  # luz da roupa
    'r': (126, 62, 172),   # corda roxa
    'R': (84, 36, 120),    # sombra da corda
    'h': (170, 112, 214),  # brilho da corda
    'k': (62, 62, 78),     # calça / camiseta de baixo
    'K': (38, 38, 50),     # sombra / boca por dentro
    'n': (82, 156, 84),    # cobra verde
    'N': (48, 104, 58),    # sombra da cobra
    'm': (222, 220, 128),  # barriga da cobra
    'l': (226, 66, 112),   # língua
    'M': (118, 56, 92),    # contorno da boca
    'P': (196, 202, 212), 'p': (150, 156, 170),   # placa
    'G': (46, 30, 58),     # pano da bandana
    'S': (126, 62, 172),   # cobra da placa
    'g': (196, 140, 255),  # brilho roxo (jutsu)
    'j': (240, 224, 255),  # brilho roxo claro
    'q': (246, 244, 232),  # pele velha soltando
    'Q': (212, 208, 190),
    'X': (255, 60, 60), 'Y': (255, 220, 90),       # estrelinhas de dor
    'd': (150, 200, 255),  # suor
})


def heb_olho(g, x, y, lado, expr):
    """Olho amendoado puxado para fora. lado -1 = esquerdo da tela, +1 = direito."""
    if expr == 'tonto':
        g.ellipse(x + 3.5, y + 2.5, 4, 4, 'w')
        pat = [" ooo ", "o   o", "o oo ", "o  o ", " oo  "]
        g.rows(y, x + 1, pat if lado < 0 else [r[::-1] for r in pat])
        return
    if expr == 'dor':
        pat = ["       ", "oo     ", "  ooo  ", "     oo", "       "]
    elif expr == 'grito':
        pat = ["v       ", "oooooooo", "oyyyiyyo", "oyyyiyyo", " oooooo ", "  vvvv  "]
    else:
        pat = ["vv      ", "ooooooo ", " oyyiyyo", "  ooooo ", "  vvvv  "]
    if lado > 0:
        pat = [r[::-1] for r in pat]
    g.rows(y, x, pat)
    if expr == 'bravo':                                          # sobrancelha em V
        b = ["oo    ", " ooo  ", "   ooo"]
        g.rows(y - 3, x + 1, b if lado < 0 else [r[::-1] for r in b])


def heb_cabeca(g, cx, cy, expr='mau'):
    # orelhas, rosto comprido (queixo fino)
    g.ellipse(cx - 14.5, cy + 2, 2.4, 3.4, 'Z'); g.ellipse(cx + 14.5, cy + 2, 2.4, 3.4, 'Z')
    g.ellipse(cx, cy, 14.5, 13.5, 'Z')
    g.ellipse(cx, cy + 7, 11, 10.5, 'Z')
    g.ellipse(cx, cy + 15, 6, 2, 'z')
    for y in range(cy + 11, cy + 18):                            # queixo por cima da sombra
        for x in range(cx - 11, cx + 12):
            if ((x + .5 - cx) / 10.2) ** 2 + ((y + .5 - cy - 7) / 9.6) ** 2 <= 1:
                g.set(x, y, 'Z')
    g.set(cx - 15, cy + 2, 'z'); g.set(cx + 14, cy + 2, 'z')
    # cabelo curto penteado para trás, com bico no meio da testa
    for x in range(cx - 16, cx + 17):
        d = abs(x + .5 - cx)
        hl = cy - 13 + int(3.5 * (d / 12) ** 2) + max(0, 3 - int(d))   # testa arredondada + bico
        if 12.5 < d < 15.5:
            hl = cy - 1                                          # costeleta fina até a orelha
        for y in range(cy - 19, hl + 1):
            dome = ((x + .5 - cx) / 15.5) ** 2 + ((y + .5 - cy + 9) / 9.5) ** 2 <= 1
            if dome or g.get(x, y) != '.':
                g.set(x, y, 'a')
    for a, b, tip in [((cx - 15, cy - 6), (cx - 12, cy - 13), (cx - 20, cy - 12)),   # pontinhas para trás
                      ((cx + 15, cy - 6), (cx + 12, cy - 13), (cx + 20, cy - 12))]:
        sn.tri(g, a, b, tip, 'a')
    for x in range(cx - 9, cx + 6):                              # brilho penteado
        g.set(x, cy - 17 + abs(x - cx + 2) // 5, 'A')
    for t in range(10):                                          # mecha fina caindo na testa
        g.set(int(cx - 3 - t * .45), cy - 11 + t, 'a')
        if t < 6:
            g.set(int(cx - 2 - t * .45), cy - 11 + t, 'a')
    # bandana com a cobra em S
    for x in range(cx - 17, cx + 17):
        for y in range(cy - 17, cy - 12):
            if g.get(x, y) != '.':
                g.set(x, y, 'o' if y in (cy - 17, cy - 13) else 'G')
    g.rect(cx - 7, cy - 19, cx + 6, cy - 11, 'o'); g.rect(cx - 6, cy - 18, cx + 5, cy - 12, 'P')
    g.rect(cx - 6, cy - 12, cx + 5, cy - 12, 'p')
    g.rows(cy - 18, cx - 3, ["  SSS", " S   ", "  SS ", "    S", "SSS  "])
    g.rows(cy - 17, cx + 16, ["oooo", "GGGGoo", "oGGGGGo", " ooooo"])
    # olhos, narinas de cobra, boca
    heb_olho(g, cx - 12, cy - 3, -1, expr)
    heb_olho(g, cx + 4, cy - 3, +1, expr)
    g.set(cx - 2, cy + 5, 'z'); g.set(cx + 1, cy + 5, 'z')
    if expr == 'ri':                                             # risada com a língua bifurcada
        g.rows(cy + 8, cx - 7, ["MMMMMMMMMMMMMM", " MwKKKKKKKKwM ", "  MKKKKKKKKM  ", "   MMMMMMMM   "])
        g.rect(cx - 1, cy + 10, cx, cy + 15, 'l')
        g.set(cx - 2, cy + 16, 'l'); g.set(cx + 1, cy + 16, 'l')
        g.set(cx - 2, cy + 17, 'l'); g.set(cx + 1, cy + 17, 'l')
    elif expr == 'tonto':
        g.rows(cy + 10, cx - 5, [" MM  MM  M", "M  MM  MM "])
        g.rect(cx + 3, cy + 11, cx + 4, cy + 14, 'l'); g.set(cx + 5, cy + 15, 'l'); g.set(cx + 2, cy + 15, 'l')
        g.rows(cy - 6, cx + 16, ["d", "dd", "dd"])
    elif expr == 'grito':                                        # "SSSS!" boca aberta
        g.rows(cy + 8, cx - 4, [" MMMMMM ", "MKKKKKKM", "MKKllKKM", " MMMMMM "])
    elif expr == 'bravo':                                        # dentes cerrados
        g.rows(cy + 9, cx - 6, ["MMMMMMMMMMMM", "MwMwMwMwMwMw", "MMMMMMMMMMMM"])
    elif expr == 'dor':
        g.rows(cy + 9, cx - 5, ["  MMMMMM  ", " M wwww M ", "MMMMMMMMMM"])
    else:                                                        # sorriso de canto, largo e fino
        g.rows(cy + 9, cx - 7, ["M             ", "MM          MM", "  MMMMMMMMMM  "])
        g.set(cx + 4, cy + 11, 'w')                              # presinha


def heb_cobra_cintura(g, y0, cabeca=(55, 62), expr='olha'):
    """Cobra verde dando duas voltas no quadril, cabeça levantada à direita."""
    thick(g, (18, y0 + 8), (45, y0 + 5), 1.9, 'n')             # volta de baixo
    thick(g, (18, y0 + 1), (45, y0 - 1), 1.9, 'n')             # volta de cima
    thick(g, (18, y0 + 8), (15, y0 + 14), 1.5, 'n')            # rabo caindo à esquerda
    g.set(14, y0 + 15, 'n')
    for yy in range(y0 - 4, y0 + 11):                           # escamas e barriga
        for x in range(14, 50):
            if g.get(x, yy) == 'n':
                if g.get(x, yy + 1) not in 'nN':
                    g.set(x, yy, 'm')
                elif g.get(x, yy - 1) not in 'nNm':
                    g.set(x, yy, 'N')
                elif (x + yy * 2) % 6 == 0:
                    g.set(x, yy, 'N')
    hx, hy = cabeca
    thick(g, (44, y0 + 3), (hx - 2, hy + 6), 1.9, 'n')         # pescoço subindo
    g.ellipse(hx, hy, 5, 4, 'n')
    g.ellipse(hx, hy + 2.5, 3.5, 1.5, 'm')
    if expr == 'x':
        g.rows(hy - 2, hx - 3, ["o o", " o ", "o o"]); g.rows(hy - 2, hx + 1, ["o o", " o ", "o o"])
    else:
        g.set(hx - 2, hy - 1, 'y'); g.set(hx + 2, hy - 1, 'y')
        g.set(hx - 2, hy, 'i'); g.set(hx + 2, hy, 'i')
        if expr == 'lingua':
            g.rect(hx, hy + 4, hx, hy + 6, 'l'); g.set(hx - 1, hy + 7, 'l'); g.set(hx + 1, hy + 7, 'l')
    g.set(hx - 1, hy - 3, 'N'); g.set(hx + 1, hy - 3, 'N')


def heb_braco(g, ombro, mao, frente=True):
    thick(g, ombro, mao, 3.8, 'C')                             # manga larga
    thick(g, ombro, mao, 2.8, 'c')
    dx, dy = mao[0] - ombro[0], mao[1] - ombro[1]
    n = math.hypot(dx, dy) or 1
    px, py = -dy / n, dx / n
    for t in (-3, -2, 2, 3):                                    # punho largo da manga
        g.set(int(mao[0] + px * t), int(mao[1] + py * t), 'C')
    g.ellipse(mao[0] + dx / n * 3, mao[1] + dy / n * 3, 2.8, 2.8, 'Z')


def heb_corpo(g, pose, fr):
    # pernas: calça escura larga + sandália
    lift = {'anda': (fr * 3, (1 - fr) * 3)}.get(pose, (0, 0))
    for (x0, x1), up in zip(((22, 30), (33, 41)), lift):
        g.rect(x0, 80, x1, 93 - up, 'k'); g.rect(x0, 80, x0 + 1, 93 - up, 'K')
        g.rows(94 - up, x0 - 1, [" bbbbbbbbb", "bBbbbbbbbbb", "WWWWWWWWWWW"])
    # túnica creme, mais larga embaixo
    for y in range(50, 86):
        e = max(0, (y - 68) // 4)
        g.rect(18 - e, y, 45 + e, y, 'c')
        g.set(18 - e, y, 'C'); g.set(45 + e, y, 'C')
    g.ellipse(32, 52, 14, 4, 'c')
    for y in range(68, 86):                                     # abertura da túnica
        g.set(31, y, 'C')
    for y in range(53, 64):
        g.set(21, y, 'L')
    # gola em V com a camiseta escura por baixo
    poly(g, [(27, 49), (37, 49), (32, 61)], 'k')
    thick(g, (26, 49), (32, 61), .9, 'C'); thick(g, (38, 49), (32, 61), .9, 'C')
    g.rect(29, 45, 35, 49, 'Z'); g.rect(29, 45, 30, 48, 'z')     # pescoço
    # corda roxa grossa com laço
    g.rect(18, 63, 45, 67, 'r'); g.rect(18, 63, 45, 63, 'h'); g.rect(18, 67, 45, 67, 'R')
    for x in range(18, 46, 3):
        g.set(x, 65, 'R'); g.set(x + 1, 64, 'R')
    g.ellipse(25, 65, 3.4, 3, 'r'); g.set(25, 65, 'R')
    g.rows(61, 19, ["rr   ", "rrr  ", " rrh "]); g.rows(61, 28, ["  rr", " rrr", "hrr "])


def hebizo(pose='parado', fr=0):
    g = SG(W, H)
    expr = {'rindo': 'ri', 'machucado': 'tonto', 'pele': 'grito', 'preso': 'bravo',
            'lanca': 'grito'}.get(pose, 'mau')
    heb_corpo(g, pose, fr)
    cab = {'parado': (55, 62 - fr), 'anda': (55, 62 - fr)}.get(pose, (55, 62))
    cexpr = {'rindo': 'lingua', 'lanca': 'lingua', 'machucado': 'x', 'parado': 'lingua' if fr else 'olha'}.get(pose, 'olha')
    if pose == 'machucado':
        cab = (52, 70)
    # braços
    if pose == 'lanca':
        heb_braco(g, (17, 54), (13, 72))
        heb_braco(g, (46, 53), (58, 46))
        g.ellipse(61, 44, 4, 4, 'g'); g.ellipse(61, 44, 2, 2, 'j')
        for x, y in [(57, 38), (63, 37), (59, 51), (63, 50)]:
            g.set(x, y, 'g')
    elif pose == 'preso':                                        # agarrando as grades
        heb_braco(g, (17, 54), (11, 42))
        heb_braco(g, (46, 54), (52, 42))
    elif pose == 'rindo':                                        # mão no queixo, rindo
        heb_braco(g, (17, 54), (13, 72))
        heb_braco(g, (46, 54), (44, 46))
    elif pose == 'machucado':
        heb_braco(g, (17, 55), (11, 74))
        heb_braco(g, (46, 55), (52, 74))
    else:
        sw = (fr * 2 - 1) if pose == 'anda' else 0
        heb_braco(g, (17, 54), (13, 72 + sw))
        heb_braco(g, (46, 54), (50, 72 - sw))
    heb_cobra_cintura(g, 72, cab, cexpr)
    heb_cabeca(g, 32, 30, expr)
    if pose == 'machucado':
        for x, y in [(8, 6), (54, 4), (14, 0)]:
            g.rows(y, x, [" Y ", "YXY", " Y "])
    if pose == 'pele':                                           # casca de pele velha soltando
        mask = [[c != '.' for c in row] for row in g.px]
        for y in range(H):
            for x in range(W):
                if mask[y][x]:
                    continue
                near = any(0 <= x + dx < W and 0 <= y + dy < H and mask[y + dy][x + dx]
                           for dx in (-2, -1, 0, 1, 2) for dy in (-2, -1, 0, 1, 2))
                if near and (x * 7 + y * 3) % 11 not in (0, 1, 2):
                    g.set(x, y, 'q' if (x + y) % 5 else 'Q')
        for x, y in [(8, 30), (56, 40), (6, 60), (58, 78)]:      # lascas voando
            g.rows(y, x, ["qq", " Q"])
    g.outline()
    return g.px


HEB_POSES = [('parado', 0), ('parado', 1), ('anda', 0), ('anda', 1), ('lanca', 0),
             ('rindo', 0), ('machucado', 0), ('pele', 0), ('preso', 0)]


# ---------------------------------------------------------------- cobra gigante (vista de cima)
CPAL = dict(sj.PAL)
CPAL.update({
    'b': (106, 72, 142), 'B': (70, 44, 100), 'L': (150, 112, 190),   # escamas roxas
    'y': (255, 214, 40), 'Y': (255, 246, 170), 'i': (16, 16, 16),
    'm': (226, 104, 128), 'M': (170, 54, 84), 'K': (60, 16, 30),     # boca por dentro
    'l': (236, 70, 116), 'w': (252, 250, 240),
})


def cobra_gigante(abre):
    """abre: 0 fechada, 1 meio aberta, 2 aberta. Focinho para cima (ela persegue a Julia)."""
    g = SG(120, 112)
    top = [0, 10, 26][abre]                                       # quanto a cabeça "desce" ao abrir
    if abre:                                                      # maxila de baixo + boca por dentro
        jaw = [0, 18, 26][abre]
        g.ellipse(60, top + 4, 34, jaw, 'b')
        g.ellipse(60, top + 6, 28, jaw - 5, 'm')
        g.ellipse(60, top + 10, 15, jaw - 11, 'K')
        for x in range(36, 85):                                   # gengiva
            if g.get(x, top + 6 - jaw + 6) == 'm':
                g.set(x, top + 6 - jaw + 6, 'M')
        thick(g, (60, top + 14), (60, top - 2), 1.6, 'l')         # língua bifurcada
        thick(g, (60, top - 2), (55, top - 9), 1.2, 'l'); thick(g, (60, top - 2), (65, top - 9), 1.2, 'l')
    # cabeça de cima: focinho, testa larga, pescoço descendo para fora da tela
    oy = top
    g.ellipse(60, oy + 28, 30, 24, 'b')
    g.ellipse(60, oy + 58, 46, 34, 'b')
    g.rect(28, oy + 70, 92, 111, 'b')
    for y in range(112):                                          # escamas em losango
        for x in range(120):
            if g.get(x, y) == 'b':
                u, v = (x + (y // 7 % 2) * 4) % 8, y % 7
                if u in (0, 7) and v in (2, 3, 4) or u in (1, 6) and v in (1, 5):
                    g.set(x, y, 'B')
    for y in range(oy + 10, 112):                                 # faixa clara no meio das costas
        for x in (58, 59, 60, 61):
            if g.get(x, y) in 'bB' and (y // 3) % 3:
                g.set(x, y, 'L')
    # sobrancelhas de escama e olhos amarelos de fenda nas laterais
    for ex, s in ((30, -1), (90, 1)):
        g.ellipse(ex, oy + 46, 9, 6, 'B')
        g.ellipse(ex, oy + 48, 7, 5.5, 'y')
        g.ellipse(ex + s * 2, oy + 47, 3, 2.5, 'Y')
        g.rect(ex - 1, oy + 43, ex, oy + 53, 'i')
    g.set(53, oy + 8, 'B'); g.set(54, oy + 8, 'B'); g.set(66, oy + 8, 'B'); g.set(67, oy + 8, 'B')  # narinas
    if abre:                                                      # presas saindo do céu da boca
        for fx in (42, 78):
            poly(g, [(fx - 3, oy + 8), (fx + 3, oy + 8), (fx, oy - 6 - abre * 2)], 'w')
    g.outline()
    return g


def lingua():
    g = SG(16, 36)
    g.rect(6, 12, 9, 35, 'l'); g.rect(8, 12, 8, 35, 'M')
    thick(g, (7.5, 13), (3, 2), 1.4, 'l'); thick(g, (8, 13), (12.5, 2), 1.4, 'l')
    g.outline()
    return g


# ---------------------------------------------------------------- objetos das ruínas
OPAL = dict(sj.PAL)
OPAL.update({
    'k': (150, 150, 130), 'K': (104, 104, 90), 'L': (198, 196, 172),  # pedra antiga
    'g': (110, 152, 70), 'G': (78, 116, 50),                          # musgo
    'w': (124, 84, 52), 'W': (86, 56, 34), 'Y': (240, 190, 60),       # raiz / seta dourada
    'x': (22, 20, 28), 'X': (48, 44, 56),                             # buraco
    'e': (84, 84, 74), 'E': (255, 70, 60), 'F': (255, 200, 120),      # olhos da estátua
    'p': (150, 90, 200), 'P': (100, 54, 148), 'y': (255, 214, 40), 'i': (16, 16, 16),  # cobrinha
    'q': (240, 236, 222), 'Q': (204, 198, 182),                       # pele velha
    't': (206, 176, 96), 'T': (150, 120, 60), 'j': (236, 214, 150),   # bambu
    'r': (170, 120, 70),
    'l': (236, 70, 116), 'M': (170, 54, 84),
    'b': (106, 72, 142), 'B': (70, 44, 100),
})


def musgo(g, pts):
    for x, y in pts:
        g.rows(y, x, [" gg", "gGgg", " gG"])


def raiz():
    g = SG(64, 18)
    for x in range(2, 62):
        y = 8 + 3 * math.sin(x / 7)
        g.ellipse(x, y, 1.6, 3.4 - abs(x - 32) / 30, 'w')
    for x in range(4, 60, 5):
        g.set(x, int(8 + 3 * math.sin(x / 7)) - 1, 'W')
    g.ellipse(20, 9, 3, 2, 'W'); g.ellipse(45, 6, 2.5, 2, 'W')
    musgo(g, [(28, 3), (50, 10)])
    g.outline()
    return g


def coluna():
    g = SG(100, 30)
    g.rect(6, 5, 92, 25, 'k')
    for x in range(6, 93):
        g.set(x, 5, 'L'); g.set(x, 6, 'L'); g.set(x, 24, 'K'); g.set(x, 25, 'K')
        if x % 6 == 0:
            for y in range(9, 22):
                g.set(x, y, 'K')
    poly(g, [(6, 5), (2, 9), (5, 14), (1, 20), (6, 25)], 'k')    # ponta quebrada
    g.ellipse(93, 15, 5, 10.5, 'L'); g.ellipse(93, 15, 3, 7, 'k')
    for x, y in [(30, 12), (60, 18), (75, 10)]:
        g.rect(x, y, x + 3, y, 'K')
    musgo(g, [(14, 4), (48, 20), (80, 3)])
    g.outline()
    return g


def buraco():
    g = SG(64, 44)
    g.ellipse(32, 22, 30, 20, 'K')
    g.ellipse(32, 23, 26, 16, 'X')
    g.ellipse(32, 26, 23, 12, 'x')
    for a in range(0, 360, 30):                                  # pedras da beirada
        x = 32 + 29 * math.cos(math.radians(a)); y = 22 + 19 * math.sin(math.radians(a))
        g.ellipse(x, y, 3.5, 2.5, 'k'); g.set(int(x), int(y) - 1, 'L')
    musgo(g, [(4, 14), (50, 30)])
    g.outline()
    return g


def arco():
    g = SG(128, 34)
    for x0 in (0, 108):                                          # topo dos pilares
        g.rect(x0, 2, x0 + 19, 31, 'k'); g.rect(x0, 2, x0 + 19, 4, 'L'); g.rect(x0, 29, x0 + 19, 31, 'K')
        g.rect(x0 + 3, 8, x0 + 16, 25, 'K'); g.rect(x0 + 4, 9, x0 + 15, 24, 'k')
    g.rect(18, 9, 109, 23, 'k'); g.rect(18, 9, 109, 10, 'L'); g.rect(18, 22, 109, 23, 'K')
    for x in range(24, 106, 10):
        g.rect(x, 14, x + 5, 14, 'K')
    for x in range(30, 100, 17):                                 # cipós pendurados
        for y in range(23, 33):
            g.set(x + (y % 3 == 0), y, 'g')
    musgo(g, [(40, 7), (86, 18), (2, 26)])
    g.outline()
    return g


def estatua(acesa):
    """Estátua de cobra para pôr na lateral esquerda (o jogo espelha na direita)."""
    g = SG(44, 52)
    g.rect(4, 38, 30, 50, 'K'); g.rect(4, 38, 30, 40, 'k')       # pedestal
    g.ellipse(17, 34, 13, 6, 'k'); g.ellipse(17, 28, 10, 5, 'L'); g.ellipse(17, 28, 7, 3, 'k')
    thick(g, (16, 28), (20, 12), 4.5, 'k')                       # corpo erguido
    g.ellipse(26, 10, 12, 7, 'k')                                # cabeça olhando para o caminho
    g.ellipse(25, 7, 9, 3, 'L')
    g.rect(28, 13, 40, 15, 'x')                                  # boca aberta
    g.ellipse(24, 8, 2.4, 2, 'E' if acesa else 'e')
    if acesa:
        g.set(23, 7, 'F')
        for x, y in [(19, 3), (29, 2), (21, 13)]:
            g.set(x, y, 'E')
    for y in range(16, 36, 4):
        g.rect(14, y, 21, y, 'K')
    musgo(g, [(6, 41), (22, 45), (12, 20)])
    g.outline()
    return g


def muro_curva():
    """Muro do fim do corredor com a seta para a ESQUERDA (o jogo espelha para a direita)."""
    g = SG(128, 44)
    g.rect(0, 4, 127, 41, 'k'); g.rect(0, 2, 127, 6, 'L'); g.rect(0, 40, 127, 41, 'K')
    for r, y in enumerate(range(12, 40, 9)):                     # blocos de pedra
        g.rect(0, y, 127, y, 'K')
        for x in range((r % 2) * 10, 128, 20):
            g.rect(x, y - 8 if y > 12 else 7, x, y, 'K')
    poly(g, [(30, 22), (52, 10), (52, 17), (94, 17), (94, 28), (52, 28), (52, 35)], 'Y')
    musgo(g, [(4, 30), (104, 8), (70, 36)])
    g.outline()
    return g


def pedra_teto():
    g = SG(30, 28)
    poly(g, [(4, 10), (12, 2), (24, 4), (28, 14), (22, 25), (8, 24), (2, 17)], 'k')
    poly(g, [(8, 9), (13, 5), (20, 6), (16, 11)], 'L')
    poly(g, [(18, 20), (26, 14), (22, 24)], 'K')
    g.outline()
    return g


def cobrinha(fr):
    g = SG(30, 12)
    for x in range(2, 24):
        y = 6 + 2.4 * math.sin(x / 3.2 + fr * math.pi)
        g.ellipse(x, y, 1.3, 2 - (24 - x) / 30, 'p')
        if x % 3 == 0:
            g.set(x, int(y) + 1, 'P')
    hy = 6 + 2.4 * math.sin(24 / 3.2 + fr * math.pi)
    g.ellipse(25, hy, 3.4, 2.8, 'p')
    g.set(26, int(hy) - 1, 'y'); g.set(26, int(hy) + 1, 'y')
    if fr:
        g.set(29, int(hy), 'l')
    g.outline()
    return g


def pele_velha():
    g = SG(44, 60)
    g.ellipse(22, 12, 11, 10, 'q')                               # cabeça vazia
    poly(g, [(10, 22), (34, 22), (38, 46), (32, 58), (12, 58), (6, 46)], 'q')
    thick(g, (10, 26), (2, 40), 3, 'q'); thick(g, (34, 26), (42, 38), 3, 'q')
    for (a, b) in [((14, 30), (20, 38)), ((20, 38), (16, 46)), ((28, 26), (30, 36)),
                   ((26, 48), (32, 54)), ((18, 8), (24, 14))]:   # rachaduras
        thick(g, a, b, .6, 'Q')
    g.ellipse(18, 12, 2, 1.5, 'Q'); g.ellipse(26, 12, 2, 1.5, 'Q')
    g.outline()
    return g


def jaula():
    g = SG(84, 116)
    poly(g, [(0, 16), (42, 0), (84, 16)], 'T')                   # telhadinho
    poly(g, [(4, 15), (42, 3), (80, 15)], 't')
    for y in (16, 60, 108):                                      # traves
        g.rect(0, y, 83, y + 5, 't'); g.rect(0, y + 5, 83, y + 5, 'T'); g.rect(0, y, 83, y, 'j')
    for x in range(2, 84, 10):                                   # grades de bambu
        g.rect(x, 16, x + 3, 113, 't'); g.rect(x + 3, 16, x + 3, 113, 'T'); g.set(x, 30, 'j')
        for y in (38, 84):
            g.rect(x, y, x + 3, y, 'T')
        for y in (18, 62, 110):                                  # amarras
            g.rect(x - 1, y, x + 4, y + 1, 'r')
    g.outline()
    return g


def portao():
    g = SG(160, 64)
    g.rect(0, 0, 159, 63, 'K')
    g.rect(0, 0, 22, 63, 'k'); g.rect(137, 0, 159, 63, 'k')      # pilares
    g.rect(0, 0, 159, 10, 'k'); g.rect(0, 0, 159, 2, 'L')
    g.rect(24, 12, 78, 63, 'k'); g.rect(81, 12, 135, 63, 'k')    # portas fechadas
    g.rect(79, 12, 80, 63, 'x')
    for x0 in (24, 81):
        g.rect(x0 + 4, 16, x0 + 50, 59, 'K'); g.rect(x0 + 5, 17, x0 + 49, 58, 'k')
    for t in range(0, 60):                                       # cobra entalhada atravessando as portas
        x = 34 + t * 1.55; y = 38 + 10 * math.sin(t / 6)
        g.ellipse(x, y, 2.3, 2.3, 'b')
    g.ellipse(128, 38 + 10 * math.sin(59 / 6), 4.5, 3.5, 'b'); g.set(129, int(38 + 10 * math.sin(59 / 6)) - 1, 'y')
    musgo(g, [(4, 50), (140, 20), (60, 4)])
    g.outline()
    return g


OBJ_ORDEM = [('raiz', raiz), ('coluna', coluna), ('buraco', buraco), ('arco', arco),
             ('estatua', lambda: estatua(False)), ('estatua-acesa', lambda: estatua(True)),
             ('muro-curva', muro_curva), ('pedra-teto', pedra_teto),
             ('cobrinha0', lambda: cobrinha(0)), ('cobrinha1', lambda: cobrinha(1)),
             ('pele-velha', pele_velha), ('jaula', jaula), ('portao', portao)]


# ---------------------------------------------------------------- final: lamen
JPAL = dict(sj.PAL); JPAL.update(sn.PAL)
JPAL.update({
    'E': (232, 84, 40),    # tigela laranja-avermelhada
    'F': (252, 248, 238),  # borda branca
    'G': (252, 222, 120),  # macarrão
    'I': (184, 124, 64),   # hashi
})


def tigela(g, cx, cy, cheia=True):
    g.ellipse(cx, cy + 2, 7, 4.5, 'E')
    g.rect(cx - 7, cy - 1, cx + 7, cy, 'F')
    for x in range(cx - 5, cx + 6, 3):
        g.set(x, cy + 3, 'F')
    if cheia:
        g.rect(cx - 6, cy - 2, cx + 6, cy - 2, 'G'); g.set(cx - 2, cy - 3, 'G'); g.set(cx + 3, cy - 3, 'G')


def julia_comendo(fr):
    g = sn.grid(sn.julia_ninja())
    for y in range(54, 84):                                      # tira os braços do lado
        for x in list(range(6, 22)) + list(range(42, 58)):
            if g.px[y][x] in 'sSlxXvVo':
                g.px[y][x] = '.'
    thick(g, (19, 56), (21, 64), 3, 'K'); thick(g, (45, 56), (43, 64), 3, 'K')
    if fr == 0:                                                  # tigela na boca, hashi levando o lamen
        thick(g, (22, 64), (24, 52), 2.4, 's'); thick(g, (42, 64), (40, 50), 2.4, 's')
        tigela(g, 27, 50)
        thick(g, (41, 49), (33, 40), .6, 'I'); thick(g, (43, 49), (35, 40), .6, 'I')
        for x in (32, 34):
            for y in range(41, 48):
                g.set(x + (y % 2), y, 'G')
        for y in range(38, 46):                                  # boca aberta
            for x in range(24, 41):
                if g.px[y][x] in 'MmwW':
                    g.px[y][x] = 's'
        g.rows(40, 29, [" MM ", "MmmM", " MM "])
    else:                                                        # tigela no balcão, mastigando feliz
        thick(g, (22, 64), (26, 70), 2.4, 's'); thick(g, (42, 64), (38, 70), 2.4, 's')
        tigela(g, 32, 70)
        for y in range(38, 46):
            for x in range(24, 41):
                if g.px[y][x] in 'MmwW':
                    g.px[y][x] = 's'
        if fr == 1:                                              # bochecha cheia
            g.ellipse(19, 40, 3.5, 3.5, 's'); g.ellipse(45, 40, 3.5, 3.5, 's')
            g.rows(41, 27, ["MM  MM", "  MM  "])
        else:                                                    # sorrisão de alegria
            g.rows(39, 25, ["MMMMMMMMMMMMMM", "MwwwwwwwwwwwwM", " MmmmmmmmmmmM ", "  MMMMMMMMMM  "])
            for x, y in [(4, 8), (56, 12), (10, 0)]:              # coraçõezinhos
                g.rows(y, x, ["x x", "xxx", " x "])
        g.mirror(38, 17, ["uuuu", "uuu"])                        # bochecha corada
    g.outline()
    return g.px


def julia_sorri():
    g = sn.grid(sj.julia())
    for y in range(38, 46):
        for x in range(23, 42):
            if g.px[y][x] in 'MmwW':
                g.px[y][x] = 's'
    g.rows(39, 23, ["MMMMMMMMMMMMMMMM", "MwwwwwwwwwwwwwwM", " MwwwwwwwwwwwwM ",
                    "  MmmmmmmmmmmM  ", "   MMMMMMMMMM   "])
    g.mirror(37, 17, ["uuuu"])
    for x, y in [(4, 10), (56, 6)]:                              # brilhinhos
        g.rows(y, x, [" Y ", "YWY", " Y "])
    g.outline()
    return g.px


BPAL = dict(OPAL)
BPAL.update({
    'a': (255, 140, 40), 'A': (214, 96, 20),                     # cortina laranja
    'R': (220, 52, 40), 'S': (150, 30, 24), 'V': (255, 210, 120),  # lanterna
    'w': (150, 96, 56), 'W': (102, 62, 34), 'Y': (214, 160, 100),  # madeira
    'F': (252, 248, 238),
})


def barraca():
    g = SG(240, 180)
    g.rect(14, 20, 23, 179, 'w'); g.rect(216, 20, 225, 179, 'w')  # postes
    g.rect(22, 20, 23, 179, 'W'); g.rect(224, 20, 225, 179, 'W')
    poly(g, [(0, 22), (20, 2), (220, 2), (240, 22)], 'W')          # telhado
    poly(g, [(4, 20), (22, 6), (218, 6), (236, 20)], 'w')
    for x in range(24, 218, 12):
        g.rect(x, 8, x + 1, 19, 'W')
    g.rect(0, 20, 239, 24, 'Y'); g.rect(0, 24, 239, 25, 'W')
    for i, x in enumerate(range(26, 214, 38)):                      # cortina (noren) em tiras
        g.rect(x, 26, x + 34, 50, 'a'); g.rect(x, 48, x + 34, 50, 'A'); g.rect(x, 26, x + 1, 50, 'A')
        if i == 2:                                                  # tigela branca desenhada no pano
            g.ellipse(x + 17, 40, 7, 4, 'F'); g.rect(x + 10, 36, x + 24, 37, 'F')
            for k in (-3, 0, 3):
                g.set(x + 17 + k, 32, 'F'); g.set(x + 17 + k + 1, 31, 'F')
    for lx in (6, 233):                                             # lanternas de papel
        g.rect(lx - 1, 26, lx, 34, 'W')
        g.ellipse(lx, 46, 7, 11, 'R')
        for y in (40, 46, 52):
            g.rect(lx - 6, y, lx + 6, y, 'S')
        g.ellipse(lx - 2, 43, 2, 3, 'V')
        g.rect(lx - 4, 34, lx + 4, 35, 'K'); g.rect(lx - 4, 57, lx + 4, 58, 'K')
    g.rect(24, 120, 215, 125, 'Y'); g.rect(24, 125, 215, 126, 'W')   # balcão
    g.rect(24, 127, 215, 179, 'w')
    for x in range(24, 216, 16):
        g.rect(x, 127, x, 179, 'W')
    g.outline()
    return g


# ---------------------------------------------------------------- maquetes da prévia
def julia_frame(n, i):
    im = Image.open(OUT / n).convert('RGBA')
    return im.crop((i * W, 0, (i + 1) * W, H))


def ginkaze():
    """Ginkaze parada (quadro 0 de arte/ginkaze.png, da fase 4)."""
    return julia_frame('ginkaze.png', 0)


def esfera(img, cx, cy, r):
    """Rabluegan: bola azul com brilho (no jogo é desenhada no código)."""
    fx = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(fx)
    for k in range(6, 0, -1):
        rr = r * (1 + k * .35)
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=(90, 170, 255, 18 + 6 * (6 - k)))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(60, 140, 255, 255))
    d.ellipse([cx - r * .7, cy - r * .7, cx + r * .7, cy + r * .7], fill=(140, 200, 255, 255))
    d.ellipse([cx - r * .35, cy - r * .35, cx + r * .35, cy + r * .35], fill=(240, 250, 255, 255))
    for a in range(0, 360, 60):                                  # redemoinho
        d.arc([cx - r * .9, cy - r * .9, cx + r * .9, cy + r * .9], a, a + 35, fill=(230, 245, 255, 255), width=2)
    img.alpha_composite(fx)


def chao_ruinas(S, cor=(118, 122, 104)):
    img = Image.new('RGBA', S, cor + (255,))
    d = ImageDraw.Draw(img)
    for y in range(0, S[1], 32):                                 # lajes de pedra
        off = (y // 32 % 2) * 24
        for x in range(-off, S[0], 48):
            d.rectangle([x + 1, y + 1, x + 46, y + 30], fill=(132 + (x * 7 + y) % 14, 136 + (x * 3 + y) % 12, 116, 255),
                        outline=(96, 100, 86, 255))
    for i in range(40):                                          # musgo
        x, y = (i * 83) % S[0], (i * 131) % S[1]
        d.ellipse([x, y, x + 10 + i % 9, y + 6], fill=(96, 140, 62, 255))
    return img


def cena_corrida(objs, cobra):
    S = (360, 640)
    img = chao_ruinas(S)
    d = ImageDraw.Draw(img)
    for x0 in (0, 316):                                          # paredões com colunas
        d.rectangle([x0, 0, x0 + 44, 640], fill=(84, 90, 74, 255))
        for y in range(0, 640, 120):
            d.rectangle([x0 + 6, y + 10, x0 + 38, y + 90], fill=(150, 150, 130, 255), outline=(60, 62, 52, 255))
    def put(n, x, y, sc=2, flip=False):
        im = objs[n]
        im = im.resize((im.width * sc, im.height * sc), Image.NEAREST)
        if flip:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        img.alpha_composite(im, (x, y))
    put('muro-curva', 52, 0, 2)
    put('arco', 52, 120, 2)
    put('estatua-acesa', 40, 230, 2)
    lg = objs['lingua'].rotate(-90, expand=True).resize((36 * 2, 16 * 2), Image.NEAREST)
    for x in range(118, 300, 60):
        img.alpha_composite(lg.crop((0, 0, 60, 32)) if x < 270 else lg, (x, 248))
    put('coluna', 90, 330, 2)
    put('raiz', 60, 410, 2)
    cob = cobra.resize((cobra.width * 2, cobra.height * 2), Image.NEAREST)
    img.alpha_composite(cob, (180 - cob.width // 2, 470))
    jl = julia_frame('julia-costas.png', 1)
    img.alpha_composite(jl, (150, 400))
    return img


def cena_arena(heb, objs):
    S = (360, 640)
    img = chao_ruinas(S, (126, 120, 100))
    d = ImageDraw.Draw(img)
    d.ellipse([10, 120, 350, 600], outline=(90, 86, 70, 255), width=6)
    for a in range(0, 360, 40):
        x = 180 + 175 * math.cos(math.radians(a)); y = 360 + 245 * math.sin(math.radians(a))
        d.rectangle([x - 10, y - 26, x + 10, y + 6], fill=(150, 150, 130, 255), outline=(60, 62, 52, 255))
    hb = render_grid(heb, HPAL, 2)
    img.alpha_composite(hb, (180 - hb.width // 2, 170))
    cb = [objs['cobrinha0'], objs['cobrinha1']]
    for i, (x, y, ang) in enumerate([(130, 360, -60), (200, 350, -110), (90, 300, -30)]):
        im = cb[i % 2].resize((60, 24), Image.NEAREST).rotate(ang, expand=True)
        img.alpha_composite(im, (x, y))
    jl = julia_frame('julia-lados.png', 0)
    jl = jl.resize((W * 2, H * 2), Image.NEAREST)
    img.alpha_composite(jl, (96, 420))
    esfera(img, 140, 568, 11)
    return img


def cena_jaula(heb_preso, jaula_im):
    S = (360, 640)
    img = chao_ruinas(S, (126, 120, 100))
    hb = render_grid(heb_preso, HPAL, 2)
    img.alpha_composite(hb, (180 - hb.width // 2, 150))
    jl = jaula_im.resize((jaula_im.width * 2, jaula_im.height * 2), Image.NEAREST)
    img.alpha_composite(jl, (180 - jl.width // 2, 120))
    viloes = [julia_frame('yorukage.png', 0), julia_frame('momohana.png', 0),
              julia_frame('iwaashi.png', 0), ginkaze()]
    pos = [(0, 300), (250, 300), (30, 440), (220, 440)]
    for im, (x, y) in zip(viloes, pos):
        if im is not None:
            img.alpha_composite(im.resize((W * 2 - 20, H * 2 - 32), Image.NEAREST), (x, y))
    jn = julia_frame('julia-ninja.png', 0).resize((W * 2, H * 2), Image.NEAREST)
    img.alpha_composite(jn, (116, 420))
    return img


def cena_lamen(barr, comendo, vazio):
    S = (360, 640)
    img = Image.new('RGBA', S)
    d = ImageDraw.Draw(img)
    for y in range(640):                                         # noite
        t = y / 640
        d.line([(0, y), (360, y)], fill=(int(30 + 30 * t), int(28 + 20 * t), int(70 + 20 * t), 255))
    for i in range(30):
        x, y = (i * 97) % 360, (i * 53) % 200
        d.point([(x, y), (x + 1, y)], fill=(255, 250, 200, 255))
    d.rectangle([0, 560, 360, 640], fill=(70, 56, 46, 255))
    by = 200
    bb = barr.resize((360, 270), Image.NEAREST)                  # barraca 1,5x
    img.alpha_composite(bb, (0, by))
    balc = by + 180                                              # topo do balcão
    def sent(im, cx, sc):                                        # sentado: da cintura para cima
        im = im.resize((int(W * sc), int(H * sc)), Image.NEAREST)
        cint = int(72 * sc)
        img.alpha_composite(im.crop((0, 0, im.width, cint)), (cx - im.width // 2, balc - cint + 4))
    viloes = [julia_frame('yorukage.png', 0), julia_frame('momohana.png', 0),
              julia_frame('iwaashi.png', 0), ginkaze()]
    for im, cx in zip(viloes, (44, 104, 262, 320)):
        if im is not None:
            sent(im, cx, 1.2)
    sent(comendo, 182, 1.5)
    img.alpha_composite(bb.crop((0, 180, 360, 270)), (0, balc))  # balcão por cima
    vz = vazio.resize((vazio.width * 2, vazio.height * 2), Image.NEAREST)
    for k in range(8):                                           # pilha de potes vazios ao lado dela
        img.alpha_composite(vz, (222, balc - vz.height - k * 9 + 6))
    for k in range(4):
        img.alpha_composite(vz, (112, balc - vz.height - k * 9 + 6))
    return img


def tigela_solta(cheia):
    g = SG(18, 12)
    g.ellipse(9, 6, 8, 5, 'E'); g.rect(1, 2, 16, 3, 'F')
    for x in range(3, 16, 3):
        g.set(x, 8, 'F')
    if cheia:
        g.rect(2, 1, 15, 1, 'G'); g.set(6, 0, 'G'); g.set(11, 0, 'G')
    g.outline()
    return g


if __name__ == '__main__':
    heb = [hebizo(p, f) for p, f in HEB_POSES]
    sheet = faixa([render_grid(px, HPAL) for px in heb])
    sheet.save(OUT / 'hebizo.png')

    cobras = [cobra_gigante(a) for a in (0, 1, 2)]
    cimgs = [render_grid(c.px, CPAL) for c in cobras]
    faixa(cimgs).save(OUT / 'cobra-gigante.png')

    objs = {n: render_grid(f().px, OPAL) for n, f in OBJ_ORDEM}
    objs['lingua'] = render_grid(lingua().px, CPAL)
    order = [n for n, _ in OBJ_ORDEM] + ['lingua']
    faixa([objs[n] for n in order]).save(OUT / 'fase5-objetos.png')
    x = 0
    for n in order:
        print(f"  {n}: [{x}, {objs[n].width}, {objs[n].height}],"); x += objs[n].width

    comendo = [render_grid(julia_comendo(f), JPAL) for f in (0, 1, 2)]
    sorri = render_grid(julia_sorri(), JPAL)
    barr = render_grid(barraca().px, BPAL)
    vazio = render_grid(tigela_solta(False).px, JPAL)
    cheio = render_grid(tigela_solta(True).px, JPAL)
    faixa([barr, vazio, cheio] + comendo + [sorri]).save(OUT / 'fase5-final.png')

    # prévia: 1) Hebizō 4x  2) cobra + objetos  3) quatro maquetes  4) Julia no final 4x
    fundo = (56, 74, 58, 255)
    l1 = faixa([render_grid(px, HPAL, 4) for px in heb[:5]], fundo, 24)
    l2 = faixa([render_grid(px, HPAL, 4) for px in heb[5:]], fundo, 24)
    l3 = faixa([c.resize((c.width * 3, c.height * 3), Image.NEAREST) for c in cimgs], fundo, 24)
    l4 = faixa([objs[n].resize((objs[n].width * 3, objs[n].height * 3), Image.NEAREST)
                for n in order[:6]], fundo, 24)
    l5 = faixa([objs[n].resize((objs[n].width * 3, objs[n].height * 3), Image.NEAREST)
                for n in order[6:]], fundo, 24)
    cenas = [cena_corrida(objs, cimgs[1]), cena_arena(heb[4], objs),
             cena_jaula(heb[8], objs['jaula']), cena_lamen(barr, comendo[2], vazio)]
    l6 = faixa(cenas, fundo, 24)
    l7 = faixa([render_grid(julia_comendo(f), JPAL, 4) for f in (0, 1, 2)]
               + [render_grid(julia_sorri(), JPAL, 4)]
               + [cheio.resize((72, 48), Image.NEAREST), vazio.resize((72, 48), Image.NEAREST)], fundo, 24)
    linhas = [l1, l2, l3, l4, l5, l6, l7]
    big = Image.new('RGBA', (max(l.width for l in linhas), sum(l.height for l in linhas)), fundo)
    y = 0
    for l in linhas:
        big.alpha_composite(l, (0, y)); y += l.height
    big.save(OUT / 'previa-fase5.png')
    print('ok', big.size)
