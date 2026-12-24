// Regras e desafio da Torre.  Rodar: node --test torre/tests/
const test = require('node:test'), assert = require('node:assert');
const L = require('../src/logica.js'), D = require('../src/desafio.js');
const poe = (S, pos) => { S.vez.pos = pos; return L.solta(S); };
const perto = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('ritmo pedido pelo Helder: tempo para cruzar a tela de 1,2 s no 100, 0,6 s no 300 e 0,2 s no 1000', () => {
  const tempo = n => 2 * L.VAI / L.velocidade(n);
  for (const [n, s] of [[100, 1.2], [300, 0.6], [1000, 0.2]]) assert.ok(Math.abs(tempo(n) - s) < 1e-9, `${n}: ${tempo(n)}`);
  assert.ok(tempo(0) > 2, 'começa calmo');
});
test('regressão: a velocidade sobe sempre, sem teto (o Helder chegou a 292 e ela tinha parado)', () => {
  for (let n = 0; n < 1500; n++) assert.ok(L.velocidade(n + 1) > L.velocidade(n), String(n));
});
test('o perfeito aperta aos poucos, mas até no 1000 a folga total é maior que dois quadros da tela', () => {
  const s = n => 2 * L.folga(n) / L.velocidade(n);
  assert.ok(s(300) < s(100) && s(1000) < s(300)); for (const n of [300, 1000, 1500]) assert.ok(s(n) > 2 / 60, String(n));
});
test('o andar vai e volta sem passar do limite, mesmo com quadro longo', () => {
  const S = L.novo(); let min = 9, max = -9;
  for (let i = 0; i < 2000; i++) { L.passo(S, i % 7 ? 0.016 : 0.05); min = Math.min(min, S.vez.pos); max = Math.max(max, S.vez.pos); }
  assert.ok(min >= -L.VAI && max <= L.VAI && min < -L.VAI + 0.3 && max > L.VAI - 0.3);
});
test('torto: o que sobra cai, e o que fica mais a sobra dá o andar inteiro', () => {
  for (const e of [0.8, -0.8]) {
    const S = L.novo(), r = poe(S, e);
    assert.equal(r.tipo, 'cortou'); perto(r.fica.w, 2.2); perto(r.sobra.w, 0.8); perto(r.fica.x, e / 2);
    const [a, b] = e > 0 ? [r.fica, r.sobra] : [r.sobra, r.fica]; perto(a.x + a.w / 2, b.x - b.w / 2);
    perto(b.x + b.w / 2 - (a.x - a.w / 2), 3); assert.equal(S.n, 1); assert.equal(S.vez.eixo, 'z');
  }
});
test('o próximo andar tem o tamanho e o lugar do que ficou', () => {
  const S = L.novo(); poe(S, 1); const r = poe(S, -0.5);
  perto(r.fica.w, 2); perto(r.fica.x, 0.5); perto(r.fica.d, 2.5); perto(r.fica.z, -0.25);
});
test('quase certo conta como perfeito e não perde nada', () => {
  const S = L.novo(), r = poe(S, L.folga(0) * 0.9);
  assert.equal(r.tipo, 'perfeito'); assert.deepEqual(S.topo, { x: 0, z: 0, w: 3, d: 3 }); assert.equal(S.seguidos, 1);
  poe(S, 0.9); assert.equal(S.seguidos, 0, 'errou, recomeça a conta');
});
test('do 5º perfeito seguido em diante a torre recupera um pouco, nunca além do tamanho inicial', () => {
  const S = L.novo(); poe(S, 1); poe(S, 1);
  for (let i = 0; i < 4; i++) { assert.ok(!poe(S, 0).cresceu); } perto(S.topo.w, 2);
  assert.ok(poe(S, 0).cresceu); for (let i = 0; i < 40; i++) poe(S, 0);
  assert.equal(S.topo.w, 3); assert.equal(S.topo.d, 3);
});
test('fora da torre: acaba, não conta o andar e não aceita mais toque', () => {
  const S = L.novo(); poe(S, 0); const r = poe(S, 3.1);
  assert.equal(r.tipo, 'errou'); assert.ok(S.acabou); assert.equal(S.n, 1); assert.equal(L.solta(S), null);
  const p = S.vez.pos; L.passo(S, 1); assert.equal(S.vez.pos, p);
});

