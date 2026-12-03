# Julia-Naruta

Status: fase 1 completa (floresta + chefona Yorukage). Fase 2 (mar + chefona Momohana) completa.
Fase 3 (terra + chefe Iwaashi) completa. Fase 4 (amarrada no tronco + chefona Ginkaze) completa.
Fase 5 (ruínas + chefe Hebizō + final do jogo) completa. **Jogo completo** (2026-11-30): história dos amigos,
5 fases e o final; validado pelo Helder.

Jogar: https://hrcodes.github.io/jogos/julia-naruta/

## Decisões (2026-11-29)
- Personagem em pixel art feito a partir de foto, no mesmo processo da Piscina do Douglinhas.
- Avatar aprovado: cabelo liso em cima e ondulado (sem cacho, sem volume), sorriso médio
  com boca em vermelho suave.
- Jogo de ambiente, não só de rolagem lateral: cada fase tem um estilo diferente.
  Fase 1 é vertical: o cenário vem de cima e a Julia corre para cima desviando,
  pulando, abaixando, acelerando ou freando até o fim.
- Cores do jogo: amarelo e laranja (as favoritas da Julia).
- Contexto ninja (2026-11-29). Entrada: a Julia vai para o centro da tela, pisca e se
  transforma em ninja: cabelo amarelo, pontudo e comprido como o dela, bandana e roupa
  laranja com preto. Logo depois começa a fase 1.
- Fase 1 (vertical, entre árvores): desviar de kunais, shurikens, troncos e pássaros;
  lamens pelo caminho dão vida. 3 vidas; ao perder ela cai no chão e o jogo volta.
  Save no meio do caminho: um pergaminho. Chefão: a Yorukage, que desvia, defende e
  atira de volta; vence com 6 acertos de shuriken.
- Arte ninja aprovada (2026-11-29): `arte/sprite_ninjas.py` gera `arte/julia-ninja.png`
  (4 espetos em cima, 3 de cada lado, sol azul na bandana) e `arte/yorukage.png`
  (expressão malvada, lua crescente).
- Sem personagem do Naruto (direito autoral): visual ninja próprio. Julia é o sol
  (laranja e preto, sol na bandana); a rival Yorukage é a lua (azul-noite e roxo,
  cabelo escuro liso, cachecol, lua na bandana), sem traços do Sasuke.
- Fase 1 corrigida (2026-11-29): é nos galhos das árvores, pulando os vãos (não no chão).
  Música do Naruto não pode (direito autoral): trilha 8-bit original com clima ninja.
  Impossível tem que ser bem difícil.
- 2026-11-29: terminar a fase e ir para a chefona; explosão da transformação tem que
  parecer fumaça.
- Plano da fase 1 aprovado: lamen dá +1 vida até 5; ponte que desaba (acelerar) e
  chuva de kunais em ritmo (frear); modos Fácil, Normal e Impossível desde já.
- Tocar na Julia na tela inicial mostra a foto dela. Um balão avisa: "Clique no avatar para ver a foto!" (2026-12-03:
  deixou de ser segredo, porque a foto que vira personagem é o que a gente vende; vale para os jogos com avatar de gente).
- Fase 2 (2026-11-29): a Julia corre sobre a água deixando rastro; desvia de peixes e
  tubarões que cruzam a tela, troncos boiando e pássaros (abaixar). Tudo continua na
  vertical (celular em pé), câmera de cima. Fases destravam como na Piscina do Douglinhas.
  Chefona **Momohana** (lembra a Sakura sem ser ela: rosa, rabo de cavalo alto, luvas,
  flor na bandana): desviar dos socos ficando perto de uma pedra, para ela socar a pedra
  e se machucar; 6 machucados vencem; a pedra ressurge em outro lugar.
