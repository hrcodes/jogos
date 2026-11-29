"""Gera arte/douglas-pixel.png: a foto do Douglas pixelizada (96 px de largura, 28 cores).
Uso: uv run --with pillow python arte/foto_pixel.py <foto-original>
A foto original não entra no repositório; só a versão pixelizada."""
import sys
from PIL import Image

src = Image.open(sys.argv[1]).convert('RGB')
crop = src.crop((25, 0, src.width, src.height))      # tira a borda da esquerda
w = 96
h = round(w * crop.height / crop.width)
small = crop.resize((w, h), Image.LANCZOS)
small.quantize(colors=28, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB').save('arte/douglas-pixel.png')
print('arte/douglas-pixel.png', w, h)
