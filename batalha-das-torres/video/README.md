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

## Ícone do app

`npm run icone` (ou `node scripts/icone.mjs`) desenha o castelo azul e a torre do jogo (os mesmos modelos 3D) numa ilhota sobre o mar e grava
`saida/icone/frente.png`, `fundo.png` e `icone.png` (1024x1024). Sem texto no ícone: fica ilegível no tamanho da tela do celular.
Depois, em `apps/batalha-das-torres`, `bash scripts/icone-android.sh` espalha os tamanhos no projeto Android e faz o `loja/icone-512.png` da Play Store.

## Teste de fumaça

`npm run fumaca` abre o jogo de verdade no Chrome sem janela (relógio na mão) e confere que a abertura termina no menu,
que o toque pula, que "Jogar" começa a fase e o jogo segue sem erro de JavaScript, e o mesmo com "reduzir movimento".
Pega o que os testes em Node não alcançam (o `main.js` só roda no navegador). Rodar antes de gerar APK.
