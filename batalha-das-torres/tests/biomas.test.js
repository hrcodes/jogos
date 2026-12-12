const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../src/biomas.js');
const L = require('../src/logica.js');

test('ambientes: um a cada 10 fases, cobrindo as 100', () => {
  assert.equal(B.BIOMAS.length * B.POR_BLOCO, L.TOTAL);
  assert.equal(B.bioma(0).id, 'jardim');
  assert.equal(B.bioma(9).id, 'jardim');
  assert.equal(B.bioma(10).id, 'gelo');
  assert.equal(B.bioma(L.TOTAL - 1).id, 'nuvens');
  assert.equal(B.bloco(500), B.BIOMAS.length - 1, 'fora da faixa fica no último');
});

test('ambientes: nomes e ids únicos, e cada um tem cor para o menu', () => {
  const ids = new Set(B.BIOMAS.map(b => b.id)), nomes = new Set(B.BIOMAS.map(b => b.nome));
  assert.equal(ids.size, B.BIOMAS.length); assert.equal(nomes.size, B.BIOMAS.length);
  for (const b of B.BIOMAS) assert.match(b.cor, /^#[0-9a-f]{6}$/i, b.id);
});

test('ambientes: texturas e árvores conhecidas', () => {
  const ARVORES = ['normal', 'pinheiro', 'cacto', 'palmeira', 'outono', 'morta', 'lava', 'cerejeira'];
  const TX = ['grama', 'terra', 'areia', 'tijolo', 'telha', 'madeira'];
  for (const b of B.BIOMAS) {
    if (b.arvore) assert.ok(ARVORES.includes(b.arvore), b.id + ': ' + b.arvore);
    for (const k in b.tx || {}) { assert.ok(TX.includes(k), b.id + ': ' + k); assert.equal(typeof b.tx[k][2], 'function'); }
    if (b.clima) assert.ok(['neve', 'poeira', 'vagalume', 'folhas', 'brasa', 'chuva', 'petalas'].includes(b.clima.tipo), b.id);
  }
});

test('ambientes: cores só de materiais que existem, luz e modo do mar válidos, flores com 4 cores', () => {
  const MATERIAIS = ['pedra', 'parede', 'escuro', 'madeira', 'grama', 'terra', 'areia', 'folha', 'folha2', 'folha3', 'rocha', 'pele', 'tinta', 'neve', 'janela', 'brilho'];
  for (const b of B.BIOMAS) {
    for (const k in b.m || {}) assert.ok(MATERIAIS.includes(k), b.id + ': material ' + k);
    if (b.solP) assert.ok(b.solP.length === 3 && b.solP.every(Number.isFinite), b.id + ': solP');
    if (b.modo != null) assert.ok([0, 1, 2, 3].includes(b.modo), b.id + ': modo');
    if (b.flores) assert.equal(b.flores.length, 4, b.id + ': flores');
  }
});

test('ambientes: toda textura desenha sem erro (contexto 2D de mentira)', () => {
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (const b of B.BIOMAS) for (const k in b.tx || {}) { const [w, h, desenha] = b.tx[k]; assert.doesNotThrow(() => desenha(ctx, r, w, h), b.id + '.' + k); }
});
