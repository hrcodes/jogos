# Plano — Fase 5 "Ruínas da Cobra" (última fase, chefão inspirado no Orochimaru)

Criado em 2026-11-29. Status: **implementado em 2026-11-30** (branch `feat/fase5`; relatório em `docs/execucoes/2026-11-30-fase5-ruinas.md`). Começou
depois da fase 4 (Ginkaze) entrar no main (commit 8451897).

## Estado do código depois da fase 4 (ler antes de começar)
- A fase 4 é outro tipo de fase: lógica em `src/tronco.js` (`window.Tronco`), entrada em
  `PHASES` com `tronco: true, entities: []`. `tests/fase3.test.js` e `tests/robot.js` pulam as
  fases tronco.
- `main.js`: `frame()` desvia para `troncoFrame(dt)` quando `W.tronco`; `startPhase()` chama
  `startTronco()` quando `PHASES[i].tronco`. O `W` da fase 4 **não** tem `W.p`/`W.boss`/`W.ents`.
  A fase 5 volta ao modelo das fases 1–3 (corrida + arena), com a perseguição como novidade.
- `drawVictory`: hoje mostra "A GINKAZE FOI VENCIDA!" (id 4) e "FASE 5 EM BREVE" (porque
  `PHASES[4]` não existe). Criar o texto do id 5 lá e trocar o "EM BREVE" pelo botão FASE 5.
- `arte/ginkaze.png`: quadros 64×104 (0 parada, 1–2 torcendo, 3 rindo, 4 nervosa, 5 triste,
  6 prato) e caída 104×64 em x=448, y=40. No final da fase 5 usar a parada (jaula) e a parada
  ou a torcendo (lamen).
- `?v=` atual: 2026113001. Suíte: 161 testes passando.

Tamanho: **grande**: corrida de perseguição (modo novo de fase), chefe com carga e toque,
e a cena final do jogo. Ainda cabe no padrão (`logic.js` puro e testado, `levels.js`/`main.js`,
arte em `arte/*.py`, robô que prova que é justa).

## Decidido pelo Helder (2026-11-29)
- **Última fase** do jogo.
- **Chefão homem, inspirado no Orochimaru, sem ser ele:** ninja que gosta de cobras / parece
  uma cobra ("cara de cobra"). **Pele branca**, **roupa nas mesmas cores** da do Orochimaru,
  **cobra enrolada** no corpo (no pescoço ou na cintura). **Não precisa de cabelo longo.**
  Não precisa ser tão parecido, só as cores da roupa e o mesmo jeito de lutar com cobras.
- **Cenário:** ruínas com obstáculos.
- **Corrida tipo Temple Run:** a Julia corre **sem parar**, com uma **cabeça gigante de cobra
  atrás** tentando alcançar. Cada **tropeço** deixa a cabeça mais perto; **no 3º erro a
  cobra pega a Julia** ("mais de 2 vezes, é pego"). Obstáculos para **pular**, **abaixar** e
  **virar**. Uma **língua** passa tentando pegar a Julia.
- **Chefão em arena aberta:** a Julia tem uma **bolinha azul na mão** (tipo Rasengan) que
  **carrega sozinha**. Enquanto carrega, ela **desvia dos ataques**: ele manda **cobrinhas na
  direção dela** e/ou deixa **cobrinhas em volta dele**, e **anda em volta dela** pela arena.
  **Carregou → chega bem perto e encosta a esfera nele → ele perde 1 vida.**
- **Final:** quando ele é derrotado, **todos os ninjas das fases anteriores aparecem** para
  ajudar a Julia a **prender ele numa jaula**. Depois vem a **cena feliz**: **barraca de lamen**,
  a Julia ninja (com a bandana) com **um monte de potes vazios** do lado, **comendo mais um**
  com a cara super feliz. Aí ela **volta a ser a Julia normal** e **sorri para a tela**.

