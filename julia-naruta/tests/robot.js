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
// na luta com a Yorukage: só lados e atirar (a tela para)
const BOSS_A = [], BOSS_B = [];
for (const dir of [-1, 0, 1]) for (const a of ['none', 'shoot']) BOSS_A.push({ dir, spd: 0, a });
for (const dir of [-1, 0, 1]) BOSS_B.push({ dir, spd: 0, a: 'shoot' });
// na luta com a Momohana (arena livre): 8 direções + parada, e pular (as ondas)
const MOMO_A = [];
for (const dir of [-1, 0, 1]) for (const spd of [-1, 0, 1]) for (const a of ['none', 'jump']) MOMO_A.push({ dir, spd, a });

// na luta com o Iwaashi (arena livre): 8 direções + parada; defender (duck) ou socar (jump = SOCO)
const IWA_A = [];
for (const dir of [-1, 0, 1]) for (const spd of [-1, 0, 1]) for (const a of ['none', 'duck', 'jump']) IWA_A.push({ dir, spd, a });

// na luta com o Hebizō (arena livre): 8 direções + parada; não tem botão (o Rabluegan carrega sozinho)
const HEBI_A = [];
for (const dir of [-1, 0, 1]) for (const spd of [-1, 0, 1]) HEBI_A.push({ dir, spd, a: 'none' });

// pump: no Hebizō o robô aperta o Ctrl 6 vezes por segundo (uma pessoa comum), contando os quadros desde o começo (fr)
const PUMP_EVERY = 10;
const inputOf = (o, k, fr) => ({ dir: o.dir, spd: o.spd, jumpPressed: o.a === 'jump' && k === 0, duck: o.a === 'duck', shoot: o.a === 'shoot',
  pump: fr != null && fr % PUMP_EVERY === 0 ? 1 : 0 });

// cópia rasa do chefe: hoje os campos do Iwaashi são números/textos; arrays novos precisam ser copiados aqui
function clone(W) {
  const lo = W.p.d - 250, hi = W.p.d + 900;
  return Object.assign({}, W, {
    p: Object.assign({}, W.p, { inv: 0 }),
    // a língua da cobra gigante (fase 5) segue a Julia depois de disparada: entra sempre
    ents: W.ents.filter(e => e.alive && ((e.type === 'lingua' && e.on) || (e.wy1 != null ? e.wy1 > lo && e.wy < hi : e.wy > lo && e.wy < hi))).map(e => Object.assign({}, e)),
    boss: W.boss && Object.assign({}, W.boss, W.boss.rocks ? {
      rocks: W.boss.rocks.map(r => Object.assign({}, r)), waves: W.boss.waves.map(w => Object.assign({}, w)) } : {},
      W.boss.snakes ? { snakes: W.boss.snakes.map(s => Object.assign({}, s)), ring: W.boss.ring && Object.assign({}, W.boss.ring),
        peles: W.boss.peles.slice() } : {}), shots: W.shots.map(s => Object.assign({}, s)),
  });
}

function simulate(W, a, b, fr0) {
  const S = clone(W);
  let bossHits = 0;
  for (let k = 0; k < A_STEPS + B_STEPS; k++) {
    const { out } = L.stepWorld(S, k < A_STEPS ? inputOf(a, k, fr0 + k + 1) : inputOf(b, k - A_STEPS, fr0 + k + 1), DT);
    for (const o of out) if (o.kind === 'boss-hit') bossHits++;
    if (out.some(o => o.kind === 'damage')) return { hit: k, S, bossHits };
  }
  return { hit: Infinity, S, bossHits };
}

