# Vídeo de propaganda: Barquinho 3D

30 s, com letreiros e trilha original (cantiga de marujo), sem locução. Prontos em `saida/`: `propaganda.mp4` (em pé),
`propaganda-16x9.mp4` (deitado), as capas e a `previa.mp4` do card da página inicial.

```
npm install                   # precisa também do ffmpeg
npx remotion browser ensure   # Chrome sem janela (só na primeira vez)
npm run tudo                  # trilha → captura → os dois renders → prévia e capas
npm run studio                # editar vendo o vídeo
```

- Roteiro: `src/cenas.json` (ordem e duração) e `FALAS` em `src/Propaganda.tsx`. Cada cena tem 3 s, 2 compassos da trilha.
- A captura grava o jogo de verdade, pilotado pelo robô dos testes, e usa a placa de vídeo. Uma cena só: `node scripts/capturar.mjs kraken`.
