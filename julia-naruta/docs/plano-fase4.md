# Plano — Fase 4 "Amarrada no tronco" (chefona inspirada no Kakashi)

Criado em 2026-11-29. Status: **implementada em 2026-11-30 (ponta a ponta), aguardando o teste do Helder.** Relatório em `docs/execucoes/2026-11-30-fase4-tronco.md`.

Tamanho: **média** — mecânica nova (sequência de teclas), mas cabe no padrão que já existe
(`logic.js` puro e testado, `levels.js`/`main.js`, arte em `arte/*.py`, robô que prova que é justa).

## Decidido pelo Helder (2026-11-29)
- Chefona é uma **ninja mulher inspirada no Kakashi**, sem ser ele: **cabelo cinza**, mais
  longo, pode ser pontudinho; **tapa-olho / faixa na diagonal sobre um olho** (o olho fica
  coberto, a boca fica à mostra — o contrário do Kakashi).
- A Julia fica **amarrada num tronco no meio do cenário**. Não tem corrida nem desvio.
- A tela pede **sequências de teclas**: ◀ ▶ ▲ ▼ e **AÇÃO** (Ctrl no teclado; no celular,
  o botão de ação). Ela tem que apertar na ordem pedida.
- As sequências vão **ficando mais rápidas**. Fácil é tranquilo; Normal no meio; Impossível
  bem mais rápido.
- **3 erros perdem** (o 3º erro já perde, como as 3 vidas das outras fases). Chegou ao fim →
  **se solta**. Perdeu → mensagem de que **não conseguiu se soltar a tempo**.
- A fase é **só a cena do tronco**, mas começa com uma **animação da chefona prendendo a Julia**
  no tronco; depois a fase começa.
- Nome da chefona: **Ginkaze** (aprovado).
- No Impossível **não tem truque extra**: só mais rápido e mais longo.
- Fase **mais curta** que as outras.
- A chefona **só fica olhando e torcendo** para ela não conseguir.
- Quando a Julia se solta: a chefona **fica triste → entrega um prato de comida → cai
  derrotada no chão**.

## Proposta (para o Helder aprovar ou trocar)

### Nome e visual da chefona
- Nome: **Ginkaze** ("vento prateado") — aprovado.
- Tema como os outros (Julia = sol, Yorukage = lua, Momohana = flor, Iwaashi = rocha):
  **vento/prata**. Roupa azul-ardósia com faixa verde-água na cintura; faixa do olho preta na
  diagonal; bandana com um símbolo de redemoinho de vento. Sem máscara na boca, sem olho
  vermelho, sem nada que copie o Kakashi.
- Quadros (`arte/sprite_fase4.py` → `arte/ginkaze.png`): parada olhando, torcendo (2 quadros,
  punho para cima), rindo ("HA!" no erro), nervosa (quando falta pouco), triste, entregando o
  prato, caída.

### Cenário
- Clareira no fim da tarde, com neblina prateada, grama e árvores em volta; o **tronco no
  centro**, a Julia de frente amarrada com **4 voltas de corda**. A Ginkaze fica em cima/na
  frente, de braços cruzados, olhando.
- A cada pedaço vencido **uma volta de corda arrebenta** ("TEC!") — o jogador vê o progresso
  na própria cena, sem barra de texto.
- Arte nova: `arte/julia-amarrada.png` (amarrada parada, se mexendo 2 quadros, solta) e
  `arte/fase4-objetos.png` (tronco, cordas, prato de lamen). Prato = **lamen** (combina com o
  lamen que já dá vida nas fases 1–3).

### Como joga
1. **Animação da captura (~6 s, um toque pula):** a Julia entra correndo na clareira, a
   Ginkaze surge num redemoinho de vento atrás dela, joga a corda, a corda dá as 4 voltas
   prendendo a Julia no tronco, a Ginkaze cruza os braços e ri: "SOLTE-SE SE PUDER!".
   Aí a fase começa.
2. No alto da tela aparece a sequência em ícones grandes (ex.: ▶ ◀ ▲ ● ▼; ● = AÇÃO), com
   uma **barra de tempo** que esvazia.
3. Cada tecla certa acende o ícone (e toca uma nota subindo a escala japonesa da trilha).
4. **Erro** = tecla errada **ou** o tempo acabar. Erro: buzina, a corda aperta (Julia treme),
   a Ginkaze ri, perde 1 das 3 chances (corações no canto); se ainda tem chance, **a mesma
   rodada recomeça** com uma sequência nova do mesmo tamanho. O 3º erro perde.
5. Completou a sequência → próxima rodada, um pouco mais longa e/ou mais rápida. A cada
   quarto das rodadas, uma volta de corda arrebenta.
