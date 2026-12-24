# Ataque dos Monstros — 2026-12-23 e 24
**Objetivo:** transformar o protótipo Ataque dos Tomates num jogo ensinado, com tema próprio e 30 fases.  **Modo:** passo a passo.  **Branch/PR:** `feat/monstros-do-quarto`.

## Feito
- Visual "noite iluminada"; bonecos prontos em `src/modelos.js`, gerados por `oficina/`
- 30 fases e 15 monstros com jeitos próprios, um novo a cada 2 fases; Rei Papão na 30 (`src/fases.js`, `src/tema.js`, `src/logica.js`)
- Barra de vida nos monstros feridos; barra com número no chefão
- Ajudas (Poção Soneca, Super Rolha) e brinquedos com limite por fase (Robô, Lanterna, Foguete)
- Historinhas de abertura e de final, e o susto da criança quando um monstro chega na cama (`src/animacoes.js`)
- Tela de pagar com o monstro da fase saindo do armário, outros monstros novos atrás e os motivos para continuar (a partir da 11)
- Tutorial toda vez que se entra na fase 1 e uma lição curta para cada presente (fases 2, 4, 6, 10 e 16)
- Abajur, Soldadinho e Urso evoluem a cada 5 fases, no visual e nos números, até a versão final nas fases 23 a 25 (`oficina/enfeites.js`)
- Menu com os números das 30 fases e os monstros da fase escolhida em cima, trava a partir da 11 (`src/loja.js`), "Vire o celular"
- Venda de verdade (R$ 4,90): login, pagamento no Mercado Pago e liberação, em `comum/loja-conta.js` e `comum/loja-tela.js`, para os próximos jogos usarem também
- Parte paga fora deste repositório: as fases 11 a 30, os monstros novos e os níveis finais só chegam do banco, para quem comprou
- Vídeos em pé e deitado, prévia, card NEW na vitrine e foto do link

## Não feito / pendente
- Compra com dinheiro real: o fluxo foi testado com pagamento simulado
- Teste em celular real
- Estorno não tira o acesso, link de pagamento sem validade e trava de adulto só no pagamento: já era assim nos outros jogos, vale resolver nos três
- As telas (girar o celular, pular a historinha) foram conferidas no navegador, mas não têm teste automático no repositório

## Decisões tomadas
- Do Helder: nome, tema, monstros, estilo, 30 fases, monstro novo a cada 2, ajudas com limite, historinhas, R$ 4,90, tutorial toda vez que se entra na fase 1, evolução a cada 5 fases
- Do Helder em 24/12: pagamento ligado já no lançamento
- Desta execução: 10 fases grátis; Aranha no lugar do Saci (criança negra do folclore como alvo de tiro não cairia bem)

## Testes
- `node --test ataque-dos-monstros/tests/*.test.js`: 82 passaram, 0 falharam (sem a parte paga: 39 passaram, 43 puladas). `node --test tests/*.test.js`: 56 passaram, 0 falharam
- Compra inteira no Chrome, com banco e pagamento simulados, em 844×390 e 1366×700
- No banco de verdade: visitante e conta sem compra não leem a parte paga; comprador lê; ninguém se libera sozinho
- Robô, 24 a 30 partidas por fase: o atento vence de 67% (fase 30) a 100%; o mediano cai de 100% no começo para 38% na 30
- No Chrome sem placa de vídeo: tutorial por toques em 667×375, historinhas quadro a quadro, giro do celular, fase 24 vencida pelo robô, as 5 lições por toque, memória estável

## Revisão e segurança
- `code-reviewer`: 6 achados, todos corrigidos (partida rodando com o celular em pé, derrota no mesmo instante em que o chefão cai, Bruxa anulada pelo Urso, Super Rolha sem efeito no Foguete, menu parado na fase vencida, este relatório velho)
- `code-reviewer`, segunda leva (lições e evolução): 6 achados leves ou médios, corrigidos
- `code-reviewer`, terceira leva (susto e menu): 8 achados; 7 corrigidos e 1 mantido de propósito (o Fantasminha não entra na lista do menu, porque é o mesmo boneco do Fantasma)
- `code-reviewer`, quarta leva (venda e vitrine): 7 achados, corrigidos. Os maiores: a janela fechava antes de salvar a senha nova, e "Já comprei" sumia com a venda fechada
- `security`: nada bloqueia; o e-mail do comprador ficava no endereço ao voltar do pagamento, corrigido. O que já existia está em "Não feito"

## Custo
- nenhum custo mensal novo; só a taxa do Mercado Pago por venda

## Para o Helder decidir
- fazer uma compra real; tratar estorno nos três jogos
