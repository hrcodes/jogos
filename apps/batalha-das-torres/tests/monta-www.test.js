// App Android: a pasta www/ sai do jogo do site sem Umami, sem convite e com a loja.  Rodar: npm test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { adapta, monta } = require('../scripts/monta-www.js');

const www = path.join(__dirname, '..', 'www');

test('index do app: sem Umami, sem convite, loja antes do main', () => {
  monta();
  const h = fs.readFileSync(path.join(www, 'index.html'), 'utf8');
  assert.ok(!h.includes('umami'), 'sobrou o Umami');
  assert.ok(!h.includes('convite.js'), 'sobrou o convite do site');
  assert.ok(!h.includes('marca.js'), 'sobrou a marca d\'água, que não vai no www');
  assert.ok(!h.includes('tela-cheia.js'), 'sobrou o botão de tela cheia, que é do navegador');
  const loja = h.indexOf('loja.js'), main = h.indexOf('src/main.js');
  assert.ok(loja > 0 && loja < main, 'loja.js precisa vir antes do main.js');
  const edicao = h.indexOf('edicao.js'), atualiza = h.indexOf('atualiza.js');
  assert.ok(edicao > 0 && edicao < loja, 'edicao.js precisa vir antes da loja');
  assert.ok(atualiza > loja && atualiza < main, 'atualiza.js precisa vir antes do main.js');
  assert.match(fs.readFileSync(path.join(www, 'edicao.js'), 'utf8'), /"nome":"loja"/, 'sem EDICAO, monta a edição da loja');
  for (const f of ['edicao.js', 'loja.js', 'atualiza.js', 'nativo.js', 'src/main.js', 'src/logica.js', 'src/biomas.js', 'src/tutorial.js', 'src/final.js', 'src/abertura.js', 'lib/three-0.170.0.min.js'])
    assert.ok(fs.existsSync(path.join(www, f)), `faltou ${f}`);
});

test('adapta reclama se o main.js sumir', () => {
  assert.throws(() => adapta('<html><body></body></html>'));
});

test('loja: grátis até a fase 11 (o jogador vê o mundo 2 começar), resto travado até comprar', () => {
  const store = {};
  global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  global.window = {};
  delete require.cache[require.resolve('../loja.js')];
  require('../loja.js');
  const L = global.window.Loja;
  assert.equal(L.GRATIS, 11);
  assert.equal(L.travada(9), false);
  assert.equal(L.travada(10), false, 'fase 11 (índice 10) é grátis');
  assert.equal(L.travada(11), true, 'fase 12 em diante trava');
  assert.equal(L.travada(99), true);
  store['torrinhas.liberado'] = '1';
  delete require.cache[require.resolve('../loja.js')];
  global.window = {};
  require('../loja.js');
  assert.equal(global.window.Loja.travada(99), false);
});

// Carrega a loja como se estivesse no Android, com um plugin de compras de mentira.
function lojaNativa(plugin) {
  const store = {}, aoVoltar = [];
  global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  global.document = { hidden: false, addEventListener: (nome, f) => { if (nome === 'visibilitychange') aoVoltar.push(f); } };
  const nativo = { getPurchases: async () => ({ purchases: [] }), getProducts: async () => ({ products: [] }), ...plugin };
  global.window = { Capacitor: { isNativePlatform: () => true, registerPlugin: () => nativo } };
  delete require.cache[require.resolve('../loja.js')];
  require('../loja.js');
  return { loja: global.window.Loja, voltaParaOApp: () => aoVoltar.forEach(f => f()) };
}
const espera = () => new Promise(r => setImmediate(r));

test('compra pendente: avisa que está pendente, sem liberar e sem virar erro', async () => {
  const { loja } = lojaNativa({ purchaseProduct: async () => { throw Object.assign(new Error('Purchase is pending'), { code: 'PURCHASE_PENDING' }); } });
  assert.equal(await loja.compra(), 'pendente');
  assert.equal(loja.liberado(), false);
});

test('compra com erro de verdade continua sendo erro', async () => {
  const { loja } = lojaNativa({ purchaseProduct: async () => { throw Object.assign(new Error('sem rede'), { code: 'NETWORK_ERROR' }); } });
  await assert.rejects(loja.compra(), /sem rede/);
});

test('pagamento pendente confirmado: libera quando a pessoa volta para o app', async () => {
  let estado = '2';                                  // Google Play: 1 = pago, 2 = pendente
  const { loja, voltaParaOApp } = lojaNativa({ getPurchases: async () => ({ purchases: [{ productIdentifier: 'jogo_completo', purchaseState: estado }] }) });
  await espera();
  assert.equal(loja.liberado(), false, 'pendente não pode liberar');
  estado = '1'; voltaParaOApp(); await espera();
  assert.equal(loja.liberado(), true);
});

