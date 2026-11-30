# Vídeo de propaganda da Julia-Naruta — 2026-11-30
**Objetivo:** vídeo em pé e deitado para divulgar o jogo (WhatsApp, redes, página /jogos e READMEs do GitHub),
no estilo do vídeo da Piscina do Douglinhas.  **Modo:** passo a passo (pedido direto).  **Branch/PR:** `feat/video-julia-naruta`

## Feito
- `julia-naruta/video/` (Remotion, mesma base da Piscina): 30 s, 20 compassos de 1,5 s.
  Roteiro: piquenique → Hebizō transforma os amigos → transformação → logo → montagem das 5 fases e chefes →
  Hebizō (Rabluegan) → "AMIGOS DE VOLTA!" → "JOGUE AGORA!" + hrcodes.github.io/jogos.
- Gameplay real: `scripts/capturar.mjs` abre o jogo no Chrome sem janela com o relógio parado e o robô dos
  testes joga (fase 4: "jogador" que aperta a sequência). Semente fixa. Modos `mapa` e `folha` para escolher trechos.
- Trilha: `scripts/musica-wav.mjs` lê as melodias do `src/main.js` e sintetiza (final feliz → tema → Hebizō → final).
- Saídas em `video/saida/`: `propaganda.mp4` (1080×1920, 14 MB), `propaganda-16x9.mp4` (1920×1080, 14 MB),
  `previa.mp4` (6 s, 360 KB), `previa.gif` (480×270, 2,4 MB), capas.
- `index.html` (página /jogos): card da Julia com prévia em loop e "▶ Ver vídeo"; o JS virou genérico (um player para
  todos os cards, pasta em `data-video`). README do repo mostra o GIF.
- O jogo não mudou.

## Não feito / pendente
- READMEs de perfil do GitHub (Helder e HR Codes) ficam fora deste repo: não mexi. Depois do merge, o GIF fica em
  `https://hrcodes.github.io/jogos/julia-naruta/video/saida/previa.gif`.

## Decisões tomadas
- Letreiros sem acento: a fonte pixel desenha Ç/Ã/Ó maiúsculos como minúsculos.
- Prévia do card continua em mp4 (regra da página); o GIF é só para README.
- Deitado: janela do jogo à esquerda, personagem do corte (Julia ou o chefe) ao lado, letreiros à direita.

## Testes
- `node --test tests/` (julia-naruta): 218 passaram, 0 falharam.
- `npx tsc -p .` (video): sem erro.
- Página /jogos no Chrome sem janela (1280 px e 390 px): as duas prévias tocam, "Ver vídeo" abre o vídeo certo de
  cada jogo (deitado no PC, em pé no celular), sem erro de console nem 404.

## Revisão e segurança
- code-reviewer: nada bloqueante; 7 achados baixos/médios, todos corrigidos: README prometia refazer um trecho
  e refazia todos (agora `capturar.mjs <id...>`, com erro para id desconhecido); observer do card pega o entry mais
  recente e não toca prévia com o vídeo aberto; `startsWith(VIDEO + sep)`; `gameplay.json` recomeça do zero ao refazer
  tudo; música valida formato dos arrays do `main.js`; GIF do README com legenda e links.
- security: sem gatilho (sem auth, dado de tenant, endpoint ou dependência nova no site; as dependências do vídeo são
  as mesmas da Piscina e não vão para o site).

## Custo
- Nenhum. Repo cresce ~31 MB (os vídeos), como no da Piscina.

## Para o Helder decidir
- Colar o GIF nos READMEs de perfil (Helder e HR Codes).
