// Conta e compra compartilhadas (comum/loja-conta.js), com um Supabase de mentira.  Rodar: node --test tests/*.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

function monta({ email = '', linhas = [], venda = { preco: 4.9, venda_aberta: true }, busca = '', guardado = null, funcao = {}, aplica = l => l[0].dados.ok === true } = {}) {
  const caixa = new Map(guardado ? [['jogo.pago', guardado]] : []), banco = { linhas, email, venda, pedidos: 0, ouvinte: null }, w = {};
  Object.assign(w, { location: { href: 'https://x.io/jogos/j/?a=1#b', search: busca }, setTimeout: f => setImmediate(f), localStorage: { getItem: k => caixa.get(k) ?? null, setItem: (k, v) => caixa.set(k, v), removeItem: k => caixa.delete(k) },
    document: { hidden: false, addEventListener: (_, f) => { w.volta = f; } } });
  w.supabase = { createClient: () => ({
    from: t => ({ select: () => ({ order: async () => { banco.pedidos++; assert.equal(t, 'jogo_fases'); return banco.caiu ? { data: null, error: {} } : { data: banco.linhas, error: null }; }, eq: (_, slug) => ({ maybeSingle: async () => { assert.equal(slug, 'jogo'); if (!banco.venda) throw new Error('rede'); return { data: banco.venda }; } }) }) }),
    auth: { getSession: async () => ({ data: { session: banco.email ? { user: { email: banco.email } } : null } }), onAuthStateChange: f => { banco.ouvinte = f; }, signOut: async () => { throw new Error('rede'); },
      signInWithPassword: async ({ email: e, password }) => password === 'certa1' ? (banco.email = e, { data: { user: { email: e } } }) : { error: { message: 'Invalid login credentials' } }, signUp: async () => ({ data: { user: { identities: [] } } }) },
    functions: { invoke: async (n, o) => { assert.equal(n, 'pagamento-criar'); assert.deepEqual(o.body, { jogo: 'jogo' }); return funcao; } } }) };
  new Function('window', ler('comum/loja-conta.js'))(w);
  return { conta: w.LojaConta.cria({ jogo: 'jogo', tabela: 'jogo_fases', aplica }), banco, caixa, w };
}
const OK = [{ numero: 1, dados: { ok: true } }], respira = () => new Promise(r => setTimeout(r, 15));

