// Regras do pagamento, sem banco nem rede (testadas em tests/estorno.test.js).

// qual pagamento conferir e com que número a assinatura foi feita (na contestação, é o id dela, não o do pagamento)
export function leAviso(corpo, busca) {
  const tipo = corpo?.type || busca.get("type") || busca.get("topic");
  const daUrl = busca.get("data.id") || busca.get("id") || "";
  const doCorpo = String(corpo?.data?.id || "");
  const id = tipo === "topic_chargebacks_wh" ? String(corpo?.data?.payment_id || "") : tipo === "payment" ? doCorpo || daUrl : "";
  return /^\d+$/.test(id) ? { id, assinado: daUrl || doCorpo } : null;
}

// em disputa a pessoa ainda joga; contestação que o vendedor ganhou (reimbursed) vale como venda
export const vale = (status, detalhe) => status === "approved" || status === "in_mediation" || (status === "charged_back" && detalhe === "reimbursed");

// o que gravar. "antes" é o que o banco já tinha: aprovado uma vez, o preço de hoje não importa mais
export function avalia(pg, antes, preco, agora = new Date()) {
  const pagou = Number(pg.transaction_amount) + 0.001 >= Number(preco) && pg.currency_id === "BRL";
  const jaAceito = antes?.aprovado_em || null, libera = vale(pg.status, pg.status_detail) && (!!jaAceito || pagou);
  const recebido = pg.transaction_details?.net_received_amount;
  return {
    libera,
    grava: {
      status: pg.status, detalhe: pg.status_detail ?? null, valor: pg.transaction_amount,
      liquido: recebido == null ? null : Math.max(0, Number(recebido) - (pg.status === "approved" ? Number(pg.transaction_amount_refunded || 0) : 0)),
      aprovado_em: jaAceito || (libera ? pg.date_approved || agora.toISOString() : null),
    },
  };
}
