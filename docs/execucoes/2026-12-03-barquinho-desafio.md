# Barquinho 3D: mais difícil, com o Kraken — 2026-12-03
**Objetivo:** deixar o jogo desafiador e terminar com um chefão.  **Modo:** ponta a ponta  **Branch:** `feat/barquinho-desafio`

## Feito
- Dificuldades: o médio antigo virou fácil, o impossível antigo virou médio e o impossível novo é bem mais duro desde a fase 1.
- Uma vida só. Escudo virou um cinturão de escudinhos; a estrela ganhou estrelinhas em volta do barco.
- 7 mares, cerca de 15% mais longos, com gêiseres de fogo no último.
- Chefão no fim do 7º mar (`src/kraken.js`): tinta, patadas, canhão do barco e escudos de ajuda. Afundar recomeça só a luta.
- Vídeos (em pé, deitado e prévia), card do site e READMEs atualizados.

## Não feito / pendente
- Teste em celular de verdade: só foi testado em celular simulado, com dois dedos.

## Decisões tomadas
- O jogo abre no fácil. Recordes antigos foram zerados, porque os mapas mudaram.

## Testes
- Suíte do repositório: 386 passaram, 0 falharam. Um robô vence as 21 combinações de fase e dificuldade.
- 60 fps em 1920x1080 no PC (placa Intel), inclusive na luta.

## Revisão e segurança
- `code-reviewer`: nada grave. Corrigidos: canhão sobrando no menu, texto do card e nome de variável repetido.
- Sem corrigir: dois dedos no botão de fogo ao mesmo tempo (soltar um para de atirar); faltam testes de gêiser e de tela.
- `security`: sem gatilho.

## Custo
- Nenhum.

## Para o Helder decidir
- Se a luta contra o Kraken está no ponto. Vida e ritmo ficam em `KRAKEN`, no `src/logica.js`.
