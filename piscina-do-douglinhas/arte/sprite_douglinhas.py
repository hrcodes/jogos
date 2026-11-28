"""Protótipo do sprite do Douglinhas (pixel art 32x47) — gera PNGs de prévia.

Rodar: uv run --with pillow python arte/sprite_douglinhas.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

PAL = {
    'o': (42, 26, 20),     # contorno
    'h': (30, 22, 18),     # cabelo
    'H': (74, 56, 46),     # brilho do cabelo
    's': (233, 180, 143),  # pele
    'S': (205, 144, 112),  # sombra da pele
    'l': (247, 207, 172),  # luz da pele
    'b': (38, 27, 21),     # barba
    'B': (66, 48, 38),     # barba clara
    'w': (250, 248, 244),  # branco (dente/olho)
    'e': (24, 16, 12),     # olho
    'm': (122, 47, 42),    # boca
    'p': (246, 220, 226),  # camiseta rosa
    'P': (222, 186, 196),  # sombra camiseta
    'k': (34, 35, 43),     # calça
    'K': (58, 60, 74),     # brilho calça
    'g': (107, 122, 62),   # tênis
    'G': (138, 152, 84),   # tênis claro
    'W': (240, 240, 234),  # sola
    'n': (200, 204, 212),  # colar
    'd': (92, 72, 62),     # lateral raspada
    'u': (240, 164, 140),  # bochecha
    'r': (36, 104, 214),   # sunga
    'R': (24, 70, 160),    # sunga sombra
    'y': (255, 206, 46),   # amarelo (touca/patinho)
    'Y': (226, 160, 20),   # amarelo sombra
    'c': (90, 200, 240),   # lente óculos
    'q': (240, 98, 52),    # laranja (boia de braço)
    'Q': (196, 66, 34),
    'f': (40, 170, 120),   # pé de pato
    'F': (24, 122, 86),
}

# Metade esquerda (16 colunas); a direita é espelhada.
HALF = [
    "...........ooooo",  # 0
    ".........oohhhhh",
    "........ohhhhhhh",
    ".......ohhhhhhhh",
    "......ohhhhhhhhh",
    ".....odhhhhhhhhh",  # 5
    ".....oddhhhhhhhh",
    ".....oddhsssssss",
    ".....odssbbbssss",
    ".....odsbsssssss",
    "....oSdsseesssss",  # 10
    "....oSdsessessss",
    "....oSdsuusssssS",
    ".....odBsssssssS",
    ".....obBsssssbbb",
    ".....obbBssbmwww",  # 15
    ".....obbbBbbbmmm",
    "......obbBbbbbbb",
    ".......obbbBbbbb",
    "........oobbbbbb",
    "..........oooooo",  # 20
    "............osss",
    "........oooppsss",
    ".....ooopppppnpp",
    "....oppPopppppnp",
    "....oppPoppppppn",  # 25
    "....oppPoppppppn",
    "....oooooppppppp",
    "....osSopppppppp",
    "....osSoPppppppp",
    "....osSoPppppppp",  # 30
    "....osSoPppppppp",
    "....ossoPPpppppp",
    "...osssoPPPPPPPP",
    "...osssookkkkkkk",
    "...oooookkkkkkkk",  # 35
    ".......okkkkkkkk",
    ".......okkkkkkko",
    ".......okKkkkkko",
    ".......okKkkkkko",
    ".......okKkkkkko",  # 40
    ".......okkkkkkko",
    ".......okkkkkkko",
    "......ogggggggo.",
    ".....ogGgggggggo",
    ".....oWWWWWWWWWo",  # 45
    "......ooooooooo.",
]
assert all(len(r) == 16 for r in HALF), [i for i, r in enumerate(HALF) if len(r) != 16]


def mirror(half):
    return list(half + half[::-1])


def base():
    g = [list('.' * 32), list('.' * 32)] + [mirror(r) for r in HALF]
    # topete: volume subindo e jogado para a direita
    put(g, 0, 14, "oooooooo")
    put(g, 1, 12, "oohhhhhhhhoo")
    put(g, 2, 10, "oohhhhhhhhhhhhho")
    put(g, 3, 21, "hho")
    for x, y in [(15, 1), (16, 1), (17, 1), (18, 1), (14, 2), (15, 2), (19, 2), (20, 2), (12, 3), (13, 3), (21, 3), (22, 3), (22, 4)]:
        g[y][x] = 'H'
    return g


def put(g, y, x, s):
    for i, ch in enumerate(s):
        if ch != ' ':
            g[y][x + i] = ch


def casual():
    g = base()
    put(g, 34, 5, "ee")          # pulseira
    put(g, 27, 20, "PP")  # logo da camiseta
    return g


def sunga():
    g = base()
    remap = {'p': 's', 'P': 'S'}
    for y in range(24, 36):
        g[y] = [remap.get(c, c) for c in g[y]]
    for y in (26, 27, 28):
        put(g, y, 4, "osss"); put(g, y, 24, "ssso")
    put(g, 29, 4, "osss"); put(g, 29, 24, "ssso")
    for y in range(26, 30):
        g[y][8] = 'S'; g[y][23] = 'S'
    put(g, 29, 10, "SSS"); put(g, 29, 19, "SSS")   # peitoral
    put(g, 32, 15, "SS")                            # umbigo
    put(g, 35, 8, "o" * 16)
    put(g, 36, 8, "orrrrrrrrrrrrrro")
    put(g, 37, 8, "orRrrrrrrrrrrRro")
    put(g, 38, 8, "oRRRRRooooRRRRRo")
    for y in range(39, 45):
        put(g, y, 8, "osssssSooSssssso")
    for y, h in [(45, ".......osssssso."), (46, "......ossssssso."),
                 (47, "......oSSSSSSSo."), (48, ".......ooooooo..")]:
        g[y] = mirror(h)
    return g


def completo(touca=True, oculos=True, boias=True, patinho=True, pe=True):
    g = sunga()
    if touca:
        _touca(g)
    if oculos:
        _oculos(g)
    if boias:
        _boias(g)
    if patinho:
        _patinho(g)
    if pe:
        _pe(g)
    return g


def _touca(g):
    for y in range(2, 12):
        g[y] = ['y' if c in 'hHd' else c for c in g[y]]
    for y in range(12, 15):
        g[y] = ['Y' if c == 'd' else c for c in g[y]]
    put(g, 3, 13, "ww")


def _oculos(g):
    put(g, 8, 6, "Y" * 20)
    put(g, 5, 7, "o" * 18)
    put(g, 4, 9, "oooo"); put(g, 4, 19, "oooo")
    put(g, 5, 9, "occo"); put(g, 5, 19, "occo")
    put(g, 6, 9, "oooo"); put(g, 6, 19, "oooo")


def _boias(g):
    for y, s_ in [(27, " ooo "), (28, "oqqqo"), (29, "qwqqq"), (30, "qqqqq"), (31, "oQQQo")]:
        put(g, y, 3, s_); put(g, y, 24, s_)


def _patinho(g):
    put(g, 33, 5, "oyyyyyyyyyyyyyyyyyyyyyo")
    put(g, 34, 4, "oyyyyyyyyyyyyyyyyyyyyyyyo")
    put(g, 35, 4, "oYyyyyyyyyyyyyyyyyyyyyyYo")
    put(g, 36, 5, "oYYYYYYYYYYYYYYYYYYYYYo")
    put(g, 37, 6, "ooooooooooooooooooooo")
    put(g, 28, 14, "oooo"); put(g, 29, 13, "oyyyyo"); put(g, 30, 13, "oyeyyo")
    put(g, 31, 13, "oyyqqqo"); put(g, 32, 13, "oyyyyo")


def _pe(g):
    for y, h in [(45, "......offfffo..."), (46, "....offFfFffo..."),
                 (47, "..offFfFfFffo..."), (48, "..ooooooooooo...")]:
        g[y] = mirror(h)


def render(g, scale):
    w = max(len(r) for r in g)
    img = Image.new('RGBA', (w * scale, len(g) * scale), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for y, row in enumerate(g):
        for x, ch in enumerate(row):
            if ch in PAL:
                d.rectangle([x * scale, y * scale, (x + 1) * scale - 1, (y + 1) * scale - 1], fill=PAL[ch])
    return img


if __name__ == '__main__':
    out = Path(__file__).parent
    sheets = [casual(), sunga(), completo()]
    big = [render(g, 10) for g in sheets]
    small = [render(g, 3) for g in sheets]
    W = sum(i.width for i in big) + 40 * 4
    H = big[0].height + small[0].height + 120
    sheet = Image.new('RGBA', (W, H), (8, 52, 82, 255))
    x = 40
    for b, s in zip(big, small):
        sheet.alpha_composite(b, (x, 30))
        sheet.alpha_composite(s, (x + (b.width - s.width) // 2, 30 + b.height + 50))
        x += b.width + 40
    sheet.save(out / 'previa-douglinhas.png')
    print('ok', sheet.size)
