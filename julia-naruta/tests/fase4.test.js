/* Fase 4 "Amarrada no tronco": sequência de teclas para se soltar (src/tronco.js). */
const test = require('node:test');
const assert = require('node:assert');
const T = require('../src/tronco.js');
const { PHASES } = require('../src/levels.js');

const DT = 1 / 60;

/* Joga a fase inteira como uma pessoa: espera `react` s para começar cada sequência
 * e `react` s entre uma tecla e outra. `wrong(G)` decide se aperta errado (para testar erro). */
function play(modeId, opts) {
  const o = Object.assign({ react: 0.3, wrong: () => false, idle: false, seed: 7, maxT: 300 }, opts);
  const G = T.newGame(modeId, o.seed);
  const ev = [];
  let wait = o.react;
  while (G.phase !== 'win' && G.phase !== 'lose' && G.t < o.maxT) {
    ev.push(...T.step(G, DT));
    if (G.phase !== 'play') { wait = o.react; continue; }
    if (o.idle) continue;
    wait -= DT;
    if (wait <= 0) {
      const right = G.seq[G.pos];
      const key = o.wrong(G) ? T.KEYS.find(k => k !== right) : right;
      ev.push(...T.press(G, key));
      wait = o.react;
    }
  }
  return { G, ev };
}

test('acertando tudo com reação de pessoa (0,3 s por tecla) ela se solta em cada modo, sem erro', () => {
  for (const m of Object.keys(T.MODES)) {
    const { G, ev } = play(m, { react: 0.3 });
    assert.strictEqual(G.phase, 'win', m);
    assert.strictEqual(G.errors, 0, m);
    assert.strictEqual(G.ropes, 0, `${m}: todas as cordas arrebentaram`);
    assert.strictEqual(ev.filter(e => e.kind === 'round').length, T.MODES[m].rounds);
    assert.ok(ev.some(e => e.kind === 'free'));
  }
});

test('o Impossível é bem difícil: reação de 0,45 s por tecla não dá conta', () => {
  const { G } = play('impossivel', { react: 0.45 });
  assert.strictEqual(G.phase, 'lose');
  const facil = play('facil', { react: 0.45 }).G;
  assert.strictEqual(facil.phase, 'win', 'no Fácil a mesma reação passa');
});

test('quem não aperta nada perde no 3º erro (tempo esgotado)', () => {
  const { G, ev } = play('facil', { idle: true });
  assert.strictEqual(G.phase, 'lose');
  const errs = ev.filter(e => e.kind === 'error');
  assert.strictEqual(errs.length, 3);
  assert.ok(errs.every(e => e.reason === 'time'));
  assert.strictEqual(G.round, 0);
});

test('apertando aleatório perde', () => {
  let s = 99;
  const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; };
  for (const m of Object.keys(T.MODES)) {
    const G = T.newGame(m, 3);
    while (G.phase !== 'win' && G.phase !== 'lose' && G.t < 300) {
      T.step(G, DT);
      if (G.phase === 'play' && Math.floor(G.t / DT) % 12 === 0) T.press(G, T.KEYS[Math.floor(rnd() * 5)]);
    }
    assert.strictEqual(G.phase, 'lose', m);
  }
});

test('tecla errada é erro; com 2 erros ainda dá para vencer, o 3º perde', () => {
  let n = 0;
  const dois = play('normal', { wrong: G => G.round === 3 && G.pos === 1 && n++ < 2 });
  assert.strictEqual(dois.G.errors, 2);
  assert.strictEqual(dois.G.phase, 'win');
  let k = 0;
  const tres = play('normal', { wrong: G => G.round === 3 && G.pos === 1 && k++ < 3 });
  assert.strictEqual(tres.G.phase, 'lose');
  assert.strictEqual(tres.G.lives, 0);
});

test('erro recomeça a mesma rodada com uma sequência nova; fora da hora a tecla não conta', () => {
  const G = T.newGame('facil', 11);
  T.press(G, G.seq[0]);
  const antes = G.seq.slice();
  const out = T.press(G, T.KEYS.find(k => k !== G.seq[1]));
  assert.deepStrictEqual(out.map(e => e.kind), ['error']);
  assert.strictEqual(G.phase, 'gap');
  assert.deepStrictEqual(T.press(G, 'L'), [], 'na pausa depois do erro, apertar não conta');
  assert.strictEqual(G.lives, 2);
  let t = 0;
  while (G.phase === 'gap') { T.step(G, DT); t += DT; }
  assert.ok(Math.abs(t - T.C.GAP_ERR) < 2 * DT, 'pausa de ~1 s');
  assert.strictEqual(G.phase, 'play');
  assert.strictEqual(G.round, 0, 'mesma rodada');
  assert.strictEqual(G.pos, 0);
  assert.strictEqual(G.seq.length, antes.length, 'mesmo tamanho');
  assert.strictEqual(G.left, G.limit, 'tempo cheio de novo');
});

