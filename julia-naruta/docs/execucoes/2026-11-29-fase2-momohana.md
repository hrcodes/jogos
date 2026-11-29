# Fase 2 completa + chefona Momohana — 2026-11-29
**Objetivo:** terminar a fase 2 (segunda metade do mar) e a luta com a Momohana.
**Modo:** passo a passo ("continue a fase 2 até o final").  **Branch/PR:** main do hrcodes/jogos.

## Feito
- `src/levels.js`: segunda metade (6750 → 12000), 2º pergaminho em 11750, arena em 12000, +8 extras do Impossível.
- `src/logic.js`: `stepMomo` (idle → aim com alvo seguindo a Julia → lock → soco → back), pedras
  (`rockSpot`, `rockBlock`), ondas do soco na água (param em pedras; pular passa), pulo liberado
  só nessa arena, soco duplo no Impossível (só depois de errar na água), parâmetros por modo.
- `src/main.js`: desenho da luta (alvo rosa/vermelho, salto em arco, poses parada/soco/machucada,
  pedra quebrando e voltando, ondas), dicas "FIQUE PERTO DA PEDRA!" / "SAIA!", barra com flores,
  vitória por fase (medalha por fase), botões de toque certos em cada arena.
- `tests/robot.js`: o robô luta com a Momohana (fica colado na pedra, sai na hora, pula ondas).

## Não feito / pendente
- Fase 3 (aparece "FASE 3 EM BREVE").

## Decisões tomadas
- Pedras na linha da Julia (luta em 1 dimensão, como a da Yorukage); jogar 2D ficaria para depois se o Helder quiser.
- Soco na água vira onda para não dar para só fugir; atrás da pedra fica protegida.

## Testes
- `node --test tests/` → 92 passaram, 0 falharam. Robô vence a Momohana sem dano nos 3 modos com
  4 sementes; zera a fase 2 a partir do pergaminho do meio; quem fica parada perde.
- Prints no navegador (headless) sem erro no console.

## Revisão e segurança
- code-reviewer: corrigidos — soco duplo logo depois de se machucar (Impossível); pedra empurrava
  a Julia para fora da água; pedra podia ressurgir em cima da Julia/colada em outra; lado errado
  ao pousar em cima da pedra; botão ABAIXA morto na luta. Todos com teste.
- security: sem gatilho.

## Custo
- Nenhum.

## Para o Helder decidir
- Testar no celular e ajustar dificuldade da luta (tempos na tabela do README).
- Ideia da fase 3.

## Ajustes depois do teste do Helder no celular (mesmo dia)
- Cache: `?v=` nos scripts do `index.html` (imagens herdam) — o celular mostrava a versão velha.
- Tubarões: dois logo no começo; aparecem ao entrar na tela; vindo acelerando, o aviso vermelho
  começa antes (duração inteira) e o salto fica para quando ela chega.
- Luta da Momohana virou **arena livre** ("tipo Zelda"): anda para qualquer lado, ela no meio
  (sólida, sem dano), pedras espalhadas, onda em anel. Robô vence sem dano nos 3 modos.
- Revisão da arena: corrigidos aviso do tubarão acelerando, onda atravessando em quadro lento,
  empurrão de 30 px ao ela voltar para o meio. Suíte: 97 passaram, 0 falharam.
