"""Ícones do app (PWA) da HRO Games X e do Batalha das Torres.
Uso: python3 ferramentas/icones.py CAMINHO/Fredoka-Bold.ttf
(a fonte é a Fredoka Bold do Google Fonts, a mesma do site; não fica no repositório)."""
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

RAIZ = os.path.join(os.path.dirname(__file__), '..')
FONTE = sys.argv[1]
AZUL, SOL, CIANO = (6, 38, 61), (255, 209, 102), (79, 209, 255)


def fundo(n):
    im = Image.new('RGB', (n, n), AZUL)
    brilho = Image.new('L', (n, n), 0)
    ImageDraw.Draw(brilho).ellipse((-n * .2, -n * .55, n * 1.2, n * .55), fill=70)
    brilho = brilho.filter(ImageFilter.GaussianBlur(n * .12))
    im.paste(Image.new('RGB', (n, n), CIANO), mask=brilho)
    return im


def marca(n, escala):
    """HRO em amarelo com sombra e GAMES em ciano, centralizados; escala < 1 deixa folga (ícone mascarável)."""
    im = fundo(n)
    d = ImageDraw.Draw(im)
    f1 = ImageFont.truetype(FONTE, int(n * .36 * escala))
    f2 = ImageFont.truetype(FONTE, int(n * .13 * escala))
    w1 = d.textlength('HRO', font=f1)
    w2 = d.textlength('GAMES', font=f2)
    y1 = n * .5 - n * .25 * escala
    y2 = y1 + n * .36 * escala
    sombra = int(n * .018 * escala) + 1
    d.text(((n - w1) / 2 + sombra, y1 + sombra), 'HRO', font=f1, fill=(2, 16, 28))
    d.text(((n - w1) / 2, y1), 'HRO', font=f1, fill=SOL)
    d.text(((n - w2) / 2, y2), 'GAMES', font=f2, fill=CIANO)
    return im


def salva(im, caminho, n):
    im.resize((n, n), Image.LANCZOS).save(os.path.join(RAIZ, caminho), optimize=True)


grande = marca(1024, 1)
mascara = marca(1024, .72)
for n in (192, 512):
    salva(grande, f'img/app/hro-{n}.png', n)
salva(mascara, 'img/app/hro-mascaravel-512.png', 512)
salva(grande, 'img/app/hro-apple-180.png', 180)

# Batalha das Torres: o mesmo ícone do app Android (video/saida/icone/icone.png, 1024x1024)
bt = Image.open(os.path.join(RAIZ, 'batalha-das-torres/video/saida/icone/icone.png')).convert('RGBA')
cheio = Image.new('RGB', bt.size, (127, 214, 224))
cheio.paste(bt, mask=bt)
for n in (192, 512):
    salva(cheio, f'batalha-das-torres/icone-{n}.png', n)
salva(cheio, 'batalha-das-torres/icone-apple-180.png', 180)
# mascarável: o castelo já fica no centro, então a mesma arte serve (o Android corta as bordas)
salva(cheio, 'batalha-das-torres/icone-mascaravel-512.png', 512)
print('ícones prontos')