test('as rodadas ficam mais longas e mais rápidas (números do plano)', () => {
  const ex = { facil: [3, 5, 1.2, 0.9], normal: [4, 6, 0.9, 0.6], impossivel: [4, 8, 0.6, 0.38] };
  for (const [m, [l0, l1, p0, p1]] of Object.entries(ex)) {
    const M = T.MODES[m], a = T.roundSpec(M, 0), z = T.roundSpec(M, M.rounds - 1);
    assert.strictEqual(a.len, l0, m); assert.strictEqual(z.len, l1, m);
    assert.ok(Math.abs(a.per - p0) < 1e-9 && Math.abs(z.per - p1) < 1e-9, m);
    for (let r = 1; r < M.rounds; r++) {
      const s0 = T.roundSpec(M, r - 1), s1 = T.roundSpec(M, r);
      assert.ok(s1.len >= s0.len && s1.per < s0.per, `${m} rodada ${r}`);
    }
  }
  assert.deepStrictEqual([T.MODES.facil.rounds, T.MODES.normal.rounds, T.MODES.impossivel.rounds], [8, 10, 12]);
});

test('a sequência nunca repete a mesma tecla 3 vezes seguidas e usa as 5 teclas', () => {
  const G = T.newGame('impossivel', 5), seen = new Set();
  for (let i = 0; i < 400; i++) {
    const s = T.makeSeq(G, 8);
    s.forEach(k => seen.add(k));
    for (let j = 2; j < s.length; j++) assert.ok(!(s[j] === s[j - 1] && s[j] === s[j - 2]), s.join(''));
  }
  assert.deepStrictEqual([...seen].sort(), [...T.KEYS].sort());
});

test('as 4 voltas de corda arrebentam aos poucos, uma a cada quarto das rodadas', () => {
  const { ev } = play('facil', {});
  const ropes = ev.filter(e => e.kind === 'rope').map(e => e.left);
  assert.deepStrictEqual(ropes, [3, 2, 1, 0]);
  assert.strictEqual(T.ropesLeft(T.MODES.normal, 0), 4);
  assert.strictEqual(T.ropesLeft(T.MODES.normal, 10), 0);
});

test('a barra de tempo acaba = erro "time" depois de tamanho × tempo por tecla + folga de leitura', () => {
  const G = T.newGame('normal', 1);
  const lim = T.roundSpec(T.MODES.normal, 0).limit;
  assert.ok(Math.abs(lim - (4 * 0.9 + T.C.READ)) < 1e-9);
  let out = [];
  for (let t = 0; t < lim - 0.05; t += DT) out.push(...T.step(G, DT));
  assert.strictEqual(out.filter(e => e.kind === 'error').length, 0);
  for (let t = 0; t < 0.1; t += DT) out.push(...T.step(G, DT));
  assert.strictEqual(out.find(e => e.kind === 'error').reason, 'time');
});

test('a fase 4 está na lista de fases, depois da 3, e é a do tronco', () => {
  const f4 = PHASES.find(p => p.id === 4);
  assert.ok(f4 && f4.tronco, 'fase 4 marcada como tronco');
  assert.strictEqual(PHASES.indexOf(f4), 3);
});

test('regressão (revisão): só aceita tecla durante a sequência — nada da pausa, captura, final ou derrota conta', () => {
  assert.strictEqual(T.acceptsInput('play', 'play'), true);
  for (const [st, sub] of [['pause', 'play'], ['dead', 'play'], ['victory', 'outro'], ['play', 'intro'], ['play', 'outro'], ['title', 'play']]) {
    assert.strictEqual(T.acceptsInput(st, sub), false, `${st}/${sub}`);
  }
});

test('tecla que não existe é ignorada (não é erro); modo desconhecido cai no Fácil', () => {
  const G = T.newGame('facil', 2);
  assert.deepStrictEqual(T.press(G, 'X'), []);
  assert.strictEqual(G.lives, 3);
  assert.strictEqual(T.newGame('???', 1).mode, T.MODES.facil);
});

test('mesma semente = mesma sequência (o jogo sorteia uma semente nova a cada partida)', () => {
  assert.deepStrictEqual(T.newGame('normal', 77).seq, T.newGame('normal', 77).seq);
  assert.notDeepStrictEqual(T.newGame('normal', 77).seq.join() + T.newGame('normal', 78).seq.join(), T.newGame('normal', 77).seq.join().repeat(2));
});

test('na última rodada a última corda arrebenta junto com o "se soltou"', () => {
  const { ev } = play('impossivel', {});
  const i = ev.findIndex(e => e.kind === 'free');
  assert.ok(i > 0);
  assert.deepStrictEqual(ev[i - 1], { kind: 'rope', left: 0 });
});

test('tecla na pausa curta depois de "BOA!" ou de um erro não conta (nem como acerto, nem como erro)', () => {
  const G = T.newGame('facil', 4);
  for (const k of G.seq.slice()) T.press(G, k);
  assert.strictEqual(G.phase, 'gap');
  assert.deepStrictEqual(T.press(G, 'L'), []);
  assert.strictEqual(G.lives, 3);
  assert.strictEqual(G.round, 1);
});
