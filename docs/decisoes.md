# Decisões

## ADR 1: Compra devolvida tira o acesso (2026-12-24)

**Contexto.** Estorno ou contestação não tirava o acesso, e não dava para separar as vendas com mais de 7 dias.
Vale para Batalha, Barquinho e Monstros. Sem rotina agendada e sem custo novo.

**Decisão.**
- `pagamentos` ganha `aprovado_em` (só com valor aceito), `liquido`, `detalhe` e `mp_em` (aviso atrasado não desfaz o mais novo).
- `pagamento-aviso` aceita os avisos `payment` e `topic_chargebacks_wh` e sempre confere na API do Mercado Pago.
- Um pagamento vale se está `approved`, `in_mediation` ou `charged_back` com `reimbursed`. Só devolução tira o acesso (`refunded`, ou `charged_back`
  que o vendedor não ganhou): a compra feita com ele sai de `<jogo>_compradores`; se a pessoa tem outro que vale, fica com ele. Erro devolve 500, e o Mercado Pago tenta de novo.
- O comprador lê só `jogo`, `status` e `detalhe` dos próprios pagamentos.
- O jogo (`comum/devolucao.js`) só limpa a cópia do aparelho se o banco responder, sem erro, que não há compra e que houve devolução.
- `vendas_resumo` é só do dono. Pode tirar = saldo no Mercado Pago - `ate_7_dias` - `em_disputa` - `a_devolver` (pagou, mas o valor não foi aceito).

**Descartado.** Rotina agendada; marcar o comprador em vez de apagar (mexe na regra das fases dos três jogos); consultar o
Mercado Pago a cada abertura (fica de plano B, se o aviso de estorno não chegar).

**Aceito.** Sem internet ou sem login, a cópia do aparelho continua. Estorno parcial mantém o acesso. Cartão pode ser contestado depois dos 7 dias.

**Falta provar.** Uma compra real devolvida, para confirmar que o aviso chega. A contestação não dá para provar assim, e o tópico
"Contestações" precisa ser ligado no painel do Mercado Pago.

## ADR 2: A Cobra vende por item, com os arquivos trancados no site (2026-12-26)

**Contexto.** A Cobra vende 8 Lendárias a R$ 4,90 e o pacote a R$ 19,90. São 6,6 MB de imagens; o Helder não quer custo mensal até haver rentabilidade, e basta dificultar a cópia.

**Decisão.**
- Cada Lendária é um arquivo criptografado no próprio site (AES-GCM). O banco guarda só a chave (`cobra_chaves`), que a RLS entrega a quem tem o item ou "todas".
- A compra é (e-mail, item), em `cobra_compras`. Preço, nome e "à venda" ficam em `cobra_itens`; `preco_min` aceita quem gerou o link antes de um aumento.
- As duas funções de pagamento ganham o mapa `POR_ITEM`; a referência do Mercado Pago passa a ser `cobra|<email>|<item>`. O estorno tira só aquele item. Por item não há boleto (taxa de R$ 3,49).
- `comum/loja-conta.js` e `loja-tela.js` aceitam venda por item; os outros jogos não mudam.
- "Todas" são as 8 de hoje, quem já tem uma paga o pacote cheio, e a Arco-íris só vem no pacote.

**Descartado.** Arquivos no banco ou no Supabase Storage (o tráfego grátis acaba); Railway (o uso incluído já está no fim).

**Aceito.** Quem comprou consegue repassar a chave. Trocar a chave só protege versões novas.