function choose(W) {
  let best = null;
  const boss = !!W.boss, momo = boss && W.boss.kind === 'momo', iwa = boss && W.boss.kind === 'iwa', hebi = boss && W.boss.kind === 'hebi';
  // na arena da Momohana o "depois" só continua o movimento de agora ou para: senão o robô escolhe
  // "parado agora, ando depois" a cada replanejamento e nunca sai do lugar
  const thenOf = a => hebi ? [{ dir: a.dir, spd: a.spd, a: 'none' }, { dir: 0, spd: 0, a: 'none' }] : iwa ? [{ dir: a.dir, spd: a.spd, a: a.a === 'duck' ? 'duck' : 'none' }, { dir: 0, spd: 0, a: 'none' }, { dir: 0, spd: 0, a: 'duck' }, { dir: 0, spd: 0, a: 'jump' }]
    : momo ? [{ dir: a.dir, spd: a.spd, a: 'none' }, { dir: 0, spd: 0, a: 'none' }] : boss ? BOSS_B : OPTS_B;
  for (const a of hebi ? HEBI_A : iwa ? IWA_A : momo ? MOMO_A : boss ? BOSS_A : OPTS) for (const b of thenOf(a)) {
    const r = simulate(W, a, b, W._fr || 0);
    const cost = (a.a !== 'none' ? 1 : 0) + Math.abs(a.dir) * 0.3 + Math.abs(a.spd) * 0.5;
    // na luta: ficar embaixo dela ajuda a mirar, mas longe das beiradas (encurralada não tem para onde fugir)
    const edge = Math.max(0, 90 - r.S.p.x) + Math.max(0, r.S.p.x - (L.C.W - 90));
    let aimBonus = boss && W.boss && !W.boss.dead ? -Math.abs(r.S.p.x - r.S.boss.x) * 0.05 - edge * 0.5 : 0;
    if (iwa && !W.boss.dead) {            // Iwaashi: longe das beiradas (encurralada não foge da rasteira)
      const q = r.S.p, A = L.ARENA;
      aimBonus = -(Math.max(0, A.x0 + 60 - q.x) + Math.max(0, q.x - (A.x1 - 60)) + Math.max(0, A.y0 + 60 - q.ay) + Math.max(0, q.ay - (A.y1 - 60))) * 0.3;
    }
    if (hebi && !W.boss.dead) {           // Hebizō: com o Rabluegan cheio, vai encostar; sem, fica a uma distância segura
      const q = r.S.p, hb = r.S.boss, A = L.ARENA, dd = Math.hypot(q.x - hb.x, q.ay - hb.y);
      const edge = Math.max(0, A.x0 + 50 - q.x) + Math.max(0, q.x - (A.x1 - 50)) + Math.max(0, A.y0 + 50 - q.ay) + Math.max(0, q.ay - (A.y1 - 50));
      aimBonus = (q.full ? -dd * 0.6 : -Math.abs(dd - 115) * 0.15) - edge * 0.3;
    }
    if (momo && !W.boss.dead) {           // Momohana: ficar colado numa pedra (para ela socar a pedra)
      const rocks = r.S.boss.rocks.filter(k => k.alive), q = r.S.p;
      const near = rocks.length ? Math.min(...rocks.map(k => Math.abs(Math.hypot(q.x - k.x, q.ay - k.y) - L.ROCK_LIM))) : 0;
      aimBonus = -near * 0.3;
    }
    const score = (r.hit === Infinity ? 1e6 : r.hit * 100) + r.bossHits * 5e3 + aimBonus +
      (r.S.p.d - W.p.d) * 0.02 - (boss ? 0 : Math.abs(r.S.p.x - 180) * 0.01) - (momo || iwa || hebi ? (a.a !== 'none' ? 1 : 0) : cost);
    if (!best || score > best.score) best = { a, score, safe: r.hit === Infinity };
  }
  return best;
}

function playPhase(ph, opts) {
  opts = opts || {};
  const mode = L.MODES[opts.mode || 'facil'];
  const W = L.newWorld(ph, mode, opts.from || 0);
  if (opts.seed != null) W.rng = opts.seed;          // outra semente: outro sorteio de ataques
  let hits = 0, dead = false, t = 0;
  const hitAt = [];
  while (!W.done && t < (opts.maxT || 260)) {
    const plan = choose(W);
    for (let k = 0; k < A_STEPS; k++) {
      const { out } = L.stepWorld(W, inputOf(plan.a, k, W._fr = (W._fr || 0) + 1), DT);
      t += DT;
      for (const o of out) if (o.kind === 'damage') { hits++; hitAt.push(Math.round(W.p.d) + ':' + o.type); if (o.result === 'dead') dead = true; }
      if (dead || W.done) break;
    }
    if (dead) break;
  }
  return { dead, hits, hitAt, d: W.p.d, t, done: W.done, lives: W.p.lives, bossHp: W.boss ? W.boss.hp : null };
}

module.exports = { playPhase, choose, inputOf };

if (require.main === module) {
  const { PHASES } = require('../src/levels.js');
  const modes = process.argv[2] ? [process.argv[2]] : Object.keys(L.MODES);
  for (const mode of modes) for (const ph of PHASES.filter(p => !p.tronco)) {
    const t0 = Date.now();
    const r = playPhase(ph, { mode });
    console.log(`${mode} fase ${ph.id}: done=${r.done} dead=${r.dead} hits=${r.hits} [${r.hitAt.join(' ')}] d=${Math.round(r.d)}/${ph.end} chefona=${r.bossHp} t=${r.t.toFixed(1)}s (${Date.now() - t0}ms)`);
  }
}
