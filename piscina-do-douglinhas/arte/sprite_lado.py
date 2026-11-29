"""Poses de lado do Douglinhas (64 px de cabeça): corpo montado por esqueleto
(articulações → membros com contorno de 1 px) + a cabeça aprovada (sprite64).

Gera:
  - arte/douglinhas-sheet.png  → folha do jogo: linhas = estágio do traje, colunas = quadros
  - arte/douglinhas-sheet.json → nome e posição de cada quadro
  - arte/previa-poses.png      → prévia ampliada para aprovação

Rodar: uv run --with pillow python arte/sprite_lado.py
"""
import json
import math
from pathlib import Path
from PIL import Image

import sprite_douglinhas as s32
import sprite64 as s64

PAL = s64.PAL
CW, CH = 96, 104          # tamanho de cada quadro
GROUND = 101              # linha do chão dentro do quadro
CX = 46                   # eixo do corpo

# estágios do traje (fase 1 começa no 0; cada fase vencida soma uma peça)
STAGES = [
    dict(),
    dict(touca=True),
    dict(touca=True, oculos=True),
    dict(touca=True, oculos=True, boias=True),
    dict(touca=True, oculos=True, boias=True, pe=True),
    dict(touca=True, oculos=True, boias=True, pe=True, patinho=True),
]


def head_rows(stage, expr='feliz'):
    g = s32.completo(touca=stage.get('touca', False), oculos=stage.get('oculos', False),
                     boias=False, patinho=False, pe=False)
    G = s64.build(g, cap=stage.get('touca', False), expr=expr)
    return [r[:] for r in G[:46]]


class Canvas:
    def __init__(self, w=CW, h=CH):
        self.w, self.h = w, h
        self.px = [['.'] * w for _ in range(h)]

    def set(self, x, y, c):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[y][x] = c

    def disc(self, cx, cy, r, c):
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            for x in range(int(cx - r - 1), int(cx + r + 2)):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                    self.set(x, y, c)

    def capsule(self, a, b, r, fill, shade=None):
        """Membro: contorno + preenchimento; `shade` pinta a borda de baixo/trás."""
        steps = max(2, int(math.dist(a, b) * 3))
        pts = [(a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps) for i in range(steps + 1)]
        for x, y in pts:
            self.disc(x, y, r + 1, 'o')
        for x, y in pts:
            self.disc(x, y, r, fill)
        if shade:
            for x, y in pts:
                self.disc(x - r * 0.45, y + r * 0.2, r * 0.45, shade)

    def blit_rows(self, rows, ox, oy):
        for y, row in enumerate(rows):
            for x, c in enumerate(row):
                if c != '.':
                    self.set(ox + x, oy + y, c)


def vec(angle, length):
    a = math.radians(angle)
    return (math.sin(a) * length, math.cos(a) * length)


def add(p, v):
    return (p[0] + v[0], p[1] + v[1])


def limb(cv, root, a1, l1, a2, l2, r, fill, shade=None):
    j = add(root, vec(a1, l1))
    end = add(j, vec(a1 + a2, l2))
    cv.capsule(root, j, r, fill, shade)
    cv.capsule(j, end, r, fill, shade)
    return j, end


def leg(cv, hip, thigh, knee, back, stage, pose_foot=None):
    fill = 'S' if back else 's'
    knee_p, ankle = limb(cv, hip, thigh, 12, knee, 13, 5.0, fill, None if back else 'S')
    foot_ang = thigh + knee + 90 if pose_foot is None else pose_foot
    if stage.get('pe'):
        tip = add(ankle, vec(foot_ang, 11))
        cv.capsule(ankle, tip, 3.2, 'F' if back else 'f')
        cv.disc(*add(tip, vec(foot_ang, 1.5)), 2.6, 'F')
    else:
        cv.capsule(ankle, add(ankle, vec(foot_ang, 6)), 3.0, fill, None if back else 'S')
    return ankle


def arm(cv, shoulder, upper, elbow, back, stage):
    fill = 'S' if back else 's'
    el, hand = limb(cv, shoulder, upper, 11, elbow, 10, 4.2, fill, None if back else 'S')
    cv.disc(*hand, 5.0, 'o')
    cv.disc(*hand, 4.0, fill)
    if stage.get('boias'):
        mid = ((shoulder[0] + el[0]) / 2, (shoulder[1] + el[1]) / 2)
        cv.disc(*mid, 7.0, 'o')
        cv.disc(*mid, 6.0, 'Q' if back else 'q')
        if not back:
            cv.disc(mid[0] - 2, mid[1] - 2, 1.2, 'w')


def torso(cv, top, hip, stage):
    cv.capsule(top, hip, 12.5, 's')
    # sombra das costas e peitoral
    for y in range(int(top[1]) - 6, int(hip[1]) + 6):
        for x in range(int(hip[0]) - 14, int(hip[0]) - 8):
            if cv.px[y][x] == 's':
                cv.px[y][x] = 'S'
    cv.set(top[0] + 6, top[1] + 4, 'S'); cv.set(top[0] + 7, top[1] + 4, 'S')
    # sunga
    for y in range(int(hip[1]) + 2, int(hip[1]) + 14):
        for x in range(cv.w):
            if cv.px[y][x] in 'sS':
                cv.px[y][x] = 'r' if y < hip[1] + 10 else 'R'
    for x in range(cv.w):
        y = int(hip[1]) + 1
        if cv.px[y][x] in 'sS' and cv.px[y + 1][x] in 'rR':
            cv.px[y][x] = 'o'


