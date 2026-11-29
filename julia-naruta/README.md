# Julia-Naruta

Status: avatar aprovado; definindo entrada, contexto e fases.

Jogar: https://hrcodes.github.io/jogos/julia-naruta/

## Decisões (2026-11-29)
- Personagem em pixel art feito a partir de foto, no mesmo processo da Piscina do Douglinhas.
- Avatar aprovado: cabelo liso em cima e ondulado (sem cacho, sem volume), sorriso médio
  com boca em vermelho suave.
- Jogo de ambiente, não só de rolagem lateral: cada fase tem um estilo diferente.
  Fase 1 é vertical: o cenário vem de cima e a Julia corre para cima desviando,
  pulando, abaixando, acelerando ou freando até o fim.
- Cores do jogo: amarelo e laranja (as favoritas da Julia).
- Tocar na Julia na tela inicial abre o easter egg com a foto dela.
- Tela inicial só com o título e o avatar dela.
- O easter egg mostra a foto real (`arte/julia-foto.jpg`, gravada sem metadados). Decisão do
  Helder, sabendo que o repo é público (2026-11-29).

## Arte
- `arte/sprite_julia.py` gera `arte/julia-frente.png` e `arte/previa-julia.png`
  (`uv run --with pillow python arte/sprite_julia.py`).

## Rodar local
`python3 -m http.server` na pasta `Jogos/` e abrir `/julia-naruta/`.
