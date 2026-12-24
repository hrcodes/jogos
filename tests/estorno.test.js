// Estorno e contestação: regras do servidor (pagamento-aviso/regras.mjs) e o que o jogo faz (comum/devolucao.js).
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), regras = import('../servidor/supabase/functions/pagamento-aviso/regras.mjs');
const { devolvido } = require('../comum/devolucao.js'), pg = m => ({ status: 'approved', status_detail: 'accredited', transaction_amount: 4.9, currency_id: 'BRL', date_approved: '2026-12-01T00:00:00Z', transaction_details: { net_received_amount: 4.65 }, ...m });

test('aviso: pagamento e contestação levam ao pagamento certo; o resto é ignorado', async () => {
  const { leAviso } = await regras, u = q => new URLSearchParams(q);
  assert.deepEqual(leAviso({ type: 'payment', data: { id: '12' } }, u('data.id=12&type=payment')), { id: '12', assinado: '12' }); assert.deepEqual(leAviso({}, u('topic=payment&id=12')), { id: '12', assinado: '12' });
  assert.deepEqual(leAviso({ type: 'topic_chargebacks_wh', data: { id: 233000061680860000, payment_id: 81 } }, u('data.id=233000061680860001')), { id: '81', assinado: '233000061680860001' });
  for (const [c, q] of [[{ type: 'plan', data: { id: 1 } }, ''], [{ type: 'payment', data: { id: '1/../x' } }, ''], [{ type: 'topic_chargebacks_wh', data: { id: 5 } }, ''], [null, '']]) assert.equal(leAviso(c, u(q)), null);
});
test('quem fica com o acesso: aprovado, em disputa e contestação ganha; devolvido, contestado e Pix vencido não', async () => {
  const { avalia } = await regras, antes = { aprovado_em: '2026-12-01T00:00:00Z' }, l = (status, status_detail) => avalia(pg({ status, status_detail }), antes, 4.9).libera;
  assert.ok(l('approved')); assert.ok(l('in_mediation')); assert.ok(l('charged_back', 'reimbursed')); assert.ok(l('approved', 'partially_refunded'));
  for (const s of [['refunded', 'refunded'], ['charged_back', 'settled'], ['charged_back', 'in_process'], ['cancelled', 'expired'], ['pending']]) assert.equal(l(...s), false, s.join());
});
test('preço: só entra pagando o valor de hoje, mas quem já foi aceito não perde se o preço subir', async () => {
  const { avalia } = await regras; assert.equal(avalia(pg({ transaction_amount: 1.99 }), null, 4.9).libera, false); assert.equal(avalia(pg({ transaction_amount: 1.99 }), null, 4.9).grava.aprovado_em, null); assert.equal(avalia(pg({ currency_id: 'USD' }), null, 4.9).libera, false);
  assert.equal(avalia(pg({ transaction_amount: 1.99 }), { aprovado_em: 'x' }, 4.9).libera, true); const a = avalia(pg(), null, 4.9); assert.deepEqual([a.grava.aprovado_em, a.grava.liquido], ['2026-12-01T00:00:00Z', 4.65]); assert.equal(avalia(pg({ transaction_amount_refunded: 2 }), null, 4.9).grava.liquido.toFixed(2), '2.65');
});

function jogo({ fases = [], pagos = [], liberado = false, caiu = '', agora = 1000, caixa = new Map() } = {}) {
  const r = { limpou: 0, recarregou: 0, avisou: 0, caixa }, w = { performance: { now: () => agora }, location: { reload: () => r.recarregou++ }, localStorage: { getItem: k => caixa.get(k) ?? null, setItem: (k, v) => caixa.set(k, v), removeItem: k => caixa.delete(k) } };
  new Function('window', ler('comum/devolucao.js'))(w); const resp = (t, data) => caiu === t ? { data: null, error: {} } : { data, error: null };
  const sb = { from: t => ({ select: () => ({ limit: async () => resp('fases', fases), eq: async () => resp('pagamentos', pagos) }) }) };
  r.fim = w.Devolucao.confere({ sb, jogo: 'j', tabela: 'j_fases', liberado: () => liberado, limpa: () => r.limpou++ }, () => r.avisou++); return r;
}
const DEVOLVIDO = [{ status: 'refunded' }];
test('devolveu: o aparelho perde a parte paga, recarrega e avisa uma vez só', async () => {
  const a = jogo({ pagos: DEVOLVIDO, liberado: true }); assert.equal(await a.fim, 'tirou'); assert.deepEqual([a.limpou, a.recarregou, a.avisou], [1, 1, 0]);
  const b = jogo({ pagos: DEVOLVIDO, caixa: a.caixa }); assert.equal(await b.fim, 'avisou'); assert.equal(b.avisou, 1); const c = jogo({ pagos: DEVOLVIDO, caixa: a.caixa }); assert.equal(await c.fim, 'visto'); assert.equal(c.avisou, 0);
  const d = jogo({ pagos: DEVOLVIDO, liberado: true, agora: 60000 }); await d.fim; assert.deepEqual([d.limpou, d.recarregou], [1, 0], 'não corta a partida');
  await jogo({ fases: [1], pagos: DEVOLVIDO, caixa: a.caixa }).fim; assert.equal(a.caixa.size, 0, 'comprou de novo: uma próxima devolução avisa outra vez');
});
test('quem pagou nunca perde o jogo por queda de internet, login vencido ou Pix vencido', async () => {
  for (const c of [{ caiu: 'fases' }, { caiu: 'pagamentos' }, {}, { pagos: [{ status: 'cancelled' }] }, { pagos: [{ status: 'in_mediation' }] }, { fases: [1], pagos: DEVOLVIDO }]) { const j = jogo({ liberado: true, pagos: DEVOLVIDO, ...(Object.keys(c).length ? {} : { pagos: [] }), ...c }); await j.fim; assert.deepEqual([j.limpou, j.recarregou, j.avisou], [0, 0, 0], JSON.stringify(c)); }
  assert.ok(devolvido({ status: 'charged_back', detalhe: 'settled' })); assert.ok(!devolvido({ status: 'charged_back', detalhe: 'reimbursed' }));
});
test('os três jogos pagos conferem a devolução, e a tela de compra diz o prazo', () => {
  for (const [p, loja, texto] of [['batalha-das-torres', 'src/loja-site.js', 'batalha-das-torres/src/loja-site.js'], ['barquinho-3d', 'src/loja-site.js', 'barquinho-3d/src/loja-site.js'], ['ataque-dos-monstros', 'comum/loja-conta.js', 'comum/loja-tela.js']]) {
    const h = ler(`${p}/index.html`); assert.ok(h.indexOf('comum/devolucao.js') > 0 && h.indexOf('comum/devolucao.js') < h.indexOf(loja), p); assert.match(ler(texto), /Devolvemos em até 7 dias/); }
});
