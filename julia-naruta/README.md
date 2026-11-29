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
- Contexto ninja (2026-11-29). Entrada: a Julia vai para o centro da tela, pisca e se
  transforma em ninja: cabelo amarelo, pontudo e comprido como o dela, bandana e roupa
  laranja com preto. Logo depois começa a fase 1.
- Fase 1 (vertical, entre árvores): desviar de kunais, shurikens, troncos e pássaros;
  lamens pelo caminho dão vida. 3 vidas; ao perder ela cai no chão e o jogo volta.
  Save no meio do caminho: um pergaminho. Chefão: a Yorukage, que desvia, defende e
  atira de volta; vence com 6 acertos de shuriken.
- Arte ninja aprovada (2026-11-29): `arte/sprite_ninjas.py` gera `arte/julia-ninja.png`
  (4 espetos em cima, 3 de cada lado, sol azul na bandana) e `arte/yorukage.png`
  (expressão malvada, lua crescente).
- Sem personagem do Naruto (direito autoral): visual ninja próprio. Julia é o sol
  (laranja e preto, sol na bandana); a rival Yorukage é a lua (azul-noite e roxo,
  cabelo escuro liso, cachecol, lua na bandana), sem traços do Sasuke.
- Tocar na Julia na tela inicial abre o easter egg com a foto dela.
- Tela inicial só com o título e o avatar dela.
- O easter egg mostra a foto real (`arte/julia-foto.jpg`, gravada sem metadados). Decisão do
  Helder, sabendo que o repo é público (2026-11-29).

## Arte
- `arte/sprite_julia.py` gera `arte/julia-frente.png` e `arte/previa-julia.png`
  (`uv run --with pillow python arte/sprite_julia.py`).

## Rodar local
`python3 -m http.server` na pasta `Jogos/` e abrir `/julia-naruta/`.
