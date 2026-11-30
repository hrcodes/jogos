# Fase 5 "Ruínas da Cobra" (chefe Hebizō + final do jogo) — 2026-11-30
**Objetivo:** fazer a fase 5 inteira, do plano (`docs/plano-fase5.md`) e da arte aprovada até o fim, sem parar.
**Modo:** ponta a ponta. **Branch/PR:** `feat/fase5` → PR para o `main` (o merge é do Helder; o GitHub Pages
só mostra a fase nova depois do merge).

## Feito
- **Corrida de perseguição** (`src/logic.js`, `src/levels.js`): a Julia corre sem parar, cada vez mais rápido, com a
  cabeça da cobra gigante atrás. Tropeçar não tira vida: a cobra chega mais perto, e no 3º tropeço ela pega. Só o
  lamen faz a cobra recuar (4 no Fácil, 2 no Normal, nenhum no Impossível). Obstáculos novos: raiz, coluna caída e
  buraco (pular), arco baixo (abaixar), estátua de cobra com a língua baixa ou alta, língua da cobra gigante que mira
  a faixa da Julia, curva (virar na hora, com a câmera girando 90°) e pedra do teto. Dois pergaminhos e 10 obstáculos
  a mais no Impossível. ▲ pula e ▼ abaixa (não tem acelerar nem frear).
- **Chefe Hebizō** (`stepHebi`): o Rabluegan carrega sozinho; cheio, encostar nele tira 1 vida. Ataques com aviso
  (ele para com a mão roxa: é a brecha para chegar perto): cobrinha mirada, leque (3, ou 5 no Impossível), anel de
  cobras com brecha e bote da cobra da cintura. Ele foge quando a esfera está cheia. Com 3 acertos troca de pele, fica
  mais rápido e deixa a pele velha no chão. As cobrinhas fazem curva conforme o modo. Vence com 6 acertos.
- **Tela** (`src/main.js`):
  - chão de pedra com musgo, colunas e luz pelas frestas;
  - cabeça de cobra nas 3 distâncias (a tela treme quando ela está colada), com a boca abrindo;
  - avisos na tela: PULE!, ABAIXE!, < VIRE!, SAIA DA FAIXA!, SAIA DA SOMBRA!;
  - tropeço ("UGH!"), "A COBRA TE PEGOU!", portão no fim da corrida (a cobra bate e vira fumaça);
  - arena redonda com o Hebizō, as cobrinhas, o anel e o círculo vermelho do bote;
  - esfera azul brilhando na mão da Julia e a barra RABLUEGAN, "ENCOSTE NELE!";
  - sons novos (chiado da cobra, NHAC, VUUUSH, CLANG) e três músicas novas: fuga, Hebizō e final feliz.
- **Final do jogo** (um toque avança cada parte):
  1. Os 4 ex-chefes aparecem num POF! e baixam a jaula no Hebizō ("PRESO!").
  2. Barraca de lamen à noite, todos comendo e a pilha de potes da Julia crescendo.
  3. A Julia pula do banquinho e volta a ser ela mesma.
  4. FIM, com "OBRIGADO POR AJUDAR A JULIA EM SUA JORNADA!", a medalha, JOGAR DE NOVO e MENU.
- **Volta ao normal tão bem feita quanto a transformação** (pedido do Helder): a transformação do começo virou uma
  função comum (`transformCore`), que roda nos dois sentidos com as mesmas etapas: "!", aura, raios, folhas em
  espiral, piscar branco, feixe de luz, POF! com fumaça, revelação. Na volta, a bandana some num brilho e a Julia
  sorri com coraçõezinhos. A abertura da fase 1 continua igual (conferido em prints).
- `index.html`: botão FASE 5 e `?v=2026113002`.
- Docs: README (decisão, "Como joga (fase 5)", tabela de modos, arte, testes) e o status do plano.

## Não feito / pendente
- Teste no celular de verdade (é o que o Helder vai fazer). Testei num Chromium sem tela.

## Decisões tomadas (sem parar para perguntar)
- **Dois pergaminhos**, não um: um no meio (5600) e outro antes do portão (10800), como nas outras fases. Sem o
  segundo, perder na luta obrigaria a refazer metade da corrida.
- **A cobra na cintura é verde**, não roxa como dizia o plano: roxa sumia em cima da corda roxa (a arte foi aprovada assim).
- **A língua da cobra gigante avisa 1 s em todos os modos.** No Impossível, com 0,8 s, ela caía junto com uma raiz
  extra e ficava injusta.
- **Na luta não tem botão:** o PULA e o ABAIXA somem, porque a esfera carrega sozinha e é só encostar.
- **Curva:** apertar o lado cedo demais (antes da janela) não conta. Lado errado ou atrasado bate no muro e vira
  mesmo assim, para a corrida não travar.
- **Buraco:** cair é só tropeço (ela se agarra e sobe), sem voltar ao pergaminho, como dizia o plano.
- **Branch + PR, sem merge:** a fase 4 foi publicada direto no `main`, mas a regra geral é que o merge é do Helder.

