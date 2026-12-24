# Torre

Primeiro jogo da seção "100% grátis" (2026-12-24). Um andar vai e vem; um toque solta. O que sobra para fora cai e a torre afina.
Errou a torre toda, acabou. Os pontos são os andares.

- **Dificuldade:** a velocidade sobe com a altura (`velocidade` em `src/logica.js`), sem teto: a tela é cruzada em 1,2 s no andar 100, 0,6 s no 300 e 0,2 s no 1000 (pedido do Helder); e o céu vai do fim de tarde ao espaço.
- **Perfeito:** quase certo não perde nada; do 5º seguido em diante, a torre recupera um pouco do tamanho.
- **Desafiar um amigo** (`src/desafio.js`): manda a imagem (torre à esquerda, número grande à direita), o texto e o link `?d=<código>`, que abre
  o jogo na tela "Seu amigo fez N andares. Consegue passar?". O código esconde o número e, se mexido, não abre desafio; não é segredo de verdade,
  porque o arquivo é público. O texto só diz "recorde" quando é. Sem suporte a imagem, vai só o texto; sem o compartilhar do aparelho, abre o WhatsApp.
- **No fim** (decisão do Helder, 2026-12-24): o principal é levar ao site. O quadro "Conheça nossos outros jogos", com as fotos, é o destaque;
  "Jogue Batalha das Torres" fica em segundo plano.
- Recorde e som ficam só no aparelho (`torre.recorde`, `torre.som`). Umami: `Torre: começou`, `fim`, `desafiou um amigo`, `chegou por um desafio`.
- O Three.js é o do `barquinho-3d/lib/`. Testes: `node --test torre/tests/`. Em `localhost`, `?demo` para o relógio e expõe `window.__torre`,
  usado para gravar a prévia (`video/saida/`) e a foto do cartão (`img/torre-ceu.jpg`).
