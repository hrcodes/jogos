// Versão do site: o 7º mar (Kraken) não vem no arquivo; chega do banco para quem comprou (src/loja-site.js).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const L = require('../src/logica.js');
const S = require('../src/logica-site.js');

test('logica-site.js está em dia com logica.js (rode node ferramentas/monta-barquinho-site.mjs)', async () => {
  const { monta } = await import('../../ferramentas/monta-barquinho-site.mjs');
  const antes = ler('src/logica-site.js');
  assert.equal(monta(), antes);
});

test('o site não tem o 7º mar nem a força do Kraken', () => {
  assert.equal(S.FASES.length, 7);
  assert.deepEqual(S.FASES[6], { nome: 'Mar do Kraken', bloqueada: true });
  assert.deepEqual(S.KRAKEN, {});
  for (const m in S.SEMENTES) assert.equal(S.SEMENTES[m].length, 6, m);
  assert.doesNotMatch(ler('src/logica-site.js'), /geiser', 'tentaculo', 'bala'|vida: 16/);
});

test('os 6 primeiros mares do site são iguais aos do jogo completo', () => {
  for (let f = 0; f < 6; f++) for (const m in L.MODOS) assert.deepEqual(S.gera(f, m), L.gera(f, m), `fase ${f + 1} ${m}`);
});

test('a loja cobra só o 7º mar, por R$ 1,99, e fala do Kraken', () => {
  const loja = ler('src/loja-site.js');
  assert.match(loja, /const GRATIS = 6;/);
  assert.match(loja, /const JOGO = 'barquinho';/);
  assert.match(loja, /R\$ 1,99/);
  assert.match(loja, /Kraken/);
  assert.match(ler('index.html'), /src\/logica-site\.js/);
  assert.doesNotMatch(ler('index.html'), /src\/logica\.js/);
});

test('com o que o banco manda, o 7º mar do site fica igual ao do jogo completo e dá para derrotar o Kraken', async () => {
  const { pago } = await import('../../ferramentas/monta-barquinho-site.mjs');
  const { joga } = require('./robo.js');
  const dados = JSON.parse(JSON.stringify(pago()));            // como chega do banco (JSON)
  const S2 = require('../src/logica-site.js');
  S2.FASES[6] = dados.fase; Object.assign(S2.KRAKEN, dados.kraken); for (const m in S2.SEMENTES) S2.SEMENTES[m][6] = dados.sementes[m];
  for (const m in L.MODOS) {
    assert.deepEqual(S2.gera(6, m), L.gera(6, m), m);
    const J = S2.nova(6, m); joga(J); assert.equal(J.estado, 'chegou', m);
  }
});
