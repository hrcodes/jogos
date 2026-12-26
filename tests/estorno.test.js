// Estorno e contestação: regras do servidor (pagamento-aviso/regras.mjs) e o que o jogo faz (comum/devolucao.js).
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), regras = import('../servidor/supabase/functions/pagamento-aviso/regras.mjs');
const { devolvido } = require('../comum/devolucao.js'), pg = m => ({ status: 'approved', status_detail: 'accredited', transaction_amount: 4.9, currency_id: 'BRL', date_approved: '2026-12-01T00:00:00Z', transaction_details: { net_received_amount: 4.65 }, ...m });

test('aviso: pagamento e contestação levam ao pagamento certo; o resto é ignorado', async () => {
  const { leAviso } = await regras, u = q => new URLSearchParams(q);
  assert.deepEqual(leAviso({ type: 'payment', data: { id: '12' } }, u('data.id=12&type=payment')), { id: '12', assinado: '12' }); assert.deepEqual(leAviso({}, u('topic=payment&id=12')), { id: '12', assinado: '12' });
  assert.deepEqual(leAviso({ type: 'topic_chargebacks_wh', data: { id: 233000061680860000, payment_id: 81 } }, u('data.id=233000061680860001')), { id: '81', assinado: '233000061680860001' });
  for (const [c, q] of [[{ type: 'plan', data: { id: 1 } }, ''], [{ type: 'payment', data: { id: '12' } }, 'data.id=13'], [{ type: 'payment', data: { id: '1/../x' } }, ''], [{ type: 'topic_chargebacks_wh', data: { id: 5 } }, ''], [null, '']]) assert.equal(leAviso(c, u(q)), null);
});
test('quem fica com o acesso: aprovado, em disputa e contestação ganha; devolvido, contestado e Pix vencido não', async () => {
  const { avalia } = await regras, antes = { aprovado_em: '2026-12-01T00:00:00Z' }, l = (status, status_detail) => avalia(pg({ status, status_detail }), antes, 4.9).libera;
  assert.ok(l('approved')); assert.ok(l('in_mediation')); assert.ok(l('charged_back', 'reimbursed')); assert.ok(l('approved', 'partially_refunded'));
  for (const s of [['refunded', 'refunded'], ['charged_back', 'settled'], ['charged_back', 'in_process'], ['cancelled', 'expired'], ['pending']]) assert.equal(l(...s), false, s.join());
});
test('preço: só entra pagando o valor de hoje, mas quem já foi aceito não perde se o preço subir', async () => {
  const { avalia } = await regras; assert.equal(avalia(pg({ transaction_amount: 1.99 }), null, 4.9).libera, false); assert.ok(!('aprovado_em' in avalia(pg({ transaction_amount: 1.99 }), null, 4.9).grava)); assert.equal(avalia(pg({ currency_id: 'USD' }), null, 4.9).libera, false);
  assert.equal(avalia(pg({ transaction_amount: 1.99 }), { aprovado_em: 'x' }, 4.9).libera, true); const a = avalia(pg(), null, 4.9); assert.deepEqual([a.grava.aprovado_em, a.grava.liquido], ['2026-12-01T00:00:00Z', 4.65]); assert.equal(avalia(pg({ transaction_amount_refunded: 2 }), null, 4.9).grava.liquido.toFixed(2), '2.65');
});
test('aviso atrasado, pendente ou vencido não tira a compra de ninguém nem apaga a data dela', async () => {
  const { avalia, atrasado, devolvido: tira } = await regras, antes = { aprovado_em: '2026-12-01T00:00:00Z', mp_em: '2026-12-01T10:00:00Z' };
  assert.ok(atrasado(pg({ date_last_updated: '2026-12-01T06:59:00.000-03:00' }), antes)); assert.ok(!atrasado(pg({ date_last_updated: '2026-12-01T07:00:00.000-03:00' }), antes), 'reenvio do mesmo'); assert.ok(!atrasado(pg(), null));
  for (const s of ['pending', 'cancelled', 'rejected', 'in_process', 'in_mediation', 'approved']) assert.ok(!tira(s), s); assert.ok(tira('refunded')); assert.ok(tira('charged_back', 'settled')); assert.ok(!tira('charged_back', 'reimbursed'));
  assert.ok(!('aprovado_em' in avalia(pg({ status: 'pending' }), null, 4.9).grava), 'não manda vazio');
  const aviso = ler('servidor/supabase/functions/pagamento-aviso/index.ts'); assert.ok(aviso.indexOf('if (!devolvido(') < aviso.indexOf('.delete()'), 'só apaga depois de confirmar a devolução');
  assert.match(ler('servidor/supabase/migrations/20261225_estorno.sql'), /set aprovado_em = c\.pago_em/, 'vendas antigas entram como aceitas');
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

// a função inteira, com banco e Mercado Pago de mentira
function servidor() {
  const fonte = ler('servidor/supabase/functions/pagamento-aviso/index.ts').replace(/^import .*$/gm, ''), js = require('node:module').stripTypeScriptTypes(fonte);
  const b = { jogos: [{ slug: 'monstros', preco: 4.9 }, { slug: 'ninja', preco: 4.9 }, { slug: 'cobra', preco: 4.9 }], pagamentos: [], monstros_compradores: [], ninja_compradores: [], cobra_compras: [], cobra_itens: [{ item: 'vulcao', preco: 4.9, preco_min: 4.9 }, { item: 'galaxia', preco: 4.9, preco_min: 4.9 }, { item: 'todas', preco: 29.9, preco_min: 19.9 }], mp: {}, cai: '' }; let atende;
  const tabela = t => { let linhas = () => b[t], f = [], op = null; const erro = () => b.cai === t + ':' + (op || 'select') ? {} : null, acha = () => linhas().filter(l => f.every(g => g(l)));
    const q = { select: () => q, eq: (k, v) => (f.push(l => l[k] === v), q), not: (k, _, v) => (f.push(l => (l[k] ?? null) !== v), q), delete: () => (op = 'delete', q),
      maybeSingle: async () => ({ data: acha()[0] || null, error: erro() }), single: async () => ({ data: acha()[0], error: erro() }),
      upsert: async (n, o = {}) => { op = 'upsert'; if (erro()) return { error: {} }; const k = (o.onConflict || 'id').split(','), a = b[t].find(l => k.every(c => l[c] === n[c])); if (!a) b[t].push({ ...n }); else if (!o.ignoreDuplicates) Object.assign(a, n); return { error: null }; },
      then: ok => { const e = erro(), l = acha(); if (op === 'delete' && !e) b[t] = b[t].filter(x => !l.includes(x)); ok({ data: l, error: e }); } }; return q; };
  return regras.then(r => {
    new Function('Deno', 'createClient', 'fetch', 'atrasado', 'avalia', 'devolvido', 'leAviso', 'vale', js)({ env: { get: k => k === 'MP_WEBHOOK_SECRET' ? '' : 'x' }, serve: f => { atende = f; } }, () => ({ from: tabela }), async u => { const p = b.mp[u.split('/').pop()]; return { ok: !!p, json: async () => p }; }, r.atrasado, r.avalia, r.devolvido, r.leAviso, r.vale);
    b.avisa = async (id, mais) => { if (mais) b.mp[id] = pg({ id, external_reference: 'monstros|Mae@x.co', ...mais }); const r2 = await atende(new Request('https://x/f?data.id=' + id, { method: 'POST', body: JSON.stringify({ type: 'payment', data: { id: String(id) } }) })); return [r2.status, await r2.text()]; };
    b.tem = () => b.monstros_compradores.map(c => c.pagamento_id).join(); return b;
  });
}
test('servidor: compra, devolve, compra de novo; quem pagou duas vezes fica com a outra', async () => {
  const b = await servidor(); assert.deepEqual(await b.avisa(1, {}), [200, 'liberado']); assert.equal(b.tem(), '1'); assert.equal(b.monstros_compradores[0].email, 'mae@x.co');
  await b.avisa(1, { status: 'in_mediation' }); assert.equal(b.tem(), '1', 'em disputa ainda joga'); assert.deepEqual(await b.avisa(1, { status: 'refunded' }), [200, 'devolvido']); assert.equal(b.tem(), ''); assert.equal(b.pagamentos[0].status, 'refunded');
  await b.avisa(2, {}); assert.equal(b.tem(), '2'); await b.avisa(3, {}); await b.avisa(2, { status: 'refunded' }); assert.equal(b.tem(), '3', 'religou no outro');
});
test('servidor: pendente, atrasado ou preço antigo não tiram; falha do banco pede para tentar de novo', async () => {
  const b = await servidor(); await b.avisa(1, { date_last_updated: '2026-12-02T00:00:00Z' }); assert.deepEqual(await b.avisa(1, { status: 'pending', date_last_updated: '2026-12-01T00:00:00Z' }), [200, 'atrasado']); await b.avisa(1, { status: 'cancelled', date_last_updated: '2026-12-03T00:00:00Z' }); assert.equal(b.tem(), '1');
  b.jogos[0].preco = 9.9; await b.avisa(1, { date_last_updated: '2026-12-04T00:00:00Z' }); assert.equal(b.tem(), '1', 'preço subiu'); await b.avisa(5, { external_reference: 'monstros|outro@x.co' }); assert.equal(b.tem(), '1', 'valor velho não compra'); b.jogos[0].preco = 4.9;
  b.cai = 'monstros_compradores:delete'; assert.equal((await b.avisa(1, { status: 'refunded', date_last_updated: '2026-12-05T00:00:00Z' }))[0], 500); assert.equal(b.tem(), '1'); b.cai = ''; assert.equal((await b.avisa(1))[1], 'devolvido', 'na segunda vez conclui'); assert.equal(b.tem(), '');
  b.cai = 'pagamentos:upsert'; assert.equal((await b.avisa(6, {}))[0], 500); assert.equal((await b.avisa(99))[0], 502, 'número que não existe'); assert.equal(b.tem(), '');
});
test('voltou do pagamento já com o jogo aberto: confere a devolução; e o app Android não leva isso', () => {
  for (const f of ['batalha-das-torres/src/loja-site.js', 'barquinho-3d/src/loja-site.js', 'comum/loja-conta.js']) assert.match(ler(f), /if \(!liberado && \/\[\?&\]\(status/, f);
  const { adapta } = require('../apps/batalha-das-torres/scripts/monta-www.js'); assert.doesNotMatch(adapta(ler('batalha-das-torres/index.html')), /devolucao/);
});
test('Ninja das Sombras: compra libera, devolução tira, e não mistura com os outros jogos', async () => {
  const b = await servidor(), n = { external_reference: 'ninja|Mae@x.co' }; assert.deepEqual(await b.avisa(31, n), [200, 'liberado']); assert.deepEqual([b.ninja_compradores.map(c => c.email), b.tem()], [['mae@x.co'], '']);
  await b.avisa(31, { ...n, status: 'refunded', date_last_updated: '2026-12-30T00:00:00Z' }); assert.equal(b.ninja_compradores.length, 0);
  const mapa = f => ler(`servidor/supabase/functions/${f}/index.ts`).match(/COMPRADORES[^{]*(\{[^}]*\})/)[1]; assert.equal(mapa('pagamento-criar'), mapa('pagamento-aviso'), 'as duas funções conhecem os mesmos jogos');
  const m = ler('servidor/supabase/migrations/20261227_ninja.sql'); assert.equal(m.match(/enable row level security/g).length, 2); assert.match(m, /'ninja', 'Ninja das Sombras', 4\.90, 5, false/); assert.match(m, /revoke all/);
});
test('Cobra: cada item é uma compra; o estorno de um não mexe nos outros, e o preço de antes do aumento ainda vale', async () => {
  const b = await servidor(), r = i => ({ external_reference: 'cobra|Mae@x.co|' + i }), tem = () => b.cobra_compras.map(c => c.item + c.pagamento_id).join();
  assert.deepEqual(await b.avisa(41, r('vulcao')), [200, 'liberado']); await b.avisa(42, r('galaxia')); assert.equal(tem(), 'vulcao41,galaxia42'); assert.equal(b.pagamentos[0].item, 'vulcao');
  await b.avisa(41, { ...r('vulcao'), status: 'refunded' }); assert.equal(tem(), 'galaxia42', 'a Galáxia não segura o Vulcão');
  await b.avisa(43, r('vulcao')); await b.avisa(44, r('vulcao')); await b.avisa(43, { ...r('vulcao'), status: 'refunded' }); assert.equal(tem(), 'galaxia42,vulcao44', 'pagou duas vezes: fica com a outra');
  await b.avisa(45, { ...r('todas'), transaction_amount: 4.9 }); assert.ok(!tem().includes('todas'), 'preço de uma não leva todas'); await b.avisa(46, { ...r('todas'), transaction_amount: 19.9 }); assert.ok(tem().includes('todas46'), 'link de antes do aumento');
  for (const ref of ['cobra|mae@x.co', 'cobra|mae@x.co|arco', 'cobra|mae@x.co|vulcao|x', 'monstros|mae@x.co|vulcao', 'cobra||vulcao']) { const antes = tem(); assert.equal((await b.avisa(50, { external_reference: ref }))[0], 200, ref); assert.equal(tem(), antes, ref); assert.equal(b.tem(), '', ref); }
});
