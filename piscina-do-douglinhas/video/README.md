# Vídeo de propaganda — Piscina do Douglinhas

30 s, só letreiros + música tema 8-bit. Sem locução (a voz entra depois). Prontos em `saida/`:
- `propaganda.mp4` — em pé, 1080×1920 (Reels/TikTok/Status; celular na página inicial).
- `propaganda-16x9.mp4` + `capa-16x9.jpg` — deitado, 1920×1080 (YouTube/LinkedIn; PC na página inicial).
- `capa-9x16.jpg` — capa do em pé.
- `previa.mp4` + `previa.jpg` — 7,5 s, mudo, 640×360, ~400 KB: o loop do card na página inicial.

## Como refazer
```
npm install                   # precisa também do ffmpeg instalado (prévia e capas)
npx remotion browser ensure   # Chrome sem janela (só na primeira vez)
npm run tudo                  # música → captura → os dois renders → prévia
npm run studio                # editar vendo o vídeo
```

- `npm run musica` grava `public/tema.wav` a partir de `../src/musica.js` (a mesma música do jogo).
- `npm run capturar` abre o jogo no Chrome sem janela e o robô de `../tests/robot.js` joga os
  trechos de `clips.json` (fase + quadro inicial + quantidade, 30 fps). Salva um JPG por quadro em
  `public/gameplay/` e os eventos (pisão, item, hotfix…) em `src/gameplay.json` — é deles que
  saem os "POW!", "HOTFIX!" e tremores. Semente fixa: sai sempre igual.
- `npm run mapa` grava `public/gameplay/mapa.json`: o que aparece em cada quadro das 5 fases,
  para achar trechos novos para o `clips.json`.

Os dois formatos usam o mesmo roteiro e tempos; só o layout muda (`EM_PE` e `DEITADO` em
`src/Propaganda.tsx`). Deitado: o jogo inteiro à esquerda, letreiros numa coluna à direita.

Os tempos do script `previa` (3,77 s = início do compasso 3; 7,48 s = 4 compassos; capas em 27,5 s)
seguem o roteiro abaixo: se mudar o roteiro, ajuste lá.

## Roteiro (cortes no tempo da música, 1 compasso = 1,875 s)
| Compassos | Tempo | O quê |
|---|---|---|
| 1–2 | 0–3,7 s | "UM TECH LEAD. 5 FASES DE CAOS. 1 PISCINA." + logo, Douglinhas caindo |
| 3–10 | 3,7–18,7 s | gameplay: bugs, deploy, e-mail, code review, daily, Fortify, merge, card, homologação, café |
| 11–14 | 18,7–24,4 s | alerta: chefão "Bug em produção" → hotfix → "DEPLOY SALVO!" |
| 15 | 24,4–26,2 s | mergulho na piscina, "SPLASH!" |
| 16 | 26,2–30 s | logo, "5 FASES · 3 MODOS · 1 CHEFÃO", "JOGUE AGORA!" no prato final + link |

Código: `src/Propaganda.tsx` (roteiro), `src/Jogo.tsx` (janela do gameplay e efeitos),
`src/Letreiro.tsx` (texto animado), `src/Fundo.tsx` (piscina).
