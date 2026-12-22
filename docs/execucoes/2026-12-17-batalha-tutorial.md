# Batalha das Torres: tutorial, ajudas por mundo e transição — 2026-12-17
**Objetivo:** fase 1 que ensina a jogar, ajudas que valem uma vez por mundo, grátis até a fase 11 no app com a entrada das Terras Geladas, mensagens no alto. Site e app iguais.  **Modo:** passo a passo  **Branch:** `app/batalha-das-torres-android`

## Feito
- **Tutorial na fase 1** (`batalha-das-torres/src/tutorial.js`, mapa em `src/logica.js` FASES[0]): tela escura com destaque, mão mostrando o gesto, cartão no alto. Lições: castelo e nível, ligar, conquistar, cortar, esperar o nível 10, duas estradas, nível 30 e MAX, torre, ajudas (+10 grátis) e a luta contra o vermelho. O inimigo fica parado até a luta (`J.calmo`, `L.luta`). Dá para pular.
- **Ajudas uma vez por mundo** (`J.ajudas`, `J.usadas`, `L.sobram`, `L.anotaGastas`; guardadas em `torrinhas.ajudas`). Botão gasto fica cinza com "Já usada neste mundo".
- **Transição de mundo** na primeira fase de cada mundo (`main.js` atravessa/animaVirada, `Biomas.abreMundo`, `Biomas.bemVindo`): a ilha anterior troca de cores, o clima novo começa a cair, "Bem-vindo às Terras Geladas", clarão e a fase nova.
- **Mensagens no alto**, logo abaixo da barra (`#dica`, `--hudBaixo`).
- **App:** grátis até a fase 11 (`apps/batalha-das-torres/loja.js` GRATIS = 11), texto da loja, voltar ignorado na transição, versão 1.1.0 (versionCode 3).
- Corrigido bug antigo do site: o rastro do corte dava erro a cada corte (three r170 não muda o tamanho da geometria).
- `?v=` dos scripts subiu no `index.html` (celular não usa o antigo do cache).

## Não feito / pendente
- Teste em celular de verdade (o Helder instala o APK 1.1.0).
- Site sem cobrança: no navegador tudo continua liberado (sem `window.Loja`) até haver pagamento no site.

## Decisões tomadas
- Fase 1 virou o tutorial (continuam 100 fases; a "Primeira Ponte" saiu).
- Ajuda só conta como gasta se a pessoa vencer a fase em que usou; perdeu ou recomeçou, volta. Bomba ainda no ar no fim da fase também volta.
- Sem limite de uma ajuda por fase: dá para usar as três na mesma fase, cada uma uma vez por mundo.
- A transição toca uma vez por sessão por mundo (recomeçar a fase não repete).

## Testes
- `node --test batalha-das-torres/tests/ tests/`: 113 passaram, 0 falharam.
- `npm test` em `apps/batalha-das-torres`: 6 passaram, 0 falharam.
- Jogado no Edge sem janela (celular 400x860): tutorial inteiro e transição para a fase 11, sem erro de JavaScript.

## Revisão e segurança
- `code-reviewer`: corrigidos o tutorial travando com gesto antes da hora, a bomba no ar contando como gasta, o texto das ajudas, dado estragado no armazenamento, menu no meio da transição, faixa sumindo cedo; testes novos para ajudas por mundo e transição.
- `security`: sem gatilho (sem login, dados de usuário nem entrada externa).

## Custo
- Nenhum.

## Para o Helder decidir
- Quando cobrar no site (ver a resposta sobre pagamento na conversa).
