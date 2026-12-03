# Barquinho 3D

Jogo 3D de navegador: o pato capitão desvia do que aparece no mar até a chegada.
Jogar: https://hrcodes.github.io/jogos/barquinho-3d/

## Decisões (2026-12-02)
- 6 fases, cada uma mais difícil, com coisas que se movem. Dificuldade fácil, médio e impossível muda a
  velocidade do barco.
- Save no meio da fase (some ao fechar a página). Aguenta 2 batidas; a terceira afunda e volta ao save.
- Superpoderes no caminho: escudo (segura uma batida), invencível (6 s) e ímã de moedas.
- Pontuação: moedas de cada fase e o total no final (da última vez que chegou em cada uma).

## Como é feito
- `src/logica.js`: regras, sem desenho. O mapa de cada fase e dificuldade é sempre o mesmo.
- `src/clima.js` (cores de cada fase), `src/modelos.js` (peças 3D por código), `src/mar.js` (céu e água),
  `src/main.js` (jogo, telas, som).
- `lib/three-0.170.0.min.js`: Three.js, biblioteca gratuita de 3D (MIT), guardada aqui. Para refazer: `esbuild` 0.28, `--bundle --minify --format=iife --global-name=THREE`.
- A nitidez baixa sozinha em aparelho lento.
- Mudou um arquivo de `src/`? Aumente o `?v=` no `index.html`.
- Testes: `node --test barquinho-3d/tests/`. Um robô joga as 18 combinações e precisa vencer todas.
