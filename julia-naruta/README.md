# Julia-Naruta

Status: entrega 1 — transformação e fase 1 até o pergaminho (falta a Yorukage).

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
- Fase 1 corrigida (2026-11-29): é nos galhos das árvores, pulando os vãos (não no chão).
  Música do Naruto não pode (direito autoral): trilha 8-bit original com clima ninja.
  Impossível tem que ser bem difícil.
- Plano da fase 1 aprovado: lamen dá +1 vida até 5; ponte que desaba (acelerar) e
  chuva de kunais em ritmo (frear); modos Fácil, Normal e Impossível desde já.
- Tocar na Julia na tela inicial abre o easter egg com a foto dela.
- O easter egg mostra a foto real (`arte/julia-foto.jpg`, gravada sem metadados). Decisão do
  Helder, sabendo que o repo é público (2026-11-29).

## Como joga (fase 1)
- No alto das árvores de outono: a Julia corre em cima dos galhos e pula os vãos entre
  eles (alguns galhos ficam mais à esquerda ou à direita: ajeite-se no ar). Lá embaixo,
  o chão da floresta na névoa. Cair no vão (ou da ponte) tira 1 vida e volta para o
  pergaminho, ou para o início se ainda não pegou o pergaminho (decisão do Helder).
- Controles: setas/WASD (◀ ▶ lados, ▲ acelera, ▼ freia), espaço pula, Shift ou C abaixa,
  P pausa, M som. No celular: cruz de setas à esquerda, PULA e ABAIXA à direita.
- Obstáculos:
  - **Tronco:** caído no caminho; pule (ou passe pelo vão).
  - **Kunai:** cai de cima em linha reta (um "!" vermelho avisa); desvie para o lado.
  - **Shuriken:** atravessa a tela girando; baixa = pule, alta = abaixe.
  - **Pássaros:** bando em voo rasante; abaixe ou desvie.
  - **Ponte de cordas:** desaba atrás dela, mais rápido que o passo normal; acelere.
    Se cair, perde vida e volta para o início (o pergaminho fica depois da ponte).
  - **Chuva de kunais:** fileiras que batem no chão em ritmo; a sombra vermelha avisa.
    Freie e passe na hora certa.
- Lamen: +1 vida (máx. 5). Pergaminho: save ("Progresso selado!").
- Trilha 8-bit original (escala japonesa de 5 notas), gerada no código; acelera na ponte.
  🔊 ou M liga/desliga o som.
- 3 vidas. Golpe: ela cai no chão por 0,8 s e fica piscando. Sem vidas: "A Julia caiu!"
  com TENTAR DE NOVO (do pergaminho ou da largada) ou MENU. A pausa também tem MENU.
- Transformação (~7 s, um toque pula): chega, "!", carga com aura, raios e folhas em
  espiral, sobe num feixe de luz, POF! com fumaça, a ninja aparece em silhueta branca que
  ganha cor, brilhos, e o título bate na tela.

Modos (`Logic.MODES`), escolhidos na tela inicial e salvos no navegador:

| Modo | Velocidade | Inimigos | Pisca após golpe | Lamen | Extra |
|---|---|---|---|---|---|
| Fácil | 1,00× | 1,00× | 1,1 s | sim | — |
| Normal | 1,12× | 1,18× | 0,9 s | sim | — |
| Impossível | 1,40× | 1,65× | 0,5 s | não | +23 obstáculos, galhos 44 px mais estreitos, chuva de kunais mais apertada |

O Impossível é "bem difícil, mas não impossível": o robô dos testes zera sem dano.

## Como funciona
- `index.html` + `src/logic.js` (regras, sem DOM, testado), `src/levels.js` (dados da
  fase), `src/main.js` (desenho, controles, sons, telas). Sem build e sem biblioteca.
- Tela lógica 360×640 (em pé) que escala para a tela.

## Arte
- `arte/sprite_julia.py` → `arte/julia-frente.png` (avatar).
- `arte/sprite_ninjas.py` → `arte/julia-ninja.png`, `arte/yorukage.png`.
- `arte/sprite_costas.py` → `arte/julia-costas.png` (correndo de costas: 4 quadros + abaixar).
- Rodar com `uv run --with pillow python arte/<arquivo>.py`.

## Testes
`node --test tests/` — lógica pura. `tests/robot.js` é um robô que decide os comandos
simulando ~1 s à frente; o teste exige que ele zere a fase **sem levar dano** em cada modo
(prova que é justa) e que quem não faz nada ou só pula perca (prova que não é passeio).
`node tests/robot.js` mostra o resultado por modo.

## Rodar local
`python3 -m http.server` na pasta `Jogos/` e abrir `/julia-naruta/` (`?debug` expõe
`window.__jn`).
