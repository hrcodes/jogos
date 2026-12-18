// Tutorial da fase 1: cada lição só avança quando a pessoa faz o que foi pedido.  Rodar: node --test batalha-das-torres/tests/
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/logica.js');
const Tut = require('../src/tutorial.js');
const B = require('../src/biomas.js');

const roda = (J, s, dt = 1 / 30) => { for (let t = 0; t < s; t += dt) L.passo(J, dt); return J; };
// como o jogo faz a cada quadro: anda a partida (se não estiver pausada), confere o tutorial e limpa os eventos
function quadro(T, J, s = 0) {
  if (!Tut.passo(T).pausa) roda(J, s);
  const mudou = Tut.avanca(T, J, s || 1 / 30);
  J.eventos.length = 0;
  return mudou;
}
const ate = (T, J, id, max = 60) => { for (let t = 0; t < max && Tut.passo(T).id !== id; t += 0.5) quadro(T, J, 0.5); return Tut.passo(T).id; };

test('tutorial: do primeiro passo até a luta, na ordem', () => {
  const J = L.nova(0, 1), T = Tut.novo();
  assert.equal(Tut.passo(T).id, 'oi');
  assert.equal(quadro(T, J), false, 'espera o botão');
  T.ok = true; quadro(T, J);
  assert.equal(Tut.passo(T).id, 'liga');
  assert.equal(Tut.passo(T).pausa, true, 'pausado enquanto ensina a arrastar');

  L.cria(J, 0, 1); quadro(T, J);
  assert.equal(Tut.passo(T).id, 'conquista');
  assert.equal(ate(T, J, 'corta'), 'corta', 'conquistou a casa');

  const c = J.caminhos.find(k => k.de === 0); L.corta(J, c, 0.5); quadro(T, J);
  assert.equal(Tut.passo(T).id, 'cresce');
  assert.equal(J.cresceX, 3, 'cresce mais rápido para não cansar');
  assert.equal(ate(T, J, 'duas', 30), 'duas', 'chegou ao nível 10');
  assert.ok(J.predios[0].nivel >= 10);
  assert.equal(J.cresceX, 1);

  L.cria(J, 0, 2); quadro(T, J);
  assert.equal(Tut.passo(T).id, 'duas', 'uma estrada só não basta');
  L.cria(J, 0, 3); quadro(T, J);
  assert.equal(Tut.passo(T).id, 'max');
  T.ok = true; quadro(T, J);
  assert.equal(Tut.passo(T).id, 'torre');
  assert.equal(ate(T, J, 'ajudas', 40), 'ajudas');

  assert.equal(Tut.passo(T).so, 'reforco', 'só o +10 fica ativo nessa lição');
  L.ajuda(J, 'reforco'); quadro(T, J);
  assert.equal(Tut.passo(T).id, 'ataque');
  assert.equal(J.calmo, false, 'o inimigo acorda');
  assert.ok(J.ias.length > 0, 'e a IA começa a jogar');
});

test('tutorial: lição que já foi feita sozinha não trava (a torre conquistada antes da hora)', () => {
  const J = L.nova(0, 1), T = Tut.novo();
  T.i = Tut.PASSOS.findIndex(p => p.id === 'torre');
  J.predios[3].dono = L.JOGADOR;
  quadro(T, J);
  assert.equal(Tut.passo(T).id, 'ajudas');
});

test('tutorial: sem estrada para cortar, pula a lição de cortar', () => {
  const J = L.nova(0, 1), T = Tut.novo();
  T.i = Tut.PASSOS.findIndex(p => p.id === 'corta');
  quadro(T, J);
  assert.equal(Tut.passo(T).id, 'cresce');
});

test('tutorial: todo passo tem texto curto e o que mostra existe', () => {
  const J = L.nova(0, 1);
  for (const p of Tut.PASSOS) {
    assert.ok(p.texto && p.texto.length <= 190, `${p.id}: texto curto`);
    for (const f of p.foco || []) assert.ok(f === 'estrada' || f === 'ajudas' || J.predios[f], `${p.id}: foco ${f}`);
  }
});

test('mundos: cada um tem a frase de boas-vindas da transição', () => {
  for (const b of B.BIOMAS.slice(1)) assert.match(B.bemVindo(b), /^Bem-vindo (ao|à|às|aos) /);
  assert.equal(B.bemVindo(B.BIOMAS[1]), 'Bem-vindo às Terras Geladas');
});

test('tutorial: estrada feita antes da hora não trava a lição de ligar', () => {
  const J = L.nova(0, 1), T = Tut.novo();
  L.cria(J, 0, 1); J.eventos.length = 0;                     // arrastou ainda na tela de boas-vindas
  T.ok = true; quadro(T, J);
  assert.equal(Tut.passo(T).id, 'liga');
  quadro(T, J);
  assert.equal(Tut.passo(T).id, 'conquista');
});

test('tutorial: ligou uma estrada enquanto esperava o nível 10, volta a pedir o corte', () => {
  const J = L.nova(0, 1), T = Tut.novo();
  T.i = Tut.PASSOS.findIndex(p => p.id === 'cresce');
  L.cria(J, 0, 2); quadro(T, J);
  assert.equal(Tut.passo(T).id, 'corta', 'sem cortar o castelo não cresce');
});

test('transição: só na primeira fase de um mundo novo, e recomeçar não repete', () => {
  assert.equal(B.abreMundo(10, 0), true, 'fase 11 vindo do Jardim');
  assert.equal(B.abreMundo(10, 1), false, 'recomeçar a fase 11');
  assert.equal(B.abreMundo(11, 0), false, 'fase 12 não é a primeira do mundo');
  assert.equal(B.abreMundo(0, -1), false, 'o tutorial não tem mundo anterior');
  assert.equal(B.abreMundo(20, -1), true, 'abriu o app direto na fase 21');
});
