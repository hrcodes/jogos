# Vídeo de propaganda — Julia-Naruta

30 s, letreiros + trilha 8-bit com as melodias do jogo. Sem locução. Prontos em `saida/`:
- `propaganda.mp4` — em pé, 1080×1920 (Reels/TikTok/Status/WhatsApp; celular na página inicial).
- `propaganda-16x9.mp4` + `capa-16x9.jpg` — deitado, 1920×1080 (YouTube/LinkedIn; PC na página inicial).
- `capa-9x16.jpg` — capa do em pé.
- `previa.mp4` + `previa.jpg` — 6 s, mudo, 640×360, ~360 KB: o loop do card na página inicial.
- `previa.gif` — os mesmos 6 s em GIF 480×270 (~2,4 MB), para README do GitHub.

## Como refazer
```
npm install                   # precisa também do ffmpeg instalado (prévia, GIF e capas)
npx remotion browser ensure   # Chrome sem janela (só na primeira vez)
npm run tudo                  # trilha → sprites → captura → os dois renders → prévia
npm run studio                # editar vendo o vídeo
```

- `npm run musica` grava `public/trilha.wav`: lê as melodias (`MEL`, `MEL_HEBI`, `MEL_FIM`…) direto de
  `../src/main.js` e sintetiza como o jogo. Passo fixo de 0,1875 s: 1 compasso = 1,5 s = 45 quadros.
- `npm run capturar` abre o jogo no Chrome sem janela com o relógio parado, e o robô de `../tests/robot.js`
  joga (na fase 4, um "jogador" aperta a sequência certa a cada 0,3 s). Grava um JPG por quadro (1080×1920)
  de cada trecho de `clips.json` em `public/gameplay/` e os eventos em `src/gameplay.json` (é deles que saem
  o "ACERTOU!" e os tremores). Semente fixa: sai sempre igual. `node scripts/capturar.mjs hebizo amigos` refaz só esses trechos (ids do `clips.json`).
- Cenas do `clips.json`: `prologo` (piquenique + transformação), `fase:N` (do começo), `chefe:N` (do
  pergaminho antes do chefe), `final` (vence o Hebizō e conta do começo do final). `de` = quadros pulados.
- Para achar trechos novos: `npm run mapa` (linha do tempo dos eventos de cada cena) e
  `node scripts/capturar.mjs folha <cena> <de> <quadros>` (1 quadro a cada 10 em `public/gameplay/folha/`).

Os dois formatos usam o mesmo roteiro e tempos; só o layout muda (`EM_PE` e `DEITADO` em
`src/Propaganda.tsx`). Deitado: a janela do jogo (em pé) à esquerda, o personagem do corte ao lado
e os letreiros numa coluna à direita.

A fonte pixel não tem maiúscula acentuada (Ç, Ã, Ó saem minúsculas): letreiro sem acento.

## Roteiro (cortes no tempo da trilha)
| Compassos | Tempo | O quê |
|---|---|---|
| 1 | 0–1,5 s | piquenique: "5 AMIGOS. 1 PIQUENIQUE." |
| 2–3 | 1,5–4,5 s | o Hebizō transforma os amigos (fundo roxo) |
| 4–5 | 4,5–7,5 s | "SOBROU A JULIA..." → "QUE VIRA NINJA!" (transformação) |
| 6 | 7,5–9 s | logo JULIA-NARUTA! |
| 7–14 | 9–21 s | montagem: floresta, Yorukage, mar, Momohana, terra, Iwaashi, tronco, ruínas |
| 15–17 | 21–25,5 s | chefe final Hebizō: "CARREGUE O RABLUEGAN!" |
| 18 | 25,5–27 s | "AMIGOS DE VOLTA!" |
| 19–20 | 27–30 s | logo, "5 FASES · 5 CHEFES · 3 MODOS", "JOGUE AGORA!" + link |

Trilha: compassos 1–3 final feliz, 4–14 tema da fase, 15–17 Hebizō, 18–20 final feliz.
Os tempos do `scripts/previa.sh` (prévia de 9 s a 15 s; capas em 29 s) seguem esse roteiro: se mudar, ajuste lá.

Código: `src/Propaganda.tsx` (roteiro e layouts), `src/Jogo.tsx` (janela do gameplay e efeitos),
`src/Letreiro.tsx` (texto animado), `src/Fundo.tsx` (pôr do sol com folhas e shurikens).