- Fase 3 (2026-11-29): estrada de terra vermelha subindo até um campo de treino ninja. A fase
  ensina a **defender**. Obstáculos: pedras rolando, rachadura de terremoto, estacas que sobem
  do chão, lama, redemoinho de poeira, muro de terra com uma passagem, toras de treino
  balançando e bonecos de treino que chutam (estreia do DEFENDE).
  Chefe **Iwaashi** (homem, inspirado no Lee): macacão de outra cor, cuia com algumas pontas,
  olhos redondos. Luta sempre na defensiva, fugindo dele para todos os lados: chute amarelo =
  defende, golpe vermelho = foge. Defendeu: ele fica tonto um instante e a Julia rebate com
  soco. Na metade da luta ele tira os pesos e fica mais rápido.
- Iwaashi (2026-11-29, depois de jogar): "não dá pra entender quando eu preciso defender" → sempre
  dá para defender; vermelho só não abre o contra-ataque. Aviso no começo de todo golpe.
- Arena livre (2026-11-29): a Julia vira o corpo todo para o lado que anda: de lado para
  esquerda/direita, de frente para baixo, de costas para cima.
- Controles na tela (2026-11-29, Helder: "tive que descobrir Ctrl e espaço"): painel COMO JOGAR por
  2 s (some na hora ao apertar qualquer botão) no começo de cada fase e de cada chefe, e sempre na pausa (teclas no PC, nomes dos botões no
  celular); linha de teclas na tela inicial só no PC.
- Fase 4 (2026-11-29, plano em `docs/plano-fase4.md`): chefona **Ginkaze**, inspirada no Kakashi sem
  ser ele: mulher, cabelo cinza comprido e pontudo, faixa preta na diagonal tapando um olho (a boca
  fica à mostra), roupa azul-ardósia com faixa verde-água. A Julia fica **amarrada num tronco** e
  tem que apertar a **sequência de teclas** pedida (setas e AÇÃO), cada vez mais rápida. **3º erro
  perde.** Começa com a animação da Ginkaze prendendo a Julia. Impossível: só mais rápido e mais
  longo, sem truque. Vencendo: a Ginkaze fica triste, entrega um lamen e cai derrotada.
- Fase 5 (2026-11-29, plano em `docs/plano-fase5.md`): a última. Chefão **Hebizō**, inspirado no
  Orochimaru sem ser ele: pele branca, olhos amarelos de cobra, cabelo curto, roupa creme com a corda
  roxa e uma **cobra na cintura**. Corrida **tipo Temple Run** nas ruínas com uma **cabeça gigante de
  cobra atrás**: **o 3º tropeço pega**; a cobra **só recua com o lamen**; na curva **a câmera gira 90°**.
  Na luta, a esfera azul (**Rabluegan**) **enche apertando o Ctrl (botão CARREGA) sem parar**; parando ou
  apertando devagar, a barra esvazia (pedido do Helder, 2026-11-30). Cheia, é só **encostar nele**. No fim os
  ex-chefes prendem o Hebizō numa jaula, todos comem lamen na barraca, a Julia **volta ao normal**
  (animação tão bem feita quanto a transformação do começo) e aparece **"OBRIGADO POR AJUDAR A JULIA
  EM SUA JORNADA!"**. Arte aprovada como está em `arte/previa-fase5.png`.
- **História (2026-11-30, ideia do Helder):** os chefes eram **amigos da Julia**. Abertura: piquenique no pôr
  do sol da floresta, os 5 conversando; o Hebizō aparece na fumaça roxa e joga **bolas pretas** nos 4 amigos,
  que viram os ninjas malvados e somem com ele; a Julia fica sozinha e se transforma (a abertura de sempre). No
  fim, depois da jaula, as bolas pretas saem deles e voltam para o Hebizō ("AMIGOS DE VOLTA!"); a Julia volta ao
  normal nas ruínas, os 5 comem lamen como no começo e vem o FIM com os amigos. Na abertura, quando o céu escurece,
  todos ficam com medo (olho arregalado, boca em O, suor); na barraca do fim, os amigos ficam assustados com o tanto
  de lamen que a Julia come e, no FIM, felizes ao lado dela. Arte dos amigos aprovada
  (`arte/sprite_amigos.py` → `arte/amigos.png`, `arte/previa-amigos.png`). O Iwaashi ninja ganhou cara de malvado
  (sobrancelha em V, olho meio fechado, sorriso torto); o sorriso aberto ficou só no amigo.
