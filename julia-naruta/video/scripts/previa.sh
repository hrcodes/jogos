#!/bin/sh
# Prévia, GIF e capas a partir dos vídeos prontos (precisa do ffmpeg).
# Tempos do roteiro (src/Propaganda.tsx): montagem das fases = compassos 7–10 (9 s a 15 s);
# "JOGUE AGORA!" aparece em 28,5 s (capas em 29 s). Se mudar o roteiro, ajuste aqui.
set -e
cd "$(dirname "$0")/../saida"
ffmpeg -loglevel error -y -ss 9 -t 6 -i propaganda-16x9.mp4 -an -vf scale=640:360:flags=lanczos \
  -c:v libx264 -crf 28 -preset slow -pix_fmt yuv420p -movflags +faststart previa.mp4
ffmpeg -loglevel error -y -ss 10.2 -i propaganda-16x9.mp4 -frames:v 1 -vf scale=640:360 -q:v 4 previa.jpg
# GIF (READMEs do GitHub): 480×270, 12 fps, paleta própria
ffmpeg -loglevel error -y -ss 9 -t 6 -i propaganda-16x9.mp4 \
  -vf "fps=12,scale=480:270:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4" previa.gif
ffmpeg -loglevel error -y -ss 29 -i propaganda-16x9.mp4 -frames:v 1 -vf scale=1280:720 -q:v 4 capa-16x9.jpg
ffmpeg -loglevel error -y -ss 29 -i propaganda.mp4 -frames:v 1 -vf scale=720:1280 -q:v 4 capa-9x16.jpg
ls -la
