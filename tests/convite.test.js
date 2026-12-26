// Convite do final (comum/convite.js).  Rodar: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { mostra } = require('../comum/convite.js');
const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const espera = ms => new Promise(r => setTimeout(r, ms));

test('todo jogo inclui o convite e chama no final', () => {
  for (const j of ['julia-naruta', 'piscina-do-douglinhas', 'barquinho-3d', 'batalha-das-torres', 'ataque-dos-monstros']) {
    const pagina = ler(`${j}/index.html`);
    assert.ok(pagina.indexOf('comum/convite.js') > 0 && pagina.indexOf('comum/convite.js') < pagina.indexOf('src/main.js'), j);
    assert.ok(ler(`${j}/src/main.js`).includes('Convite.mostra('), j);
  }
});

test('a Capivara (um arquivo só) convida na última fase', () => {
  const t = ler('capivara-street/index.html');
  assert.ok(t.indexOf('comum/convite.js') > 0 && t.includes('if (ult && !perdeuLuta && window.Convite) window.Convite.mostra('));
});

test('só pergunta uma vez se a pessoa ainda está no final (o último pedido vale)', async () => {
  const quem = []; mostra(() => { quem.push('a'); return false; }, 5); mostra(() => { quem.push('b'); return false; }, 5);
  await espera(40); assert.deepEqual(quem, ['b']);
});

test('ao abrir, o jogo solta teclas e direcional (blur), e soltar a tecla chega ao jogo', () => {
  const t = ler('comum/convite.js');
  assert.ok(t.indexOf("new Event('blur')") > 0 && t.indexOf("new Event('blur')") < t.indexOf('showModal()'));
  assert.ok(!t.includes("'keyup'"));
  for (const j of ['julia-naruta', 'piscina-do-douglinhas', 'barquinho-3d', 'batalha-das-torres', 'ataque-dos-monstros']) assert.match(ler(`${j}/src/main.js`), /addEventListener\('blur'/, j);
});
