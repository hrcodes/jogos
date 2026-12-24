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

## Vídeos de rede social

Seis vídeos em pé, de 12 a 15 s, para Instagram, TikTok e YouTube. `npm run redes` gera os MP4 e as capas em `saida/redes/`, fora do git.
Eles reaproveitam quatro cenas da propaganda, então rode `npm run capturar` antes, na primeira vez.

- Roteiro (falas, cenas, sons): `src/redes.json`. Câmeras das cenas novas: `scripts/redes-cenas.mjs`. Visual: `src/Redes.tsx`.
- O primeiro letreiro já aparece pronto no quadro 0: é o gancho e também a capa.
- Refazer só um: `sh scripts/redes.sh 04-oito-monstros-um-foguete`.