def patinho(cv, hip):
    cx, cy = hip[0] + 1, hip[1] - 3
    for y in range(cv.h):
        for x in range(cv.w):
            d = ((x - cx) / 22) ** 2 + ((y - cy) / 6.5) ** 2
            if d <= 1.0:
                cv.px[y][x] = 'o' if d > 0.72 else ('Y' if y > cy + 1 else 'y')
    # cabeça do patinho na frente
    hx, hy = cx + 20, cy - 8
    cv.disc(hx, hy, 6.2, 'o'); cv.disc(hx, hy, 5.2, 'y')
    cv.set(hx + 1, hy - 1, 'e'); cv.set(hx + 2, hy - 1, 'e')
    for dx in range(5, 9):
        cv.set(hx + dx, hy + 1, 'q'); cv.set(hx + dx, hy + 2, 'Q')


def figure(stage, head, legs, arms, bob=0, crouch=0, lean=0, foot=None, arm_over_head=False):
    """legs = ((coxa, joelho) frente, (coxa, joelho) trás); arms = ((ombro, cotovelo) frente, trás)."""
    cv = Canvas()
    hip = (CX + lean * 0.3, GROUND - 31 + bob + crouch)
    top = (CX + lean, hip[1] - 14 + crouch * 0.4)
    shoulder_f = (top[0] + 1, top[1] + 4)
    shoulder_b = (top[0] - 3, top[1] + 4)
    arm(cv, shoulder_b, arms[1][0], arms[1][1], True, stage)
    leg(cv, (hip[0] - 3, hip[1]), legs[1][0], legs[1][1], True, stage, foot)
    leg(cv, (hip[0] + 2, hip[1]), legs[0][0], legs[0][1], False, stage, foot)
    torso(cv, top, hip, stage)
    if stage.get('patinho'):
        patinho(cv, hip)
    if not arm_over_head:
        arm(cv, shoulder_f, arms[0][0], arms[0][1], False, stage)
    cv.blit_rows(head, int(top[0] - 32 + 3), int(top[1] - 44))
    if arm_over_head:
        arm(cv, shoulder_f, arms[0][0], arms[0][1], False, stage)
    return cv


def frames(stage):
    head = head_rows(stage)
    susto = head_rows(stage, 'susto')
    out = {}
    out['parado1'] = figure(stage, head, ((6, -4), (-6, -4)), ((-6, 12), (6, 12)))
    out['parado2'] = figure(stage, head, ((6, -4), (-6, -4)), ((-6, 16), (6, 16)), bob=1)
    for i in range(6):
        t = i / 6
        sw = math.sin(2 * math.pi * t)
        kf = -(12 + 70 * max(0.0, math.cos(2 * math.pi * t)))
        kb = -(12 + 70 * max(0.0, math.cos(2 * math.pi * (t + 0.5))))
        out[f'correr{i + 1}'] = figure(
            stage, head,
            ((36 * sw, kf), (-36 * sw, kb)),
            ((-35 * sw, 75), (35 * sw, 75)),
            bob=-2 * abs(math.cos(2 * math.pi * t)) + 1, lean=2)
    out['pulo'] = figure(stage, susto, ((60, -95), (15, -70)), ((115, 30), (-120, 20)), bob=-4)
    out['queda'] = figure(stage, susto, ((20, -25), (-15, -35)), ((95, 20), (-95, -20)))
    out['abaixar'] = figure(stage, head, ((85, -150), (70, -140)), ((30, 80), (10, 90)), crouch=17, lean=5)
    out['mergulho'] = figure(stage, head, ((0, 0), (4, 0)), ((125, 35), (150, 10)), foot=150)
    out['dano'] = figure(stage, head, ((25, -60), (-20, -40)), ((110, -30), (-120, 30)), lean=-3)
    return out


def to_img(cv, scale=1):
    img = Image.new('RGBA', (cv.w * scale, cv.h * scale), (0, 0, 0, 0))
    px = img.load()
    for y, row in enumerate(cv.px):
        for x, c in enumerate(row):
            if c in PAL:
                for dy in range(scale):
                    for dx in range(scale):
                        px[x * scale + dx, y * scale + dy] = PAL[c] + (255,)
    return img