test('edição de teste: monta com ateFase 90 e exige atualização; edição desconhecida dá erro', () => {
  try {
    monta('teste');
    const E = JSON.parse(fs.readFileSync(path.join(www, 'edicao.js'), 'utf8').match(/=\s*(\{.*\})/)[1]);
    assert.deepEqual(E, { nome: 'teste', ateFase: 90, exigeAtualizacao: true, versaoCodigo: 5, versaoNome: '1.2.0-teste' });
  } finally { monta('loja'); }                     // não deixa o www/ na edição de teste
  assert.throws(() => monta('xyz'), /edição desconhecida/);
});

test('versão vem da edição: o teste fica abaixo da loja, e o build.gradle lê do edicao.js', () => {
  const { EDICOES } = require('../scripts/monta-www.js');
  assert.ok(EDICOES.teste.versaoCodigo < EDICOES.loja.versaoCodigo, 'a Play só oferece atualização para versionCode maior');
  assert.equal(EDICOES.loja.versaoNome, '1.3.0');
  const g = fs.readFileSync(path.join(__dirname, '..', 'android', 'app', 'build.gradle'), 'utf8');
  assert.match(g, /assets\/public\/edicao\.js/);
  assert.doesNotMatch(g, /versionCode\s+\d/, 'versionCode fixo no gradle desencontra da edição');
});

test('loja: cartão fala da cobrança única de R$ 4,90 até a fase 100, sem anúncios', () => {
  const { loja } = lojaNativa({});
  const c = loja.cartao();
  assert.equal(c.compra, true);
  assert.match(c.texto, /cobrança só de R\$ 4,90/);
  assert.match(c.texto, /fase 100/);
  assert.match(c.texto, /sem anúncios/);
  assert.equal(loja.teste, false);
});

test('edição de teste: joga até a fase 90, a 91 trava, sem compra nem Play Billing', () => {
  let chamou = false;
  const store = { 'torrinhas.liberado': '1' };        // nem uma compra antiga libera além da 90 no teste
  global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  global.window = { EDICAO: { nome: 'teste', ateFase: 90 }, Capacitor: { isNativePlatform: () => true, registerPlugin: () => { chamou = true; return {}; } } };
  delete require.cache[require.resolve('../loja.js')];
  require('../loja.js');
  const L = global.window.Loja;
  assert.equal(L.teste, true);
  assert.equal(L.travada(11), false, 'fase 12 livre no teste');
  assert.equal(L.travada(89), false, 'fase 90 (índice 89) livre');
  assert.equal(L.travada(90), true, 'fase 91 trava');
  const c = L.cartao();
  assert.equal(c.compra, false);
  assert.match(c.texto, /até a fase 90/);
  assert.equal(chamou, false, 'edição de teste não carrega o plugin de compras');
});

// ---------- atualização obrigatória (só edição de teste) ----------
function atualizaNativo({ info, erro, build = '4', semBuild = false, store = {}, edicao = { nome: 'teste', exigeAtualizacao: true } }) {
  const abertas = [], chamadas = [], voltas = [], botao = {};
  global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const el = () => ({ style: {}, set innerHTML(v) { this.html = v; }, remove() { abertas.splice(abertas.indexOf(this), 1); } });
  global.document = {
    hidden: false, addEventListener: (n, f) => { if (n === 'visibilitychange') voltas.push(f); },
    body: { appendChild: d => abertas.push(d) },
    createElement: el,
    getElementById: id => (id === 'atualizar' ? abertas.find(d => d.id === id) || null : id === 'bAtualizar' ? botao : null),
  };
  const plugins = {
    App: { getInfo: async () => { if (semBuild) throw new Error('sem info'); return { build }; } },
    AppUpdate: { getAppUpdateInfo: async () => { if (erro) throw new Error(erro); return info; }, openAppStore: async () => chamadas.push('loja'), performImmediateUpdate: async () => chamadas.push('imediata') },
  };
  global.window = { EDICAO: edicao, Capacitor: { isNativePlatform: () => true, registerPlugin: n => plugins[n] } };
  delete require.cache[require.resolve('../atualiza.js')];
  require('../atualiza.js');
  const A = global.window.Atualiza;
  return { A, store, abertas, chamadas, botao, plugins, volta: () => { voltas.forEach(f => f()); return A.pronto; } };
}

test('atualiza: funções puras de versão', () => {
  const { A } = atualizaNativo({ info: {} });
  assert.equal(A.precisa('4', '5'), true);
  assert.equal(A.precisa('5', '5'), false);
  assert.equal(A.precisa('6', '5'), false);
  assert.equal(A.precisa('4', null), false);
  assert.equal(A.precisa('', '5'), true, 'sem saber a versão instalada, vale o que a Play já mostrou');
  assert.equal(A.precisa('', 'lixo'), false, 'valor salvo inválido não trava');
  assert.equal(A.novaVersao({ updateAvailability: 2, availableVersionCode: '5', currentVersionCode: '4' }), 5);
  assert.equal(A.novaVersao({ updateAvailability: 1, availableVersionCode: '5', currentVersionCode: '4' }), 0);
  assert.equal(A.novaVersao({ updateAvailability: 2, availableVersionCode: '4', currentVersionCode: '4' }), 0);
  assert.equal(A.novaVersao(undefined), 0);
});

