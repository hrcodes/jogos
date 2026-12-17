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
  for (const f of ['loja.js', 'nativo.js', 'src/main.js', 'src/logica.js', 'src/biomas.js', 'lib/three-0.170.0.min.js'])
    assert.ok(fs.existsSync(path.join(www, f)), `faltou ${f}`);
});

test('adapta reclama se o main.js sumir', () => {
  assert.throws(() => adapta('<html><body></body></html>'));
});

test('loja: mundo 1 grátis, resto travado até comprar', () => {
  const store = {};
  global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  global.window = {};
  delete require.cache[require.resolve('../loja.js')];
  require('../loja.js');
  const L = global.window.Loja;
  assert.equal(L.GRATIS, 10);
  assert.equal(L.travada(9), false);
  assert.equal(L.travada(10), true);
  assert.equal(L.travada(99), true);
  store['torrinhas.liberado'] = '1';
  delete require.cache[require.resolve('../loja.js')];
  global.window = {};
  require('../loja.js');
  assert.equal(global.window.Loja.travada(99), false);
});
