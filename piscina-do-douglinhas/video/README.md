# Vídeo de propaganda — Piscina do Douglinhas

Vertical (1080×1920), 30 s, só letreiros + música tema 8-bit. Sem locução (a voz entra depois).
Pronto: `saida/propaganda.mp4`.

## Como refazer
```
npm install
npx remotion browser ensure   # Chrome sem janela (só na primeira vez)
npm run tudo                  # música → captura do gameplay → render
npm run studio                # editar vendo o vídeo
```

- `npm run musica` grava `public/tema.wav` a partir de `../src/musica.js` (a mesma música do jogo).
- `npm run capturar` abre o jogo no Chrome sem janela e o robô de `../tests/robot.js` joga os
  trechos de `clips.json` (fase + quadro inicial + quantidade, 30 fps). Salva um JPG por quadro em
  `public/gameplay/` e os eventos (pisão, item, hotfix…) em `src/gameplay.json` — é deles que
  saem os "POW!", "HOTFIX!" e tremores. Semente fixa: sai sempre igual.
- `npm run mapa` grava `public/gameplay/mapa.json`: o que aparece em cada quadro das 5 fases,
  para achar trechos novos para o `clips.json`.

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