test('primeiro andar: toque fora da torre é ignorado, para o toque duplo no "Jogar" não acabar com a partida', () => {
  const S = L.novo(); assert.equal(poe(S, -4), null); assert.ok(!S.acabou); assert.equal(S.n, 0);
  assert.equal(poe(S, 0).tipo, 'perfeito');
});

test('desafio: o link leva um código, sem o número à vista; código mexido ou número solto não abre desafio', () => {
  const vistos = new Set();
  for (let n = 1; n <= 9999; n++) { const c = D.codigo(n); assert.match(c, /^[a-z0-9]{7}$/); vistos.add(c); if (n % 97 === 0 || n > 9990) assert.equal(D.le(`?d=${c}`), n); }
  assert.equal(vistos.size, 9999, 'cada resultado tem o seu código');
  const u = new URL(D.link('https://hrcodes.github.io/jogos/torre/?d=5&utm=x#a', 74)); assert.equal(u.search, `?d=${D.codigo(74)}`); assert.equal(u.hash, '');
  const c = D.codigo(74); for (const b of ['', '?d=', '?d=74', '?d=<b>', `?d=${c.slice(0, -1)}${c.endsWith('a') ? 'b' : 'a'}`]) assert.equal(D.le(b), 0, b);
});
test('desafio: só fala em recorde quando é recorde', () => {
  assert.equal(D.texto(74, true), 'Olha o meu recorde no jogo da Torre: 74 andares! 🏗️\nDuvido que você consiga me passar 😏');
  assert.match(D.texto(1, false), /^Fiz 1 andar no jogo da Torre!/);
});
test('desafio: manda a imagem com texto e link; sem isso, o texto; sem nada, abre o WhatsApp', async () => {
  const pagina = 'https://x.io/torre/', foto = { name: 'torre-9.jpg' }, idas = [], abertos = [], abre = u => abertos.push(u);
  const nav = (files, erro) => ({ canShare: () => files, share: async d => { idas.push(d); if (erro) throw Object.assign(new Error(), { name: erro }); } });
  assert.equal(await D.manda({ n: 9, pagina, imagem: foto, nav: nav(true), abre }), 'imagem');
  assert.deepEqual(idas.pop(), { files: [foto], text: `${D.texto(9)}\nhttps://x.io/torre/?d=${D.codigo(9)}` });
  assert.equal(await D.manda({ n: 9, pagina, imagem: foto, nav: nav(false), abre }), 'texto'); assert.ok(!idas.pop().files);
  assert.equal(await D.manda({ n: 9, pagina, imagem: null, nav: nav(true), abre }), 'texto');
  assert.equal(await D.manda({ n: 9, pagina, imagem: foto, nav: nav(true, 'AbortError'), abre }), 'desistiu'); assert.equal(abertos.length, 0);
  assert.equal(await D.manda({ n: 9, pagina, imagem: foto, nav: nav(true, 'NotAllowedError'), abre }), 'falhou'); assert.equal(abertos.length, 0, 'não abre janela depois da espera: o iPhone bloqueia');
  assert.equal(await D.manda({ n: 9, pagina, imagem: foto, nav: {}, abre }), 'whatsapp');
  assert.ok(decodeURIComponent(abertos[0]).endsWith(`https://x.io/torre/?d=${D.codigo(9)}`));
});
test('imagem do desafio: diz os andares e o endereço do site, com ou sem o logo', () => {
  for (const logo of [null, {}]) for (const [n, diz] of [[1, 'andar'], [34, 'andares']]) {
    const textos = [], fotos = [], x = { createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, beginPath() {}, roundRect() {}, fill() {}, drawImage: i => fotos.push(i), fillText: t => textos.push(String(t)), measureText: () => ({ width: 600 }) };
    const torre = {}, c = D.desenha({ getContext: () => x }, { n, ceu: ['#000', '#fff'], torre: () => torre, logo });
    assert.deepEqual([c.width, c.height], [1080, 1080]); assert.deepEqual(textos.slice(0, 2), [String(n), diz]);
    assert.ok(textos.some(t => t.includes('hrcodes.github.io/jogos'))); assert.deepEqual(fotos, logo ? [torre, logo] : [torre]);
  }
});