- O easter egg mostra a foto real (`arte/julia-foto.jpg`, gravada sem metadados). Decisão do
  Helder, sabendo que o repo é público (2026-11-29).

## Como joga (fase 1)
- No alto das árvores de outono: a Julia corre em cima dos galhos e pula os vãos entre
  eles (alguns galhos ficam mais à esquerda ou à direita: ajeite-se no ar). Lá embaixo,
  o chão da floresta na névoa. Cair no vão (ou da ponte) tira 1 vida e volta para o
  pergaminho, ou para o início se ainda não pegou o pergaminho (decisão do Helder).
- Controles: setas/WASD (◀ ▶ lados, ▲ acelera, ▼ freia), espaço pula, Ctrl/C/X abaixa
  (na luta: atira), P pausa, M som, Esc na queda/pausa volta ao menu. No celular: direcional (bolinha) à esquerda — encosta, arrasta e mantém — e PULA e ABAIXA à direita. Na fase 4 (sequência) fica a cruz de setas.
- Obstáculos:
  - **Tronco:** caído no caminho; pule (ou passe pelo vão).
  - **Kunai:** cai de cima em linha reta (um "!" vermelho avisa); desvie para o lado.
  - **Shuriken:** atravessa a tela girando; baixa = pule, alta = abaixe.
  - **Pássaros:** bando em voo rasante; abaixe ou desvie. "ABAIXE! ▼" pisca quando chegam;
    um toque rápido no ABAIXA já deixa a Julia abaixada por 0,5 s (segurar também vale).
  - **Ponte de cordas:** desaba atrás dela, mais rápido que o passo normal; acelere.
    Se cair, perde vida e volta para o início (o pergaminho fica depois da ponte).
  - **Chuva de kunais:** fileiras que batem no chão em ritmo; a sombra vermelha avisa.
    Freie e passe na hora certa.
- Lamen: +1 vida (máx. 5). Pergaminho: save ("Progresso selado!"). Dois pergaminhos:
  no meio da fase e logo antes da chefona.
- Segunda metade: galhos em zigue-zague, combos (tronco + shuriken, pássaros + chuva de
  kunais, shurikens alta/baixa/alta), segunda ponte (mais curta).
- **Chefona Yorukage:** a tela para numa arena no alto da árvore. Ela anda de um lado
  para o outro e atira shurikens roxas (ergue a mão brilhando antes); às vezes some na
  fumaça e reaparece em outro lugar. Depois de levar um acerto fica piscando 1,3 s (a
  shuriken passa direto, não conta) e pode fugir para o outro lado na fumaça.
  Defesa com kunai ("TINK!") só no Impossível (o Helder achou que ela defendia demais
  nos outros modos, 2026-11-29).
  A Julia atira para cima com **ATIRA** (o ABAIXA vira ATIRA; Ctrl/X no teclado),
  2 shurikens na tela por vez. **6 acertos** vencem → VITÓRIA! com medalha do modo
  (bronze/prata/ouro, guardada no navegador). Música própria da luta.
- Trilha 8-bit original (escala japonesa de 5 notas), gerada no código; acelera na ponte.
  🔊 ou M liga/desliga o som.
- 3 vidas. Golpe: ela cai no chão por 0,8 s e fica piscando. Sem vidas: "A Julia caiu!"
  com TENTAR DE NOVO (do pergaminho ou da largada) ou MENU. A pausa também tem MENU.
- Transformação (~7 s, um toque pula): chega, "!", carga com aura, raios e folhas em
  espiral, sobe num feixe de luz, POF! com fumaça, a ninja aparece em silhueta branca que
  ganha cor, brilhos, e o título bate na tela.

