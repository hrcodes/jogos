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

test('o site não tem o 7º mar, os modos Médio e Impossível nem a força do Kraken', () => {
  assert.equal(S.FASES.length, 7);
  assert.deepEqual(S.FASES[6], { nome: 'Mar do Kraken', bloqueada: true });
  assert.deepEqual(S.KRAKEN, {});
  assert.deepEqual(Object.keys(S.MODOS), ['facil', 'medio', 'impossivel'], 'a ordem dos modos entra no sorteio dos mapas');
  assert.deepEqual(S.MODOS.medio, { nome: 'Médio', bloqueado: true });
  assert.deepEqual(S.MODOS.impossivel, { nome: 'Impossível', bloqueado: true });
  assert.deepEqual(S.SEMENTES, { facil: [0, 0, 0, 0, 0, 0] });
  assert.doesNotMatch(ler('src/logica-site.js'), /geiser', 'tentaculo', 'bala'|vida: 16|vel: 1\.6/);
});

test('os 6 primeiros mares do Fácil no site são iguais aos do jogo completo', () => {
  for (let f = 0; f < 6; f++) assert.deepEqual(S.gera(f, 'facil'), L.gera(f, 'facil'), `fase ${f + 1}`);
});

test('a loja cobra R$ 4,90 pelo 7º mar e pelos modos Médio e Impossível, e fala do Kraken', () => {
  const loja = ler('src/loja-site.js');
  assert.match(loja, /const GRATIS = 6;/);
  assert.match(loja, /const JOGO = 'barquinho';/);
  assert.match(loja, /R\$ 4,90/);
  assert.doesNotMatch(loja, /1,99/);
  assert.match(loja, /Médio e Impossível/);
  assert.match(loja, /Kraken/);
  assert.match(ler('index.html'), /src\/logica-site\.js/);
  assert.doesNotMatch(ler('index.html'), /src\/logica\.js/);
});

test('com o que o banco manda, o site fica igual ao jogo completo em todos os modos e dá para derrotar o Kraken', async () => {
  const { pago } = await import('../../ferramentas/monta-barquinho-site.mjs');
  const { joga } = require('./robo.js');
  const dados = JSON.parse(JSON.stringify(pago()));            // como chega do banco (JSON)
  const S2 = require('../src/logica-site.js');
  S2.FASES[6] = dados.fase; Object.assign(S2.KRAKEN, dados.kraken);
  for (const m in dados.modos) { delete S2.MODOS[m].bloqueado; Object.assign(S2.MODOS[m], dados.modos[m]); }
  for (const m in dados.sementes) S2.SEMENTES[m] = dados.sementes[m].slice();
  assert.deepEqual(S2.MODOS, L.MODOS);
  for (const m in L.MODOS) for (let f = 0; f < 7; f++) assert.deepEqual(S2.gera(f, m), L.gera(f, m), `fase ${f + 1} ${m}`);
  for (const m in L.MODOS) { const J = S2.nova(6, m); joga(J); assert.equal(J.estado, 'chegou', m); }
});
