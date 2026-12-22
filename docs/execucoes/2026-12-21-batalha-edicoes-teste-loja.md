# Batalha das Torres: edição de teste (até a fase 90, atualização obrigatória) e versão 1.3 (R$ 4,90) — 2026-12-21
**Objetivo:** gerar um APK de teste que vai até a fase 90 e trava pedindo atualização quando houver versão maior na Play (inclusive sem internet), e a versão 1.3 com 11 fases grátis e cobrança única de R$ 4,90 bem explicada. Também fecha o polimento da abertura (estradas no chão, cena limpa, vento e espadas).  **Modo:** passo a passo.  **Branch/PR:** `app/batalha-das-torres-android` (sem push).

## Feito
- Duas edições do app, escolhidas no `scripts/monta-www.js` (`EDICAO=loja|teste`). O script grava `www/edicao.js` com a edição e a versão, e o `android/app/build.gradle` lê a versão desse arquivo. Os scripts são `npm run sync` (loja) e `npm run sync:teste` (teste).
  - **Loja:** versão 1.3.0, versionCode 6. As fases 1 a 11 são grátis e a fase 12 trava. O cartão diz "É uma cobrança só de R$ 4,90 para liberar o jogo todo, até a fase 100. Paga uma vez, sem anúncios." (`loja.js`, `Loja.cartao()`).
  - **Teste:** versão 1.2.0-teste, versionCode 5. Joga até a fase 90, sem compra e sem Play Billing. A fase 91 mostra "Fim do teste!".
- `apps/batalha-das-torres/atualiza.js` (novo, só na edição de teste) usa `@capawesome/capacitor-app-update` 8.1.1.
  - Se a Play tiver versão maior, o app guarda o número e trava com a tela "Tem versão nova!". O botão faz a atualização imediata ou abre a loja.
  - Sem internet, a trava continua pelo número salvo.
  - A trava sai quando o app é atualizado ou quando a Play responde que não há versão nova.
  - O app confere de novo sempre que volta para a tela.
- `batalha-das-torres/src/main.js`: o cartão da loja vem de `Loja.cartao()`. Na edição de teste ficam escondidos "Liberar tudo", "Já comprei" e o botão do menu.
- `nativo.js`: com a trava aberta, o botão voltar sai do app.
- Abertura: menos estradas, a rota aérea passa por cima dos prédios só fora da abertura, e há som de vento e de espadas (`src/abertura.js`, `src/main.js`, `tests/abertura.test.js`, `video/scripts/fumaca.mjs`).
- APKs de debug em `~/Downloads`: `batalha-das-torres-1.2.0-teste.apk` e `batalha-das-torres-1.3.0.apk`.

## Não feito / pendente
- `.aab` assinado para a Play: precisa da chave de upload do Helder (Android Studio, Generate Signed App Bundle).
- Só deu para provar a trava de atualização com uma Play de mentira (testes e navegador). De verdade, ela só funciona com o app instalado pela Play (teste interno ou fechado).

## Decisões tomadas
- A trava de atualização usa a API oficial da Play (In-App Updates), sem servidor próprio.
- A trava existe só depois que o app consultou a Play com a versão nova já no ar. Por isso, quem nunca abre o app com internet segue jogando até a fase 90.
- A Play dizendo "sem versão nova" solta a trava, para a criança nunca ficar presa (achado do `security`).
- Versões: teste 5 e loja 6, porque o 4 pode já ter sido usado na 1.2.0. O teste fica sempre abaixo da loja.

## Testes
- `cd apps/batalha-das-torres && npm test`: 20 de 20 passaram.
- `node --test batalha-das-torres/tests/*.test.js`: 101 de 101 passaram.
- `node batalha-das-torres/video/scripts/fumaca.mjs`: 4 de 4 casos passaram.
- Navegador sem janela, com Capacitor de mentira:
  - cartão da loja (R$ 4,90);
  - fase 90 jogável e fase 91 com "Fim do teste!";
  - tela "Tem versão nova!";
  - sem erros de JavaScript.
- Os APKs foram conferidos por dentro: versionCode, versionName e `edicao.js` batem com a edição.

## Revisão e segurança
- **code-reviewer:** todos os achados foram corrigidos.
  - versionCode possivelmente repetido;
  - trava sem saber a versão instalada;
  - consultas simultâneas;
  - jogo seguia por baixo da trava;
  - texto antigo do cartão;
  - "Toque para ouvir" que não voltava;
  - testes que faltavam.
- **security:** sem achado crítico nem alto.
  - Médio, corrigido: a trava podia prender a criança se a versão nova sumisse da Play.
  - Baixo, corrigido: a edição e o versionCode estavam separados e agora vêm do mesmo lugar.
  - O plugin não adiciona permissão nova.
  - `npm audit --omit=dev` dá 0 vulnerabilidades. Os 5 alertas altos são só da ferramenta de dev, vindos do `@capacitor/cli`.

## Custo
- Nenhum.

## Para o Helder decidir
- Definir o preço de `jogo_completo` em R$ 4,90 no Play Console.
- Confirmar o último versionCode enviado à Play. Se já passou de 4, aumentar `versaoCodigo` em `EDICOES` (`scripts/monta-www.js`).
- Push, PR e publicação na Play só quando você pedir.
