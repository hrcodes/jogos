# Barquinho 3D

Jogo 3D de navegador: o pato capitão desvia do que aparece no mar até a chegada.
Jogar: https://hrcodes.github.io/jogos/barquinho-3d/

## Decisões (2026-12-02)
- 7 mares, cada um mais difícil, com coisas que se movem. Fácil, médio e impossível mudam a velocidade do barco;
  o impossível tem obstáculos difíceis desde a fase 1.
- Uma vida só: bateu, afundou. Há um save no meio da fase (some ao fechar a página).
- Superpoderes no caminho: escudo (cinturão de escudinhos, segura uma batida), invencível (estrelinhas em volta, 6 s) e ímã de moedas.
- O 7º mar termina numa luta contra o Kraken: desvie da tinta e das patadas e atire (botão ou Espaço) quando ele
  baixar a guarda; fechado, ele defende. Às vezes aparece um escudo. Afundar recomeça só a luta.
- Pontuação: moedas de cada fase e o total no final (da última vez que chegou em cada uma).

## Como é feito
- `src/logica.js`: regras, sem desenho. O mapa de cada fase e dificuldade é sempre o mesmo.
- `src/clima.js` (cores de cada fase), `src/modelos.js` (peças 3D por código), `src/mar.js` (céu e água),
  `src/kraken.js` (o chefão), `src/main.js` (jogo, telas, som).
- `lib/three-0.170.0.min.js`: Three.js, biblioteca gratuita de 3D (MIT), guardada aqui. Para refazer: `esbuild` 0.28, `--bundle --minify --format=iife --global-name=THREE`.
- A nitidez baixa sozinha em aparelho lento.
- Mudou um arquivo de `src/`? Aumente o `?v=` no `index.html`.
- Testes: `node --test barquinho-3d/tests/`. Um robô joga as 21 combinações e precisa vencer todas
  sem bater. Mudou a geração dos mapas? Rode `node barquinho-3d/scripts/sementes.js`.