### Respostas do Helder às perguntas do plano (2026-11-29)
1. Na corrida, **o 3º erro já pega**.
2. A cobra **só recua com o lamen** (ficar sem tropeçar não faz ela recuar).
3. Nomes aprovados: chefão **Hebizō**; a esfera azul se chama **RABLUEGAN**.
4. A cobra do Hebizō fica **na cintura**.
5. Na curva, **a câmera gira 90°**.
6. Os ex-chefes **também comem lamen** com a Julia na barraca.
7. Depois do FIM aparece: **"OBRIGADO POR AJUDAR A JULIA EM SUA JORNADA!"**
8. **Arte aprovada** como está em `arte/previa-fase5.png` (gerada por `arte/sprite_fase5.py`):
   Hebizō com a cobra verde na cintura e cabelo curto; Julia normal com o sorrisão no final.
9. A animação que faz a Julia **voltar ao normal** tem que ser **tão bem feita quanto a
   transformação do começo** (detalhe no "Final do jogo", passo 4).
10. (2026-11-30, depois de ver a fase pronta) O Rabluegan **não carrega sozinho**: enche **apertando o Ctrl
    sem parar**; se parar ou apertar muito devagar, a barra vai diminuindo.

## Proposta (para o Helder aprovar ou trocar)

### Nome e visual do chefão
- Nome: **Hebizō** (*hebi* = cobra). Alternativas: Uwabami (cobra gigante das lendas),
  Jaryū (dragão-serpente). Tema, como os outros (sol, lua, flor, rocha, vento): **cobra**.
- Rosto fino, **pele branca**, **olhos amarelos de fenda** com sombra roxa em volta, sorriso
  largo; a **língua bifurcada** aparece quando ele ri. **Cabelo curto** escuro, liso para trás
  (nada do cabelo longo).
- Roupa **creme/bege**, calça escura, **corda roxa grossa amarrada na cintura** (as cores do
  Orochimaru). Uma **cobra roxa** enrolada na cintura, subindo até o ombro, com a cabeça
  olhando para frente.
- Bandana com um símbolo de cobra em "S". Nada de marca, nome ou símbolo do Naruto.
- Quadros (`arte/sprite_fase5.py` → `arte/hebizo.png`): parado (2, a cobra mexe), andando de
  lado (4), lançando cobras (braço esticado), rindo (língua), machucado, trocando de pele,
  preso na jaula (2, sacudindo as grades).

### Fase 5a — Corrida nas ruínas (perseguição)
- Câmera de cima, celular em pé, a Julia correndo **para cima** como nas outras fases (usa o
  sprite de costas). Chão de pedra antiga com musgo, colunas quebradas nas laterais, estátuas
  de cobra, cipós; luz verde-dourada entrando pelas frestas.
- **A cabeça gigante de cobra** fica **na parte de baixo da tela**, boca abrindo e fechando.
  Ela tem **3 distâncias**: **longe** (só o focinho aparece), **perto** (meia cabeça, olhos
  brilhando), **colada** (boca aberta logo atrás da Julia, a tela treme). Pela posição dela o
  jogador já vê quantos erros pode cometer, sem precisar de vidas no canto.
- **Corre sem parar:** não tem frear. A velocidade **sobe sozinha** ao longo da fase.
  ◀ ▶ = mudar de lado / virar; **▲ ou PULA** = pula; **▼ ou ABAIXA** = abaixa (no celular
  continuam a cruz e os dois botões, como nas outras fases).
- **Tropeço** = encostar em qualquer obstáculo. Ela tropeça ("UGH!"), perde a velocidade
  por um instante e **a cobra avança uma distância**. Fica piscando um tempinho (não tropeça
  de novo no mesmo obstáculo).
- **A cobra só recua com o lamen.** Ficar sem tropeçar não faz ela recuar.
- **3º erro → a cobra pega:** a boca fecha, tela escura, **"A COBRA TE PEGOU!"** com
  TENTAR DE NOVO e MENU.
