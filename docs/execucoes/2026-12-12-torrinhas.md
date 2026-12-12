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