6. Última rodada vencida → POF! de fumaça, a Julia salta solta, a Ginkaze fica triste,
   entrega o lamen e cai no chão → **VITÓRIA** com medalha do modo.
7. Sem chances → a corda aperta tudo, tela escurece: **"NÃO CONSEGUIU SE SOLTAR A TEMPO!"**
   com TENTAR DE NOVO e MENU (como nas outras fases).

Regras finas propostas:
- Só as 5 teclas contam; outras teclas são ignoradas (não é erro apertar espaço sem querer).
- Teclado: setas ou WASD + Ctrl/C/X para AÇÃO. Celular: a mesma cruz de setas à esquerda e
  **um botão AÇÃO** à direita (o outro botão some nessa fase).
- A sequência nunca repete a mesma tecla mais de 2 vezes seguidas (evita toque duplo por engano
  contar como dois).
- Sem pergaminho/save (a fase é curta). Pausa com MENU, como sempre.

### Modos (números iniciais, ajustar no teste do Helder no celular)

| Modo | Rodadas | Tamanho (início → fim) | Tempo por tecla (início → fim) | Perde no |
|---|---|---|---|---|
| Fácil | 8 | 3 → 5 | 1,2 s → 0,9 s | 3º erro |
| Normal | 10 | 4 → 6 | 0,9 s → 0,6 s | 3º erro |
| Impossível | 12 | 4 → 8 | 0,6 s → 0,38 s | 3º erro |

O tempo da rodada = tamanho × tempo por tecla (a barra mostra o total). Impossível "bem
difícil, mas não impossível": 0,38 s por tecla ainda é humano no celular.

### Som
- Trilha da fase própria, tensa, que **acelera** junto com as rodadas (como acelera na ponte).
- Nota por acerto subindo a escala; buzina no erro; "TEC!" da corda; tema triste curtinho na
  derrota da Ginkaze.

### Liberação
- Liberada ao vencer o Iwaashi (botão FASE 4 na vitória e no menu, com cadeado; `?liberar`
  abre todas).

## Ordem de execução
1. **Arte — feita e aprovada pelo Helder em 2026-11-29 ("Gostei!!").** `arte/sprite_fase4.py` gera:
   - `arte/ginkaze.png`: 7 quadros 64x104 (parada, torce1, torce2, rindo, nervosa, triste,
     prato) em x = 0, 64 … 384; `caida` 104x64 em x = 448 (alinhada embaixo).
   - `arte/julia-amarrada.png`: amarrada, forca, aflita, solta (64x104 cada).
   - `arte/fase4-objetos.png`: tronco [0, 56, 172], corda [56, 64, 9], rompida [120, 64, 20],
     lamen [184, 32, 26] (x, largura, altura).
   - `arte/previa-fase4.png`: maquete da tela no celular + quadros ampliados.
   - Visual da Ginkaze: roupa azul-ardósia com faixa verde-água (troquei o "colete verde" da
     proposta, que ficava perto demais do Kakashi).
   - Cordas: 4 voltas na Julia em dy = 58, 68, 80, 90 do topo do sprite dela.
2. **Lógica pura** em `src/logic.js`: estado da fase (`rodada`, `seq`, `pos`, `tempo`, `erros`,
   `cordas`), gerador de sequência com semente (para teste), `input(tecla)`, `tick(dt)`,
   eventos (`acerto`, `erro`, `corda`, `solta`, `perdeu`). Modos em `Logic.MODES`.
3. **Testes** em `tests/fase4.test.js`:
   - acertar tudo vence em cada modo; tecla errada e tempo esgotado contam erro;
   - 2 erros ainda dá para vencer, o 3º perde; erro recomeça a rodada;
   - rodadas ficam mais longas/rápidas; sem tecla repetida 3×;
   - robô "humano" (reação de 300 ms por tecla) zera o Impossível sem erro → prova que é justa;
   - quem não aperta nada perde; quem aperta aleatório perde.
4. **Tela** em `src/main.js`: animação da captura, cena do tronco, ícones da sequência + barra,
   chances, animações da Ginkaze por estado, vitória (triste → prato → caída), derrota, controles do celular
   com botão AÇÃO.
5. **Desbloqueio** e menu (FASE 4), medalha, `?v=` novo nos scripts do `index.html`.
6. **Docs**: README (decisões + "Como joga (fase 4)" + tabela de modos), relatório em
   `docs/execucoes/AAAA-MM-DD-fase4.md`.
7. `node --test tests/` inteiro verde → `code-reviewer` → corrigir → publicar para o Helder
   testar no celular.

## Perguntas abertas
Nenhuma — respondidas pelo Helder em 2026-11-29 (ver "Decidido"). A arte (passo 1) ainda
passa pela aprovação dele.

## Fora do escopo
- Nenhuma mudança nas fases 1–3. Sem custo novo (GitHub Pages, sem serviço).
