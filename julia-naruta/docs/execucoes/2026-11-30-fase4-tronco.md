# Fase 4 "Amarrada no tronco" (chefona Ginkaze) — 2026-11-30
**Objetivo:** implementar a fase 4 inteira a partir de `docs/plano-fase4.md` e da arte aprovada, e publicar para o Helder validar.
**Modo:** ponta a ponta. **Branch:** `feat/fase4` (worktree separada, porque outras 2 sessões mexiam no repo), publicada no `main` (GitHub Pages), como as outras fases.

## Feito
- Lógica pura em `src/tronco.js`: sequência de teclas (◀ ▶ ▲ ▼ AÇÃO), barra de tempo, rodadas mais longas e
  rápidas, 3º erro perde, 4 voltas de corda (uma arrebenta a cada quarto das rodadas), números do plano por modo.
- `src/main.js`: captura animada (~6 s, toque pula), cena da clareira, HUD da sequência, Ginkaze reagindo
  (braços cruzados, torcendo, rindo no erro, nervosa no fim), final (NAO! → triste → entrega o lamen → caída →
  VITÓRIA com medalha), derrota "NAO CONSEGUIU SE SOLTAR A TEMPO!", COMO JOGAR da fase, botão ACAO no celular
  (PULA some), trilha própria que acelera com as rodadas, sons de acerto (nota subindo), erro, risada e corda.
- `src/levels.js`: fase 4 na lista (`tronco: true`); `index.html`: botão FASE 4, script novo, `?v=` novo, botões de
  fase quebram linha no celular.
- Arte: `arte/sprite_fase4.py` → `ginkaze.png`, `julia-amarrada.png`, `fase4-objetos.png`, `previa-fase4.png`.
- README (decisão, "Como joga (fase 4)", tabela de modos, arte, testes) e status do plano.

## Não feito / pendente
- Teste no celular de verdade (é o que o Helder vai fazer). Testei num Chromium sem tela, por teclado e por toque.

## Decisões tomadas
- Lógica num arquivo próprio (`src/tronco.js`), não no `logic.js`: é outro tipo de fase e não conflita com a fase 5.
- Tempo da rodada = teclas × tempo por tecla + **0,4 s para ler** a sequência (folga para o celular).
- A rodada é medida pela barra inteira, não tecla a tecla (dá para ir rápido no começo e devagar no fim).
- Pausa curta entre sequências (0,6 s após "BOA!", 1 s após erro) em que as teclas não contam.
- Corda arrebenta de baixo para cima. O lamen da Ginkaze não dá vida (é o fim da fase).

## Testes
- `node --test tests/` → **161 testes, 161 passaram, 0 falharam** (16 novos em `tests/fase4.test.js`).
- Robô "pessoa" com reação de 0,3 s por tecla se solta em Fácil, Normal e Impossível sem erro; com 0,45 s perde
  no Impossível e passa no Fácil; parada ou apertando aleatório perde.
- Ponta a ponta no navegador (Playwright + Chromium sem tela, teclado e toque): captura, 2 rodadas, 1 erro,
  vitória, medalha gravada, fase 5 "em breve", derrota por tempo, pausa — sem erro de JavaScript.
  Achei e corrigi assim: as cordas não apareciam (folha de objetos montada errada) e o contador de rodada ficava
  embaixo dos botões de som/pausa.

## Revisão e segurança
- `code-reviewer`: 1 importante + 6 menores, todos corrigidos:
  - teclas apertadas na pausa/derrota entravam na fila e viravam erro ao continuar → só aceita tecla durante a
    sequência (`Tronco.acceptsInput`, com teste de regressão) e a pausa limpa a fila;
  - risada com `setTimeout` podia tocar na derrota/menu → agora pelo relógio do jogo;
  - "HA HA!"/"TEC!" congelados atrás da derrota; espaço deixava "tentar de novo" pendurado; espaço na pausa
    pulava a captura → corrigidos;
  - teclas na pausa curta entre sequências não contam → documentado no README;
  - testes que faltavam (tecla inválida, modo desconhecido, semente, última corda junto com o "se soltou").
  - Troca de música (chefe na captura → trilha do tronco) é intencional.
- `security`: sem gatilho (sem login, dado, segredo, entrada externa ou dependência nova).

## Custo
- Nenhum (GitHub Pages, sem serviço novo).

## Para o Helder decidir
- Se os tempos estão bons no celular (Fácil 1,2 → 0,9 s por tecla; Impossível 0,6 → 0,38 s).
- Se o lamen deve aparecer na mão da Julia no fim (hoje fica flutuando na frente dela) e se a Ginkaze deve dizer
  alguma frase ao entregar.
