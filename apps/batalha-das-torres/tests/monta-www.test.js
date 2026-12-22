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
  const loja = h.indexOf('loja.js'), main = h.indexOf('src/main.js');
  assert.ok(loja > 0 && loja < main, 'loja.js precisa vir antes do main.js');
  for (const f of ['loja.js', 'nativo.js', 'src/main.js', 'src/logica.js', 'src/biomas.js', 'src/tutorial.js', 'src/final.js', 'src/abertura.js', 'lib/three-0.170.0.min.js'])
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
