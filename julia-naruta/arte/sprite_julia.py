"""Julia de frente em pixel art (64 x 104), feita a partir da foto.

Cabelo comprido liso em cima e ondulado, óculos redondos, sorriso, blusa marrom de bolinhas,
colar fininho, short jeans, xuxinha vermelha num pulso e relógio branco no outro,
meia branca e tênis preto.

Gera:
  - arte/julia-frente.png   → sprite 1x (usado no jogo)
  - arte/previa-julia.png   → prévia ampliada para aprovação

Rodar: uv run --with pillow python arte/sprite_julia.py
"""
from pathlib import Path
from PIL import Image

W, H = 64, 104

PAL = {
    'o': (40, 22, 18),     # contorno
    'h': (52, 30, 22),     # cabelo
    'H': (98, 60, 40),     # cacho (brilho)
    'J': (140, 92, 62),    # ponta clara do cacho
    's': (240, 196, 160),  # pele
    'S': (214, 160, 126),  # sombra da pele
    'l': (252, 220, 190),  # luz da pele
    'u': (244, 150, 140),  # bochecha
    'g': (190, 150, 120),  # armação dos óculos
    'c': (226, 240, 246),  # brilho da lente
    'e': (40, 22, 18),     # olho
    'w': (252, 250, 246),  # dente
    'm': (232, 110, 110),  # boca (vermelho claro)
    'M': (186, 84, 80),    # contorno da boca (vermelho ameno)
    'n': (232, 196, 96),   # colar dourado
    't': (92, 46, 42),     # blusa
    'T': (66, 32, 30),     # sombra da blusa
    'd': (214, 170, 150),  # bolinha da blusa
    'j': (78, 84, 96),     # short jeans
    'k': (58, 62, 72),     # sombra do jeans
    'f': (150, 156, 166),  # barra desfiada
    'x': (204, 30, 52),    # xuxinha
    'X': (150, 18, 36),    # xuxinha sombra
    'v': (244, 244, 240),  # relógio / meia
    'V': (200, 204, 210),  # sombra da meia
    'b': (30, 30, 36),     # tênis
    'B': (70, 72, 82),     # tênis brilho
    'W': (236, 236, 232),  # sola / cadarço
}


