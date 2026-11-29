# Vídeo de propaganda + música tema — 2026-11-29
**Objetivo:** vídeo vertical de 30 s, animado, só com letreiros (a voz entra depois), com música
8-bit; e uma música tema gamer + piscina/praia para o jogo.  **Modo:** passo a passo.
**Branch/PR:** sem commit ainda (aguardando o Helder).

## Feito
- Música tema "surf de sprint" (`src/musica.js`): 128 BPM, 16 compassos = 30 s, 2 quadradas +
  triângulo + ruído (som de console antigo), escrita como texto e sintetizada no código.
- Música no jogo (`src/main.js`, `index.html`): loop no menu/jogo/cenas; cala pausado, no fim de
  jogo e com SOM: NÃO. Começa no primeiro toque/tecla (regra do navegador).
- Vídeo (`video/`, Remotion): 1080×1920, 30 s, `video/saida/propaganda.mp4` (~14 MB).
  Gameplay real: o robô dos testes joga no Chrome sem janela (`video/scripts/capturar.mjs`).
  Efeitos: letras com mola, corte com flash + soco de zoom + glitch, tremor e "POW!/HOTFIX!/
  CORRIGIDO!" nos eventos reais do jogo, alerta vermelho no chefão, splash com gotas, confete e
  "JOGUE AGORA!" no prato final. Cortes no tempo da música.
- Ganchos só com `?debug`: `S.inputOverride` e `__pdd.update/draw/setMode` (para a captura).

## Não feito / pendente
- Locução: fica para depois (pedido do Helder). Os letreiros deixam a parte de baixo livre.
- Não dá para eu ouvir a música: conferida por espectrograma, volume (-1,8 dB de pico) e testes.
  Precisa do ouvido do Helder.

## Decisões tomadas
- Mesma música no jogo e no vídeo, gerada pelo mesmo código (sem arquivo de áudio no jogo).
- Remotion só em `video/` (ferramenta local); o jogo continua sem build e sem biblioteca. Por isso
  não chamei o architect.
- Quadros capturados e o .wav ficam fora do git (refazer com `npm run tudo`); o .mp4 final entra.

## Testes
- `node --test tests/` → 111 passaram, 0 falharam (8 novos em `tests/musica.test.js`).
- `npx tsc --noEmit` em `video/` → sem erros.
- Jogo aberto no Chrome sem janela: 1 fonte de música criada depois da 1ª tecla, 0 erros na página.

## Revisão e segurança
- code-reviewer, corrigidos: música seguia tocando com a aba escondida (agora o `blur`/
  `visibilitychange` calam e suspendem o áudio); geração da música saiu do 1º toque e vai para
  logo depois do carregamento; comentário com nome de arquivo errado; aviso no `robot.js` de que
  a captura o injeta no navegador. Reprodutibilidade conferida: `mapa.json` idêntico em 2 rodadas.
- code-reviewer, pendente (aceito): sem teste automático do `musicTick`/`inputOverride` (só da
  regra `deveTocar`); conferido no Chrome sem janela.
- security: nada crítico/alto/médio; sem segredo ou dado pessoal; `npm audit` 0. Corrigido: o
  servidor local da captura caía com URL malformada ou pasta.

## Custo
- Nenhum (tudo local; Remotion é grátis para uso individual).

## Para o Helder decidir
- Ouvir a música e o vídeo; ajustar letreiros/ordem dos cortes se quiser.
- Commitar o `propaganda.mp4` (~14 MB) no repo público ou deixar só local.

---

# Etapa 2: versão deitada + vídeo na página inicial — 2026-11-29
**Objetivo:** vídeo 16:9 e propaganda no card da Piscina em hrcodes.github.io/jogos.  **Modo:** passo a passo.

## Feito
- `video/`: dois layouts no mesmo roteiro (`EM_PE`, `DEITADO` em `src/Propaganda.tsx`); composição
  `PropagandaDeitada` 1920×1080 → `saida/propaganda-16x9.mp4`. Prévia `saida/previa.mp4` (7,5 s,
  mudo, ~400 KB) e capas (`previa.jpg`, `capa-16x9.jpg`, `capa-9x16.jpg`); `npm run tudo` refaz tudo.
- `Jogos/index.html`: card com a prévia em loop (pausa fora da tela, com "reduzir movimento"/economia
  de dados e com a janela aberta) e botão "▶ Ver vídeo" → `<dialog>` com o vídeo com som. A versão é
  escolhida no clique (em pé no celular em pé, deitada no resto) e só baixa nessa hora. Sem
  `<dialog>`, abre o mp4 direto.

## Testes
- Chrome sem janela, PC e celular: prévia toca; versão e capa certas; fechar pausa e a prévia volta;
  arrastar a barra do vídeo e soltar fora não fecha; clique fora fecha; 0 erros.
- `node --test tests/` → 111 passaram; `tsc` do vídeo sem erros.

## Revisão
- code-reviewer, corrigidos: clique-fora fechava ao arrastar a barra; sem `<dialog>` o botão quebrava;
  `<source media>` não reagia ao giro e baixava o 16:9 em navegador sem suporte (agora escolhe no
  clique); capa errada no celular; nome acessível do botão; prévia rodando fora da tela/atrás da
  janela; grid esticando o card vizinho; ✕ cortado em telas médias; ffmpeg e tempos da prévia
  documentados.
- Pendente (aceito): a prévia parada (reduzir movimento) não tem botão próprio para tocar; o vídeo
  completo continua acessível pelo "Ver vídeo".

## Para o Helder decidir
- Commitar juntos `index.html` e **todos** os arquivos de `piscina-do-douglinhas/video/saida/`
  (sem eles a página dá 404 no Pages). São ~28 MB de vídeo no repo público; cada novo render
  soma mais ao histórico.
