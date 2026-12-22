const test = require('node:test');
const assert = require('node:assert');
const A = require('../src/abertura.js');
const L = require('../src/logica.js');

const perto = (a, b, eps = 1e-6) => a.every((v, i) => Math.abs(v - b[i]) < eps);

test('abertura começa bem alto e termina exatamente na vista do menu', () => {
  const ini = A.pose(0), fim = A.pose(A.DURACAO);
  assert.ok(ini.pos[1] > 50, 'começa acima das nuvens');
  assert.ok(perto(fim.pos, A.orbita(A.ORBITA.ang)), 'termina na órbita do menu');
  assert.ok(perto(fim.alvo, A.ORBITA.alvo));
  assert.strictEqual(ini.fov, A.LENTE.jogo);
  assert.strictEqual(fim.fov, A.LENTE.jogo, 'a lente volta à do jogo para o menu não dar pulo');
  assert.ok(A.pose(4).fov > 50, 'no meio do voo a lente abre');
});

test('a câmera anda sem saltos', () => {
  let ant = A.pose(0);
  for (let t = 0.01; t <= A.DURACAO; t += 0.01) {
    const q = A.pose(t), passo = Math.hypot(...q.pos.map((v, i) => v - ant.pos[i]));
    assert.ok(passo < 0.5, `salto de ${passo.toFixed(2)} em t=${t.toFixed(2)}`);
    ant = q;
  }
});

test('a câmera nunca atravessa um prédio nem o chão', () => {
  const ESC = 1.12, alto = (tp, nivel) => (tp === 't' ? 2.8 : nivel < 10 ? 2.0 : 3.6) * ESC;   // casa pequena (nível < 10) é baixinha
  for (let t = 0; t <= A.DURACAO; t += 0.02) {
    const [x, y, z] = A.pose(t).pos;
    assert.ok(y > 0.8, `rente demais ao chão em t=${t.toFixed(2)}`);
    for (const [tp, px, pz, , nivel] of A.FASE.p) {
      const d = Math.hypot(x - px, z - pz);
      assert.ok(d > 1.6 || y > alto(tp, nivel) + 0.6, `dentro do prédio em (${px}, ${pz}) em t=${t.toFixed(2)}`);
    }
  }
});

test('a batalha da abertura mostra soldados, tanques e aviões e não acaba antes do menu', () => {
  const J = L.nova(0, 7, A.FASE, { bomba: false, reforco: false, congela: false });
  for (const [de, para, dono] of A.ESTRADAS) assert.ok(L.cria(J, de, para, dono), `estrada ${de}→${para}`);
  const tipos = new Set();
  for (let i = 0; i < (A.ANTES + A.DURACAO) * 60; i++) {
    L.passo(J, 1 / 60);
    for (const t of J.tropas) tipos.add(t.tipo || 1);
  }
  assert.deepStrictEqual([...tipos].sort(), [1, 2, 3]);
  assert.strictEqual(J.estado, 'jogando');
});

test('letreiros: nuvens no começo, título no fim, véu só no último meio segundo', () => {
  assert.strictEqual(A.nuvens(0), 1);
  assert.strictEqual(A.nuvens(3), 0);
  assert.ok(A.apresenta(1.2) === 1 && A.apresenta(4) === 0);
  assert.ok(A.titulo(3) === 0 && A.titulo(A.DURACAO) === 1);
  assert.strictEqual(A.veu(A.DURACAO - 1), 0);
  assert.strictEqual(A.veu(A.DURACAO), 1);
});

test('tocar na tela pula para o final suave (não corta seco) e nunca volta no tempo', () => {
  assert.strictEqual(A.pula(1), A.DURACAO - 0.5);
  assert.strictEqual(A.pula(A.DURACAO - 0.2), A.DURACAO - 0.2);
});

test('com "reduzir movimento" ligado não tem abertura', () => {
  assert.strictEqual(A.toca(true), false);
  assert.strictEqual(A.toca(false), true);
});

test('vento: forte no mergulho, mais calmo no voo baixo e mudo quando o véu fecha', () => {
  const mergulho = A.vento(1.2), voo = A.vento(5.0), fim = A.vento(A.DURACAO);
  assert.ok(mergulho.vol > voo.vol, 'mergulho venta mais');
  assert.ok(mergulho.freq > voo.freq, 'mergulho é mais agudo');
  assert.ok(mergulho.vol <= 0.32, 'nunca estoura');
  assert.strictEqual(fim.vol, 0);
});

test('espadas: mais alto perto da câmera, mudo de longe', () => {
  assert.ok(A.espada(2) > A.espada(8));
  assert.strictEqual(A.espada(20), 0);
});

test('a abertura tem poucas estradas (tela limpa): só as fixas, sem IA abrindo novas', () => {
  const J = L.nova(0, 7, A.FASE, { bomba: false, reforco: false, congela: false });
  for (const [de, para, dono] of A.ESTRADAS) L.cria(J, de, para, dono);
  for (let i = 0; i < (A.ANTES + A.DURACAO) * 60; i++) L.passo(J, 1 / 60);
  assert.ok(J.caminhos.length <= A.ESTRADAS.length);
});