test('atualiza: versão maior na Play trava o jogo e guarda para valer sem internet', async () => {
  const { A, store, abertas } = atualizaNativo({ info: { updateAvailability: 2, availableVersionCode: '5', currentVersionCode: '4', immediateUpdateAllowed: true } });
  await A.pronto;
  assert.equal(A.travado, true);
  assert.equal(store['torrinhas.atualizar'], '5');
  assert.equal(abertas.length, 1);
  // abre de novo sem internet: continua travado pelo que ficou salvo
  const off = atualizaNativo({ erro: 'sem rede', store });
  await off.A.pronto;
  assert.equal(off.A.travado, true);
  assert.equal(off.abertas.length, 1);
});

test('atualiza: sem versão nova, sem rede ou instalado fora da Play, não trava', async () => {
  for (const caso of [{ info: { updateAvailability: 1, currentVersionCode: '4' } }, { erro: 'sem rede' }, { erro: 'ERROR_APP_NOT_OWNED' }]) {
    const { A, abertas } = atualizaNativo(caso);
    await A.pronto;
    assert.equal(A.travado, false, JSON.stringify(caso));
    assert.equal(abertas.length, 0);
  }
});

test('atualiza: depois de atualizar, a trava salva some', async () => {
  const { A, store } = atualizaNativo({ build: '5', erro: 'sem rede', store: { 'torrinhas.atualizar': '5' } });
  await A.pronto;
  assert.equal(A.travado, false);
  assert.equal('torrinhas.atualizar' in store, false);
});

test('atualiza: na edição da loja não consulta a Play nem trava', async () => {
  const { A, abertas } = atualizaNativo({ edicao: { nome: 'loja' }, info: { updateAvailability: 2, availableVersionCode: '9', currentVersionCode: '4' } });
  await A.pronto;
  assert.equal(A.travado, false);
  assert.equal(abertas.length, 0);
});

test('atualiza: sem internet e sem saber a versão instalada, continua travado pelo que foi salvo', async () => {
  const { A, abertas } = atualizaNativo({ semBuild: true, erro: 'sem rede', store: { 'torrinhas.atualizar': '5' } });
  await A.pronto;
  assert.equal(A.travado, true);
  assert.equal(abertas.length, 1);
});

test('atualiza: Play passou a dizer que não há versão nova (lançamento pausado): a trava sai, sem prender a criança', async () => {
  const { A, store, abertas } = atualizaNativo({ info: { updateAvailability: 1, currentVersionCode: '4' }, store: { 'torrinhas.atualizar': '5' } });
  await A.pronto;
  assert.equal(A.travado, false);
  assert.equal(abertas.length, 0);
  assert.equal('torrinhas.atualizar' in store, false);
});

test('atualiza: atualização em andamento ou estado desconhecido não solta a trava', async () => {
  for (const updateAvailability of [0, 3]) {
    const { A } = atualizaNativo({ info: { updateAvailability, currentVersionCode: '4' }, store: { 'torrinhas.atualizar': '5' } });
    await A.pronto;
    assert.equal(A.travado, true, `estado ${updateAvailability}`);
  }
});

test('atualiza: ao voltar para o app confere de novo mesmo travado, e destrava quando a Play solta', async () => {
  const c = atualizaNativo({ info: { updateAvailability: 2, availableVersionCode: '5', currentVersionCode: '4' } });
  await c.A.pronto;
  assert.equal(c.A.travado, true);
  c.plugins.AppUpdate.getAppUpdateInfo = async () => ({ updateAvailability: 1, currentVersionCode: '4' });
  await c.volta();
  assert.equal(c.A.travado, false);
  assert.equal(c.abertas.length, 0);
});

test('atualiza: botão Atualizar usa a atualização imediata quando a Play deixa, senão abre a loja', async () => {
  const a = atualizaNativo({ info: { updateAvailability: 2, availableVersionCode: '5', currentVersionCode: '4', immediateUpdateAllowed: true } });
  await a.A.pronto; await a.botao.onclick();
  assert.deepEqual(a.chamadas, ['imediata']);
  const b = atualizaNativo({ info: { updateAvailability: 2, availableVersionCode: '5', currentVersionCode: '4', immediateUpdateAllowed: false } });
  await b.A.pronto; await b.botao.onclick();
  assert.deepEqual(b.chamadas, ['loja']);
});
