// Venda por item da Cobra: cobrança (pagamento-criar), acesso no banco (migração) e o que o site mostra. A compra e o estorno por item estão em estorno.test.js.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

// a função pagamento-criar inteira, com banco e Mercado Pago de mentira
function criar({ aberta = true, tem = [], caiu = false, item = {}, chaves = ['vulcao', 'arco'], email = 'Mae@x.co' } = {}) {
  const js = require('node:module').stripTypeScriptTypes(ler('servidor/supabase/functions/pagamento-criar/index.ts').replace(/^import .*$/gm, '')), pedidos = []; let atende;
  const b = { jogos: [{ slug: 'cobra', nome: 'Cobra', preco: 4.9, venda_aberta: aberta, url: 'https://x/' }, { slug: 'monstros', nome: 'Monstros', preco: 4.9, venda_aberta: true, url: 'https://x/' }], monstros_compradores: [],
    cobra_itens: [{ item: 'vulcao', nome: 'Vulcão', preco: 4.9, a_venda: true, ...item }, { item: 'todas', nome: 'Todas', preco: 19.9, a_venda: true }], cobra_compras: tem.map(i => ({ email: 'mae@x.co', item: i })), cobra_chaves: chaves.map(i => ({ item: i })) };
  const from = t => { const f = [], acha = () => b[t].filter(l => f.every(g => g(l))), q = { select: () => q, eq: (k, v) => (f.push(l => l[k] === v), q), single: async () => ({ data: acha()[0] || null }), maybeSingle: async () => ({ data: acha()[0] || null }), then: ok => ok(caiu ? { data: null, error: {} } : { data: acha(), error: null }) }; return q; };
  new Function('Deno', 'createClient', 'fetch', js)({ env: { get: () => 'x' }, serve: f => { atende = f; } }, () => ({ from, auth: { getUser: async () => ({ data: { user: { email } } }) } }), async (u, o) => { pedidos.push(JSON.parse(o.body)); return { ok: true, json: async () => ({ init_point: 'https://www.mercadopago.com.br/x' }) }; });
  return { pedidos, pede: async corpo => { const r = await atende(new Request('https://x/f', { method: 'POST', headers: { Authorization: 'Bearer t' }, body: JSON.stringify(corpo) })); return [r.status, await r.json()]; } };
}
test('cobrança por item: preço e nome vêm do banco, a referência leva o item, e não oferece boleto', async () => {
  const a = criar(); assert.equal((await a.pede({ jogo: 'cobra', item: 'vulcao', preco: 0.01 }))[0], 200); await a.pede({ jogo: 'cobra', item: 'todas' });
  assert.deepEqual(a.pedidos.map(p => [p.items[0].title, p.items[0].unit_price, p.external_reference]), [['Cobra - Vulcão', 4.9, 'cobra|mae@x.co|vulcao'], ['Cobra - Todas', 19.9, 'cobra|mae@x.co|todas']]);
  assert.deepEqual(a.pedidos[0].payment_methods, { installments: 1, excluded_payment_types: [{ id: 'ticket' }] });
});
test('não cobra: item que não existe, fora de venda, venda fechada, já comprado, dono do pacote ou banco fora do ar', async () => {
  for (const [c, corpo, esperado] of [[{}, { jogo: 'cobra' }, [400, { erro: 'item' }]], [{}, { jogo: 'cobra', item: 'arco' }, [400, { erro: 'item' }]], [{ item: { a_venda: false } }, { jogo: 'cobra', item: 'vulcao' }, [403, { erro: 'venda_fechada' }]], [{ aberta: false }, { jogo: 'cobra', item: 'vulcao' }, [403, { erro: 'venda_fechada' }]],
    [{ chaves: ['arco'] }, { jogo: 'cobra', item: 'vulcao' }, [403, { erro: 'venda_fechada' }]], [{ chaves: ['vulcao'] }, { jogo: 'cobra', item: 'todas' }, [403, { erro: 'venda_fechada' }]], [{ chaves: ['arco'] }, { jogo: 'cobra', item: 'todas' }, [403, { erro: 'venda_fechada' }]],
    [{ tem: ['vulcao'] }, { jogo: 'cobra', item: 'vulcao' }, [200, { ja_comprou: true }]], [{ tem: ['todas'] }, { jogo: 'cobra', item: 'vulcao' }, [200, { ja_comprou: true }]], [{ caiu: true }, { jogo: 'cobra', item: 'vulcao' }, [500, { erro: 'erro' }]]]) {
    const a = criar(c); assert.deepEqual(await a.pede(corpo), esperado, JSON.stringify([c, corpo])); assert.equal(a.pedidos.length, 0); }
  for (const jogo of ['cobra', 'monstros']) { const a = criar({ email: 'a|b@x.co' }); assert.deepEqual(await a.pede({ jogo, item: 'vulcao' }), [400, { erro: 'email' }]); assert.equal(a.pedidos.length, 0); }
  const b = criar({ tem: ['vulcao'] }); assert.equal((await b.pede({ jogo: 'cobra', item: 'todas' }))[0], 200, 'quem tem uma pode levar o pacote, pelo preço cheio'); assert.equal(b.pedidos[0].items[0].unit_price, 19.9);
});
test('os outros jogos continuam iguais: jogo completo, sem item e com as mesmas formas de pagar', async () => {
  const a = criar(); await a.pede({ jogo: 'monstros', item: 'vulcao' }); assert.deepEqual([a.pedidos[0].items[0].title, a.pedidos[0].external_reference, a.pedidos[0].payment_methods], ['Monstros - jogo completo', 'monstros|mae@x.co', { installments: 1 }]);
});
test('banco: venda fechada, tabelas travadas, e nenhuma chave escrita no repositório', () => {
  const m = ler('servidor/supabase/migrations/20261228_cobra.sql'); assert.match(m, /'cobra', 'Cobra', 4\.90, 0, false/); assert.equal(m.match(/enable row level security/g).length, 3); assert.match(m, /revoke all on public\.cobra_itens, public\.cobra_compras, public\.cobra_chaves from anon, authenticated/);
  assert.doesNotMatch(m, /insert into public\.cobra_chaves/); assert.doesNotMatch(m, /[A-Za-z0-9+/]{43}=/); assert.match(m, /'todas', 'Todas as 8 Lendárias', 19\.90, 19\.90/);
  const mapa = f => ler(`servidor/supabase/functions/${f}/index.ts`).match(/POR_ITEM.*= (\{.*\});/)[1]; assert.equal(mapa('pagamento-criar'), mapa('pagamento-aviso'));
});

