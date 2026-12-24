#!/bin/sh
# (sem cache do bundle: três renders ao mesmo tempo brigam por ele)
# Renderiza os vídeos de rede social (3 por vez) e a capa de cada um (o primeiro quadro) em saida/redes/
#   sh scripts/redes.sh                          → todos
#   sh scripts/redes.sh 01-nao-abra-o-armario    → só esse
set -e
cd "$(dirname "$0")/.."
mkdir -p saida/redes
[ $# -gt 0 ] || set -- $(node -p 'require("./src/redes.json").map(v => v.id).join(" ")')
printf '%s\n' "$@" | xargs -P 3 -I{} sh -c 'npx remotion render {} saida/redes/{}.mp4 --concurrency=4 --bundle-cache=false --log=error && ffmpeg -loglevel error -y -i saida/redes/{}.mp4 -frames:v 1 -update 1 -q:v 2 saida/redes/{}.jpg && echo "pronto {}"'