class G:
    def __init__(self):
        self.px = [['.'] * W for _ in range(H)]

    def set(self, x, y, c):
        if 0 <= x < W and 0 <= y < H:
            self.px[y][x] = c

    def get(self, x, y):
        return self.px[y][x] if 0 <= x < W and 0 <= y < H else '.'

    def ellipse(self, cx, cy, rx, ry, c):
        for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
                if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1:
                    self.set(x, y, c)

    def rect(self, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.set(x, y, c)

    def rows(self, y, x, lines):
        for i, row in enumerate(lines):
            for j, ch in enumerate(row):
                if ch != ' ':
                    self.set(x + j, y + i, ch)

    def mirror(self, y, x, lines):
        """Desenha e espelha no eixo central."""
        self.rows(y, x, lines)
        self.rows(y, W - x - max(len(r) for r in lines), [r[::-1] for r in lines])

    def outline(self):
        src = [r[:] for r in self.px]
        for y in range(H):
            for x in range(W):
                if src[y][x] != '.':
                    continue
                if any(0 <= x + dx < W and 0 <= y + dy < H and src[y + dy][x + dx] not in '.o'
                       for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    self.px[y][x] = 'o'


def curls(g, x0, x1, y0, y1, seed):
    """Cachos: pequenos arcos claros em grade escalonada (não ruído)."""
    stamps = ([" HH", "H  ", " HJ"], ["HH ", "  H", "JH "], [" H ", "H H", " J "])
    for gy, y in enumerate(range(y0, y1, 5)):
        for gx, x in enumerate(range(x0 + (gy % 2) * 3 + seed % 3, x1, 6)):
            if all(g.get(x + i, y + j) == 'h' for j in range(3) for i in range(3)):
                g.rows(y + (gx % 2), x, stamps[(gx * 2 + gy) % 3])


def julia():
    g = G()
    # --- cabelo de trás: ondulado, caindo reto, sem volume ---
    g.ellipse(32, 30, 19.5, 21, 'h')
    for y in range(30, 70):
        sway = (0, 0, 1, 1, 1, 0, 0, -1, -1, -1)[(y // 2) % 10] if y > 44 else 0  # onda leve
        l = 12 + min(y - 30, 16) // 8 + sway
        r = 51 - min(y - 30, 16) // 8 + sway
        g.rect(l, y, l + 7, y, 'h'); g.rect(r - 7, y, r, y, 'h')
    # pontas afinando
    g.rows(70, 13, ["hhhhh", " hhh"]); g.rows(70, 46, ["hhhhh", " hhh"])

    # --- pescoço e corpo ---
    g.rect(28, 48, 35, 52, 's')
    g.rect(28, 48, 29, 50, 'S')
    # braços (pele), saindo das mangas, mãos apoiadas na frente da coxa
    for y in range(56, 76):
        g.rect(15, y, 19, y, 's'); g.rect(44, y, 48, y, 's')
        g.set(15, y, 'S'); g.set(48, y, 'S')
    # xuxinha vermelha (pulso esquerdo da tela) e relógio branco (direito)
    g.rect(14, 71, 20, 73, 'x'); g.rect(14, 73, 20, 73, 'X'); g.set(16, 71, 'X'); g.set(19, 72, 'X')
    g.rect(44, 72, 48, 73, 'v')

    # blusa marrom de bolinhas, manga curta solta
    g.ellipse(32, 56, 13, 6, 't')
    g.rect(20, 54, 43, 70, 't')
    g.rows(52, 14, ["   tttt", "  ttttt", " tttttt", "tttttttt", "tttttttt", "ttttttT"])
    g.rows(52, 43, ["tttt   ", "ttttt  ", "tttttt ", "ttttttt", "ttttttt", "Tttttt"])
    g.rect(20, 66, 43, 70, 't')
    for x in range(20, 44):
        g.set(x, 70, 'T')
    g.rect(20, 54, 21, 69, 'T')
    # bolinhas
    for y in range(52, 70, 3):
        for x in range(15 + (y // 3) % 2 * 2, 50, 4):
            if g.get(x, y) == 't':
                g.set(x, y, 'd')
    # decote em U com o colar dourado
    g.rows(50, 26, ["ss    ss", "sss  sss", " ssssss ", "  ssss  "])
    g.rect(28, 50, 35, 51, 's')
    g.rows(50, 26, ["n      n", " n    n ", "  n  n  ", "   nn   "])
    g.set(31, 53, 'n'); g.set(32, 53, 'n')

    # mecha ondulada caindo pela frente do ombro direito (lado direito da tela)
    for y in range(47, 68):
        sway = (0, 0, 1, 1, 1, 0, 0, -1, -1, -1)[(y // 2) % 10]
        w = 5 if y < 62 else 5 - (y - 61)
        x0 = 41 + sway
        g.set(x0 - 1, y, 'o'); g.rect(x0, y, x0 + w - 1, y, 'h'); g.set(x0 + w, y, 'o')
        if g.get(x0 + 2, y) == 'h' and (y // 4) % 2:
            g.set(x0 + 2, y, 'H')
    g.rect(43, 68, 44, 68, 'o')

    # --- short jeans ---
    g.rect(20, 71, 43, 80, 'j')
    g.rect(20, 71, 43, 71, 'k')
    for y in range(78, 81):
        g.set(31, y, 'o'); g.set(32, y, 'o')
    g.rect(20, 72, 21, 80, 'k')
    for x in range(20, 44):
        if x not in (31, 32):
            g.set(x, 81, 'f' if x % 3 else 'j')

    # mãos apoiadas na frente das coxas
    for cx in (19, 44):
        g.ellipse(cx, 77, 3.4, 3, 's')
        g.set(cx - 2, 79, 'S'); g.set(cx, 79, 'S'); g.set(cx + 2, 79, 'S')
    g.rows(73, 14, ["xxxxxxx", "XxxXxxX"])          # xuxinha por cima do pulso
    g.rect(43, 73, 48, 74, 'v')

    # --- pernas, meias e tênis ---
    g.rect(22, 82, 30, 92, 's'); g.rect(33, 82, 41, 92, 's')
    g.rect(22, 82, 23, 92, 'S'); g.rect(33, 82, 34, 92, 'S')
    g.ellipse(26, 86, 2, 1.2, 'l'); g.ellipse(37, 86, 2, 1.2, 'l')   # joelho
    g.rect(22, 93, 30, 95, 'v'); g.rect(33, 93, 41, 95, 'v')
    g.rect(22, 95, 30, 95, 'V'); g.rect(33, 95, 41, 95, 'V')
    for x0 in (20, 32):
        g.rows(96, x0, [" bbbbbbbbb ",
                        "bbWbWbWbbbb",
                        "bBbbbbbbbbbb",
                        "bBbbbbbbbbbb",
                        "WWWWWWWWWWWW"])

    # --- rosto ---
    g.ellipse(32, 32, 16, 17, 's')
    g.ellipse(32, 44, 9, 3, 'S')            # sombra no queixo
    for y in range(40, 49):                  # rosto por cima da sombra
        for x in range(16, 48):
            if ((x + .5 - 32) / 15) ** 2 + ((y + .5 - 32) / 15.5) ** 2 <= 1:
                g.set(x, y, 's')
    # topo liso, dividido no meio: o cabelo abre em cortina dos dois lados e a testa aparece
    g.ellipse(32, 20, 17.5, 7, 'h')
    for y in range(15, 30):
        k = (y - 14) * 2.6                        # testa abre rápido a partir da risca
        for x in range(16, 48):
            if abs(x + .5 - 32) < k and ((x + .5 - 32) / 15) ** 2 + ((y + .5 - 32) / 15.5) ** 2 <= 1:
                g.set(x, y, 's')
    # cabelo longo descendo rente às laterais do rosto até os ombros (sem franja)
    for y in range(14, 48):
        hw = 15 * max(0, 1 - ((y + .5 - 32) / 15.5) ** 2) ** .5
        inner = hw - (3.5 if y < 40 else 2.5)
        for x in range(10, 54):
            d = abs(x + .5 - 32)
            if inner <= d <= hw + 2.5:
                g.set(x, y, 'h')
    # brilho do cabelo liso: faixas finas acompanhando a cabeça, saindo da risca
    g.rows(13, 20, ["     HHH", "   HH", " HH", "H"])
    g.rows(13, 36, ["HHH     ", "   HH", "     HH", "       H"])
    for y in range(9, 18):                        # risca no meio
        g.set(31 + (y % 2), y, 'J')
    for x0 in (14, 44):
        for y in range(42, 70):
            sway = (0, 0, 1, 1, 1, 0, 0, -1, -1, -1)[(y // 2) % 10]
            x = x0 + 2 + sway + (1 if (y // 5) % 2 else 0)
            if g.get(x, y) == 'h':
                g.set(x, y, 'H')

    # óculos redondos de armação clara
    for cx in (25, 39):
        for y in range(26, 40):
            for x in range(cx - 7, cx + 8):
                d = ((x + .5 - cx) ** 2 + (y + .5 - 33) ** 2) ** .5
                if 5.4 <= d <= 6.5:
                    g.set(x, y, 'g')
    g.rect(31, 31, 33, 31, 'g')
    g.set(18, 32, 'g'); g.set(17, 32, 'g'); g.set(46, 32, 'g'); g.set(45, 32, 'g')
    for cx in (25, 39):                     # brilho da lente
        g.set(cx + 2, 30, 'c'); g.set(cx + 3, 31, 'c'); g.set(cx + 3, 30, 'c')
    # olhos sorrindo (arco)
    g.mirror(33, 22, [" ooooo ", "o     o"])
    g.mirror(29, 21, ["  hhhh "])        # sobrancelha fina
    # bochechas
    g.mirror(37, 19, ["uuu"])
    # nariz
    g.set(31, 37, 'S'); g.set(32, 38, 'S')
    # sorriso com dentes (menor)
    g.rows(40, 26, ["MMMMMMMMMMMM",
                    "MwwwwwwwwwwM",
                    " MwwwwwwwwM ",
                    "  MmmmmmmM  ",
                    "   MMMMMM   "])
    g.set(25, 39, 'M'); g.set(38, 39, 'M')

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
    G_ = julia()
    render(G_, 1).save(out / 'julia-frente.png')
    big, small = render(G_, 6), render(G_, 2)
    sheet = Image.new('RGBA', (big.width + small.width + 120, big.height + 60), (58, 24, 56, 255))
    sheet.alpha_composite(big, (40, 30))
    sheet.alpha_composite(small, (big.width + 80, 30 + big.height - small.height))
    sheet.save(out / 'previa-julia.png')
    print('ok', sheet.size)