- **Obstáculos:**
  - **Raiz / pedra solta:** baixa no chão → **pule**.
  - **Coluna caída:** atravessada → **pule**.
  - **Buraco no piso:** pedras que já caíram → **pule** (cair conta como tropeço, ela se
    agarra na beirada e sobe; nada de voltar ao pergaminho).
  - **Viga / arco baixo:** → **abaixe** ("ABAIXE! ▼" pisca, como os pássaros).
  - **Língua da estátua:** estátuas de cobra nas laterais lançam a língua atravessando o
    caminho (os olhos acendem antes). Rente ao chão → pule; alta → abaixe.
  - **Língua da cobra gigante:** um "!" e uma linha vermelha **na faixa dela**, vinda de trás;
    a língua dispara para frente → **mude de lado**.
  - **Curva (virar):** o caminho termina num muro com seta. Na hora certa (aviso "VIRE ◀" /
    "VIRE ▶"), aperte o lado; a câmera **gira 90°** num instante e a corrida continua no
    corredor novo. Lado errado ou atrasado = bate no muro (tropeço).
  - **Pedras caindo do teto** (segunda metade): sombra cresce no chão → saia de baixo.
- **Lamen:** não dá vida aqui (não tem vida). Pegar um lamen **faz a cobra recuar** uma
  distância. Poucos, e nenhum no Impossível.
- **Pergaminho:** 1, no meio. Voltar por ele = a cobra volta para longe.
- **Segunda metade:** combos (língua + viga, curva logo depois de buraco, colunas em
  sequência), pedras do teto, velocidade maior.
- **Fim da corrida:** a Julia passa por um portão de pedra que **fecha atrás dela**; a cabeça
  de cobra bate nele ("BAM!") e vira fumaça. Do meio da fumaça aparece o Hebizō, rindo: a
  cobra gigante era um jutsu dele. Começa a luta.

### Fase 5b — Chefão Hebizō (arena livre)
- **Arena aberta:** um pátio redondo de pedra das ruínas, com colunas quebradas na borda
  (não atrapalham no meio). A Julia anda para todo lado (como na Momohana/Iwaashi) e vira o
  corpo para onde anda.
- **A esfera:** bolinha **azul** na mão da Julia, que **cresce e brilha sozinha** (anel de
  carga em volta dela). Cheia: brilho forte, faíscas, zumbido, **"CARREGADA! ENCOSTE NELE!"**.
  Desenhada no código (glow + partículas), sem sprite novo da Julia para cada tamanho.
  No jogo ela se chama **RABLUEGAN** (nome do Helder). Cheia: **"RABLUEGAN! ENCOSTE NELE!"**.
- **Acertar:** com a esfera cheia, **encostar nele** → "VUUUSH!", ele sai girando para trás,
  perde **1 vida** e a carga volta a zero. Encostar **sem carga** não faz nada (ele é sólido,
  como a Momohana), mas a cobra da cintura dá um bote (ver ataques).
- **Ele não fica parado:** anda **em volta da Julia** a uma distância média, e **foge quando a
  esfera fica cheia** (fica mais difícil chegar perto justo na hora). De vez em quando dá uma
  parada para lançar um ataque: essa é a brecha para encostar.
- **Ataques** (sempre com aviso antes, como os outros chefes):
  - **Cobrinha mirada:** estica o braço (brilho roxo) e solta 1 cobrinha que vai **reto na
    direção de onde a Julia estava**. Desvie para o lado.
  - **Leque de cobras:** 3 ou 5 cobrinhas abrindo em leque.
  - **Anel de cobras:** as cobrinhas **giram em volta dele** por uns segundos, com **uma
    brecha** no anel. Para encostar nessa hora, tem que entrar pela brecha.
  - **Bote da cintura:** se a Julia ficar perto dele **sem carga**, a cobra da cintura
    recua (aviso) e dá um bote curto à frente. Saia de perto.
  - **Troca de pele** (com **3 vidas** perdidas): ele para, "SSSS!", deixa a pele velha no
    chão (fica como enfeite) e volta **mais rápido**, com as cobrinhas **fazendo curva** atrás
    da Julia (perseguindo um pouco) no Normal e no Impossível. Mesma ideia dos pesos do Iwaashi.
- **Vidas:** a Julia com 3, como nas outras lutas (golpe: cai, pisca). O chefe com **6**,
  como os outros (barra no alto).
- **Levou golpe:** Fácil mantém a carga; Normal perde metade; Impossível perde tudo.

