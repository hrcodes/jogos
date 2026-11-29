/* Robô que joga a fase pela lógica pura: a cada 1/4 s testa combinações de comando
 * (agora + logo depois) simulando ~1 s à frente e escolhe uma que não leva dano.
 * Fica preso ao comando escolhido por 1/4 s — o "tempo de reação" de uma pessoa.
 * Prova que a fase dá para zerar sem dano; usa só stepWorld, igual ao jogo. */
const L = require('../src/logic.js');

const DT = 1 / 60;
const A_STEPS = 15, B_STEPS = 45;
const OPTS = [];
for (const dir of [-1, 0, 1]) for (const spd of [-1, 0, 1]) for (const a of ['none', 'jump', 'duck']) OPTS.push({ dir, spd, a });
const OPTS_B = OPTS.filter(o => o.a !== 'jump' || o.dir === 0);

const inputOf = (o, k) => ({ dir: o.dir, spd: o.spd, jumpPressed: o.a === 'jump' && k === 0, duck: o.a === 'duck' });

function clone(W) {
  const lo = W.p.d - 250, hi = W.p.d + 900;
  return Object.assign({}, W, {
    p: Object.assign({}, W.p, { inv: 0 }),
    ents: W.ents.filter(e => e.alive && (e.type === 'ponte' ? e.wy1 > lo : e.wy > lo && e.wy < hi)).map(e => Object.assign({}, e)),
  });
}

function simulate(W, a, b) {
  const S = clone(W);
  for (let k = 0; k < A_STEPS + B_STEPS; k++) {
    const { out } = L.stepWorld(S, k < A_STEPS ? inputOf(a, k) : inputOf(b, k - A_STEPS), DT);
    if (out.some(o => o.kind === 'damage')) return { hit: k, S };
  }
  return { hit: Infinity, S };
}

function choose(W) {
  let best = null;
  for (const a of OPTS) for (const b of OPTS_B) {
    const r = simulate(W, a, b);
    const cost = (a.a !== 'none' ? 1 : 0) + Math.abs(a.dir) * 0.3 + Math.abs(a.spd) * 0.5;
    const score = (r.hit === Infinity ? 1e6 : r.hit * 100) + (r.S.p.d - W.p.d) * 0.02 - Math.abs(r.S.p.x - 180) * 0.01 - cost;
    if (!best || score > best.score) best = { a, score, safe: r.hit === Infinity };
  }
  return best;
}

function playPhase(ph, opts) {
  opts = opts || {};
  const mode = L.MODES[opts.mode || 'facil'];
  const W = L.newWorld(ph, mode, opts.from || 0);
  let hits = 0, dead = false, t = 0;
  const hitAt = [];
  while (!W.done && t < (opts.maxT || 150)) {
    const plan = choose(W);
    for (let k = 0; k < A_STEPS; k++) {
      const { out } = L.stepWorld(W, inputOf(plan.a, k), DT);
      t += DT;
      for (const o of out) if (o.kind === 'damage') { hits++; hitAt.push(Math.round(W.p.d) + ':' + o.type); if (o.result === 'dead') dead = true; }
      if (dead || W.done) break;
    }
    if (dead) break;
  }
  return { dead, hits, hitAt, d: W.p.d, t, done: W.done, lives: W.p.lives };
}

module.exports = { playPhase };

if (require.main === module) {
  const { PHASES } = require('../src/levels.js');
  const modes = process.argv[2] ? [process.argv[2]] : Object.keys(L.MODES);
  for (const mode of modes) for (const ph of PHASES) {
    const t0 = Date.now();
    const r = playPhase(ph, { mode });
    console.log(`${mode} fase ${ph.id}: done=${r.done} dead=${r.dead} hits=${r.hits} [${r.hitAt.join(' ')}] d=${Math.round(r.d)}/${ph.end} t=${r.t.toFixed(1)}s (${Date.now() - t0}ms)`);
  }
}
