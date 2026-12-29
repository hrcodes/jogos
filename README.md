# HRO Games X

Espaço global de jogos do Helder, com a marca **HRO Games X** (desde 2026-12-22; antes "Jogos do Helder"). Cada jogo tem a sua pasta na raiz; jogos de um tema
específico ficam numa subpasta do tema (`<tema>/<jogo>/`).

```
<jogo>/            # index.html + assets do jogo
<tema>/<jogo>/     # jogos agrupados por tema
```

Jogos de apresentação (ex.: CBM) continuam no repo `apresentacoes`, junto da aula.

## Publicação (público)

Esta pasta é o repositório **público** [hrcodes/jogos](https://github.com/hrcodes/jogos),
publicado pelo GitHub Pages em **https://hrogamesx.com.br/**.
Tudo o que entra aqui fica público; não coloque dado pessoal nem segredo. Exceção: o
contato do Helder (WhatsApp, Instagram, LinkedIn, e-mail) na página inicial, que virou portfólio de
vendas (decisão dele, 2026-11-29). Também a foto dele (`img/helder.jpg`) e o preço: **a partir de
R$ 79,90**, com 3 fases e um chefão garantidos; jogo maior, sob consulta (decisão dele, 2026-12-02).

- Cada `index.html` vira um link: `https://hrogamesx.com.br/<caminho da pasta>/`.
- A página inicial (`index.html` na raiz) lista os jogos; ao publicar um novo, o card dele entra em
  primeiro, com a etiqueta NEW (em todos, menos nos personalizados; decisão do Helder, 2026-12-24). No celular, o novo fica grande e os outros lado a lado; no computador, os outros
  empilhados à direita. "Jogar agora" é o botão principal
  (tocar em qualquer parte do card também joga) e "Ver vídeo" o secundário. No celular, o recado do criador vira uma linha.
- Abertura animada (2026-12-02): um bonequinho acha o controle no chão, aperta o botão e o site abre em círculo
  atrás dele; ele se assusta e cai. Até 5 s; clique, tecla ou rolagem pula. Não toca na volta de um jogo nem para
  quem pede menos movimento no aparelho. Tudo em SVG/CSS no `index.html` (`ab-*`), sem biblioteca.
  Com sons (passos, pegar o controle, plim, fumaça) feitos na hora, sem arquivo. O navegador só libera som depois de um
  toque: quando bloqueia, a abertura segue muda (sem botão, decisão do Helder); pular com um toque ainda faz o "puf".
- Seções, nesta ordem (decisão do Helder, 2026-12-24): "Jogos personalizados" (o que mais dá dinheiro), "Jogos em destaque" (começam grátis, jogo completo
  por R$ 4,90) e, por último, "100% grátis". O preço aparece uma vez, na frase da seção, e os cards não dizem quantas fases são grátis: os jogos têm
  tamanhos diferentes. Todo joguinho 100% grátis abre e já
  joga, sem cadastro, com recorde salvo no aparelho; tem o botão "Desafiar um amigo", que manda a pontuação com o link; e no fim da partida
  destaca o quadro "Conheça nossos outros jogos", com fotos, que leva ao site (o principal), e um convite discreto para um jogo pago.
- Recado do criador (2026-12-02): card de uma linha só com foto, "Recado do criador", "Oi, eu sou o
  Helder!", o convite "Quer um jogo desses com a sua cara ou com a cara de quem você ama?" e o botão
  "🎮 Quero o meu" (texto mais humano, 2026-12-02) — sem a apresentação e sem a setinha; quem quer ver o jogo
  primeiro não precisa ler quem eu sou. O botão abre uma janela (`<dialog id="encomenda">`) que começa pela
  apresentação (foto, "Olá, meu nome é Helder!", "Sou especialista e líder em desenvolvimento de sistemas há mais de 20 anos", não "dev";
  2026-12-03) e segue com preço, passos, temas (Aniversário, Namoro, Família, Time do trabalho, Escola, Empresa,
  Clientes) e os contatos.
- Analytics (2026-12-02): **Umami Cloud** (plano Hobby, grátis; sem cookie, então sem banner de
  consentimento). O script fica no `<head>` da vitrine e de cada jogo — ao publicar um jogo novo, copie a
  mesma linha. Cliques medidos com `data-umami-event` (abriu encomenda, WhatsApp, Instagram/LinkedIn/E-mail,
  `Jogar: <jogo>`, `Vídeo: <jogo>`). Painel em cloud.umami.is.
  A tag leva `data-domains="hrcodes.github.io"` (abrir local não conta) e `data-exclude-search`/`-hash`
  (nada de `?nome=` ou `#...` vai para o Umami — regra: nunca dado pessoal em URL). O script é carregado
  do CDN do Umami, sem SRI (o Umami atualiza o arquivo); risco aceito por ser site sem login. Sem aviso
  no rodapé (decisão do Helder, 2026-12-02: sem cookie e sem dado pessoal, não é obrigatório).
- Fases (2026-12-02): cada jogo manda `<Jogo> F<n>: começou`, `perdeu` e `venceu` (com fase e modo) — mostra
  até onde as pessoas chegam e onde travam. Tentar de novo depois de perder não conta como novo começo. Em
  jogo novo: uma função `conta(acao)` igual à dos outros dois. A Capivara Street, que tem 1000 fases, só conta marcos
  (`Capivara: passou da fase 1, 3, 5, 10, 20, 50, 100…`), para não gastar a cota de eventos do plano grátis.
- Direcional de celular (2026-12-02): `comum/joystick.js`, o mesmo para todos os jogos — bolinha que nasce onde o
  dedo encosta, em vez de botões de seta. Jogo novo com movimento usa ele.
- Cartão do link (2026-12-03): foto, título e descrição que aparecem ao mandar o site no WhatsApp são as tags `og:` do
  `<head>`. A foto `img/compartilhar.jpg` é uma captura de 1200x630 de `img/compartilhar.html`; refaça ao lançar jogo novo e
  aumente o `?v=` da imagem. Cada jogo tem o seu cartão: as mesmas tags no `index.html` dele e a foto
  `img/compartilhar-<pasta>.jpg`, captura de `img/compartilhar-jogo.html#<pasta>`. Jogo novo: crie a seção dele ali.
- Convite do final (2026-12-03): `comum/convite.js`, igual em todos os jogos. Quem zera vê "Parabéns! Você chegou ao
  final!" e onde clicar no site ("Quero o meu") para pedir o próprio jogo. Jogo novo: inclua o script e chame
  `Convite.mostra(...)` na tela final. Mudou a faixa "Quero o meu" da vitrine? Mude o desenho dela aqui também.
- Marca d'água (2026-12-26): `comum/marca.js`, em todos os jogos: logo e hrogamesx.com.br embaixo, à esquerda, para todo print mostrar
  de onde é. Força média, aprovada pelo Helder; não recebe toque. Jogo novo: inclua o script no fim do `<body>` e deixe esse canto
  livre (as opções de lugar estão no arquivo). O app Android da Batalha ainda não tem.
- Tela cheia (2026-12-27): `comum/tela-cheia.js`, em todos os jogos: ícone no canto de cima à direita que liga e desliga a tela cheia;
  `data-junto` diz quais botões do jogo ocupam esse canto no celular, e o ícone vai para o lado deles. No iPhone, que não deixa página em
  tela cheia, o ícone mostra os passos para pôr o jogo na Tela de Início. Cada jogo tem `manifest.webmanifest` e `icone-*.png` próprios
  (recortes da arte em `img/`, feitos com `python3 ferramentas/icones-jogos.py`), então o ícone instalado é o do jogo.
- Testes da vitrine e do direcional: `node --test tests/` na raiz.
- Card com vídeo (2026-11-29, Piscina do Douglinhas): prévia muda em loop (mp4 pequeno, não GIF) e
  botão "▶ Ver vídeo" que abre o vídeo completo com som numa janela — só baixa no clique; em pé no
  celular, deitado no PC. Os arquivos ficam na pasta do jogo (`<jogo>/video/saida/`). Um só player
  (`<dialog id="video">`) para todos os cards: cada card diz a pasta em `data-video`.

## HRO Games X: app pelo navegador e venda no site (2026-12-22)

- **Marca:** o site se chama HRO Games X. Instagram [@hrogamesx](https://www.instagram.com/hrogamesx/), YouTube
  [@HROGAMESX](https://www.youtube.com/@HROGAMESX) e e-mail hrogamesx@gmail.com na janela da encomenda; WhatsApp e LinkedIn
  continuam os do Helder. As fotos do cartão do link (`img/compartilhar*.jpg`) ainda mostram o nome antigo: refaça a captura
  de `img/compartilhar.html` e `img/compartilhar-jogo.html#<pasta>` e aumente o `?v=`.
- **Instalar como app (PWA):** `manifest.webmanifest` (site HRO Games X) e `batalha-das-torres/manifest.webmanifest` (o jogo
  sozinho, com o ícone do app Android). `comum/instalar.js` registra o `sw.js` e liga o botão "📲 Instalar no celular":
  no Android abre o pedido do Chrome; no iPhone mostra os passos (Compartilhar > Adicionar à Tela de Início); aberto como app,
  some. O `sw.js` busca na rede primeiro e guarda cópia de tudo (menos vídeo e APK), então o jogo abre sem internet.
  Ícones: `python3 ferramentas/icones.py Fredoka-Bold.ttf`.
- **Venda protegida no site (Batalha das Torres):** a página carrega `src/logica-site.js` (gerado por
  `node ferramentas/monta-logica-site.mjs`), que só tem as fases 1 a 20 e não tem o gerador. As fases 21 a 100 ficam no
  Supabase (projeto **hro-games**, tabela `batalha_fases`) e o próprio banco só entrega para quem está em
  `batalha_compradores`. `src/loja-site.js` faz a entrada (Google ou qualquer e-mail com senha; esqueci a senha manda um código pelo Gmail do HRO Games X), pede o link de pagamento à função
  `pagamento-criar` e espera o aviso do Mercado Pago (`pagamento-aviso`) liberar. Código das funções e do banco em
  `servidor/supabase/`. A compra só aparece com `jogos.venda_aberta = true`.
  - Limite: o `src/logica.js` completo ainda está neste repositório público (o app Android usa). Proteção total exige
    levar o código dos jogos para um repositório privado.
  - No app Android nada disso entra: o `monta-www.js` tira o PWA, a loja do site e o Supabase, e usa o `logica.js` completo.

## Jogos

| Jogo | Pasta | Status |
|---|---|---|
| Piscina do Douglinhas | `piscina-do-douglinhas/` | completo (5 fases) |
| Julia-Naruta | `julia-naruta/` | completo (2026-11-30): história dos amigos, 5 fases com 5 chefes e o final; vídeo de propaganda |
| Barquinho 3D | `barquinho-3d/` | completo (2026-12-02): 7 fases com o Kraken de chefão, 3 dificuldades, uma vida só, save, poderes e moedas; vídeo de propaganda; Three.js guardado na pasta |
| Batalha das Torres | `batalha-das-torres/` | completo (2026-12-12): estratégia de ligar castelos, 100 fases (8 à mão + 92 geradas) em 10 mundos, ajuda uma vez por fase, torres, artilharia, tanques e aviões; vídeo de propaganda; Three.js guardado na pasta |
| Ataque dos Monstros | `ataque-dos-monstros/` | completo (2026-12-24): os brinquedos protegem o sono da criança; 30 fases, 15 monstros e o Rei Papão; 10 grátis e o resto pago, com as fases pagas fora deste repositório; vídeo de propaganda |
| Torre | `torre/` | completo (2026-12-24): 100% grátis; empilhar andares com um toque, sem fim, com "Desafiar um amigo" |
| Capivara Street | `capivara-street/` | completo (2026-12-26): 100% grátis; atravessar a rua até a família, 1000 fases, uma novidade a cada 100 (trem, rio, moto, semáforo, chuva, neblina, jacaré, ambulância), com "Desafiar um amigo"; pasta gerada fora deste repositório, não edite à mão |
| Cobra | `cobra/` | completo (2026-12-26): a cobrinha ultrarrealista; 6 terrenos grátis, liberados jogando, e 8 Lendárias pagas (uma por R$ 4,90 ou todas por R$ 19,90), que ficam aqui trancadas; pasta gerada fora deste repositório, não edite à mão |

**Julia-Naruta** — prévia do vídeo de propaganda ([em pé](julia-naruta/video/saida/propaganda.mp4) · [deitado](julia-naruta/video/saida/propaganda-16x9.mp4)):

![Prévia do vídeo da Julia-Naruta](julia-naruta/video/saida/previa.gif)

## Licença

© 2026 Helder Oliveira. Todos os direitos reservados — ver [LICENSE](LICENSE). O rodapé da página inicial diz o mesmo.

## Ninja das Sombras (2026-12-29)

`ninja-das-sombras/` é gerado por `ferramentas/site.mjs` do jogo (repositório privado); não edite aqui. Fases 1 a 5 grátis; as pagas (regras e
textos) ficam no banco, na tabela `ninja_fases`, e só chegam a quem comprou. O `sw.js` não guarda os chefões, que são grandes.
