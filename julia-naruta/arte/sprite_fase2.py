"""Fase 2 "Mar": a chefona Momohana e os objetos da água (vistos de cima).

Momohana = a flor de pêssego, a ninja da força: cabelo rosa num rabo de cavalo alto e
comprido, roupa rosa transpassada com faixa ameixa, flor branca no peito, luvas de luta,
bandana com flor na testa, olhos cor de mel. Visual próprio (sem losango na testa,
sem cabelo curto, sem roupa vermelha de gola alta).

Gera:
  - arte/momohana.png        → 3 quadros 64x104: parada, preparando o soco, machucada
  - arte/fase2-objetos.png   → peixe, barbatana, tubarão saltando, pedra, pedra quebrada, tronco
  - arte/previa-fase2.png    → prévia para aprovação (cena da fase + chefona ampliada)

Rodar: uv run --with pillow python arte/sprite_fase2.py
"""
import math
from pathlib import Path
from PIL import Image, ImageDraw

import sprite_julia as sj

W, H = sj.W, sj.H
PAL = dict(sj.PAL)
PAL.update({
    'h': (255, 140, 190),  # cabelo rosa
    'H': (255, 200, 224),  # brilho do cabelo
    'J': (214, 88, 150),   # sombra do cabelo
    'q': (240, 96, 156),   # roupa rosa
    'Q': (192, 62, 118),   # roupa sombra
    'K': (78, 38, 70),     # ameixa (faixa, short)
    'L': (110, 60, 98),    # ameixa brilho
    'G': (128, 42, 96),    # luva
    'g': (170, 70, 130),   # luva brilho
    'F': (255, 250, 246),  # pétala branca
    'n': (240, 190, 60),   # miolo dourado / argola do cabelo
    'i': (196, 124, 40),   # íris cor de mel
    'P': (196, 202, 212),  # placa de metal
    'p': (150, 156, 170),  # placa sombra
    'N': (60, 30, 56),     # pano da bandana
    'r': (255, 60, 60),    # dor (estrelinhas)
    'R': (255, 220, 90),   # dor brilho
    'd': (150, 200, 255),  # gota de suor
})


def flor(g, cx, cy):
    """Flor de pêssego de 5 pétalas (7x7)."""
    g.rows(cy - 3, cx - 3, ["  FFF  ", " FFFFF ", "FFF FFF", "FF n FF", " FFnFF ", " FF FF ", "  F F  "])
    g.set(cx, cy, 'n')


