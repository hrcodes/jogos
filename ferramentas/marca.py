"""Gera a marca do site a partir do logo escolhido (27 "Botões pixel").

    python3 ferramentas/marca.py PASTA_DO_LOGO

PASTA_DO_LOGO tem logo.svg, perfil-1080.svg e banner-youtube-2560x1440.svg (saem do gerador dos logos).
Precisa de cairosvg e Pillow. Escreve:
  img/marca/logo.svg              o logo leve (os quadradinhos juntados), usado no topo e como favicon
  img/app/hro-*.png               ícones do app instalado (192, 512, mascarável e iPhone)
  img/compartilhar.jpg            a imagem que aparece ao compartilhar o link do site
"""
import io, os, re, subprocess, sys
import cairosvg
from PIL import Image

PASTA = sys.argv[1]
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COMPACTA = os.path.join(RAIZ, 'ferramentas', 'compacta-svg.py')


def compacta(arq):
    return subprocess.run([sys.executable, COMPACTA, os.path.join(PASTA, arq)], check=True,
                          capture_output=True, text=True).stdout


def png(svg, w, h=None):
    return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode(), output_width=w,
                                                  output_height=h or w))).convert('RGBA')


# logo: corta a sobra em volta do desenho
logo = compacta('logo.svg')
caixa = png(logo, 1000).getchannel('A').getbbox()
x0, y0, x1, y1 = caixa[0] - 6, caixa[1] - 6, caixa[2] + 6, caixa[3] + 6
logo = re.sub(r'width="1000" height="1000" viewBox="0 0 1000 1000"',
              f'viewBox="{x0} {y0} {x1 - x0} {y1 - y0}"', logo, count=1)
logo = re.sub(r'<metadata>.*?</metadata>', '', logo)
open(os.path.join(RAIZ, 'img/marca/logo.svg'), 'w').write(logo)

# ícones: a arte do perfil (fundo escuro + botões); os botões ficam dentro da área segura do mascarável
perfil = compacta('perfil-1080.svg')
grande = png(perfil, 1024).convert('RGB')
for nome, lado in [('hro-192.png', 192), ('hro-512.png', 512), ('hro-mascaravel-512.png', 512), ('hro-apple-180.png', 180)]:
    grande.resize((lado, lado), Image.LANCZOS).save(os.path.join(RAIZ, 'img/app', nome), optimize=True)

# compartilhar: o miolo do banner do YouTube, em 1200x630
banner = png(compacta('banner-youtube-2560x1440.svg'), 1600, 900).convert('RGB')
banner.crop((200, 135, 1400, 765)).save(os.path.join(RAIZ, 'img/compartilhar.jpg'), quality=86, optimize=True, progressive=True)
print('ok', (x0, y0, x1 - x0, y1 - y0))
