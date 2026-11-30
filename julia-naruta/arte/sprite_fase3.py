"""Fase 3 "Terra": a Julia virando o corpo na arena, o chefe Iwaashi e os objetos da estrada.

Julia (64 x 104 por quadro):
  - de frente andando (4 quadros), a partir da Julia ninja aprovada
  - de lado andando para a direita (4 quadros; para a esquerda o jogo espelha)
  - defende (de frente, braços cruzados) e soco (de lado)

Iwaashi = o pé de pedra, ninja do chute (inspirado no Lee sem ser ele): macacão terracota,
cuia preta com algumas pontas, olhos redondos, faixas bege nas mãos, pesos nos tornozelos.
Poses: parado, chute, rasteira, salto, tonto — com e sem os pesos.

Gera:
  - arte/julia-lados.png     → frente1..4, lado1..4, defende, soco
  - arte/iwaashi.png         → linha 1 com pesos, linha 2 sem pesos (5 quadros cada)
  - arte/fase3-objetos.png   → pedra (2), estaca (3), tora, boneco (2), muro
  - arte/previa-fase3.png    → prévia para aprovação

Rodar: uv run --with pillow python arte/sprite_fase3.py
"""
import math
from pathlib import Path
from PIL import Image, ImageDraw

import sprite_julia as sj
import sprite_ninjas as sn
import sprite_costas as sc
from sprite_fase2 import SG, poly, render_grid

W, H = sj.W, sj.H
JPAL = dict(sj.PAL); JPAL.update(sn.PAL)


def thick(g, p0, p1, r, c):
    """Linha grossa (membro): círculos ao longo do segmento."""
    n = int(max(abs(p1[0] - p0[0]), abs(p1[1] - p0[1]))) * 2 + 1
    for i in range(n + 1):
        t = i / n
        g.ellipse(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, r, r, c)