| Modo | Tempo para carregar | Aviso do ataque | Descanso entre ataques | Extra |
|---|---|---|---|---|
| Fácil | 3,5 s | 0,8 s | 1,4 s | cobrinhas só retas |
| Normal | 4,5 s | 0,62 s | 1,1 s | curva depois da troca de pele |
| Impossível | 5,5 s | 0,5 s | 0,8 s | curva desde o início, leque de 5, foge mais rápido |

### Corrida: modos (números iniciais, ajustar no teste do Helder no celular)

| Modo | Velocidade (início → fim) | Lamens (fazem a cobra recuar) | Extra |
|---|---|---|---|
| Fácil | 1,00× → 1,25× | 4 | — |
| Normal | 1,12× → 1,45× | 2 | curvas mais em cima dos obstáculos |
| Impossível | 1,40× → 1,85× | 0 | +obstáculos, língua da cobra gigante mais frequente |

Em todos os modos o 3º tropeço pega a Julia. No Impossível, sem lamen, a cobra nunca recua:
2 tropeços em toda a corrida é o limite.

### Final do jogo (cena, ~20 s, um toque avança)
1. Último toque da esfera: clarão azul, o Hebizō cai de joelhos.
2. **POF!** de fumaça um atrás do outro: aparecem **Yorukage, Momohana, Iwaashi e a chefona
   da fase 4**, em volta dele. Cada um faz um gesto curto (shuriken, soco no chão, etc.) e
   juntos **baixam uma jaula** de madeira/bambu em cima dele ("CLANG!"). Ele sacode as grades,
   a cobra da cintura faz cara de emburrada.
3. Corte para a **barraca de lamen** de noite (lanternas laranja, cortina de pano): a Julia
   ninja de bandana no banquinho do meio, **pilha alta de potes vazios** do lado, comendo mais
   um com a **cara super feliz** (olhos fechados de alegria, bochecha cheia,
   coraçõezinhos/brilhos). **Os ex-chefes** (Yorukage, Momohana, Iwaashi e a chefona da fase 4)
   estão nos banquinhos dos lados, comendo lamen também.
4. Ela termina e põe o pote na pilha. Começa a **destransformação**, que tem que ser **tão bem
   feita quanto a transformação do começo** (pedido do Helder, 2026-11-29). Usa os mesmos
   efeitos, na ordem inversa (~7 s; um toque pula):
   - a Julia ninja vai para o centro, a barraca escurece em volta e aparece um "!";
   - carga com a aura **laranja-amarela** (a cor dela), com raios e folhas girando em espiral;
   - ela sobe num feixe de luz e vira **silhueta branca**;
   - **POF!** com fumaça (fumaça de verdade, como na abertura);
   - a silhueta desce e **perde a cor ninja**: o amarelo do cabelo volta ao castanho, a
     bandana some num brilho, a roupa laranja vira a blusa e o short dela;
   - brilhos, a fumaça abre e aparece a **Julia normal**, que se vira e **sorri para a tela**
     (quadro do sorrisão de `fase5-final.png`).
   Na execução, reaproveitar o código da transformação de abertura (`main.js`) com um
   parâmetro de direção, para as duas ficarem no mesmo nível. Teste: a sequência tem as
   mesmas etapas da abertura e termina no quadro da Julia normal.
5. Tela de **FIM** com **"OBRIGADO POR AJUDAR A JULIA EM SUA JORNADA!"**, a medalha do modo e
   TENTAR OUTRO MODO / MENU.
- Música própria do final: tema feliz e calmo (mesma escala de 5 notas da trilha).

### Som
- Trilha da corrida tensa, que **acelera** com a velocidade; chiado "SSSS" e a boca da cobra
  ("NHAC!") a cada distância que ela avança; batida grave quando ela fica colada.
- Trilha da luta própria; zumbido crescente da carga; "VUUUSH!" no acerto; "SSSS!" na troca
  de pele; "CLANG!" da jaula; tema feliz no lamen.

### Liberação
- Liberada ao vencer a chefona da fase 4 (botão FASE 5 na vitória e no menu, com cadeado;
  `?liberar` abre todas). A vitória do Hebizō não mostra "EM BREVE": leva ao final do jogo.

