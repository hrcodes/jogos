# Torrinhas: publicação no site — 2026-12-12
**Objetivo:** colocar o Torrinhas na vitrine, com cartão do link e vídeos como os outros jogos.  **Modo:** ponta a ponta  **Branch:** `feat/torrinhas`

## Feito
- Jogo em `torrinhas/` (Three.js, 100 fases em 10 mundos, ajudas de bombardeio, +10 e congelar).
- Cartão do link: título, descrição com o autor e `img/compartilhar-torrinhas.jpg` (1200x630, gerada de `img/compartilhar-jogo.html#torrinhas`).
- Umami: `Torrinhas F<n>: começou / venceu / perdeu`. Convite do site ao vencer a última fase.
- Vídeos em `torrinhas/video/` (Remotion): em pé, deitado, prévia e capas, com trilha própria e cenas de 8 mundos.
- Card novo em primeiro, com NEW. README da raiz atualizado.

## Não feito / pendente
- Teste em celular de verdade.

## Decisões tomadas
- Umami conta "começou" a cada tentativa, como no Barquinho, para a taxa de vitória por fase sair certa.

## Testes
- `node --test tests/`: 27 passaram, 0 falharam.
- `node --test torrinhas/tests/`: 71 passaram, 0 falharam.

## Revisão e segurança
- `code-reviewer`: nada grave. Corrigido: "começou" contava só uma vez por fase. Anotado: a captura do vídeo roda só no Linux.
- `security`: sem gatilho.

## Custo
- Nenhum.

## Para o Helder decidir
- Nada.

## Novo nome — 2026-12-12
- O jogo passou a se chamar **Batalha das Torres**, com endereço `batalha-das-torres/`. `torrinhas/` ficou só como redirecionamento para o link novo.
- Atualizados: título, cartão do link, letreiro da imagem de compartilhamento, vídeos, card da vitrine, eventos do Umami e READMEs.
- As chaves de save no navegador continuam `torrinhas.*`, para ninguém perder o progresso.

## Site com duas vitrines e vídeo novo — 2026-12-12
- Site: "Jogos personalizados" (em destaque dourado, primeiro) e "Para jogar à vontade", lado a lado no computador e empilhados no celular, todos os cards do mesmo tamanho. Aviso "NOVO" no topo leva ao jogo mais novo; NEW fica só no card dele.
- Vídeo do Batalha das Torres: as falas agora são sobre o que se faz no jogo (ligar torres, conquistar bases, vencer as outras cores, estratégia, avião, congelar, reforço). Cenas novas de congelar e reforço.
- Testes: `node --test tests/ batalha-das-torres/tests/`: 100 passaram, 0 falharam.

## Tela mais aproveitada — 2026-12-12
- A câmera agora calcula o enquadramento: a área dos prédios encosta nas laterais e, com a tela em pé, a câmera fica mais de cima (até 76°) para a ilha encher a altura. Prédios 12% maiores.
- Testes: 100 passaram, 0 falharam.