## Como joga (fase 2: mar)
- Liberada ao vencer a Yorukage (botão FASE 2 na vitória e no menu, com cadeado até lá;
  `?liberar` na URL abre todas para testar e começa cada fase no pergaminho antes do chefe;
  `?liberar=inicio` abre todas e começa do começo). Começa direto, sem a transformação.
- A Julia corre sobre a água, sem vãos; cada passo deixa ondinhas que se abrem atrás dela
  (mais compridas acelerando). Água azul clara com reflexos laranja do pôr do sol.
- Obstáculos:
  - **Tronco boiando:** pule; alguns andam de lado na correnteza e voltam na borda.
  - **Barbatana:** corta a água de um lado ao outro, rente; pule.
  - **Peixe:** atravessa a tela saltando. Alto (na altura da cabeça) = abaixe; rasante = pule.
  - **Tubarão:** a sombra cresce embaixo d'água por 1,1 s ("SAIA DA SOMBRA!") e ele salta de um
    lado ao outro da faixa; saia para o lado ou freie.
  - **Correnteza:** empurra para um lado ("CORRENTEZA ▶"); ande contra ela.
  - **Pássaros:** iguais aos da fase 1 (abaixe).
- Lamen, pergaminho, vidas e modos iguais aos da fase 1. Dois pergaminhos: no meio e antes da
  chefona. Segunda metade: troncos em fila, peixes alto/rasante/alto, tubarões na correnteza e em
  zigue-zague, correnteza forte para a esquerda. No Impossível: +16 obstáculos.
- **Tubarão:** aparece assim que entra na tela (barbatana rodando na sombra). Se ela chega
  acelerando, ele salta antes (a 70 px): acelerar não passa por baixo, tem que sair da sombra
  ou frear (pedido do Helder: "se eu tiver acelerado, nem vejo eles").
- **Chefona Momohana — arena livre (2026-11-29, pedido do Helder: "tipo Zelda"):** a tela para
  e a Julia anda para qualquer lado (▲▼ sobem e descem, ◀▶ para os lados) e pula. A Momohana
  fica no meio (sólida: esbarrar não tira vida). Pedras espalhadas pela arena (3; 2 no
  Impossível), sólidas no chão (pulando passa por cima). Ela mira com um alvo rosa que segue a
  Julia ("FIQUE PERTO DE UMA PEDRA!"), o alvo trava vermelho ("SAIA!"), ela salta e soca. Pedra
  no alvo = ela se machuca ("AI!"), a pedra quebra e ressurge em outro lugar da arena (longe da
  Julia, das outras pedras e do meio). Soco na água = onda em anel que se abre ("PULE A ONDA!").
  Depois de cada soco ela volta para o meio. **6 machucados** vencem → VITÓRIA com medalha.
  A Julia vira o corpo para onde anda: de lado (◀▶, e na diagonal), de frente (▼), de costas (▲);
  parada, continua virada.

| Modo | Alvo travado (tempo para sair) | Descanso entre socos | Pedras | Extra |
|---|---|---|---|---|
| Fácil | 0,6 s | 1,4 s | 3 | — |
| Normal | 0,5 s | 1,1 s | 3 | — |
| Impossível | 0,42 s | 0,8 s | 2 | dois socos seguidos |
- Arte: `arte/sprite_fase2.py` → `arte/momohana.png` (parada, soco, machucada) e
  `arte/fase2-objetos.png` (bichos de lado, com mais detalhe; pedra e tronco).

## Como joga (fase 3: terra)
- Liberada ao vencer a Momohana. Estrada de terra vermelha entre paredões do cânion, subindo até o
  campo de treino. O **ABAIXA vira DEFENDE** (segurar; defendendo anda mais devagar de lado).
