# Barquinho 3D

Jogo 3D de navegador: o pato capitão desvia do que aparece no mar até a chegada.
Jogar: https://hrogamesx.com.br/barquinho-3d/

## Decisões (2026-12-02)
- 7 mares, cada um mais difícil, com coisas que se movem. Fácil, médio e impossível mudam a velocidade do barco;
  o impossível tem obstáculos difíceis desde a fase 1.
- Uma vida só: bateu, afundou. Há um save no meio da fase (some ao fechar a página).
- Superpoderes no caminho: escudo (cinturão de escudinhos, segura uma batida), invencível (estrelinhas em volta, 6 s) e ímã de moedas.
- O 7º mar termina numa luta contra o Kraken: desvie da tinta e das patadas e atire (botão ou Espaço) quando ele
  baixar a guarda; fechado, ele defende. Às vezes aparece um escudo. Afundar recomeça só a luta.
- Pontuação: moedas de cada fase e o total no final (da última vez que chegou em cada uma).

## Como é feito
- `src/logica.js`: regras, sem desenho. O mapa de cada fase e dificuldade é sempre o mesmo.
- `src/clima.js` (cores de cada fase), `src/modelos.js` (peças 3D por código), `src/mar.js` (céu e água),
  `src/kraken.js` (o chefão), `src/main.js` (jogo, telas, som).
- `lib/three-0.170.0.min.js`: Three.js, biblioteca gratuita de 3D (MIT), guardada aqui. Para refazer: `esbuild` 0.28, `--bundle --minify --format=iife --global-name=THREE`.
- A nitidez baixa sozinha em aparelho lento.
- Mudou um arquivo de `src/`? Aumente o `?v=` no `index.html`.
- Testes: `node --test barquinho-3d/tests/`. Um robô joga as 21 combinações e precisa vencer todas
  sem bater. Mudou a geração dos mapas? Rode `node barquinho-3d/scripts/sementes.js`.

## Venda no site (R$ 4,90: 7º mar + modos Médio e Impossível)
- Os mares 1 a 6 do Fácil são grátis. O 7º (Kraken) e os modos Médio e Impossível chegam do Supabase (`barquinho_fases`, número 7) só para quem está em `barquinho_compradores`.
- O site carrega `src/logica-site.js`, gerado por `node ferramentas/monta-barquinho-site.mjs` (sem a fase 7, sem os modos pagos, sem os sorteios deles e sem a força do Kraken). Os testes usam o `logica.js` completo.
- Mudou o `logica.js`? Rode o monta e grave de novo a linha 7 do banco com `pago()` do mesmo arquivo.
- Loja: `src/loja-site.js` (conta, banco e pagamento) e `src/loja-tela.js` (tela; a trava para adultos é só dos links das redes sociais). Banco: `servidor/supabase/migrations/20261223_barquinho.sql`.
- A venda só aparece com `jogos.venda_aberta = true` (slug `barquinho`). Liberar de presente: linha em `barquinho_compradores` com o e-mail e origem "presente".
