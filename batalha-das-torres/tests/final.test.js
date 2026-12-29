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

test('links do final são da HRO Games X', () => {
  assert.match(F.INSTAGRAM, /^https:\/\/www\.instagram\.com\/hrogamesx\/$/);
  assert.match(F.PLAY, /^https:\/\/play\.google\.com\/store\/apps\/developer\?id=HRO\+Games$/);
});

test('YouTube, quando preenchido, é um endereço do youtube.com', () => {
  if (F.YOUTUBE) assert.match(F.YOUTUBE, /^https:\/\/(www\.)?youtube\.com\//);
});

test('redes sociais abrem direto, sem conta de matemática; no app, pelo Android', () => {
  const abas = [], w = { open: (...a) => abas.push(a), location: { href: '' } };
  new Function('window', 'module', require('fs').readFileSync(require('path').join(__dirname, '../src/final.js'), 'utf8'))(w, undefined);
  w.Final.abreLink(w.Final.INSTAGRAM, false); assert.deepStrictEqual(abas, [[w.Final.INSTAGRAM, '_blank', 'noopener']]); assert.strictEqual(w.location.href, '');
  w.Final.abreLink(w.Final.YOUTUBE, true); assert.strictEqual(w.location.href, w.Final.YOUTUBE); assert.strictEqual(abas.length, 1);
});
