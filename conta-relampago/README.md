# Conta Relâmpago

Joguinho 100% grátis (2026-12-29). Aparece uma conta pronta e a pessoa diz se está certa ou errada antes de o tempo acabar.

- **Fases** (`FASES` em `src/logica.js`): 10 fases de 10 contas é o padrão. A tabuada do 1 fica na fase 3 e a do zero na 4, de pegadinha: 7 × 0 = 7 engana.
  O tempo diminui dentro da fase. A pessoa também escolhe quais fases e quantas contas (10, 20, 50 ou 100), divididas por igual.
- **Sorteio:** tudo sai de uma semente, inclusive se o resultado mostrado é o certo. Não repete conta na partida enquanto houver nova.
- **Errar não acaba o jogo.** No fim: % com a quantidade ao lado (sem estrelas), por fase, e cada conta de forma direta: a conta que apareceu,
  "Você disse: ERRADA" (verde se acertou, vermelho se não) e, só em caso de erro, "Estava CERTA" ou "O certo é 90"; sem tempo, "Tempo esgotado". "Treinar as que errei" repete só essas contas.
- **2 no mesmo celular:** começa com "Você é o AZUL" ou "Você é o VERMELHO" e 3, 2, 1 (pedido do Helder, para lembrar quem é quem no fim). No fim, um celularzinho mostra a metade em que cada um jogou.
  Depois da contagem, mesma operação e mesmo tempo, com contas diferentes, para um não colar do outro. Ganha quem acerta mais; no empate, o mais rápido.
- **Desafiar um amigo** (`src/desafio.js`): o link `?d=` leva a semente, e o amigo recebe as mesmas contas. **Mudou o sorteio? Aumente `VERSAO`** em `logica.js` e
  `desafio.js`, senão os links já enviados comparam contas diferentes (um teste avisa).
- **Pausa:** quem volta recebe outra conta da mesma fase, e o tempo já gasto continua valendo; senão, dava para pausar e calcular com calma.
- **Som** (`src/som.js`): tic-tac de marimba que acelera e fica mais agudo perto do fim; cada acerto seguido toca uma nota mais alta. Desliga na pausa.
- **Tela inteira e instalar:** o ícone do canto (`comum/tela-cheia.js`) liga a tela inteira; o iPhone não deixa, então lá o caminho é instalar.
  "Instalar no celular", no início (`comum/instalar.js`), abre o pedido do Android ou mostra os passos do iPhone; aberto pelo ícone, o jogo ocupa a tela toda.
  A arte do ícone é `icone.svg`.
- **No fim** (decisão do Helder): nada pago nem anúncio dentro do jogo; leva aos outros jogos e à versão personalizada (`../#encomenda`).
- Só ficam no aparelho `conta.recorde`, `conta.escolha` e `conta.som`. Umami: `Conta: começou`, `terminou`, `parou no meio`, `desafiou um amigo`, `mandou TE VENCI`, `chegou por um desafio`.
- Teclado: ← errada, → certa; em dupla, A e D para o azul e as setas para o vermelho. Testes: `node --test conta-relampago/tests/`. Em `localhost`, `?demo` expõe `window.__conta`.
