/* Fase 3 "Terra": a estrada de terra até o campo de treino. A fase ensina a DEFENDER. */
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/logic.js');
const { PHASES } = require('../src/levels.js');
const { playPhase } = require('./robot.js');

const DT = 1 / 60;
const F = L.MODES.facil;
const terra = ents => ({ id: 3, entities: ents, guard: true, end: 99999 });
const idle = { dir: 0, spd: 0, jumpPressed: false, duck: false };
const inp = o => Object.assign({}, idle, o);
function run(W, secs, input) {
  const out = [];
  for (let t = 0; t < secs; t += DT) out.push(...L.stepWorld(W, typeof input === 'function' ? input(W) : (input || idle), DT).out);
  return out;
}
const damages = out => out.filter(o => o.kind === 'damage');
const jumpAt = (d0, d1, extra) => W => inp(Object.assign({ jumpPressed: W.p.d > d0 && W.p.d < d1 }, extra));

// ---------- pedras rolando ----------
test('pedra pequena rolando: parada leva; pulando passa', () => {
  const mk = () => L.newWorld(terra([{ type: 'pedra', wy: 300, x: 180 }]), F);
  assert.strictEqual(damages(run(mk(), 2.5)).length, 1);
  const W = mk();
  // pula quando a pedra está chegando (ela rola em direção à Julia)
  const out = run(W, 2.5, W => inp({ jumpPressed: W.ents[0].wy - W.p.d < 45 && W.ents[0].wy - W.p.d > 25 }));
  assert.strictEqual(damages(out).length, 0);
});

test('pedra grande: pular não adianta; desviando para o lado passa', () => {
  const mk = () => L.newWorld(terra([{ type: 'pedra', wy: 300, x: 180, big: true }]), F);
  const a = mk();
  assert.strictEqual(damages(run(a, 2.5, W => inp({ jumpPressed: W.ents[0].wy - W.p.d < 45 }))).length, 1);
  const b = mk();
  assert.strictEqual(damages(run(b, 2.5, inp({ dir: 1 }))).length, 0);
});

// ---------- rachadura ----------
test('rachadura: quem passa no chão cai no buraco; pulando passa', () => {
  const mk = () => L.newWorld(terra([{ type: 'racha', wy: 150, len: 40 }]), F);
  const a = mk();
  const out = run(a, 2);
  assert.ok(out.some(o => o.kind === 'fall' && o.type === 'racha'));
  const b = mk();
  assert.strictEqual(damages(run(b, 2, jumpAt(120, 135))).length, 0);
});

// ---------- estacas em ritmo ----------
test('estacas sobem do chão em ritmo: quem passa direto leva; quem freia e espera passa', () => {
  const mk = () => L.newWorld(terra([{ type: 'estacas', wy: 300, period: 1.8, onT: 0.45 }]), F);
  assert.strictEqual(damages(run(mk(), 4)).length, 1);
  // freia antes da fileira até ela bater, depois segue (igual à chuva de kunais)
  const W = mk();
  const out = run(W, 4, V => inp({ spd: V.p.d > 230 && V.t < 2.3 ? -1 : 0 }));
  assert.strictEqual(damages(out).length, 0);
});

test('estacas: pular não passa por cima', () => {
  const W = L.newWorld(terra([{ type: 'estacas', wy: 300, period: 1.8, onT: 0.45 }]), F);
  assert.strictEqual(damages(run(W, 4, jumpAt(285, 295))).length, 1);
});

// ---------- lama ----------
test('lama: a Julia anda mais devagar dentro dela', () => {
  const a = L.newWorld(terra([{ type: 'lama', wy: 0, wy1: 1000 }]), F);
  const b = L.newWorld(terra([]), F);
  run(a, 1); run(b, 1);
  assert.ok(a.p.d < b.p.d * 0.7, `${a.p.d} x ${b.p.d}`);
  const c = L.newWorld(terra([{ type: 'lama', wy: 0, wy1: 1000 }]), F);
  run(c, 1, inp({ spd: 1 }));
  assert.ok(c.p.d < b.p.d * 1.3, 'acelerar ajuda pouco na lama');
});

// ---------- redemoinho ----------
test('redemoinho de poeira empurra para o lado; andando contra fica', () => {
  const a = L.newWorld(terra([{ type: 'redemoinho', wy: 0, wy1: 1000, vx: 80 }]), F);
  run(a, 1);
  assert.ok(a.p.x > 240);
  const b = L.newWorld(terra([{ type: 'redemoinho', wy: 0, wy1: 1000, vx: 80 }]), F);
  run(b, 1, inp({ dir: -1 }));
  assert.ok(b.p.x < 180);
});

