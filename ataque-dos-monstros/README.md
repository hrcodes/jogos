# Ataque dos Monstros

Jogo 3D de navegador: os brinquedos protegem o sono da criança dos monstros que saem do armário.
Evolução do protótipo "Ataque dos Tomates" (branch `feat/ataque-dos-tomates`), com tema, visual e fases novos.

- **30 fases, 15 monstros**: a cada 2 fases estreia um, cada um com seu jeito (a lista está em `src/tema.js`). Na fase 30,
  o chefão: Rei Papão. Quando ele cai, os outros fogem e a fase está vencida.
- **Vida à vista**: todo monstro machucado mostra a barra de vida; o chefão tem barra grande com número.
- **Brinquedos**: Abajur, Soldadinho e Urso, à vontade. Robô (fase 6), Lanterna (10) e Foguete (16) têm limite de 1 ou 2 por fase.
- **Evolução**: os três de sempre sobem um nível a cada 5 fases, com uma peça nova no corpo (Abajur desde a 3, Soldadinho a 4,
  Urso a 5), até Lustre, Capitão e Cavaleiro nas fases 23 a 25. Os monstros acompanham: mais numerosos e mais rápidos.
- **Dicas**: a pausa mostra para que serve cada brinquedo e ajuda da fase; no PC, passar o mouse também mostra (no toque não, porque cobria o jogo); os textos são `dica` em `src/tema.js`.
- **Ajudas**, 1 por fase (2 mais para o fim): Poção Soneca (fase 2, monstros lentos) e Super Rolha (fase 4, dano em dobro).
- **Historinhas**: a criança indo dormir, antes da fase 1; o Rei derrotado e a manhã, depois da 30; e o susto da criança
  quando um monstro chega na cama. Dá para pular.
- **Menu**: os números das 30 fases; ao tocar num, aparecem em cima os monstros que podem vir nela (até nas que ainda não abriram).
  Abrem conforme a pessoa vence, e as do jogo completo têm cadeado.
- **Tutorial** sempre que se entra na fase 1 (dá para pular; ao tentar de novo depois de perder, vai direto). Cada presente
  tem a sua lição curta na fase em que chega: 2, 4, 6, 10 e 16.
- **Celular deitado**: em pé, aparece "Vire o celular" e o jogo pausa.
- **Trava**: 10 fases grátis; da 11 em diante, jogo completo (R$ 4,90). Na tela de pagar, o monstro da fase
  escolhida sai do armário (a Múmia, para quem vence a 10), com outros monstros novos atrás.

## Arquivos

| Arquivo | O que é |
|---|---|
| `src/fases.js` | **Gerado** (ver "Venda"): as 10 fases grátis e, das outras, só o que o menu mostra |
| `src/tema.js` | números, textos e cores |
| `src/logica.js` | as regras, sem desenho |
| `src/tutorial.js` | as lições da fase 1 e dos presentes |
| `src/loja.js` | a trava, e onde entra a parte paga (a janela de conta e compra é `../comum/loja-conta.js` e `../comum/loja-tela.js`) |
| `src/progresso.js` | até onde a pessoa chegou e para onde vai |
| `src/animacoes.js` | as historinhas |
| `src/cenario.js`, `src/main.js`, `src/som.js` | desenho, telas, toques e sons |
| `src/modelos.js` | bonecos prontos. **Gerado**: mude em `oficina/` e rode `node ataque-dos-monstros/oficina/gera.mjs` |

Mudou um arquivo de `src/`? Aumente o `?v=` dele no `index.html`.

## Testar

- `node --test ataque-dos-monstros/tests/*.test.js` (um robô joga as 30 fases, 12 vezes cada). Os testes das fases pagas
  procuram o `pago.json` do repositório privado (ou o caminho em `MONSTROS_PAGO`); sem ele, são pulados.
- Local: `python3 -m http.server` na raiz do repositório. As 10 grátis abertas; `?trava` mostra como fica no site; `?demo=1` a `6` monta uma cena.
- Um arquivo só, para abrir com dois cliques no PC: `node ataque-dos-monstros/oficina/previa.mjs <arquivo.html> [pago.json]`.

## Venda

R$ 4,90, uma vez só, por conta (Google ou e-mail), no mesmo esquema do Barquinho 3D: Supabase **hro-games** e Mercado Pago.

- **O que é pago não está aqui.** As ondas das fases 11 a 30, os números dos monstros novos e os níveis 4 a 6 dos brinquedos
  ficam na tabela `monstros_fases`, e o banco só entrega para quem está em `monstros_compradores`.
- **Quem libera** é a função `pagamento-aviso`, depois de conferir o pagamento no Mercado Pago. Código em `servidor/supabase/`.
- **Mudar uma fase paga:** a fonte está no repositório privado (`Ideias/brinquedos-x-monstros/fonte-paga/`, com passo a passo no `LEIA.md`).
- **Ligar ou desligar:** `venda_aberta` na linha `monstros` da tabela `jogos`. Desligada, a tela diz "Em breve".

Vídeo de propaganda: ver `video/README.md`.