- Obstáculos:
  - **Pedra rolando** ladeira abaixo, na direção dela: pequena = pule; grande = desvie (pular não passa).
  - **Rachadura:** o chão abre aos poucos; quem passa no chão cai e volta ao pergaminho (como o vão).
  - **Estacas:** sobem do chão em ritmo (o chão estufa antes); freie e passe na hora. Pular não passa.
  - **Lama:** anda mais devagar dentro ("LAMA!"); acelerar ajuda pouco.
  - **Redemoinho de poeira:** empurra de lado ("VENTO ▶"); ande contra.
  - **Muro de terra:** alto, com uma passagem que brilha; pular não passa.
  - **Tora de treino:** pendurada nas cordas, balança de uma beirada à outra; passe no intervalo.
  - **Boneco de treino:** brilha amarelo ("DEFENDA! ▼") e chuta o caminho inteiro; DEFENDE bloqueia
    ("TOC!") e o boneco cai. Estreia na metade da fase, depois de pular, frear e desviar.
- Lamen, dois pergaminhos (7550 e 11650), vidas e modos iguais. Segunda metade: pedras entre
  estacas, rachaduras no redemoinho, muros em zigue-zague com tora, lama com bonecos, toras em dupla.
- **Chefe Iwaashi — arena livre:** ele saltita mantendo distância. **Sempre dá para defender**; a cor, avisada no começo do
  golpe (brilho + "!" na cabeça + frase), diz se abre o soco: **amarelo = "DEFENDA E SOQUE!"**,
  **vermelho = "SO DEFENDA!"** (segura, mas sem contra-ataque). O PULA vira **SOCO**.
  - **Chute voador** (amarelo): brilha, trava a direção e avança. Defendeu → ele fica **tonto**
    ("AGORA!") e o soco perto acerta ("POW!"). Fora disso o soco não conta.
  - **Combo de 3 chutes** (amarelo, Normal e Impossível): fica tonto só depois de defender o 3º.
  - **Rasteira** (vermelho): salta até onde ela estava e gira; círculo vermelho em volta: defenda (ou saia).
  - **Calcanhar do céu** (vermelho): sobe, a sombra persegue, trava e ele cai: defenda (ou saia).
  - **Finta** (só Impossível): começa amarela, para na frente dela e vira rasteira vermelha (defendeu, mas sem soco).
  - Com **3 socos ele tira os pesos** ("ELE TIROU OS PESOS!") e fica 30% mais rápido.
  - **6 socos** vencem → VITÓRIA com medalha. Quem só defende não perde, mas não vence.

| Modo | Aviso do golpe | Janela do soco (tonto) | Descanso | Extra |
|---|---|---|---|---|
| Fácil | 0,8 s | 1,2 s | 1,3 s | — |
| Normal | 0,62 s | 0,8 s | 1,0 s | combo |
| Impossível | 0,5 s | 0,5 s | 0,75 s | combo + finta |

## Como joga (fase 4: amarrada no tronco)
- Liberada ao vencer o Iwaashi. Clareira no fim da tarde, com neblina prateada.
- **Captura** (~6 s, um toque pula): a Julia chega correndo, a Ginkaze aparece num redemoinho de
  vento, joga a corda e prende a Julia no tronco com 4 voltas: "SOLTE-SE SE PUDER!".
- No alto aparece a **sequência** (◀ ▶ ▲ ▼ e a **bola laranja = AÇÃO**: Ctrl/C/X/Z no PC, botão ACAO no
  celular) com uma **barra de tempo**. Aperte na ordem: cada acerto fica amarelo e toca uma nota.
  Só essas 5 teclas contam (espaço não é erro). Cada toque conta uma vez (segurar não repete).
  Entre uma sequência e a próxima há uma pausa curta (0,6 s depois de "BOA!", 1 s depois de erro) em que
  as teclas não contam, nem como acerto nem como erro; na pausa (P), na captura e no final também não.
- **Erro** = tecla errada ou o tempo acabar: a corda aperta, a Ginkaze ri ("HA HA!"), perde 1 coração
  e a mesma rodada volta com outra sequência do mesmo tamanho. **3º erro**: "NAO CONSEGUIU SE SOLTAR
  A TEMPO!", com TENTAR DE NOVO ou MENU.
