#!/usr/bin/env bash
# Espalha o ícone do jogo (gerado por batalha-das-torres/video/scripts/icone.mjs) no projeto Android:
#   - ícone adaptável (frente + fundo do mar) em todas as densidades, mais os antigos quadrado e redondo
#   - tela de carregamento (splash) com o mar e o castelo, em pé e deitada
#   - loja/icone-512.png para a Play Store
# Rodar da pasta apps/batalha-das-torres: bash scripts/icone-android.sh   (precisa do ffmpeg)
set -euo pipefail
cd "$(dirname "$0")/.."
ICONE=../../batalha-das-torres/video/saida/icone
RES=android/app/src/main/res
for f in frente fundo icone; do [ -f "$ICONE/$f.png" ] || { echo "falta $ICONE/$f.png: rode node scripts/icone.mjs na pasta video do jogo"; exit 1; }; done
ff() { ffmpeg -hide_banner -loglevel error -y "$@"; }
# o ícone antigo (sem camadas) mostra só o miolo de 72 dos 108 dp do adaptável: corta os 2/3 do meio
MIOLO="crop=iw*2/3:ih*2/3"
REDONDO="format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(lte(hypot(X-W/2+0.5,Y-H/2+0.5),W/2),255,0)'"

# densidade: tamanho do ícone antigo (48 dp) e das camadas (108 dp)
for d in mdpi:48:108 hdpi:72:162 xhdpi:96:216 xxhdpi:144:324 xxxhdpi:192:432; do
  IFS=: read -r nome antigo camada <<< "$d"
  pasta=$RES/mipmap-$nome
  ff -i "$ICONE/frente.png" -vf "scale=$camada:$camada:flags=lanczos" "$pasta/ic_launcher_foreground.png"
  ff -i "$ICONE/fundo.png" -vf "scale=$camada:$camada:flags=lanczos" "$pasta/ic_launcher_fundo.png"
  ff -i "$ICONE/icone.png" -vf "$MIOLO,scale=$antigo:$antigo:flags=lanczos" "$pasta/ic_launcher.png"
  ff -i "$ICONE/icone.png" -vf "$MIOLO,scale=$antigo:$antigo:flags=lanczos,$REDONDO" "$pasta/ic_launcher_round.png"
done

# splash: o ícone redondo no meio da cor do mar (cor lisa: o PNG fica leve; no Android 12+ vale o ícone sobre a mesma cor, ver styles.xml)
for s in "$RES"/drawable*/splash.png; do
  read -r w h < <(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 "$s" | tr x ' ')
  lado=$(( (w < h ? w : h) * 6 / 10 ))
  ff -f lavfi -i "color=c=#2fb8c4:s=${w}x${h}" -i "$ICONE/icone.png" -filter_complex \
    "[1]$MIOLO,scale=$lado:$lado:flags=lanczos,$REDONDO[c];[0][c]overlay=(W-w)/2:(H-h)/2,format=rgb24" -frames:v 1 "$s"
done

mkdir -p loja
ff -i "$ICONE/icone.png" -vf "$MIOLO,scale=512:512:flags=lanczos,format=rgb24" loja/icone-512.png
echo "ícones, splash e loja/icone-512.png prontos"