def joinha(img, elbow=(11.0, 68.0), wrist=(15.0, 63.0), fist=(12, 55, 20, 63)):
    """Braço direito do Douglinhas (lado esquerdo da tela) na pose casual (célula 0), como na
    foto: antebraço dobrado subindo na frente do corpo, punho no peito e polegar para cima."""
    O, K, D, B = (42, 26, 20, 255), (233, 180, 143, 255), (205, 144, 112, 255), (24, 16, 12, 255)
    px = img.load()
    for y in range(64, 78):                 # some o antebraço e a mão que estavam pendurados
        for x in range(4, 14):
            px[x, y] = (0, 0, 0, 0)
    for y in range(64, 77):
        px[14, y] = O                       # contorno do corpo onde o braço encostava

    def line(r, color, t0=0.0, t1=1.0):
        for i in range(41):
            t = t0 + (t1 - t0) * i / 40
            cx, cy = elbow[0] + (wrist[0] - elbow[0]) * t, elbow[1] + (wrist[1] - elbow[1]) * t
            for y in range(round(cy) - r, round(cy) + r + 1):
                for x in range(round(cx) - r, round(cx) + r + 1):
                    px[x, y] = color

    def box(x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                px[x, y] = c

    fx0, fy0, fx1, fy1 = fist
    # polegar na BEIRADA de fora do punho (nunca no meio, senão parece outro dedo) e
    # os quatro dedos dobrados como listras deitadas na frente da mão
    line(3, O)
    box(fx0, fy0, fx1, fy1, O)
    box(fx0, fy0 - 5, fx0 + 3, fy0, O)
    line(2, K, 0.0, 1.2)                     # antebraço entra no punho (sem emenda escura)
    box(fx0 + 1, fy0 + 1, fx1 - 1, fy1 - 1, K)
    box(fx0 + 1, fy0 - 4, fx0 + 2, fy0 + 1, K)
    px[fx0, fy0 - 5] = (0, 0, 0, 0)          # ponta arredondada
    for y in (fy0 + 2, fy0 + 4, fy0 + 6):    # dedos dobrados
        for x in range(fx0 + 2, fx1):
            px[x, y] = D
    for y in range(fy0 + 1, fy1):
        px[fx1 - 1, y] = D                   # nós dos dedos na sombra
    # pulseira fininha (1 px) atravessando o pulso, como na foto
    ax, ay = wrist[0] - elbow[0], wrist[1] - elbow[1]
    L = (ax * ax + ay * ay) ** 0.5
    for y in range(fy1 - 2, round(elbow[1]) + 1):
        for x in range(round(elbow[0]) - 3, fx1):
            d = ((x - elbow[0]) * ax + (y - elbow[1]) * ay) / L
            if L - 2.0 <= d < L - 1.0 and px[x, y] in (K, D):
                px[x, y] = B


if __name__ == '__main__':
    out = Path(__file__).parent
    all_frames = [frames(st) for st in STAGES]
    names = list(all_frames[0].keys())
    sheet = Image.new('RGBA', (CW * len(names), CH * len(STAGES)), (0, 0, 0, 0))
    for r, fr in enumerate(all_frames):
        for c, n in enumerate(names):
            sheet.alpha_composite(to_img(fr[n]), (c * CW, r * CH))
    sheet.save(out / 'douglinhas-sheet.png')
    def bbox(cv):
        ys = [y for y, r in enumerate(cv.px) if any(c != '.' for c in r)]
        xs = [x for x in range(cv.w) if any(cv.px[y][x] != '.' for y in range(cv.h))]
        return [min(xs), min(ys), max(xs) + 1, max(ys) + 1]
    (out / 'douglinhas-sheet.json').write_text(json.dumps(
        {'cell': [CW, CH], 'ground': GROUND, 'axis': CX, 'frames': names, 'stages': len(STAGES),
         'bbox': {n: bbox(all_frames[0][n]) for n in names}}, indent=1))

    # frente: casual + 6 estágios (tela inicial e tela de recompensa)
    fronts = [s64.build(s32.casual())] + [
        s64.build(s32.completo(**{k: st.get(k, False) for k in ('touca', 'oculos', 'boias', 'patinho', 'pe')}),
                  cap=st.get('touca', False)) for st in STAGES]
    fw, fh = 64, 100
    front = Image.new('RGBA', (fw * len(fronts), fh), (0, 0, 0, 0))
    for i, G in enumerate(fronts):
        front.alpha_composite(s64.render(G, 1), (i * fw, fh - len(G)))
    joinha(front)                         # tela inicial: joinha como na foto
    front.save(out / 'douglinhas-frente.png')

    # prévia: estágio 0 com todas as poses (x3) + os 6 estágios correndo (x2)
    pick = ['parado1', 'correr1', 'correr2', 'correr3', 'correr4', 'pulo', 'queda', 'abaixar', 'mergulho', 'dano']
    s = 3
    row1 = [to_img(all_frames[0][n], s) for n in pick[:5]]
    row2 = [to_img(all_frames[0][n], s) for n in pick[5:]]
    row3 = [to_img(fr['correr2'], s) for fr in all_frames]
    W = max(len(row1), len(row3)) * CW * s + 40
    prev = Image.new('RGBA', (W, CH * s * 3 + 80), (8, 52, 82, 255))
    for ri, row in enumerate((row1, row2, row3)):
        for ci, im in enumerate(row):
            prev.alpha_composite(im, (20 + ci * CW * s, 20 + ri * (CH * s + 20)))
    prev.save(out / 'previa-poses.png')
    print('ok', sheet.size, prev.size)