// ---------- muro de terra com uma passagem ----------
test('muro: fora da passagem leva; dentro da passagem passa (pular não passa por cima)', () => {
  const mk = () => L.newWorld(terra([{ type: 'muro', wy: 200, gx: 90, gw: 70 }]), F);
  assert.strictEqual(damages(run(mk(), 2)).length, 1);
  assert.strictEqual(damages(run(mk(), 2, jumpAt(180, 190))).length, 1);
  assert.strictEqual(damages(run(mk(), 2, W => inp({ dir: Math.abs(W.p.x - 90) > 4 ? Math.sign(90 - W.p.x) : 0 }))).length, 0);
});

// ---------- tora de treino balançando ----------
test('tora balança de um lado ao outro: pega quem está no caminho dela, passa quem está do outro lado', () => {
  const tora = { type: 'tora', wy: 300, cx: 180, amp: 110, period: 2.4 };
  // começa a balançar ao aparecer (t = 0); ela chega em 2 s, com a tora em 180 + 110·sen(2π·2/2,4) ≈ 85
  const a = L.newWorld(terra([Object.assign({}, tora)]), F);
  a.p.x = 85;
  assert.strictEqual(damages(run(a, 3)).length, 1, 'no caminho da tora leva');
  const b = L.newWorld(terra([Object.assign({}, tora)]), F);
  b.p.x = 280;
  assert.strictEqual(damages(run(b, 3)).length, 0, 'do outro lado passa');
  const xs = [];
  const c = L.newWorld(terra([Object.assign({}, tora)]), F);
  for (let t = 0; t < 2.4; t += DT) { L.stepWorld(c, idle, DT); xs.push(c.ents[0].x); }
  assert.ok(Math.max(...xs) > 280 && Math.min(...xs) < 80, 'vai de uma beirada à outra');
});

// ---------- boneco de treino: DEFENDE ----------
test('boneco de treino chuta: sem defender leva; defendendo bloqueia (TOC!) e o boneco quebra', () => {
  const mk = () => L.newWorld(terra([{ type: 'boneco', wy: 250, side: 'R' }]), F);
  const a = mk();
  assert.strictEqual(damages(run(a, 3)).length, 1);
  const b = mk();
  const out = run(b, 3, W => inp({ duck: W.ents[0].warn || W.ents[0].hot }));
  assert.strictEqual(damages(out).length, 0);
  assert.ok(out.some(o => o.kind === 'block'));
  assert.ok(b.ents[0].broken);
});

test('o boneco avisa (brilho) antes de chutar', () => {
  const W = L.newWorld(terra([{ type: 'boneco', wy: 250, side: 'L' }]), F);
  let warned = null, hot = null;
  for (let t = 0; t < 3 && hot == null; t += DT) {
    L.stepWorld(W, idle, DT);
    if (W.ents[0].warn && warned == null) warned = W.t;
    if (W.ents[0].hot && hot == null) hot = W.t;
  }
  assert.ok(warned != null && hot - warned >= 0.45, `aviso ${warned} → chute ${hot}`);
});

test('na fase 3 o ABAIXA vira DEFENDE: ela não abaixa, defende (e anda mais devagar de lado)', () => {
  const W = L.newWorld(terra([]), F);
  run(W, 0.2, inp({ duck: true }));
  assert.strictEqual(W.p.duck, false);
  assert.strictEqual(W.p.guard, true);
  run(W, 0.1);
  assert.strictEqual(W.p.guard, false);
  const V = L.newWorld({ id: 1, entities: [], end: 9999 }, F);
  run(V, 0.2, inp({ duck: true }));
  assert.strictEqual(V.p.duck, true); assert.ok(!V.p.guard, 'nas outras fases continua abaixando');
});

test('defender no ar não vale', () => {
  const W = L.newWorld(terra([]), F);
  run(W, 0.1, inp({ jumpPressed: true }));
  run(W, 0.1, inp({ duck: true }));
  assert.ok(W.p.z > 0 && !W.p.guard);
});

test('voltando do pergaminho dentro da lama, ela continua valendo', () => {
  const W = L.newWorld(terra([{ type: 'lama', wy: 0, wy1: 2000 }]), F, 500);
  assert.ok(W.ents.some(e => e.type === 'lama'));
});

// ---------- a fase de verdade ----------
const fase3 = PHASES.find(p => p.id === 3);
// a corrida até a arena (a luta com o Iwaashi tem os próprios testes)
const corrida = () => {
  const arena = fase3.entities.find(e => e.type === 'arena').wy;
  return Object.assign({}, fase3, { entities: fase3.entities.filter(e => e.type !== 'arena').concat([{ type: 'fim', wy: arena }]) });
};