- Cada rodada vencida ("BOA!") deixa a próxima mais longa e mais rápida; a cada quarto das rodadas
  **uma volta de corda arrebenta** ("TEC!"). A Ginkaze olha de braços cruzados, torce quando a barra
  está acabando e fica nervosa nas 2 últimas rodadas. A música acelera junto.
- Última rodada: a Julia se solta (POF!), a Ginkaze diz "NAO!", fica triste, entrega o **lamen** e cai
  derrotada → VITÓRIA com medalha. Sem pergaminho (a fase é curta).

| Modo | Rodadas | Teclas por sequência | Tempo por tecla | Perde no |
|---|---|---|---|---|
| Fácil | 8 | 3 → 5 | 1,2 s → 0,9 s | 3º erro |
| Normal | 10 | 4 → 6 | 0,9 s → 0,6 s | 3º erro |
| Impossível | 12 | 4 → 8 | 0,6 s → 0,38 s | 3º erro |

Tempo da rodada = teclas × tempo por tecla + 0,4 s para ler. Lógica em `src/tronco.js` (`Tronco.MODES`).

Modos (`Logic.MODES`), escolhidos na tela inicial e salvos no navegador:

| Modo | Velocidade | Inimigos | Pisca após golpe | Lamen | Extra | Yorukage (some na fumaça / ataque) | Medalha |
|---|---|---|---|---|---|---|---|
| Fácil | 1,00× | 1,00× | 1,1 s | sim | — | 35% / mirada, alterna com leque a partir de 4 de vida, a cada 1,7 s | bronze |
| Normal | 1,12× | 1,18× | 0,9 s | sim | — | 40% / leque a partir de 4, leque + mirada com 2, a cada 1,4 s | prata |
| Impossível | 1,40× | 1,65× | 0,5 s | não | +31 obstáculos, galhos 44 px mais estreitos, chuva mais apertada | 45% + defende com kunai 35% (TINK!) / sempre leque, + mirada a partir de 4, a cada 1,15 s | ouro |

O Impossível é "bem difícil, mas não impossível": o robô dos testes zera sem dano.

## Como joga (fase 5: ruínas da cobra)
- Liberada ao vencer a Ginkaze. A Julia **corre sem parar** (fica mais rápida com o tempo) por ruínas
  antigas, e a **cabeça de uma cobra gigante** vem atrás, na parte de baixo da tela: longe (só o focinho),
  perto ou colada (a tela treme). Não tem vida na corrida: **cada tropeço deixa a cobra mais perto e o
  3º, ela pega** ("A COBRA TE PEGOU!"). Só o **lamen** faz ela recuar.
- Controles: ◀ ▶ desviam e viram; **▲ ou PULA** pula; **▼ ou ABAIXA** abaixa (não tem acelerar nem frear).
- Obstáculos:
  - **Raiz, coluna caída e buraco:** pule (cair no buraco é tropeço: ela se agarra e sobe).
  - **Arco baixo:** abaixe.
  - **Estátua de cobra:** os olhos acendem e a língua atravessa o caminho rente ao chão ("PULE OU DEFENDA!"):
    **pule** ou **defenda com o Ctrl** (ABAIXA no celular), como nos bonecos ("TOC!"). Decisão do Helder (2026-11-30),
    no lugar da língua alta/baixa, que ficou confusa.
  - **Língua da cobra gigante:** uma faixa vermelha marca onde a Julia está; em 1 s a língua sobe por ela.
    **Pular não adianta: saia para o lado** ("PRO LADO! < >", com setas piscando dos dois lados dela).
  - **Curva:** o corredor acaba num muro com seta ("< VIRE!"); aperte o lado certo na hora e **a câmera
    gira 90°**. Lado errado, cedo demais ou atrasado: bate no muro (tropeço) e vira mesmo assim.
  - **Pedra do teto** (segunda metade): a sombra cresce; saia de baixo.