def momohana(pose='parada'):
    g = sj.G()
    # rabo de cavalo: sai do alto da cabeça (direita), sobe e cai pelas costas
    pts = []
    for i in range(80):
        t = i / 79
        if t < .15:                              # sai do nó no alto e faz a curva
            a = t / .15
            x, y = 43 + 9 * a, 10 - 4 * math.sin(a * math.pi)
        else:                                    # cai pelas costas, ondulando de leve
            a = (t - .15) / .85
            x, y = 52 + 4 * math.sin(a * math.pi * .9) + 1.5 * math.sin(a * 9), 10 + 56 * a
        r = 6.2 - 3.8 * t
        pts.append((x, y, r))
    for x, y, r in pts:
        g.ellipse(x, y, r, r, 'h')
    for x, y, r in pts[6:]:                      # mecha clara à esquerda, sombra à direita
        g.set(int(x - r * .35), int(y), 'H')
        g.set(int(x + r * .55), int(y), 'J')
    g.rows(66, 53, ["hhh", " h"])

    # pescoço e braços
    g.rect(28, 48, 35, 52, 's'); g.rect(28, 48, 29, 50, 'S')
    arm_r = pose != 'soco'
    for y in range(56, 76):
        g.rect(15, y, 19, y, 's'); g.set(15, y, 'S')
        if arm_r:
            g.rect(44, y, 48, y, 's'); g.set(48, y, 'S')

    # roupa rosa transpassada (sem manga), faixa ameixa
    g.ellipse(32, 56, 13, 6, 'q')
    g.rect(20, 54, 43, 70, 'q')
    g.rows(52, 17, ["  qqq", " qqqq", "qqqqq", "qqqq"])
    g.rows(52, 42, ["qqq  ", "qqqq ", "qqqqq", " qqqq"])
    g.rect(20, 54, 21, 69, 'Q')
    # gola em V transpassada
    g.rows(49, 27, ["ss    ss", "sss  sss", " ssssss ", "  ssss  ", "   ss   "])
    for i in range(10):
        g.set(26 + i, 50 + i, 'Q'); g.set(27 + i, 50 + i, 'F')       # borda branca da gola
    for i in range(6):
        g.set(37 - i, 50 + i, 'Q')
    flor(g, 25, 61)
    g.rect(20, 66, 43, 69, 'K'); g.rect(20, 66, 43, 66, 'L')         # faixa
    g.rows(66, 38, ["KK", "KKK", " KKK", " L K", "  LK", "   K"])     # ponta da faixa

    # short ameixa
    g.rect(20, 70, 43, 80, 'K'); g.rect(20, 70, 43, 70, 'L')
    for y in range(76, 81):
        g.set(31, y, 'o'); g.set(32, y, 'o')

    # luvas (punhos fechados)
    def punho(cx, cy):
        g.ellipse(cx, cy, 4, 3.6, 'G')
        g.rows(cy - 2, cx - 2, ["gg", "g"])
        for k in (-2, 0, 2):
            g.set(cx + k, cy + 2, 'o')
    punho(19, 77)
    if arm_r:
        punho(44, 77)
    else:
        # braço erguido ao lado da cabeça, punho brilhando
        for y in range(28, 56):
            x = 46 + (56 - y) // 5
            g.rect(x, y, x + 4, y, 's'); g.set(x + 4, y, 'S')
        punho(53, 24)
        for x, y in [(60, 18), (61, 24), (59, 30), (52, 17), (46, 20)]:
            g.set(x, y, 'R')

    # pernas, faixa na canela, sandálias
    g.rect(22, 81, 30, 92, 's'); g.rect(33, 81, 41, 92, 's')
    g.rect(22, 81, 23, 92, 'S'); g.rect(33, 81, 34, 92, 'S')
    for x0 in (22, 33):
        for y in range(86, 96):
            for x in range(x0, x0 + 9):
                g.set(x, y, 'v' if (y + x // 3) % 3 else 'V')
    for x0 in (20, 32):
        g.rows(96, x0, [" KKKKKKKKK ", "KKLKKKKLKKK", "KLKKKKKKKKKK", "WWWWWWWWWWWW"])

    # rosto
    g.ellipse(32, 32, 16, 17, 's')
    g.ellipse(32, 44, 9, 3, 'S')
    for y in range(40, 49):
        for x in range(16, 48):
            if ((x + .5 - 32) / 15) ** 2 + ((y + .5 - 32) / 15.5) ** 2 <= 1:
                g.set(x, y, 's')
    # cabelo: topo puxado para o rabo, franja lateral para a esquerda, mechas na orelha
    g.ellipse(32, 20, 17.5, 7.5, 'h')
    g.rows(22, 15, ["hhhh", "hhh", "hhh", "hh", "hh", "h", "h", "h", "h"])
    g.rows(22, 45, ["hhhh", " hhh", " hhh", "  hh", "  hh", "   h"])
    g.rows(22, 17, ["hhhhhhhhhhhh", "hhhhhhhhh", "hhhhhh", "hhhh", "hh"])   # franja
    g.rows(12, 21, ["  HHHHH", " H", "H"])
    g.rows(12, 36, ["HHHH  ", "    HH", "      H"])
    g.rect(41, 9, 44, 12, 'n')                                          # argola dourada
    # bandana com flor
    g.rect(16, 16, 47, 16, 'o'); g.rect(16, 17, 47, 20, 'N'); g.rect(16, 21, 47, 21, 'o')
    g.rect(24, 15, 39, 22, 'o'); g.rect(25, 16, 38, 21, 'P'); g.rect(25, 21, 38, 21, 'p')
    g.rows(16, 29, ["qq  qq", "qqqqqq", " qnnq ", "qqqqqq", "qq  qq"])
    g.rows(17, 47, ["oooo", "NNNNoo", "oNNNNNo", " oooooo"])

    if pose == 'machucada':
        g.mirror(29, 20, ["  oo    ", "    oo  "])            # sobrancelha aflita
        g.mirror(31, 22, ["oo   ", "  oo ", "oo   "])          # olhos > <
        g.rows(40, 27, ["  oo  oo  ", " o  oo  o "])          # boca tremida
        g.mirror(37, 19, ["uuu"])
        g.rows(25, 49, ["d", "dd", "dd"])                     # suor
        for x, y in [(10, 70), (9, 82), (25, 72), (12, 64)]:    # dor no punho
            g.rows(y - 1, x - 1, [" r ", "rRr", " r "])
    else:
        # sobrancelhas firmes, olhos cor de mel, sorriso confiante
        g.mirror(27, 19, ["ooo     ", "  oooo  "])
        g.mirror(30, 21, ["  ooooo ", " owwiio ", " owiieo ", "  ooooo "])
        g.mirror(37, 19, ["uu"])
        g.set(31, 37, 'S'); g.set(32, 38, 'S')
        if pose == 'soco':
            g.rows(40, 26, ["MMMMMMMMMMMM", "MwwwwwwwwwwM", " MmmmmmmmmM ", "  MMMMMMMM  "])
        else:
            g.rows(40, 27, ["o        o", " oooooooo "])
    g.outline()
    return g.px


# ---------- objetos da água (vistos de cima), grade livre ----------
class SG(sj.G):
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.px = [['.'] * w for _ in range(h)]

    def set(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[y][x] = c

    def get(self, x, y):
        return self.px[y][x] if 0 <= x < self.w and 0 <= y < self.h else '.'

    def outline(self):
        src = [r[:] for r in self.px]
        for y in range(self.h):
            for x in range(self.w):
                if src[y][x] == '.' and any(0 <= x + dx < self.w and 0 <= y + dy < self.h
                                            and src[y + dy][x + dx] not in '.o~'
                                            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    self.px[y][x] = 'o'


OBJ = dict(PAL)
OBJ.update({
    'b': (70, 150, 220),    # peixe azul
    'B': (40, 100, 170),
    'c': (190, 230, 255),   # barriga/brilho
    'y': (255, 190, 40),    # nadadeira amarela
    't': (120, 132, 150),   # tubarão
    'T': (84, 94, 112),
    'l': (176, 186, 200),
    '~': (236, 250, 255),   # espuma
    'k': (128, 116, 104),   # pedra
    'K': (92, 82, 74),
    'L': (176, 166, 150),
    'm': (120, 190, 110),   # musgo
    'w': (140, 84, 44),     # tronco
    'W': (100, 58, 30),
    'Y': (214, 160, 100),   # anel do tronco
})


def peixe():
    g = SG(30, 14)
    g.ellipse(12, 7, 10, 4.6, 'b')
    g.ellipse(13, 6, 7, 2, 'c')
    g.rows(1, 21, ["yy", "yyyy", " yyyyy", "  yyyyy", "   yyyy", "  yyyyy", " yyyyy", "yyyy", "yy"])
    g.rows(1, 10, ["yyy", " yy"]); g.rows(11, 10, [" yy", "yyy"])
    g.set(5, 5, 'o'); g.set(5, 8, 'o')
    for x in range(8, 18, 3):
        g.set(x, 9, 'B')
    g.outline()
    return g


def barbatana():
    g = SG(30, 18)
    for i in range(12):                                  # espuma em V atrás
        g.set(15 - i, 9 + i // 2, '~'); g.set(15 - i, 8 - i // 2, '~')
    g.rows(4, 14, ["   tT", "  ttT", " tttT", "ttttT", "tttttT", "ttttTT", "tttttTT", "llllTTTT", " ~~~~~~~ "])
    g.outline()
    return g


def tubarao():
    g = SG(76, 30)
    g.ellipse(34, 15, 26, 8, 't')
    for x in range(8, 70):                               # focinho pontudo à direita
        pass
    g.rows(11, 56, ["tttt", "tttttt", "tttttttt", "ttttttttt", "tttttttt", "tttttt", "tttt"])
    g.ellipse(36, 15, 20, 3, 'l')
    g.rows(1, 36, ["  TT", " TTT", "TTTT", "TTTT", "TTTT", "TTTT", "TTTT"])        # nadadeiras laterais
    g.rows(22, 36, ["TTTT", "TTTT", "TTTT", "TTTT", " TTT", "  TT"])
    g.rows(4, 1, ["TT", "TTT", " TTT", "  TTTT", "   TTTTT", "    TTTTT", "     TTTT", "      TTT",
                  "      TTT", "      TTT", "     TTTT", "    TTTTT", "   TTTTT", "  TTTT", " TTT", "TTT", "TT"])
    g.set(58, 12, 'o'); g.set(58, 18, 'o')               # olhos
    for x in (48, 50, 52):
        g.set(x, 11, 'T'); g.set(x, 19, 'T')             # guelras
    g.outline()
    return g


def pedra(quebrada=False):
    g = SG(48, 38)
    if not quebrada:
        g.ellipse(24, 19, 19, 15, 'k')
        g.ellipse(20, 15, 12, 8, 'L')
        g.ellipse(22, 17, 9, 6, 'k')
        g.ellipse(30, 26, 12, 6, 'K')
        g.rows(8, 14, ["mmm", " mmmm", "  mm"])
        g.rows(18, 33, ["K", "KK", " K"])
    else:
        for cx, cy, r in [(12, 14, 7), (32, 12, 8), (22, 28, 7), (38, 27, 5), (8, 28, 4)]:
            g.ellipse(cx, cy, r, r * .8, 'k')
            g.ellipse(cx - r * .3, cy - r * .3, r * .5, r * .4, 'L')
    g.outline()
    # anel de espuma na base
    for a in range(0, 360, 9):
        x = 24 + 22.5 * math.cos(math.radians(a))
        y = 20 + 17.5 * math.sin(math.radians(a))
        if g.get(int(x), int(y)) == '.':
            g.set(int(x), int(y), '~')
    return g


def tronco():
    g = SG(76, 20)
    g.rect(6, 3, 69, 16, 'w')
    for x in range(6, 70):
        g.set(x, 3 + (x % 7 == 0), 'W'); g.set(x, 15, 'W')
        if x % 9 == 4:
            g.rect(x, 7, x + 4, 7, 'W')
    g.ellipse(6, 9.5, 4, 7, 'Y'); g.ellipse(6, 9.5, 2, 4, 'w')
    g.ellipse(70, 9.5, 4, 7, 'W')
    g.rows(0, 40, ["mm", " m"])
    g.outline()
    return g


def render_grid(px, pal, scale=1):
    h, w = len(px), len(px[0])
    img = Image.new('RGBA', (w * scale, h * scale), (0, 0, 0, 0))
    out = img.load()
    for y, row in enumerate(px):
        for x, ch in enumerate(row):
            if ch in pal:
                for dy in range(scale):
                    for dx in range(scale):
                        out[x * scale + dx, y * scale + dy] = pal[ch] + (255,)
    return img


def cena(costas, momo, objs):
    """Maquete 360x640 da fase vista de cima, como fica no celular em pé."""
    S = 360, 640
    img = Image.new('RGBA', S)
    d = ImageDraw.Draw(img)
    for y in range(S[1]):                                # mar ao pôr do sol
        t = y / S[1]
        d.line([(0, y), (S[0], y)], fill=(int(28 + 30 * t), int(92 + 40 * t), int(130 + 20 * t), 255))
    for i in range(70):                                  # reflexos laranja e amarelos
        x, y = (i * 97) % 360, (i * 61) % 640
        d.line([(x, y), (x + 10 + i % 14, y)], fill=(255, 170 + i % 60, 60, 255), width=2)
    fx = Image.new('RGBA', S, (0, 0, 0, 0))
    d = ImageDraw.Draw(fx)
    # rastro da Julia: ondinhas em V que se abrem atrás dela
    jx, jy = 180, 500
    for k in range(1, 8):
        y = jy + 26 + k * 16
        r = 8 + k * 7
        a = max(40, 230 - k * 28)
        d.arc([jx - r, y - r * .35, jx + r, y + r * .35], 200, 340, fill=(236, 250, 255, a), width=2)
    # sombra do peixe embaixo d'água (aviso) e peixe pulando
    d.ellipse([60, 330, 100, 344], fill=(20, 50, 80, 150))
    d.text((74, 300), '!', fill=(255, 60, 60, 255))
    for k in range(4):
        d.ellipse([150 - k * 18, 316 + k * 3, 160 - k * 18, 322 + k * 3], fill=(236, 250, 255, 200 - k * 40))
    d.ellipse([60, 150, 260, 200], fill=(20, 50, 80, 120))
    img.alpha_composite(fx)
    img.alpha_composite(objs['peixe'].resize((60, 28), Image.NEAREST), (170, 300))
    # barbatana cruzando e tubarão saltando lá na frente
    img.alpha_composite(objs['barbatana'].resize((60, 36), Image.NEAREST), (250, 400))
    img.alpha_composite(objs['tubarao'].resize((152, 60), Image.NEAREST), (80, 120))
    # tronco boiando e pedra
    img.alpha_composite(objs['tronco'].resize((152, 40), Image.NEAREST), (30, 230))
    img.alpha_composite(objs['pedra'].resize((72, 57), Image.NEAREST), (260, 230))
    # Julia correndo na água (de costas)
    fr = costas.crop((costas.width // 5, 0, 2 * costas.width // 5, costas.height))
    img.alpha_composite(fr, (jx - fr.width // 2, jy - fr.height // 2))
    return img


if __name__ == '__main__':
    out = Path(__file__).parent
    poses = [momohana(p) for p in ('parada', 'soco', 'machucada')]
    sheet = Image.new('RGBA', (W * 3, H))
    for i, p in enumerate(poses):
        sheet.alpha_composite(render_grid(p, PAL), (i * W, 0))
    sheet.save(out / 'momohana.png')

    objs = {'peixe': peixe(), 'barbatana': barbatana(), 'tubarao': tubarao(),
            'pedra': pedra(), 'pedra-quebrada': pedra(True), 'tronco': tronco()}
    objs = {k: render_grid(v.px, OBJ) for k, v in objs.items()}
    order = ['peixe', 'barbatana', 'tubarao', 'pedra', 'pedra-quebrada', 'tronco']
    ow = sum(objs[k].width for k in order); oh = max(objs[k].height for k in order)
    osheet = Image.new('RGBA', (ow, oh))
    x = 0
    for k in order:
        osheet.alpha_composite(objs[k], (x, 0)); print(k, x, objs[k].size); x += objs[k].width
    osheet.save(out / 'fase2-objetos.png')

    # prévia: cena (1,5x) + Momohana nas 3 poses (4x)
    sc = cena(Image.open(out / 'julia-costas.png').convert('RGBA'), None, objs).resize((540, 960), Image.NEAREST)
    big = [render_grid(p, PAL, 4) for p in poses]
    pw = 540 + sum(b.width for b in big) + 40 * 5
    prev = Image.new('RGBA', (pw, 1000), (255, 159, 28, 255))
    prev.alpha_composite(sc, (40, 20))
    x = 620
    for b in big:
        prev.alpha_composite(b, (x, 280)); x += b.width + 40
    prev.save(out / 'previa-fase2.png')
    print('ok', prev.size)
