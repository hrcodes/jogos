# Torre

Primeiro jogo da seção "100% grátis" (2026-12-24). Um andar vai e vem; um toque solta. O que sobra para fora cai e a torre afina.
Errou a torre toda, acabou. Os pontos são os andares.

- **Dificuldade:** a velocidade sobe com a altura (`velocidade` em `src/logica.js`) e o céu vai do fim de tarde ao espaço.
- **Perfeito:** quase certo não perde nada; do 5º seguido em diante, a torre recupera um pouco do tamanho.
- **Desafiar um amigo** (`src/desafio.js`): manda a imagem da torre feita, com os andares e a marca, mais o texto e o link `?d=<andares>`.
  O link abre o jogo na tela "Seu amigo fez N andares. Consegue passar?". Sem suporte a imagem, vai só o texto; sem o compartilhar do
  aparelho, abre o WhatsApp com o texto pronto. O número do link pode ser mudado à mão: é brincadeira entre amigos, não um ranking.
- **No fim:** convite para o Batalha das Torres e "Conheça mais jogos".
- Recorde e som ficam só no aparelho (`torre.recorde`, `torre.som`). Umami: `Torre: começou`, `fim`, `desafiou um amigo`, `chegou por um desafio`.
- O Three.js é o do `barquinho-3d/lib/`. Testes: `node --test torre/tests/`. Em `localhost`, `?demo` para o relógio e expõe `window.__torre`,
  usado para gravar a prévia (`video/saida/`) e a foto do cartão (`img/torre-ceu.jpg`).
