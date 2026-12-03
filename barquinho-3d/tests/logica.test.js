// Regras do Barquinho.  Rodar: node --test barquinho-3d/tests/
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/logica.js');
const { joga } = require('./robo.js');
const conta = (ev, t) => ev.filter(e => e.tipo === t).length;
// põe o barco a um passo de bater num obstáculo parado
function naPedra(J, i = 0) {
  const o = J.nivel.obst.filter(q => q.tipo === 'pedra' && !q.fora)[i];
  Object.assign(J, { x: o.x, d: o.d - 2, vx: 0, livre: 0 }); return o;
}

for (const m in L.MODOS) for (let f = 0; f < L.FASES.length; f++)
  test(`dá para vencer: fase ${f + 1} no ${m}, do começo e do save`, () => {
    const J = L.nova(f, m); joga(J); assert.equal(J.estado, 'chegou');
    const K = L.nova(f, m); K.salvo = true; L.volta(K); assert.equal(K.d, K.nivel.meio); joga(K); assert.equal(K.estado, 'chegou');
    const R = L.nova(f, m); joga(R, () => 0); assert.equal(R.estado, 'afundou', 'seguir reto não pode vencer');
  });

test('a dificuldade muda a velocidade do barco e o mapa é sempre o mesmo', () => {
  const v = m => L.velAlvo(L.nova(2, m));
  assert.ok(v('facil') < v('medio') && v('medio') < v('impossivel'));
  assert.deepEqual(L.gera(3, 'medio'), L.gera(3, 'medio'));
});

test('a partir da fase 2 há obstáculos que se movem', () => {
  for (let f = 0; f < L.FASES.length; f++) assert.equal(L.gera(f, 'medio').obst.some(o => o.tipo !== 'pedra'), f > 0, `fase ${f + 1}`);
});

test('são 7 mares e, no impossível, a fase 1 já tem obstáculo que se move', () => {
  assert.equal(L.FASES.length, 7); assert.ok(L.gera(0, 'impossivel').obst.some(o => o.tipo !== 'pedra'));
});

test('uma vida só: bateu, afundou', () => {
  const J = L.nova(0, 'medio'); naPedra(J); const ev = L.passo(J, 1 / 60, 0);
  assert.equal(conta(ev, 'bateu') + conta(ev, 'afundou') > 0, true); assert.equal(J.estado, 'afundou');
});

test('escudo segura uma batida; invencível quebra o obstáculo', () => {
  const J = L.nova(0, 'medio'); J.escudo = true; naPedra(J);
  assert.equal(conta(L.passo(J, 1 / 60, 0), 'escudo'), 1); assert.ok(!J.escudo); assert.equal(J.vidas, 1);
  J.estrela = 3; const o = naPedra(J, 2); assert.equal(conta(L.passo(J, 1 / 60, 0), 'quebrou'), 1); assert.ok(o.fora); assert.equal(J.vidas, 1);
});

test('save: volta ao meio só com as moedas de antes dele', () => {
  const J = L.nova(1, 'medio'), N = J.nivel; N.moedas[0].pega = true; J.moedas = 1;
  J.d = N.meio - 0.01; assert.equal(conta(L.passo(J, 1 / 60, 0), 'save'), 1);
  const depois = N.moedas.find(c => c.d > N.meio + 10); Object.assign(J, { d: depois.d, x: depois.x }); L.passo(J, 1 / 60, 0); assert.ok(depois.pega);
  J.vidas = 0; J.estado = 'afundou'; L.volta(J);
  assert.equal(J.d, N.meio); assert.equal(J.vidas, 1); assert.equal(J.moedas, 1); assert.ok(!depois.pega && N.moedas[0].pega);
});

test('sem save, afundar volta ao começo com zero moedas', () => {
  const J = L.nova(0, 'facil'); J.nivel.moedas[0].pega = true; L.volta(J);
  assert.equal(J.d, 0); assert.equal(J.moedas, 0);
});

test('moeda conta uma vez só e o ímã pega de longe', () => {
  const J = L.nova(0, 'medio'), c = J.nivel.moedas[3]; Object.assign(J, { d: c.d, x: c.x > 0 ? c.x - 6 : c.x + 6, livre: 9 });
  L.passo(J, 1 / 60, 0); assert.ok(!c.pega); J.ima = 5; L.passo(J, 1 / 60, 0); assert.ok(c.pega);
  const n = J.moedas; L.passo(J, 1 / 60, 0); assert.equal(J.moedas, n);
});