# ---------------------------------------------------------------- Julia de lado
def perna(g, hip, knee, foot, perto):
    pele, faixa, faixa2 = ('s', 'v', 'V') if perto else ('S', 'V', 'V')
    thick(g, hip, knee, 3.2, pele)
    thick(g, knee, foot, 2.8, 'X1')
    for y in range(g.h if hasattr(g, 'h') else H):          # canela enfaixada em listras
        for x in range(W):
            if g.px[y][x] == 'X1':
                g.px[y][x] = faixa if (y + x // 3) % 3 else faixa2
    fx, fy = foot
    g.rect(int(fx) - 3, int(fy) + 1, int(fx) + 5, int(fy) + 3, 'b' if perto else 'K')
    g.rect(int(fx) - 2, int(fy) + 1, int(fx) + 3, int(fy) + 1, 'B' if perto else 'L')
    g.rect(int(fx) - 3, int(fy) + 4, int(fx) + 6, int(fy) + 4, 'W')


def braco(g, ombro, mao, perto, punho=False):
    thick(g, ombro, ((ombro[0] * 2 + mao[0]) / 3, (ombro[1] * 2 + mao[1]) / 3), 3, 'K' if perto else 'L')
    thick(g, ((ombro[0] * 2 + mao[0]) / 3, (ombro[1] * 2 + mao[1]) / 3), mao, 2.4, 's' if perto else 'S')
    g.ellipse(mao[0], mao[1], 3 if punho else 2.6, 3 if punho else 2.6, 's' if perto else 'S')
    if punho:
        for k in (-1, 1):
            g.set(int(mao[0]) + 1, int(mao[1]) + k, 'S')


def lado(pernas, bracos, soco=False):
    """Julia ninja de perfil, olhando para a direita.
    pernas = (perto, longe), cada uma (quadril, joelho, pé); bracos = (perto, longe) = mão."""
    g = SG(W, H)
    ombro = (32, 56)
    # membros de trás (longe)
    perna(g, *pernas[1], perto=False)
    braco(g, ombro, bracos[1], False)
    # cabelo comprido atrás, ao vento (espetos para trás)
    g.ellipse(25, 42, 7, 16, 'y')
    for y in (36, 48):
        sn.tri(g, (20, y), (21, y + 8), (11, y + 4), 'y')
    sn.tri(g, (20, 54), (29, 56), (17, 64), 'y')
    sn.tri(g, (23, 55), (30, 56), (26, 64), 'y')
    # tronco: blusa laranja com ombro preto, short preto
    g.rect(25, 52, 41, 70, 'q')
    g.ellipse(33, 54, 8, 3, 'q')
    g.ellipse(40, 61, 3, 6, 'q')                                     # peito
    g.rect(25, 52, 26, 70, 'Q')
    g.rect(25, 52, 41, 56, 'K'); g.rect(38, 50, 41, 54, 'K')
    g.rect(41, 66, 41, 70, 'Q')
    g.rect(25, 70, 41, 80, 'K'); g.rect(25, 70, 41, 70, 'L')
    g.rect(33, 50, 37, 53, 's')                                      # pescoço
    # perna e braço da frente
    perna(g, *pernas[0], perto=True)
    if soco:
        braco(g, ombro, bracos[0], True, punho=True)
        g.rect(int(bracos[0][0]) - 4, int(bracos[0][1]) - 2, int(bracos[0][0]) - 3, int(bracos[0][1]) + 2, 'x')
    else:
        braco(g, ombro, bracos[0], True)
    # cabeça: cabelo inteiro, depois o rosto por cima
    g.ellipse(32, 31, 15.5, 17, 'y')
    for y in range(14, 50):
        for x in range(30, 50):
            if ((x + .5 - 40) / 9.5) ** 2 + ((y + .5 - 35) / 13.5) ** 2 <= 1 and y > 23:
                g.set(x, y, 's')
    g.rect(47, 32, 48, 35, 's'); g.set(49, 34, 's')                   # nariz
    g.ellipse(37, 45, 5, 2.5, 'S')                                    # sombra do queixo
    for y in range(40, 49):
        for x in range(30, 50):
            if ((x + .5 - 40) / 9) ** 2 + ((y + .5 - 35) / 12.5) ** 2 <= 1:
                g.set(x, y, 's')
    g.ellipse(32, 35, 2.5, 3.5, 's'); g.set(32, 35, 'S'); g.set(32, 36, 'S')   # orelha
    # franja pontuda na testa
    for a, b, tip in [((30, 22), (38, 22), (37, 29)), ((36, 22), (44, 22), (43, 28)),
                      ((42, 22), (48, 24), (48, 29))]:
        sn.tri(g, a, b, tip, 'y')
    # espetos do topo, jogados para trás
    for a, b, tip in [((16, 22), (24, 14), (6, 8)), ((22, 15), (32, 13), (18, 1)),
                      ((30, 13), (40, 14), (33, 0)), ((38, 14), (46, 19), (47, 5))]:
        sn.tri(g, a, b, tip, 'y')
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        for t in (.4, .6):
            g.set(int(mx + (tip[0] - mx) * t), int(my + (tip[1] - my) * t), 'Y')
    for x0, y0 in [(20, 26), (24, 34), (21, 44), (26, 50)]:          # mechas
        for k in range(5):
            if g.get(x0 - k // 2, y0 + k) == 'y':
                g.set(x0 - k // 2, y0 + k, 'O')
    # bandana: faixa em volta, placa na frente com o sol, nó e pontas voando atrás
    for x in range(17, 48):
        for y in range(16, 22):
            if g.get(x, y) != '.':
                g.set(x, y, 'o' if y in (16, 21) else 'N')
    g.rect(39, 15, 48, 22, 'o'); g.rect(40, 16, 47, 21, 'P'); g.rect(40, 21, 47, 21, 'p')
    g.ellipse(44, 18.5, 1.8, 1.8, 'U'); g.set(44, 16, 'U'); g.set(46, 18, 'U'); g.set(44, 21, 'U'); g.set(42, 18, 'U')
    g.rows(16, 4, ["   oooooooooo", " ooNNNNNNNNNN", "oNNNNNNNoooo", " ooooooo"])
    g.rows(20, 2, ["  ooooooo", " oNNNNNNNN", "  oooooNNo", "       oo"])
    # óculos redondo, olho fechado sorrindo, boca
    g.ellipse(42, 31, 4.2, 4.2, 'g'); g.ellipse(42, 31, 3, 3, 's')
    g.set(41, 29, 'c'); g.set(40, 30, 'c')
    g.rows(29, 40, ["oo  ", "  oo"])                                 # sobrancelha firme
    g.rows(31, 41, ["oo", "eo"])                                      # olho aberto
    g.rect(32, 30, 37, 30, 'g')                                       # haste
    if soco:                                                          # grito do golpe
        g.rows(39, 43, ["MMMM", "MmmM", " MM"])
    else:                                                             # boca fechada, séria
        g.rows(40, 43, ["MMMM"])
    g.outline()
    return g.px


# quadros de corrida de lado: (quadril, joelho, pé) e mãos
_P = {
    'frente': ((34, 79), (40, 87), (43, 95)),
    'tras':   ((31, 79), (28, 88), (22, 94)),
    'apoio':  ((32, 79), (33, 88), (32, 95)),
    'sobe':   ((32, 79), (38, 85), (31, 91)),
}
_M = {'frente': (43, 68), 'tras': (23, 68), 'meio': (34, 73)}


def lado_frames():
    return [
        lado((_P['frente'], _P['tras']), (_M['tras'], _M['frente'])),
        lado((_P['apoio'], _P['sobe']), (_M['meio'], _M['meio'])),
        lado((_P['tras'], _P['frente']), (_M['frente'], _M['tras'])),
        lado((_P['sobe'], _P['apoio']), (_M['meio'], _M['meio'])),
    ]


def soco_frame():
    return lado((_P['frente'], _P['tras']), ((58, 56), (38, 60)), soco=True)


# ---------------------------------------------------------------- Julia de frente
def seria(px):
    """Troca o rosto sorrindo da Julia ninja por um rosto sério de luta."""
    g = sn.grid(px)
    for cx in (25, 39):                                               # limpa dentro das lentes
        for y in range(27, 40):
            for x in range(cx - 6, cx + 7):
                if ((x + .5 - cx) ** 2 + (y + .5 - 33) ** 2) ** .5 < 5.4 and g.px[y][x] != 'c':
                    g.px[y][x] = 's'
    g.mirror(28, 21, ["oo    ", " ooo  ", "   oo "])                     # sobrancelha firme, em V
    g.mirror(32, 23, [" oo ", "oweo", " oo "])                        # olho aberto
    for y in range(38, 46):                                           # limpa o sorriso
        for x in range(24, 41):
            if g.px[y][x] in 'MmwW':
                g.px[y][x] = 's'
    g.rows(41, 29, ["MMMMMM"])
    return g.px


def frente_frames():
    base = seria(sn.julia_ninja())
    c1 = sc.tidy(sc.move_block(sc.shift_cols(base, 19, 32, 5), 10, 21, 56, 82, -2))
    c3 = sc.tidy(sc.move_block(sc.shift_cols(base, 32, 46, 5), 43, 54, 56, 82, -2))
    return [c1, base, c3, base]


def defende_frame():
    g = sn.grid(seria(sn.julia_ninja()))
    # tira os braços do lado (pele/xuxinha/relógio fora do tronco)
    for y in range(54, 82):
        for x in list(range(8, 22)) + list(range(42, 56)):
            if g.px[y][x] in 'sSlxXvVo' and not (22 <= x <= 41):
                # mantém o cabelo amarelo que cai nos ombros
                g.px[y][x] = '.'
    # braços cruzados em X na frente do peito, punhos na altura do queixo
    def antebraco(cot, punho, pele):
        thick(g, cot, punho, 3.6, 'o'); thick(g, cot, punho, 2.6, pele)
        g.ellipse(punho[0], punho[1], 4.4, 4.2, 'o'); g.ellipse(punho[0], punho[1], 3.4, 3.2, pele)
        g.set(int(punho[0]) - 1, int(punho[1]) - 2, 'l')
    thick(g, (19, 56), (21, 64), 3, 'K'); thick(g, (45, 56), (43, 64), 3, 'K')   # braço (ombro)
    antebraco((42, 64), (24, 46), 'S')                                # o de trás
    antebraco((22, 64), (40, 46), 's')                                # o da frente
    g.rect(34, 50, 36, 53, 'x'); g.rect(36, 50, 36, 53, 'X')         # xuxinha no pulso
    return sc.tidy(g.px)


# ---------------------------------------------------------------- Iwaashi
IPAL = dict(sj.PAL)
IPAL.update({
    'a': (26, 26, 34),     # cabelo preto
    'A': (78, 84, 110),    # brilho do cabelo
    'q': (104, 142, 72),   # macacão verde-oliva
    'Q': (70, 100, 50),    # sombra
    'L': (146, 182, 104),  # luz
    'f': (236, 220, 180),  # faixa bege
    'F': (196, 176, 136),  # faixa sombra
    'P': (196, 202, 212),  # placa
    'p': (150, 156, 170),
    'N': (60, 40, 32),     # pano da bandana (cinto)
    'U': (120, 70, 40),    # símbolo da montanha
    'k': (96, 100, 112),   # peso (ferro)
    'K': (62, 64, 74),
    'n': (230, 176, 60),   # rebite dourado
    'i': (40, 22, 18),     # pupila
    'r': (255, 60, 60), 'R': (255, 220, 90),
    'd': (150, 200, 255),
    'b': (30, 30, 36), 'B': (70, 72, 82),
})


def iw_cabeca(g, cx, cy, expr='firme'):
    g.ellipse(cx, cy, 15.5, 16.5, 's')
    g.ellipse(cx, cy + 12, 9, 3, 'S')
    for y in range(cy + 8, cy + 17):
        for x in range(cx - 16, cx + 16):
            if ((x + .5 - cx) / 14.5) ** 2 + ((y + .5 - cy) / 15) ** 2 <= 1:
                g.set(x, y, 's')
    # cuia: domo, franja reta na sobrancelha, laterais retas até o queixo
    g.ellipse(cx, cy - 9, 18, 11.5, 'a')
    g.rect(cx - 17, cy - 9, cx - 13, cy + 9, 'a')
    g.rect(cx + 12, cy - 9, cx + 16, cy + 9, 'a')
    g.rect(cx - 16, cy - 9, cx + 15, cy - 6, 'a')
    # algumas pontas: em cima e nas pontas laterais
    for a, b, tip in [((cx - 10, cy - 17), (cx - 4, cy - 19), (cx - 11, cy - 26)),
                      ((cx - 2, cy - 20), (cx + 4, cy - 20), (cx + 2, cy - 29)),
                      ((cx + 6, cy - 19), (cx + 12, cy - 16), (cx + 14, cy - 25))]:
        sn.tri(g, a, b, tip, 'a')
    sn.tri(g, (cx - 17, cy + 5), (cx - 13, cy + 9), (cx - 21, cy + 12), 'a')
    sn.tri(g, (cx + 16, cy + 5), (cx + 12, cy + 9), (cx + 20, cy + 12), 'a')
    for x in range(cx - 15, cx + 15, 5):                                # pontinhas na franja
        sn.tri(g, (x, cy - 6), (x + 4, cy - 6), (x + 2, cy - 3), 'a')
    # brilho da cuia
    for x in range(cx - 10, cx + 4):
        g.set(x, cy - 15 + abs(x - cx + 3) // 4, 'A')
    g.rows(cy - 13, cx + 7, ["AA", " AA"])
    # rosto
    if expr == 'tonto':
        for ex in (cx - 7, cx + 7):                                      # olhos em espiral
            g.ellipse(ex, cy + 1, 4.6, 4.6, 'w')
            g.rows(cy - 2, ex - 3, [" ooo ", "o   o", "o oo ", "o  o ", " oo  "])
        g.rows(cy + 9, cx - 5, [" oo  oo ", "o  oo  o"])
        g.rows(cy - 4, cx + 15, ["d", "dd", "dd"])
    else:
        for ex in (cx - 7, cx + 7):                                      # olhos redondos grandes
            g.ellipse(ex, cy + 1, 4.6, 4.6, 'o')
            g.ellipse(ex, cy + 1, 3.6, 3.6, 'w')
            g.ellipse(ex + (1 if ex > cx else 0), cy + 1.5, 2, 2.2, 'i')
            g.set(ex, cy, 'w')
        g.rows(cy - 5, cx - 11, ["oooo"]); g.rows(cy - 5, cx + 4, ["oooo"])   # sobrancelha normal
        if expr == 'medo':                                             # sobrancelha preocupada (pontas de dentro para cima)
            g.rows(cy - 8, cx - 12, ["     oo", "   oooo", "oooo   "]); g.rows(cy - 8, cx + 5, ["oo     ", "oooo   ", "   oooo"])
        if expr not in ('amigo', 'medo'):                              # ninja malvado (2026-11-30, Helder)
            for ex, s_ in ((cx - 7, 1), (cx + 7, -1)):                 # pálpebra pesada: olho meio fechado
                for x in range(ex - 5, ex + 6):
                    for y in range(cy - 4, cy):
                        if g.get(x, y) in 'wi':
                            g.set(x, y, 's')
                g.rows(cy - 1, ex - 4, ["ooooooooo"])
            g.rows(cy - 6, cx - 13, ["oo          ", "ooooo       ", "  ooooooo   "])   # sobrancelha em V, grossa
            g.rows(cy - 6, cx + 2, ["          oo", "       ooooo", "   ooooooo  "])
        if expr == 'grito':
            g.rows(cy + 8, cx - 4, ["MMMMMMMM", "MwwwwwwM", "MmmmmmmM", " MmmmmM", "  MMMM"])
        elif expr == 'medo':                                           # o amigo com medo do Hebizō: boca em O
            g.rows(cy + 8, cx - 2, [" MM ", "MmmM", "MmmM", " MM "])
            g.rows(cy - 6, cx + 15, ["%", "%%", "%%"])
        elif expr == 'amigo':                                          # o amigo da Julia: sorriso aberto
            g.rows(cy + 8, cx - 5, ["M        M", " MMMMMMMM ", " MwwwwwwM ", "  MMMMMM"])
        else:
            g.rows(cy + 9, cx - 5, ["         M", "MMMMMMMMM ", " w w w   "])          # sorriso torto, de canto
        g.set(cx, cy + 5, 'S'); g.set(cx + 1, cy + 6, 'S')
        g.rows(cy + 6, cx - 13, ["uu"]); g.rows(cy + 6, cx + 11, ["uu"])


def iw_tronco(g, x0, y0, x1, y1):
    """Macacão inteiriço: ombro, cintura marcada pelo cinto, quadril que continua nas pernas."""
    cx = (x0 + x1) // 2
    cint = y0 + (y1 - y0) * 3 // 5
    for y in range(y0, y1 + 1):                                       # afina na cintura
        d = abs(y - cint)
        ins = 3 - min(3, d // 3) if y <= cint + 2 else 0
        g.rect(x0 + 2 + ins, y, x1 - 2 - ins, y, 'q')
        g.set(x0 + 2 + ins, y, 'Q'); g.set(x1 - 2 - ins, y, 'Q')
    g.ellipse(cx, y0 + 2, (x1 - x0) / 2 - 1, 4, 'q')                  # ombros
    for y in range(y0 + 4, cint - 2):                                 # luz no peito
        g.set(x0 + 6, y, 'L')
    for y in range(cint + 3, y1 + 1):                                 # costura do meio (perna)
        g.set(cx, y, 'Q')
    g.rows(y0 - 3, cx - 4, ["QQ    QQ", " QQQQQQ ", "  QssQ  "])   # gola
    g.rect(cx, y0 + 1, cx, y0 + 5, 'Q')                                # zíper curto
    # cinto = bandana com placa da montanha
    g.rect(x0 + 4, cint, x1 - 4, cint + 2, 'N')
    g.rect(cx - 5, cint - 1, cx + 5, cint + 3, 'o'); g.rect(cx - 4, cint, cx + 4, cint + 2, 'P')
    g.rows(cint, cx - 2, ["  U  ", " UUU ", "UUUUU"])


def iw_mao(g, x, y):
    g.ellipse(x, y, 3.6, 3.4, 'f')
    g.rect(int(x) - 3, int(y) - 1, int(x) + 3, int(y) - 1, 'F')
    g.rect(int(x) - 3, int(y) + 2, int(x) + 3, int(y) + 2, 'F')


def iw_perna(g, hip, knee, foot, pesos, perto=True):
    thick(g, hip, knee, 4.6, 'q' if perto else 'Q')
    thick(g, knee, foot, 4.0, 'q' if perto else 'Q')
    fx, fy = foot
    dx, dy = foot[0] - knee[0], foot[1] - knee[1]
    n = math.hypot(dx, dy) or 1
    ux, uy = dx / n, dy / n
    if pesos:                                                          # peso no tornozelo
        cx, cy = fx - ux * 6, fy - uy * 6
        thick(g, (cx - ux * 1.5, cy - uy * 1.5), (cx + ux * 1.5, cy + uy * 1.5), 4.3, 'k')
        g.set(int(cx), int(cy), 'n'); g.set(int(cx - uy * 3), int(cy + ux * 3), 'n')
        g.set(int(cx + uy * 3), int(cy - ux * 3), 'K')
    else:                                                              # faixa bege no lugar
        cx, cy = fx - ux * 5, fy - uy * 5
        thick(g, (cx - ux * 2, cy - uy * 2), (cx + ux * 2, cy + uy * 2), 3.8, 'f')
    # sandália (sola na direção do pé)
    g.ellipse(fx + ux * 1, fy + uy * 1, 4.4, 3, 'b')
    g.set(int(fx), int(fy) - 1, 'B')


def iwaashi(pose='parado', pesos=True, cara='firme'):
    g = SG(W, H)
    if pose == 'parado':
        iw_perna(g, (26, 74), (25, 85), (25, 96), pesos)
        iw_perna(g, (38, 74), (39, 85), (39, 96), pesos)
        iw_tronco(g, 19, 52, 44, 75)
        thick(g, (17, 56), (14, 72), 2.8, 'q'); thick(g, (46, 56), (49, 72), 2.8, 'q')
        iw_mao(g, 14, 75); iw_mao(g, 49, 75)
        iw_cabeca(g, 32, 33, cara)
    elif pose == 'chute':                                              # chute lateral para a direita
        iw_perna(g, (24, 76), (22, 86), (21, 96), pesos)
        iw_tronco(g, 14, 54, 38, 76)
        iw_perna(g, (34, 72), (47, 69), (60, 67), pesos)
        thick(g, (13, 58), (6, 50), 2.8, 'q'); thick(g, (39, 58), (44, 64), 2.8, 'q')
        iw_mao(g, 5, 47); iw_mao(g, 45, 67)
        iw_cabeca(g, 25, 35, 'grito')
    elif pose == 'rasteira':                                           # agachado, perna varrendo o chão
        iw_perna(g, (22, 86), (14, 90), (16, 98), pesos, perto=False)
        iw_tronco(g, 16, 64, 40, 88)
        iw_perna(g, (36, 88), (48, 94), (61, 97), pesos)
        thick(g, (15, 68), (8, 80), 2.8, 'q'); thick(g, (41, 68), (46, 82), 2.8, 'q')
        iw_mao(g, 8, 84); iw_mao(g, 46, 86)
        iw_cabeca(g, 28, 46, 'grito')
    elif pose == 'salto':                                              # no ar, joelhos para cima
        iw_perna(g, (25, 70), (15, 72), (20, 86), pesos)
        iw_perna(g, (39, 70), (49, 72), (44, 86), pesos)
        iw_tronco(g, 19, 48, 44, 71)
        thick(g, (17, 52), (10, 38), 2.8, 'q'); thick(g, (46, 52), (53, 38), 2.8, 'q')
        iw_mao(g, 9, 34); iw_mao(g, 54, 34)
        iw_cabeca(g, 32, 30, 'grito')
    elif pose == 'tonto':                                              # cambaleando, inclinado
        iw_perna(g, (24, 74), (21, 85), (19, 96), pesos)
        iw_perna(g, (38, 74), (42, 85), (45, 96), pesos)
        iw_tronco(g, 19, 53, 44, 75)
        thick(g, (17, 57), (11, 70), 2.8, 'q'); thick(g, (46, 57), (52, 70), 2.8, 'q')
        iw_mao(g, 10, 73); iw_mao(g, 53, 73)
        iw_cabeca(g, 34, 35, 'tonto')
    g.outline()
    return g.px


IW_POSES = ['parado', 'chute', 'rasteira', 'salto', 'tonto']


# ---------------------------------------------------------------- objetos da estrada
OPAL = dict(sj.PAL)
OPAL.update({
    'k': (150, 104, 74),   # pedra terra
    'K': (108, 72, 50),
    'L': (196, 150, 110),
    'w': (150, 92, 48),    # madeira
    'W': (106, 62, 32),
    'Y': (214, 164, 104),
    'r': (180, 160, 120),  # corda
    'R': (130, 112, 80),
    'e': (186, 84, 46),    # terra vermelha
    'E': (140, 58, 32),
    'G': (226, 130, 84),
    'f': (236, 220, 180), 'F': (196, 176, 136),
    'P': (196, 202, 212), 'p': (130, 136, 150), 'x': (90, 96, 110),
})


def pedra_rolando(fase):
    g = SG(40, 40)
    g.ellipse(20, 20, 17, 17, 'k')
    g.ellipse(16, 15, 9, 7, 'L'); g.ellipse(18, 17, 7, 5, 'k')
    g.ellipse(25, 27, 10, 6, 'K')
    a0 = fase * math.pi / 4                                            # rachaduras giram
    for k in range(3):
        a = a0 + k * 2.1
        for t in range(4, 13):
            g.set(int(20 + math.cos(a) * t), int(20 + math.sin(a) * t + (t % 3 == 0)), 'K')
    g.outline()
    return g


def estaca(nivel):
    g = SG(44, 34)
    g.ellipse(22, 27, 20, 6, 'E')                                     # monte de terra
    g.ellipse(22, 26, 17, 4, 'e')
    for x, y in [(8, 25), (30, 24), (16, 28)]:
        g.set(x, y, 'G')
    if nivel > 0:
        alt = [0, 9, 22][nivel]
        for cx in (10, 22, 34):
            top = 26 - alt + (0 if cx == 22 else 3)
            poly(g, [(cx - 4, 27), (cx + 4, 27), (cx, top)], 'w')
            for y in range(top + 2, 27):
                g.set(cx + 1, y, 'W')
            g.set(cx, top + 1, 'Y')
    g.outline()
    return g


def tora():
    g = SG(76, 30)
    for x0 in (16, 58):                                               # cordas subindo
        for y in range(0, 10):
            g.set(x0 + (y % 2), y, 'r'); g.set(x0 + 1 - (y % 2), y, 'R')
    g.rect(4, 9, 71, 24, 'w')
    for x in range(4, 72):
        g.set(x, 9 + (x % 7 == 0), 'W'); g.set(x, 23, 'W'); g.set(x, 24, 'W')
        if x % 9 == 4:
            g.rect(x, 14, x + 4, 14, 'W')
    g.ellipse(4, 16.5, 4, 8, 'Y'); g.ellipse(4, 16.5, 2, 4.5, 'w')
    g.ellipse(72, 16.5, 4, 8, 'W')
    for x0 in (16, 58):                                               # amarras
        g.rect(x0 - 1, 9, x0 + 2, 24, 'r'); g.rect(x0 + 2, 9, x0 + 2, 24, 'R')
    g.outline()
    return g


def boneco(chutando):
    g = SG(64, 64)
    g.ellipse(32, 58, 12, 4, 'E')                                     # base na terra
    g.rect(27, 10, 37, 58, 'w'); g.rect(35, 10, 37, 58, 'W'); g.rect(28, 10, 29, 56, 'Y')
    g.ellipse(32, 10, 5.5, 3, 'Y'); g.ellipse(32, 10, 3, 1.5, 'w')
    for y in (18, 30, 46):                                            # amarras de corda
        g.rect(27, y, 37, y + 1, 'r')
    g.rows(22, 29, ["oo oo", "     ", " ooo "])                       # rosto riscado
    # braços de treino
    g.rect(12, 26, 26, 30, 'w'); g.rect(38, 26, 52, 30, 'w')
    g.rect(12, 30, 26, 30, 'W'); g.rect(38, 30, 52, 30, 'W')
    if chutando:                                                       # perna de madeira girou para a frente
        poly(g, [(36, 40), (62, 44), (62, 50), (36, 46)], 'w')
        g.rect(54, 41, 62, 52, 'f'); g.rect(54, 52, 62, 52, 'F')
        for x, y in [(58, 37), (62, 39), (56, 55)]:
            g.set(x, y, 'G')
    else:
        poly(g, [(36, 40), (46, 52), (42, 55), (35, 46)], 'w')
    g.outline()
    return g


def muro():
    g = SG(40, 36)
    g.rect(0, 6, 39, 33, 'e')
    g.rect(0, 2, 39, 8, 'G')
    for x in range(0, 40):
        g.set(x, 2 + (x % 5 == 0), 'e'); g.set(x, 33, 'E'); g.set(x, 32, 'E')
    for y, xs in [(14, (4, 22)), (22, (12, 30)), (28, (2, 26))]:      # rachas e pedrinhas
        for x in xs:
            g.rect(x, y, x + 5, y, 'E')
    for x, y in [(8, 18), (30, 12), (20, 26), (35, 24)]:
        g.ellipse(x, y, 2, 1.5, 'k')
    g.outline()
    return g


OBJ_ORDEM = [('pedra0', lambda: pedra_rolando(0)), ('pedra1', lambda: pedra_rolando(1)),
             ('estaca0', lambda: estaca(0)), ('estaca1', lambda: estaca(1)), ('estaca2', lambda: estaca(2)),
             ('tora', tora), ('boneco', lambda: boneco(False)), ('chute', lambda: boneco(True)),
             ('muro', muro)]


# ---------------------------------------------------------------- saída
def faixa(imgs, bg=(0, 0, 0, 0), gap=0):
    w = sum(i.width for i in imgs) + gap * (len(imgs) + 1)
    h = max(i.height for i in imgs) + gap * 2
    out = Image.new('RGBA', (w, h), bg)
    x = gap
    for i in imgs:
        out.alpha_composite(i, (x, gap + (h - 2 * gap - i.height)))
        x += i.width + gap
    return out


if __name__ == '__main__':
    out = Path(__file__).parent
    julia = frente_frames() + lado_frames() + [defende_frame(), soco_frame()]
    faixa([render_grid(f, JPAL) for f in julia]).save(out / 'julia-lados.png')

    iw = Image.new('RGBA', (W * len(IW_POSES), H * 2), (0, 0, 0, 0))
    for r, pesos in enumerate((True, False)):
        for i, p in enumerate(IW_POSES):
            iw.alpha_composite(render_grid(iwaashi(p, pesos), IPAL), (i * W, r * H))
    iw.save(out / 'iwaashi.png')

    objs = [(n, f()) for n, f in OBJ_ORDEM]
    sheet = faixa([render_grid(g.px, OPAL) for _, g in objs])
    sheet.save(out / 'fase3-objetos.png')
    x = 0
    for n, g in objs:                                                  # recortes para o main.js
        print(f"  {n}: [{x}, {g.w}, {g.h}],")
        x += g.w

    # prévia: Julia (4x), Iwaashi (4x), objetos (3x) num fundo de terra
    terra = (196, 110, 66, 255)
    linhas = [
        faixa([render_grid(f, JPAL, 4) for f in julia[:8]], terra, 24),
        faixa([render_grid(f, JPAL, 4) for f in julia[8:]]
              + [render_grid(iwaashi(p, True), IPAL, 4) for p in IW_POSES[:3]], terra, 24),
        faixa([render_grid(iwaashi(p, True), IPAL, 4) for p in IW_POSES[3:]]
              + [render_grid(iwaashi('parado', False), IPAL, 4)]
              + [render_grid(g.px, OPAL, 3) for _, g in objs[:3]], terra, 24),
        faixa([render_grid(g.px, OPAL, 3) for _, g in objs[3:]], terra, 24),
    ]
    big = Image.new('RGBA', (max(l.width for l in linhas), sum(l.height for l in linhas)), terra)
    y = 0
    for l in linhas:
        big.alpha_composite(l, (0, y)); y += l.height
    big.save(out / 'previa-fase3.png')
    print('ok', big.size)