## Testes
- `node --test tests/` → **210 testes, 210 passaram, 0 falharam** (49 novos em `tests/fase5.test.js` e `tests/hebizo.test.js`).
- Robô: zera a corrida das ruínas **sem tropeçar** e vence o Hebizō **sem levar golpe** nos 3 modos (também a partir
  do pergaminho do meio no Impossível e com 3 sementes de sorteio). Quem fica parada, só pula ou só abaixa é pega
  pela cobra; quem fica parada na luta perde.
- Chromium sem tela (Playwright): corrida, curva girando, as duas línguas, pedra do teto, arco, "A COBRA TE PEGOU!",
  portão, arena, esfera cheia, golpe final, jaula, lamen, volta ao normal e FIM — **sem erro de JavaScript**.
  A abertura da fase 1 continua igual.

## Revisão e segurança
- code-reviewer, corrigidos (com teste de regressão quando é lógica):
  - **a sombra da abertura tinha mudado** quando separei a transformação numa função comum (ficava
    pequena enquanto a Julia chega andando). Voltou à fórmula original, só com um tamanho mínimo para a volta ao normal;
  - **com o anel de cobras ativo, o Hebizō andava durante o aviso e o bote.** Agora para sempre;
  - Esc no final volta ao menu;
  - o contador de tropeços não passa de 3.
- Aceitos e documentados (decisão minha, para o Helder ver):
  - segurar a seta do lado certo ao chegar na curva também vira (mais fácil para criança; segurar o lado errado bate);
  - se ela tropeça logo antes de uma estátua ou pedra do teto, o perigo pode passar sem pegar (ela já está piscando,
    sem levar golpe, por 1 s depois do tropeço; coerente com as outras fases);
  - ao ser pega ou vencer, os outros eventos do mesmo quadro são ignorados (o mesmo padrão das outras fases).
- Pendente, de baixo risco: o desenho (`main.js`) continua sem teste automático, como nas fases anteriores;
  conferido por prints no Chromium.
- security: sem gatilho (jogo estático, sem login, dado, segredo, entrada externa nem dependência nova).

## Custo
- Nenhum (GitHub Pages, sem serviço novo).

## Ajuste depois da primeira entrega (2026-11-30, pedido do Helder)
- O Rabluegan deixou de carregar sozinho: **enche apertando Ctrl (botão CARREGA no celular) sem parar**; sem
  apertar (ou devagar) a barra esvazia. Decidi: **cheia, fica cheia** (dá para correr até ele sem apertar) e
  **caída depois de um golpe, apertar não carrega**. Cada toque enche 10% / 8% / 7% e esvazia 10% / 15% / 20% por
  segundo (Fácil / Normal / Impossível). O robô aperta 6 vezes por segundo e vence os 3 modos sem levar golpe;
  1 toque por segundo não enche. Publicado no `main` a pedido do Helder ("publique").

## Para o Helder decidir
- Dificuldade no celular: velocidade da corrida, quanto cada toque enche a esfera e se o Impossível sem lamen
  (2 tropeços na corrida inteira) está duro demais.
- Se os ex-chefes devem fazer algum gesto próprio na cena da jaula (hoje aparecem, pulam e seguram a corda).

## Rodada final (2026-11-30, depois dos testes do Helder)
Pedidos dele, todos publicados no `main`:
- Língua da estátua **sempre baixa: pule ou defenda com o Ctrl** (alta/baixa ficou confuso); corrida um pouco
  mais rápida em todos os modos; Rabluegan **enche apertando Ctrl sem parar**.
- **História dos amigos:** abertura com piquenique no pôr do sol, o Hebizō transforma os 4 amigos com bolas pretas;
  no final as bolas voltam para ele e os amigos voltam ("AMIGOS DE VOLTA!"), a Julia volta ao normal nas ruínas,
  lamen com os 5 e FIM com eles. Arte nova aprovada: `arte/sprite_amigos.py` → `arte/amigos.png`.
- Caras: todos com **medo** quando o Hebizō aparece; a Julia com **coragem** na transformação; os amigos
  **espantados** com o tanto de lamen; o **Iwaashi ninja com cara de malvado**.
- "Diretório final": card da página inicial dos jogos e `Jogos/README.md` agora dizem que o jogo está completo.

Testes finais:
- `node --test tests/` → **218 testes, 218 passaram, 0 falharam**.
- Chromium sem tela, como jogador novo: só a FASE 1 aberta; FASE 1 começa pelo piquenique → transformação →
  jogando; toque pula as cenas; as 5 fases começam e rodam, P pausa e Esc volta ao menu em todas; o final vai até o
  FIM, JOGAR DE NOVO e MENU funcionam; medalha da fase 5 gravada; no celular (toque) PULA/ABAIXA na corrida,
  CARREGA na luta e tocar sem parar enche a esfera. Nenhum erro de JavaScript.
- code-reviewer (rodada final): nenhum problema importante. Corrigidos: Esc também sai da abertura e da
  transformação; a dica "APERTE CTRL" some quando apertar não adianta; testes novos da folha dos amigos e da
  ordem do final. Fica como está: um parâmetro sem uso no `lamenScene` (inofensivo).