test('fase 3 existe, com DEFENDE, dois pergaminhos e a arena do Iwaashi no fim', () => {
  assert.ok(fase3 && fase3.guard && fase3.boss === 'iwa');
  const tipos = new Set(fase3.entities.map(e => e.type));
  for (const t of ['pedra', 'racha', 'estacas', 'lama', 'redemoinho', 'muro', 'tora', 'boneco', 'lamen'])
    assert.ok(tipos.has(t), `falta ${t}`);
  assert.strictEqual(fase3.entities.filter(e => e.type === 'pergaminho').length, 2);
  const arena = fase3.entities.find(e => e.type === 'arena');
  assert.ok(arena && fase3.entities.every(e => e.wy <= arena.wy));
});

test('fase 3: o primeiro boneco vem depois de obstáculos de pular, frear e desviar (a fase ensina)', () => {
  const first = t => Math.min(...fase3.entities.filter(e => e.type === t).map(e => e.wy));
  assert.ok(first('boneco') > first('pedra') && first('boneco') > first('racha') && first('boneco') > first('estacas'));
});

for (const mode of Object.keys(L.MODES)) {
  test(`robô corre a fase 3 até a arena sem dano no ${mode}`, () => {
    const r = playPhase(corrida(), { mode });
    assert.ok(r.done, `parou em ${Math.round(r.d)}`);
    assert.strictEqual(r.hits, 0, r.hitAt.join(' '));
  });
}

test('fase 3: não é passeio — quem não faz nada perde todas as vidas', () => {
  const W = L.newWorld(corrida(), F);
  let dead = false;
  for (let t = 0; t < 200 && !dead && !W.done; t += DT) {
    for (const o of L.stepWorld(W, idle, DT).out) if (o.kind === 'damage' && o.result === 'dead') dead = true;
  }
  assert.ok(dead);
});

test('fase 3: quem só pula também perde', () => {
  const W = L.newWorld(corrida(), F);
  let dead = false, k = 0;
  for (let t = 0; t < 200 && !dead && !W.done; t += DT) {
    for (const o of L.stepWorld(W, inp({ jumpPressed: (k++ % 30) === 0 }), DT).out) if (o.kind === 'damage' && o.result === 'dead') dead = true;
  }
  assert.ok(dead);
});

test('robô zera a fase 3 inteira, com o Iwaashi, sem dano (Normal)', () => {
  const r = playPhase(fase3, { mode: 'normal', maxT: 400 });
  assert.ok(r.done, `parou em ${Math.round(r.d)}, chefe com ${r.bossHp}`);
  assert.strictEqual(r.hits, 0, r.hitAt.join(' '));
});

test('robô zera a fase 3 a partir do pergaminho do meio', () => {
  const save = fase3.entities.find(e => e.type === 'pergaminho').wy;
  const r = playPhase(corrida(), { mode: 'normal', from: save });
  assert.ok(r.done); assert.strictEqual(r.hits, 0, r.hitAt.join(' '));
});

test('boneco: chutou e acertou, não chuta de novo quem ficou caída na frente dele', () => {
  const W = L.newWorld(terra([{ type: 'boneco', wy: 250, side: 'R' }]), F);
  assert.strictEqual(damages(run(W, 5)).length, 1);
});

test('rachadura depois do pergaminho: cai, perde 1 vida e volta para o pergaminho com a lama de volta', () => {
  const W = L.newWorld(terra([{ type: 'lama', wy: 0, wy1: 400 }, { type: 'pergaminho', wy: 100, x: 180 }, { type: 'racha', wy: 300, len: 40 }]), F);
  const lives = W.p.lives;
  const out = run(W, 6);
  const back = out.find(o => o.kind === 'respawn');
  assert.ok(back && back.from === 100, 'volta para o pergaminho');
  assert.ok(W.p.lives <= lives - 1);
  assert.ok(W.ents.some(e => e.type === 'lama'), 'a lama volta junto');
});

test('?liberar: cada fase tem um pergaminho logo antes do chefe, e começar dele cai direto na luta', () => {
  for (const ph of PHASES.filter(p => !p.tronco)) {   // a fase 4 (tronco) não tem corrida
    const arena = ph.entities.find(e => e.type === 'arena').wy;
    const save = L.bossCheckpoint(ph);
    assert.ok(save > 0 && save < arena, `fase ${ph.id}: ${save}`);
    assert.ok(!ph.entities.some(e => e.type === 'pergaminho' && e.wy > save && e.wy < arena), `fase ${ph.id}: é o último`);
    const W = L.newWorld(ph, F, save);
    assert.strictEqual(W.checkpoint, save, 'morrer na luta volta para ele');
  }
});