test('sem conta: nada liberado, preço e venda vêm do banco', async () => {
  const { conta, banco } = monta(); await conta.pronto; await respira(); assert.equal(conta.liberado(), false); assert.equal(conta.venda(), 'aberta'); assert.equal(conta.preco(), 'R$\u00a04,90'); assert.equal(banco.pedidos, 0);
});
test('sem internet ou com a venda fechada, a conta diz', async () => {
  const a = monta({ venda: null }); await respira(); assert.equal(a.conta.venda(), 'semrede'); a.banco.venda = { preco: 4.9, venda_aberta: false }; await a.conta.carregaVenda(); assert.equal(a.conta.venda(), 'fechada');
});
test('quem comprou recebe a parte paga, ela fica no aparelho e abre sem internet', async () => {
  const { conta, caixa } = monta({ email: 'a@b.co', linhas: OK }); let avisos = 0; conta.aoMudar(l => { if (l) avisos++; }); await conta.pronto; assert.ok(conta.liberado()); assert.ok(avisos); assert.deepEqual(JSON.parse(caixa.get('jogo.pago')), OK);
  const depois = monta({ venda: null, guardado: caixa.get('jogo.pago') }); assert.ok(depois.conta.liberado(), 'na hora, antes da rede'); assert.ok(!monta({ guardado: '{estragado' }).conta.liberado());
});
test('logado sem compra, ou com dado que não encaixa, continua fechado', async () => {
  for (const linhas of [[], [{ numero: 1, dados: {} }]]) { const { conta, caixa } = monta({ email: 'a@b.co', linhas }); await conta.pronto; assert.equal(conta.liberado(), false); assert.equal(caixa.size, 0); }
});
test('pagou em outra aba: ao voltar para o jogo, libera; e a volta do Mercado Pago fica conferindo', async () => {
  const a = monta({ email: 'a@b.co' }); await a.conta.pronto; a.banco.linhas = OK; a.w.volta(); await respira(); assert.ok(a.conta.liberado());
  const b = monta({ email: 'a@b.co', busca: '?collection_status=approved' }); await b.conta.pronto; b.banco.linhas = OK; assert.ok(await b.conta.esperaPagamento());
});
test('entrar: e-mail ruim, senha errada, conta que já existe e sucesso', async () => {
  const { conta } = monta({ linhas: OK }); await conta.pronto; assert.equal(await conta.entraSenha('nada', 'x'), 'email'); assert.equal(await conta.entraSenha('a@b.co', 'x'), 'senha'); assert.equal(conta.email(), '');
  assert.equal(await conta.criaConta('a@b.co', '123'), 'curta'); assert.equal(await conta.criaConta('a@b.co', '123456'), 'existe'); assert.equal(await conta.entraSenha(' A@B.co ', 'certa1'), 'ok'); assert.equal(conta.email(), 'a@b.co'); assert.ok(await conta.restaura());
});
test('sair tira a parte paga do aparelho mesmo sem internet', async () => {
  const { conta, caixa } = monta({ email: 'a@b.co', linhas: OK }); await conta.pronto; await conta.sai(); assert.equal(caixa.size, 0); assert.equal(conta.email(), '');
});
test('link de pagamento: só abre endereço do Mercado Pago, e o erro do servidor chega na tela', async () => {
  const link = async funcao => monta({ email: 'a@b.co', linhas: OK, funcao }).conta.linkPagamento(); const bom = 'https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=1';
  assert.deepEqual(await link({ data: { link: bom } }), { link: bom });
  for (const ruim of ['https://mercadopago.com.br.golpe.io/x', 'http://www.mercadopago.com.br/x', 'javascript:alert(1)', 'https://golpe.io/mercadopago.com/']) assert.deepEqual(await link({ data: { link: ruim } }), { erro: 'erro' }, ruim);
  assert.deepEqual(await link({ error: { context: { json: async () => ({ erro: 'venda_fechada' }) } } }), { erro: 'venda_fechada' }); assert.deepEqual(await link({ data: { ja_comprou: true } }), { ja: true });
});
test('as duas funções de pagamento e o banco conhecem os mesmos jogos', () => {
  const mapa = f => ler(`servidor/supabase/functions/${f}/index.ts`).match(/COMPRADORES[^{]*(\{[^}]*\})/)[1]; assert.equal(mapa('pagamento-criar'), mapa('pagamento-aviso'));
  const sql = fs.readdirSync(path.join(__dirname, '../servidor/supabase/migrations')).map(f => ler('servidor/supabase/migrations/' + f)).join('\n');
  for (const [, t] of mapa('pagamento-criar').matchAll(/"(\w+_compradores)"/g)) { assert.ok(sql.includes(`create table public.${t}`), t); assert.ok(sql.includes(`alter table public.${t} enable row level security`), t); const fases = t.replace('compradores', 'fases'); assert.ok(sql.includes(`alter table public.${fases} enable row level security`), fases); }
});
test('rede caída não vira "não achamos compra", e a compra de quem já tem se atualiza sozinha', async () => {
  const a = monta({ email: 'a@b.co' }); await a.conta.pronto; assert.equal(a.conta.falhou(), false); a.banco.caiu = true; assert.equal(await a.conta.restaura(), false); assert.equal(a.conta.falhou(), true);
  a.banco.caiu = false; a.banco.linhas = [{ numero: 1, dados: {} }]; await a.conta.restaura(); assert.equal(a.conta.falhou(), true, 'dado que não encaixa');
  const nova = [{ numero: 1, dados: { ok: true, v: 2 } }], b = monta({ email: 'a@b.co', linhas: nova, guardado: JSON.stringify(OK) }); await b.conta.pronto; await respira(); assert.deepEqual(JSON.parse(b.caixa.get('jogo.pago')), nova);
  const c = monta({ email: 'a@b.co', guardado: JSON.stringify(OK) }); await c.conta.pronto; await respira(); assert.deepEqual(JSON.parse(c.caixa.get('jogo.pago')), OK, 'banco vazio não apaga');
});
test('a volta do Mercado Pago sai do endereço (tem o e-mail), e o code do login fica', () => {
  const urls = [], w = { location: { href: 'https://x.io/j/?code=1&status=approved&external_reference=jogo%7Ca@b.co&payment_id=9', search: '?code=1&status=approved&external_reference=jogo%7Ca@b.co&payment_id=9' }, history: { replaceState: (a, b, u) => urls.push(u) }, setTimeout: () => 0,
    supabase: { createClient: () => ({ from: () => ({ select: () => ({ order: async () => ({ data: [] }), eq: () => ({ maybeSingle: async () => ({}) }) }) }), auth: { getSession: async () => ({}), onAuthStateChange() {} } }) } };
  new Function('window', ler('comum/loja-conta.js'))(w); w.LojaConta.cria({ jogo: 'jogo', tabela: 't', aplica: () => false }); assert.deepEqual(urls, ['/j/?code=1']);
  assert.match(ler('sw.js'), /cache\.put\(pagina \? req\.url\.split\('\?'\)\[0\] : req/);
});

// a janela, com uma página de mentira: só o que loja-tela.js usa
function janela(conta) {
  const no = (attrs = {}) => ({ hidden: false, dataset: { p: attrs.p, f: attrs.f }, name: attrs.name, value: '', textContent: '', disabled: false, focus() {}, append() {}, remove() {}, setAttribute() {}, addEventListener() {}, replaceChildren() {} });
  const html = ler('comum/loja-tela.js').match(/tela\.innerHTML = `([\s\S]*?)`;/)[1], acha = r => [...html.matchAll(r)].map(m => m[1]);
  const p = acha(/data-p="(\w+)"/g).map(x => no({ p: x })), f = acha(/data-f="(\w+)"/g).map(x => no({ f: x })), campos = acha(/ name="(\w+)"/g).map(x => no({ name: x })), soltos = {};
  const tela = { ...no(), querySelector: s => { let m; if (/ input$/.test(s)) return null; if ((m = s.match(/^\[data-f=(\w+)\]$/))) return f.find(e => e.dataset.f === m[1]); if ((m = s.match(/^\[name=(\w+)\]$/))) return campos.find(e => e.name === m[1]); return soltos[s] ||= no(); },
    querySelectorAll: s => s === '[data-p]' ? p : s === '[data-f]' ? f : campos };
  const w = { document: { createElement: t => t === 'div' && !w.fez ? (w.fez = tela) : no(), head: no(), body: no() }, setTimeout: () => 0, clearTimeout() {}, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, location: { href: '' }, abas: [], open: l => (w.abas.push(l), w.bloqueia ? null : (w.aba = { opener: w })) }, fechou = [];
  new Function('window', ler('comum/loja-tela.js'))(w); const T = w.LojaTela.cria({ conta, jogo: 'jogo', titulo: 'T', liberou: 'L', aoFechar: l => fechou.push(l) });
  return { T, tela, fechou, w, toca: n => f.find(e => e.dataset.f === n).onclick(), passo: () => p.find(e => !e.hidden).dataset.p, texto: () => soltos['.lc-m'].textContent };
}
const contaFalsa = mais => { const c = { l: false, e: '', o: [], liberado: () => c.l, falhou: () => false, venda: () => 'aberta', preco: () => 'R$ 4,90', email: () => c.e, pronto: Promise.resolve(), aoMudar: f => c.o.push(f), carregaVenda: async () => {}, restaura: async () => c.l, chegou() { c.l = true; c.o.forEach(f => f(true)); }, ...mais }; return c; };
test('senha nova: a compra chega no meio e a janela espera a pessoa salvar', async () => {
  const c = contaFalsa({ esqueci: async () => 'codigo', confirmaCodigo: async () => { c.e = 'a@b.co'; return 'ok'; }, novaSenha: async () => 'ok' }), j = janela(c);
  j.T.jaComprei(); await j.toca('comEmail'); await j.toca('esqueci'); assert.equal(j.passo(), 'codigo'); await j.toca('codigo'); assert.equal(j.passo(), 'nova');
  c.chegou(); assert.equal(j.tela.hidden, false, 'fechou antes de salvar'); assert.equal(j.passo(), 'nova'); await j.toca('nova'); await respira(); assert.equal(j.tela.hidden, true); assert.deepEqual(j.fechou, [true]);
});
test('comprar vai direto ao Mercado Pago, sem conta de matemática; aba bloqueada abre na mesma', async () => {
  const mais = { e: 'a@b.co', linkPagamento: async () => ({ link: 'https://mp/x' }), esperaPagamento: () => new Promise(() => {}) };
  const j = janela(contaFalsa(mais)); j.T.compra(); await respira(); assert.deepEqual(j.w.abas, ['https://mp/x']); assert.equal(j.w.aba.opener, null); assert.equal(j.passo(), 'espera'); assert.equal(j.w.location.href, '');
  const k = janela(contaFalsa(mais)); k.w.bloqueia = true; k.T.compra(); await respira(); assert.equal(k.w.location.href, 'https://mp/x');
  for (const f of ['comum/loja-tela.js', 'batalha-das-torres/src/final.js', 'batalha-das-torres/src/main.js', 'barquinho-3d/src/loja-tela.js', 'barquinho-3d/src/main.js']) assert.doesNotMatch(ler(f), /quanto é \$|portao/, f);
  for (const f of ['batalha-das-torres/src/main.js', 'barquinho-3d/src/loja-tela.js']) { const t = ler(f); assert.match(t, /\.open\(r\.link, '_blank'\); if \(aba\) aba\.opener = null; else \{ (root\.)?location\.href = r\.link; return; \}/, f); }
});
test('já comprei: sem compra, sem rede e venda fechada dizem coisas diferentes', async () => {
  const diz = async (mais, abre = 'jaComprei') => { const j = janela(contaFalsa({ e: 'a@b.co', ...mais })); j.T[abre](); await respira(); return j.texto(); };
  assert.match(await diz({}), /Não achamos compra em a@b.co/); assert.match(await diz({ falhou: () => true }), /Não deu para conferir/); assert.match(await diz({ venda: () => 'fechada' }), /Não achamos/);
});
test('Minha conta: sem login abre no botão de entrar; com login mostra a conta; entrar por ali não oferece compra', async () => {
  const c = contaFalsa({ entraSenha: async () => { c.e = 'a@b.co'; return 'ok'; } }), j = janela(c);
  j.T.minhaConta(); assert.equal(j.passo(), 'entrar', 'abria vazia, só com Voltar'); await respira(); assert.equal(j.passo(), 'entrar');
  await j.toca('comEmail'); await j.toca('entrar'); await respira(); assert.deepEqual([j.passo(), j.texto(), j.tela.hidden], ['conta', '', false]);
  const d = janela(contaFalsa({ e: 'a@b.co' })); d.T.minhaConta(); assert.equal(d.passo(), 'conta');
  // tocou antes de o login salvo ser lido
  let leu; const e = contaFalsa({ pronto: new Promise(r => { leu = r; }) }), k = janela(e); k.T.minhaConta(); assert.equal(k.passo(), 'entrar'); e.e = 'a@b.co'; leu(); await respira(); assert.equal(k.passo(), 'conta');
});
