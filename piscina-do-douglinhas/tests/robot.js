/* Também é injetado no navegador por video/scripts/capturar.mjs, com require() → window.Logic:
 * se precisar de outro require aqui, ajuste lá também.
 *
 * Robô que joga uma fase pela lógica pura: a cada 1/4 s testa combinações de comando
 * (agora + logo depois) simulando ~0,8 s à frente e escolhe uma que não leva dano.
 * Fica preso ao comando escolhido por 1/4 s — o "tempo de reação" de uma pessoa.
 * Serve para provar que a fase dá para zerar — sem reflexo humano, mas sem trapaça:
 * usa só stepWorld, igual ao jogo. */
const L = require('../src/logic.js');

const DT = 1 / 120;
const A_STEPS = 30, B_STEPS = 70;
const act = (dir, a) => ({ dir, a });
const OPTS_A = [];
for (const dir of [-1, 0, 1]) for (const a of ['none', 'hold', 'tap', 'down']) OPTS_A.push(act(dir, a));
const OPTS_B = [act(0, 'none'), act(0, 'hold'), act(0, 'down'), act(-1, 'none'), act(1, 'none'), act(1, 'hold'), act(-1, 'hold')];

function inputOf(o, k) {
  const jumping = o.a === 'hold' || (o.a === 'tap' && k < 6);
  return { dir: o.dir, jump: jumping, jumpPressed: (o.a === 'hold' || o.a === 'tap') && k === 0, down: o.a === 'down' };
}

function clone(W) {
  const lo = W.cam - 260, hi = W.cam + L.C.W + 700;
  return {
    p: Object.assign({}, W.p, { inv: 0 }), finale: W.finale && Object.assign({}, W.finale),
    ents: W.ents.filter(e => e.alive && e.x + e.w > lo && e.x < hi).map(e => Object.assign({}, e)),
    st: { sp: 0, checkpoint: null }, cam: W.cam,
  };
}

/* Simula a sequência; retorna o quadro do primeiro dano (ou Infinity), hotfix pegos e
 * a distância até o hotfix mais perto (chefão). */
function simulate(W, a, b) {
  const S = clone(W);
  let fixes = 0;
  for (let k = 0; k < A_STEPS + B_STEPS; k++) {
    const inp = k < A_STEPS ? inputOf(a, k) : inputOf(b, k - A_STEPS);
    const { out } = L.stepWorld(S, inp, DT);
    for (const o of out) if (o.kind === 'boss') fixes++;
    if (out.some(o => o.kind === 'damage')) return { hit: k, x: S.p.x - S.cam, fixes, fixDist: 0 };
  }
  const fix = S.ents.find(e => e.alive && e.type === 'hotfix');
  const fixDist = fix ? Math.abs(fix.x + fix.w / 2 - (S.p.x + S.p.w / 2)) + Math.abs(fix.y - S.p.y) * 0.5 : 0;
  return { hit: Infinity, x: S.p.x - S.cam, fixes, fixDist };
}

function choose(W) {
  let best = null;
  for (const a of OPTS_A) for (const b of OPTS_B) {
    const r = simulate(W, a, b);
    // sem dano > dano mais tarde; desempate: ficar no meio da tela e mexer pouco
    const cost = (a.a === 'none' ? 0 : 1) + Math.abs(a.dir) * 0.5;
    const score = (r.hit === Infinity ? 1e6 : r.hit * 100) + r.fixes * 5e4 - r.fixDist * 0.5 -
      Math.abs(r.x - 200) * 0.05 - cost;
    if (!best || score > best.score) best = { a, score, safe: r.hit === Infinity };
    if (best.safe && best.score > 1e6 - 3 && !W.p.lock) return best;   // achou plano bom e barato
  }
  return best;
}

function playPhase(ph, opts) {
  opts = opts || {};
  // fromCheckpoint: true = primeiro commit da fase; número = x de um commit específico
  const from = typeof opts.fromCheckpoint === 'number' ? opts.fromCheckpoint
    : opts.fromCheckpoint ? ph.entities.find(e => e.type === 'checkpoint').x : null;
  const cam = from === null ? 0 : from - 140;           // igual ao startPhase do jogo
  const mode = L.MODES[opts.mode || 'facil'];
  const W = { p: L.createPlayer(cam + 130, ph.speed, mode), ents: L.buildLevel(ph, from === null ? 0 : from + 1, mode),
    st: { sp: 0, checkpoint: null }, cam };
  if (from !== null) W.p.inv = 1.2;
  let hits = 0, dead = false, t = 0;
  const hitAt = [];
  while (W.p.x < ph.end && t < (opts.maxT || 120)) {
    if (opts.blockAt !== undefined && !W.blockedOnce && W.p.x + W.p.w >= opts.blockAt - 4) {
      // simula "encostou no card": trava como o jogo faz e tira o card
      W.blockedOnce = true; W.p.blocked = L.C.BLOCK_TIME;
      for (const e of W.ents) if (e.type === 'card' && Math.abs(e.x - opts.blockAt) < 1) e.alive = false;
    }
    const plan = choose(W);
    for (let k = 0; k < A_STEPS; k++) {
      const { out } = L.stepWorld(W, inputOf(plan.a, k), DT);
      t += DT;
      for (const o of out) if (o.kind === 'damage') { hits++; hitAt.push(Math.round(o.e.x) + ':' + o.type); if (o.result === 'dead') dead = true; }
      if (dead || W.p.x >= ph.end) break;
    }
    if (dead) break;
  }
  return { dead, hits, hitAt, x: W.p.x, sp: W.st.sp, t };
}

module.exports = { playPhase, choose, inputOf, A_STEPS };

if (require.main === module) {
  const { PHASES } = require('../src/levels.js');
  const modes = process.argv[2] ? [process.argv[2]] : Object.keys(L.MODES);
  for (const mode of modes) for (const ph of PHASES.filter(p => !p.soon)) {
    const t0 = Date.now();
    const r = playPhase(ph, { mode });
    console.log(`${mode} fase ${ph.id}: dead=${r.dead} hits=${r.hits} [${r.hitAt.join(' ')}] x=${Math.round(r.x)}/${ph.end} sp=${r.sp} t=${r.t.toFixed(1)}s (${Date.now() - t0}ms)`);
  }
}