- Dois pergaminhos: no meio (5600) e antes do portão (10800); voltar por eles deixa a cobra longe.
- No fim a Julia passa pelo **portão**, que fecha; a cobra bate nele ("BAM!") e vira fumaça: era o Hebizō.
- **Chefe Hebizō — arena livre:** a **esfera azul (Rabluegan)** fica na mão da Julia e **enche apertando
  Ctrl (no celular, o botão CARREGA) sem parar** ("APERTE CTRL SEM PARAR!"); parando ou apertando devagar, a
  barra embaixo do nome dele esvazia. Cheia, fica cheia. **Cheia ("ENCOSTE NELE!"): encoste nele** → "VUUUSH!", ele perde 1 vida e a
  carga zera. Encostar sem carga não faz nada. Ele anda em volta dela e **foge quando a esfera está
  cheia**; antes de cada ataque **para com a mão brilhando roxo** (a brecha para chegar perto):
  - **Cobrinha mirada** e **leque** de cobrinhas: desvie.
  - **Anel de cobras** girando em volta dele, **com uma brecha**: entre por ela.
  - **Bote da cintura:** perto dele sem carga, aparece um círculo vermelho e a cobra da cintura morde. Saia.
  - Com **3 acertos ele troca de pele** ("ELE TROCOU DE PELE!"), deixa a pele velha no chão e fica mais rápido.
  - **6 acertos** vencem. Na luta a Julia tem 3 vidas; levar golpe gasta carga (Fácil não, Normal metade, Impossível tudo).
- **Final** (um toque avança cada parte): os ex-chefes aparecem num POF! e baixam a jaula no Hebizō
  ("PRESO!") → as bolas pretas saem de cada um e voltam para o Hebizō ("NAAAO!"), e eles voltam a ser os
  amigos ("AMIGOS DE VOLTA!") → ali nas ruínas, com os amigos olhando, a Julia **volta a ser ela mesma**
  (a transformação do começo, ao contrário: "!", aura, folhas, feixe de luz, POF!, a bandana some num brilho)
  → os 5 na barraca de lamen: a pilha de potes da Julia crescendo e os amigos de boca aberta, assustados com tanto lamen → **FIM** com os amigos, "OBRIGADO POR
  AJUDAR A JULIA EM SUA JORNADA!", a medalha, JOGAR DE NOVO e MENU.

| Modo | Velocidade da corrida | Lamens (fazem a cobra recuar) | Rabluegan: cada toque / esvazia por s | Aviso do ataque | Descanso | Extra |
|---|---|---|---|---|---|---|
| Fácil | 1,12× → 1,38× | 4 | 10% / 10% | 0,8 s | 1,4 s | cobrinhas só retas; golpe não gasta carga |
| Normal | 1,22× → 1,55× | 2 | 8% / 15% | 0,62 s | 1,1 s | cobrinhas fazem curva depois da troca de pele; golpe gasta metade |
| Impossível | 1,48× → 1,92× | 0 | 7% / 20% | 0,5 s | 0,8 s | +10 obstáculos; curva sempre; leque de 5; golpe zera a carga |

A velocidade da corrida subiu um pouco em todos os modos em 2026-11-30 (pedido do Helder, "mesmo no Fácil").
Apertando 6 vezes por segundo, a esfera enche em uns 2 s no Fácil, 3 s no Normal e 5 s no Impossível;
1 vez por segundo não enche em nenhum modo.

No Impossível, sem lamen, a cobra nunca recua: 2 tropeços na corrida inteira é o limite.

## Como funciona
- `index.html` + `src/logic.js` (regras, sem DOM, testado; inclui a perseguição e o Hebizō da fase 5), `src/tronco.js`
  (regras da fase 4), `src/levels.js` (dados da fase), `src/main.js` (desenho, controles, sons, telas). Sem build e sem biblioteca.
- A transformação da abertura e a volta ao normal do final usam a mesma função (`transformCore` no `main.js`),
  só com os sprites trocados.
- Tela lógica 360×640 (em pé) que escala para a tela.
- Cada publicação troca o `?v=` dos scripts no `index.html` (as imagens herdam): sem isso o celular
  fica até 10 min com a versão velha no cache do GitHub Pages.