test('cada fase tem os 3 poderes e nenhuma moeda dentro de pedra', () => {
  for (const m in L.MODOS) for (let f = 0; f < L.FASES.length; f++) {
    const N = L.gera(f, m); assert.equal(new Set(N.poderes.map(p => p.tipo)).size, 3);
    for (const c of N.moedas) for (const o of N.obst) if (o.tipo === 'pedra') assert.ok(Math.hypot(c.x - o.x, c.d - o.d) > o.r + 1);
    assert.ok(N.moedas.length > 60 && N.moedas.length < 160);
  }
});

test('bala de canhão mira o barco, avisa antes e só machuca ao cair', () => {
  const J = L.nova(4, 'medio'), o = J.nivel.obst.find(q => q.tipo === 'bala'); J.x = 3; J.d = o.d - 20; J.vel = 20; J.livre = 9;
  assert.equal(conta(L.passo(J, 1 / 60, 0), 'tiro'), 1); assert.ok(Math.abs(o.x - 3) < 0.1);
  assert.ok(!L.ativo(o, J.t + 1)); assert.ok(L.ativo(o, J.t + L.BALA.aviso + 0.1)); assert.ok(!L.ativo(o, J.t + 3));
});

/* ---------- chefão: o Kraken no fim do 7º mar ---------- */
const luta = (modo = 'medio') => { const J = L.nova(6, modo); J.d = J.nivel.fim; const ev = L.passo(J, 1 / 60, 0); assert.equal(conta(ev, 'chefe'), 1); return J; };
const roda = (J, seg, fogo = false) => { const ev = []; for (let i = 0; i < seg * 60; i++) ev.push(...L.passo(J, 1 / 60, 0, fogo)); return ev; };
const calmo = (J, aberto) => Object.assign(J.K, { prox: 99, muda: 99, aberto, golpes: [] });

test('só o último mar tem chefão, e ele começa na chegada', () => {
  assert.deepEqual(L.FASES.map(F => !!F.chefe), [false, false, false, false, false, false, true]);
  const J = luta(); assert.equal(J.estado, 'jogo'); assert.ok(J.escudo); assert.ok(J.K.vida > 0);
});

test('Kraken fechado defende o tiro; aberto, perde vida', () => {
  const J = luta(); calmo(J, false); let ev = roda(J, 1.2, true);
  assert.ok(conta(ev, 'defendeu') > 0); assert.equal(J.K.vida, J.K.max);
  J.K.tiros = []; J.K.t = 0; calmo(J, true); ev = roda(J, 1.2, true);
  assert.ok(conta(ev, 'acertou') > 0); assert.equal(J.K.vida, J.K.max - conta(ev, 'acertou'));
});

test('a patada avisa antes; o escudo segura uma e a segunda afunda', () => {
  const J = luta(); calmo(J, false); const bate = () => J.K.golpes.push({ tipo: 'patada', t0: J.K.t, aviso: 1, x: J.x, r: 1.7 });
  bate(); assert.equal(conta(roda(J, 0.9), 'escudo'), 0); assert.equal(conta(roda(J, 0.3), 'escudo'), 1); assert.equal(J.estado, 'jogo');
  J.escudo = false; J.livre = 0; bate(); roda(J, 1.3); assert.equal(J.estado, 'afundou');
});

test('o Kraken sempre dá patada, em toda dificuldade', () => {
  for (const m in L.MODOS) { const J = luta(m); J.livre = 99; assert.ok(conta(roda(J, 12), 'patada') > 0, m); }
});

test('afundar na luta recomeça a luta, com escudo e o Kraken inteiro', () => {
  const J = luta(); J.K.vida = 3; J.estado = 'afundou'; L.volta(J);
  assert.ok(J.K); assert.equal(J.K.vida, J.K.max); assert.ok(J.escudo); assert.equal(J.estado, 'jogo');
});

test('vencer o Kraken termina a fase', () => {
  const J = luta(); calmo(J, true); J.K.vida = 1; const ev = roda(J, 5, true);
  assert.equal(conta(ev, 'derrotou'), 1); assert.equal(conta(ev, 'chegou'), 1); assert.equal(J.estado, 'chegou');
});
