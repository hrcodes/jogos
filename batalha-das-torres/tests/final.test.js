const test = require('node:test');
const assert = require('node:assert');
const F = require('../src/final.js');

test('anotaEstrela guarda só a melhor nota de cada fase', () => {
  let t = F.anotaEstrela({}, 5, 2);
  t = F.anotaEstrela(t, 5, 1);
  assert.deepStrictEqual(t, { 5: 2 });
  t = F.anotaEstrela(t, 5, 3);
  assert.strictEqual(t[5], 3);
});

test('anotaEstrela não mexe na tabela original', () => {
  const orig = { 1: 1 };
  F.anotaEstrela(orig, 1, 3);
  assert.deepStrictEqual(orig, { 1: 1 });
});

test('totalEstrelas soma tudo e aguenta tabela vazia', () => {
  assert.strictEqual(F.totalEstrelas({ 0: 3, 1: 2, 99: 1 }), 6);
  assert.strictEqual(F.totalEstrelas(null), 0);
});

test('pergunta da trava tem 3 opções diferentes e uma certa', () => {
  for (let i = 0; i < 50; i++) {
    const q = F.pergunta();
    assert.strictEqual(q.opcoes.length, 3);
    assert.strictEqual(new Set(q.opcoes).size, 3);
    assert.ok(q.opcoes.includes(q.certa));
    const [a, b] = q.texto.split(' × ').map(Number);
    assert.strictEqual(a * b, q.certa);
    assert.ok(a >= 6 && a <= 9 && b >= 6 && b <= 9);
  }
});

test('links do final são da HRO Games X', () => {
  assert.match(F.INSTAGRAM, /^https:\/\/www\.instagram\.com\/hrogamesx\/$/);
  assert.match(F.PLAY, /^https:\/\/play\.google\.com\/store\/apps\/developer\?id=HRO\+Games$/);
});

test('YouTube, quando preenchido, é um endereço do youtube.com', () => {
  if (F.YOUTUBE) assert.match(F.YOUTUBE, /^https:\/\/(www\.)?youtube\.com\//);
});

test('trava: depois de errar, só tenta de novo quando a espera acabar', () => {
  assert.strictEqual(F.podeTentar(1000, 0), true);
  assert.strictEqual(F.podeTentar(1000, 1000 + F.ESPERA), false);
  assert.strictEqual(F.podeTentar(1000 + F.ESPERA, 1000 + F.ESPERA), true);
});
