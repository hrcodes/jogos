# Vídeo de propaganda: Batalha das Torres

30 s, com letreiros e trilha original (sinos e marimba, no clima calmo do jogo), sem locução. Prontos em `saida/`: `propaganda.mp4` (em pé),
`propaganda-16x9.mp4` (deitado), as capas e a `previa.mp4` do card da página inicial.

```
npm install                   # precisa também do ffmpeg
npx remotion browser ensure   # Chrome sem janela (só na primeira vez)
# a captura (scripts/capturar.mjs) procura esse Chrome no caminho do Linux; em Mac/Windows ajuste o caminho lá
npm run tudo                  # trilha → captura → os dois renders → prévia e capas
npm run studio                # editar vendo o vídeo
```

- Roteiro: `src/cenas.json` (fase, ordem e duração) e `FALAS` em `src/Propaganda.tsx`. Cada cena tem 3 s, 2 compassos da trilha; passa por 7 dos 10 mundos e mostra a ajuda de bombardeio.
- A captura grava o jogo de verdade com relógio na mão (troca `requestAnimationFrame` e `performance.now`) e usa a placa de vídeo. Uma cena só: `node scripts/capturar.mjs fogo`. Sem placa: `GL=swiftshader`.
