# Vídeo de propaganda: Ataque dos Monstros

30 s, com letreiros e trilha original, sem locução. Prontos em `saida/`: `propaganda.mp4` (em pé), `propaganda-16x9.mp4` (deitado),
as capas e a `previa.mp4` do card da página inicial.

```
npm install                   # precisa também do ffmpeg
npx remotion browser ensure   # Chrome sem janela (só na primeira vez)
npm run tudo                  # trilha → captura → os dois renders → prévia e capas
npm run studio                # editar vendo o vídeo
```

- Roteiro: `src/cenas.json` (ordem e duração) e os letreiros em `src/Propaganda.tsx`.
- A captura grava o jogo de verdade com relógio na mão e usa a placa de vídeo. Ela mostra fases pagas, então precisa do
  `pago.json` do repositório privado (ou do caminho em `MONSTROS_PAGO`).
