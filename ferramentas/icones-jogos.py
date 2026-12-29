"""Ícones de app (Tela de Início) de cada jogo, recortados da arte do próprio jogo em img/."""
import os
from PIL import Image
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CORTES = {  # pasta: (imagem, centro do recorte, lado)
    'cobra': ('img/cobra-perto.jpg', (390, 320), 380),
    'ataque-dos-monstros': ('img/ataque-dos-monstros-quarto.jpg', (720, 330), 520),
    'barquinho-3d': ('img/barquinho.jpg', (330, 560), 540),
    'capivara-street': ('img/compartilhar-capivara-street.jpg', (610, 330), 340),
    'torre': ('img/torre-ceu.jpg', (880, 380), 500),
    'julia-naruta': ('img/compartilhar-julia-naruta.jpg', (600, 420), 400),
    'piscina-do-douglinhas': ('img/compartilhar-piscina-do-douglinhas.jpg', (1010, 390), 400),
}
for pasta, (arq, (cx, cy), lado) in CORTES.items():
    im = Image.open(os.path.join(RAIZ, arq)).convert('RGB'); W, H = im.size
    lado = min(lado, W, H); x0 = max(0, min(W - lado, cx - lado // 2)); y0 = max(0, min(H - lado, cy - lado // 2))
    c = im.crop((x0, y0, x0 + lado, y0 + lado))
    for n, nome in [(512, 'icone-512.png'), (192, 'icone-192.png'), (180, 'icone-apple-180.png')]:
        c.resize((n, n), Image.LANCZOS).quantize(256, dither=Image.Dither.FLOYDSTEINBERG).save(os.path.join(RAIZ, pasta, nome), optimize=True)