## Arte nova
`arte/sprite_fase5.py`, rodando com `uv run --with pillow python arte/sprite_fase5.py`:
- `arte/hebizo.png`: quadros do chefão (acima).
- `arte/cobra-gigante.png`: cabeça vista de cima, boca fechada/meio/aberta, olhos brilhando,
  língua (pedaço repetível para esticar).
- `arte/fase5-objetos.png`: raiz, coluna caída, buraco, viga/arco, estátua de cobra (olhos
  apagados/acesos), muro da curva com seta, pedra do teto, cobrinha (2 quadros), pele
  velha, jaula, portão.
- `arte/fase5-final.png`: barraca de lamen, pote cheio/vazio, Julia ninja comendo (3
  quadros: levando à boca, mastigando feliz, olhos fechados de alegria), Julia normal virando
  e sorrindo (2 quadros, feitos a partir de `julia-frente.png`).
- `arte/previa-fase5.png`: tudo junto para o Helder aprovar.
- Reaproveita: Julia de costas (corrida), Julia de lado/frente (arena), Yorukage, Momohana,
  Iwaashi e a arte da chefona da fase 4.

## Ordem de execução
1. **Arte: já feita e aprovada** (2026-11-29). `arte/sprite_fase5.py` gera `hebizo.png`,
   `cobra-gigante.png`, `fase5-objetos.png` (o script imprime os recortes para o `main.js`),
   `fase5-final.png` e `previa-fase5.png`.
2. **Corrida** — lógica pura em `src/logic.js`: estado de perseguição (`cobra` 0–3,
   velocidade automática), tropeço com piscada, curva (janela de entrada + giro),
   língua mirando a faixa, recuo pelo lamen, pergaminho. Dados em `src/levels.js`.
   Modos em `Logic.MODES`.
3. **Testes da corrida** em `tests/fase5.test.js`:
   - robô zera a corrida **sem tropeçar** nos 3 modos (também a partir do pergaminho);
   - cada tropeço avança a cobra; o 3º pega; não tropeça duas vezes no mesmo obstáculo;
   - a cobra recua só com o lamen (o tempo sem tropeçar não muda nada); nunca passa de "longe";
   - curva: lado certo na janela passa, lado errado ou atrasado tropeça;
   - quem fica parado, só pula ou só abaixa é pego.
4. **Chefão** — `stepHebizo` em `src/logic.js`: andar em volta, fugir com a carga cheia,
   ataques com aviso, anel com brecha, bote da cintura, troca de pele, carga automática,
   acerto só com carga cheia + encostar.
5. **Testes do chefão** em `tests/hebizo.test.js`:
   - encostar sem carga não tira vida; com carga tira 1 e zera a carga;
   - a carga respeita o tempo do modo e a perda ao levar golpe;
   - troca de pele com 3 acertos (fica mais rápido; curva conforme o modo);
   - o anel sempre tem brecha; todo ataque tem aviso;
   - robô vence sem dano nos 3 modos com 3 sementes; quem fica parado perde.
6. **Tela** em `src/main.js`: ruínas, cabeça de cobra nas 3 distâncias (com tremida), giro da
   curva, avisos, portão + "BAM!", arena, esfera com glow, ataques, barra do chefe, troca de
   pele, e a **cena final inteira** (ninjas + jaula → lamen → volta a ser a Julia → FIM).
7. **Desbloqueio** e menu (FASE 5), medalha, `?v=` novo nos scripts do `index.html`.
8. **Docs**: README (decisões + "Como joga (fase 5)" + tabelas de modo + arte) e relatório em
   `docs/execucoes/AAAA-MM-DD-fase5.md`.
9. `node --test tests/` inteiro verde → `code-reviewer` → corrigir → prints no Chromium
   headless (corrida, cada ataque, final) → publicar para o Helder testar no celular.

## Perguntas abertas
- Nenhuma: todas respondidas pelo Helder (ver "Respostas do Helder" lá em cima). Os números
  das tabelas são iniciais e se ajustam no teste do Helder no celular.

## Fora do escopo
- Nenhuma mudança nas fases 1–4. Sem custo novo (GitHub Pages, sem serviço).
- Nada de nome, música, símbolo ou personagem do Naruto: só inspiração de cores e jeito de
  lutar, como nas outras fases ("Rabluegan" é o nome próprio do Helder para a esfera).