## Arte
- `arte/sprite_julia.py` → `arte/julia-frente.png` (avatar).
- `arte/sprite_ninjas.py` → `arte/julia-ninja.png`, `arte/yorukage.png`.
- `arte/sprite_costas.py` → `arte/julia-costas.png` (correndo de costas: 4 quadros + abaixar).
- `arte/sprite_fase3.py` → `arte/julia-lados.png` (de frente 4 quadros, de lado 4, defende, soco;
  rosto sério), `arte/iwaashi.png` (parado, chute, rasteira, salto, tonto; linha 2 sem os pesos),
  `arte/fase3-objetos.png` (pedra, estaca, tora, boneco, muro) e `arte/previa-fase3.png`.
- `arte/sprite_fase4.py` → `arte/ginkaze.png` (parada, torcendo 1 e 2, rindo, nervosa, triste, entrega
  o lamen; caída 104x64 no fim), `arte/julia-amarrada.png` (amarrada, força, aflita, solta),
  `arte/fase4-objetos.png` (tronco, corda, corda rompida, lamen; alinhados embaixo) e `arte/previa-fase4.png`.
- `arte/sprite_amigos.py` → `arte/amigos.png` (Yorukage, Momohana, Iwaashi e Ginkaze na versão amiga, a partir
  dos sprites de ninja; e a Julia normal comendo lamen, 3 quadros) e `arte/previa-amigos.png`.
- `arte/sprite_fase5.py` → `arte/hebizo.png` (parado 1 e 2, andando 1 e 2, lança, rindo, machucado, trocando
  de pele, preso), `arte/cobra-gigante.png` (cabeça vista de cima: fechada, meio aberta, aberta; 120x112),
  `arte/fase5-objetos.png` (raiz, coluna, buraco, arco, estátua apagada/acesa, muro da curva, pedra do teto,
  cobrinha 1 e 2, pele velha, jaula, portão, língua; alinhados embaixo), `arte/fase5-final.png` (barraca,
  pote vazio e cheio, Julia comendo 1–3, Julia sorrindo) e `arte/previa-fase5.png`. O script imprime os
  recortes usados no `main.js`.
- Rodar com `uv run --with pillow python arte/<arquivo>.py`.

## Testes
`node --test tests/` — lógica pura. `tests/robot.js` é um robô que decide os comandos
simulando ~1 s à frente; o teste exige que ele zere a fase **sem levar dano** em cada modo
(prova que é justa) e que quem não faz nada ou só pula perca (prova que não é passeio).
`node tests/robot.js` mostra o resultado por modo.
Fase 3: `tests/fase3.test.js` (corrida) e `tests/iwaashi.test.js` (chefe); o robô defende, soca e foge.
Fase 4: `tests/fase4.test.js` — uma "pessoa" com reação de 0,3 s por tecla se solta em todos os modos
sem errar; com 0,45 s perde no Impossível (e passa no Fácil); parada ou apertando aleatório perde.
Fase 5: `tests/fase5.test.js` (perseguição) e `tests/hebizo.test.js` (chefe). O robô zera a corrida **sem
tropeçar** e vence o Hebizō **sem levar golpe** nos 3 modos (também do pergaminho do meio e com 3 sementes);
quem fica parada, só pula ou só abaixa é pega pela cobra; quem fica parada na luta perde.

## Rodar local
`python3 -m http.server` na pasta `Jogos/` e abrir `/julia-naruta/` (`?debug` expõe
`window.__jn`).

## Vídeo de propaganda (2026-11-30)
`video/`: 30 s, gameplay real jogado pelo robô, letreiros e trilha com as melodias do jogo. Em `video/saida/`:
`propaganda.mp4` (em pé, 9:16), `propaganda-16x9.mp4` (deitado), `previa.mp4` (6 s muda, card da página
inicial dos jogos) e `previa.gif` (para README do GitHub). Como refazer em `video/README.md`.
