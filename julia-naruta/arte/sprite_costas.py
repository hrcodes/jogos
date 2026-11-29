"""Julia ninja de costas (correndo para cima da tela), a partir da Julia ninja aprovada.

Quadros (64 x 104 cada, lado a lado): correr1, correr2, correr3, correr4, abaixar.

Gera:
  - arte/julia-costas.png   → folha do jogo (5 quadros)
  - arte/previa-costas.png  → prévia ampliada

Rodar: uv run --with pillow python arte/sprite_costas.py
"""
from pathlib import Path
from PIL import Image

import sprite_julia as sj
import sprite_ninjas as sn

W, H = sj.W, sj.H
FACE = set('sSluwmMgceo')


def costas():
    g = sn.grid(sn.julia_ninja())
    # rosto vira cabelo (vista de trás)
    for y in range(13, 50):
        for x in range(14, 50):
            inside = ((x + .5 - 32) / 16.5) ** 2 + ((y + .5 - 32) / 17.5) ** 2 <= 1
            if inside and g.px[y][x] in FACE:
                g.px[y][x] = 'y'
    # bandana dá a volta inteira: limpa a placa e redesenha a faixa, com nó atrás
    for y in range(14, 25):
        for x in range(16, 48):
            if g.px[y][x] in 'PpUoN':
                g.px[y][x] = 'y'
    g.rect(16, 16, 47, 16, 'o'); g.rect(16, 17, 47, 21, 'N'); g.rect(16, 22, 47, 22, 'o')
    g.rows(15, 29, [" ooooo ", "oNNNNNo", "oNNNNNo", "oNNNNNo", "oNNNNNo", "oNNNNNo", "oNNNNNo", " ooooo "])
    g.rows(22, 28, [" oNo ", "oNNo ", "oNo  ", "oo   "])
    g.rows(22, 33, [" oNo ", " oNNo", "  oNo", "   oo"])
    # cabelo comprido caindo nas costas (mais estreito: aparece a roupa dos lados)
    hair = []
    for y in range(44, 64):
        half = 9 - max(0, y - 56) // 3
        hair.append((y, 32 - half, 31 + half))
    for y, a_, b_ in hair:
        g.rect(a_ - 1, y, b_ + 1, y, 'o')
    for y, a_, b_ in hair:
        g.rect(a_, y, b_, y, 'y')
    for i, tip in enumerate((25, 29, 34, 38)):
        sn.tri(g, (tip - 3, 63), (tip + 3, 63), (tip, 69 - (i % 2) * 2), 'y')
    for y in range(44, 72):
        for x in range(16, 48):
            if g.px[y][x] == 'y' and g.get(x, y + 1) in '.qQKLWo' and y > 56:
                g.px[y][x] = 'O'
    # mechas: linhas de sombra curtas e inclinadas
    for x0, y0 in [(22, 26), (28, 30), (35, 28), (41, 26), (25, 46), (31, 50), (37, 47)]:
        for k in range(6):
            x, y = x0 + (k // 3) * (1 if x0 > 32 else -1), y0 + k
            if g.px[y][x] == 'y':
                g.px[y][x] = 'O'
    for x0, y0 in [(24, 30), (39, 31), (30, 54)]:
        for k in range(3):
            if g.px[y0 + k][x0] == 'y':
                g.px[y0 + k][x0] = 'Y'
    # zíper não aparece de costas
    sn.recolor(g, {'W': 'q'}, (28, 50, 36, 72))
    g.outline()
    return g.px


def shift_cols(px, x0, x1, drop):
    """Encolhe a perna: tira `drop` linhas da coxa (84..) e sobe a parte de baixo."""
    out = [r[:] for r in px]
    for x in range(x0, x1):
        col = [px[y][x] for y in range(H)]
        new = col[:84] + col[84 + drop:] + ['.'] * drop
        for y in range(H):
            out[y][x] = new[y]
    return out


def move_block(px, x0, x1, y0, y1, dy):
    out = [r[:] for r in px]
    for y in range(y0, y1):
        for x in range(x0, x1):
            out[y][x] = '.'
    for y in range(y0, y1):
        for x in range(x0, x1):
            if px[y][x] != '.' and 0 <= y + dy < H:
                out[y + dy][x] = px[y][x]
    return out


def abaixar(px):
    """Agachada: some com 6 linhas do tronco e 8 das pernas; pé no mesmo chão."""
    keep = [y for y in range(H) if not (60 <= y < 66 or 84 <= y < 92)]
    rows = [px[y][:] for y in keep]
    pad = H - len(rows)
    return [['.'] * W for _ in range(pad)] + rows


def frames():
    base = costas()
    c1 = tidy(move_block(shift_cols(base, 19, 32, 5), 10, 21, 56, 82, -2))
    c3 = tidy(move_block(shift_cols(base, 32, 46, 5), 43, 54, 56, 82, -2))
    return [c1, base, c3, base, tidy(abaixar(base))]


def tidy(px):
    """Tira contorno solto (sem cor perto) e refaz o contorno de fora."""
    g = sj.G(); g.px = [r[:] for r in px]
    for y in range(H):
        for x in range(W):
            if px[y][x] == 'o' and not any(px[y + dy][x + dx] not in '.o'
                                           for dy in (-1, 0, 1) for dx in (-1, 0, 1)
                                           if 0 <= y + dy < H and 0 <= x + dx < W):
                g.px[y][x] = '.'
    g.outline()
    return g.px


if __name__ == '__main__':
    out = Path(__file__).parent
    fs = frames()
    sheet = Image.new('RGBA', (W * len(fs), H), (0, 0, 0, 0))
    for i, f in enumerate(fs):
        sheet.alpha_composite(sn.render(f, 1), (i * W, 0))
    sheet.save(out / 'julia-costas.png')
    big = Image.new('RGBA', (len(fs) * (W * 4 + 30) + 30, H * 4 + 60), (196, 126, 60, 255))
    for i, f in enumerate(fs):
        big.alpha_composite(sn.render(f, 4), (30 + i * (W * 4 + 30), 30))
    big.save(out / 'previa-costas.png')
    print('ok', sheet.size)