// a conta (comum/loja-conta.js) vendendo por item, com um Supabase de mentira
const respira = () => new Promise(r => setTimeout(r, 15)), K = i => ({ item: i, chave: 'k-' + i });
function conta({ email = 'a@b.co', linhas = [], pagos = [], guardado = null, busca = '', agora = 1 } = {}) {
  const caixa = new Map(guardado ? [['cobra.pago', JSON.stringify(guardado)]] : []), r = { linhas, pagos, caiu: false, corpos: [], recarregou: 0, avisou: 0, caixa }, w = { URLSearchParams, performance: { now: () => agora }, setTimeout: f => setImmediate(f), location: { href: 'https://x.io/cobra/', search: busca, reload: () => r.recarregou++ }, localStorage: { getItem: k => caixa.get(k) ?? null, setItem: (k, v) => caixa.set(k, v), removeItem: k => caixa.delete(k) } };
  const resp = d => Promise.resolve(r.caiu ? { data: null, error: {} } : { data: d, error: null });
  w.supabase = { createClient: () => ({ from: t => ({ select: () => t === 'cobra_chaves' ? resp(r.linhas) : t === 'cobra_itens' ? resp([{ item: 'vulcao', preco: 4.9 }, { item: 'todas', preco: 19.9 }]) : { eq: () => t === 'pagamentos' ? resp(r.pagos) : { maybeSingle: () => resp({ preco: 4.9, venda_aberta: true }) } } }),
    auth: { getSession: async () => ({ data: { session: email ? { user: { email } } : null } }), onAuthStateChange() {}, signOut: async () => ({}) }, functions: { invoke: async (n, o) => { r.corpos.push(o.body); return { data: { ja_comprou: true } }; } } }) };
  new Function('window', ler('comum/devolucao.js'))(w); w.Devolucao.mostra = f => { r.avisou++; f(); }; new Function('window', ler('comum/loja-conta.js'))(w);
  r.c = w.LojaConta.cria({ jogo: 'cobra', tabela: 'cobra_chaves', itens: { precos: 'cobra_itens', possui: (c, i) => !!c[i === 'todas' ? 'arco' : i] } }); return r;
}
test('por item: cada um com seu preço e seu acesso; as chaves ficam no aparelho e valem sem internet', async () => {
  const a = conta({ linhas: [K('vulcao')] }); await a.c.pronto; await respira(); a.c.quer('vulcao'); assert.deepEqual([a.c.liberado(), a.c.preco()], [true, 'R$\u00a04,90']); a.c.quer('todas'); assert.deepEqual([a.c.liberado(), a.c.preco()], [false, 'R$\u00a019,90']);
  assert.equal(a.c.chave('vulcao'), 'k-vulcao'); assert.equal(a.c.chave('mar'), ''); await a.c.linkPagamento(); assert.deepEqual(a.corpos, [{ jogo: 'cobra', item: 'todas' }]);
  const b = conta({ email: '', guardado: { vulcao: 'k-vulcao' } }); assert.equal(b.c.chave('vulcao'), 'k-vulcao', 'antes da rede'); await a.c.sai(); assert.equal(a.caixa.size, 0);
});
test('comprou outra: a espera do pagamento só termina com o item certo', async () => {
  const a = conta({ linhas: [K('vulcao')] }); await a.c.pronto; a.c.quer('mar'); const fim = a.c.esperaPagamento(); await new Promise(setImmediate); a.linhas = [K('vulcao'), K('mar')]; assert.equal(await fim, true); assert.equal(a.c.chave('mar'), 'k-mar');
  const b = conta({ linhas: [K('mar')], busca: '?status=approved&external_reference=cobra%7Ca@b.co%7Cmar' }); assert.equal(b.c.alvo(), 'mar', 'pagou na mesma aba'); await b.c.pronto; assert.ok(b.c.liberado());
});
test('estorno de uma tira só ela e avisa; internet ruim, erro ou outra conta não tiram nada', async () => {
  const g = { vulcao: 'k-vulcao', mar: 'k-mar' }, a = conta({ guardado: g, linhas: [K('mar')], pagos: [{ status: 'refunded' }] }); await a.c.pronto; await respira(); assert.deepEqual([a.c.chave('vulcao'), a.c.chave('mar'), a.avisou, a.recarregou], ['', 'k-mar', 1, 1]);
  const b = conta({ guardado: g, linhas: [K('mar')], pagos: [{ status: 'approved' }] }); await b.c.pronto; await respira(); assert.deepEqual([b.c.chave('vulcao'), b.avisou], ['k-vulcao', 0]);
  const d = conta({ guardado: g, linhas: [K('mar')], pagos: [{ status: 'refunded' }], agora: 9000 }); await d.c.pronto; await respira(); assert.deepEqual([d.c.chave('vulcao'), d.recarregou], ['k-vulcao', 0], 'já está jogando: fica para a próxima vez');
  const c = conta({ guardado: g }); c.caiu = true; await c.c.pronto; await respira(); assert.deepEqual([c.c.chave('mar'), c.avisou, c.c.falhou()], ['k-mar', 0, true]);
});
test('o site guarda os arquivos da Cobra no aparelho uma vez só: o sw.js não copia .bin', () => { assert.match(ler('sw.js'), /\\\.\(mp4\|[^)]*\|bin\)\$/); });
