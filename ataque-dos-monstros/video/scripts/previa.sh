#!/bin/sh
# Prévia do card e capas a partir dos vídeos prontos (precisa do ffmpeg).
# Prévia: 5 s a 15 s (armário, brinquedos, monstros, foguete). Capas: cartela final, em 29 s.
set -e
cd "$(dirname "$0")/../saida"
ffmpeg -loglevel error -y -ss 5 -t 10 -i propaganda-16x9.mp4 -an -vf scale=960:540:flags=lanczos \
  -c:v libx264 -crf 32 -preset veryslow -pix_fmt yuv420p -movflags +faststart previa.mp4
ffmpeg -loglevel error -y -ss 7.6 -i propaganda-16x9.mp4 -frames:v 1 -vf scale=960:540 -q:v 5 previa.jpg
ffmpeg -loglevel error -y -ss 29 -i propaganda-16x9.mp4 -frames:v 1 -vf scale=1280:720 -q:v 4 capa-16x9.jpg
ffmpeg -loglevel error -y -ss 29 -i propaganda.mp4 -frames:v 1 -vf scale=720:1280 -q:v 4 capa-9x16.jpg
ls -la
