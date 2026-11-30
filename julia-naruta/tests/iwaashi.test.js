/* Chefe Iwaashi (fase 3): luta na defensiva, numa arena livre.
 * Chute AMARELO = defende (segurar DEFENDE); golpe VERMELHO = foge (a defesa não segura).
 * Defendeu um chute: ele fica tonto um instante e o SOCO (o botão PULA) acerta. 6 socos vencem;
 * com 3 socos ele tira os pesos e fica mais rápido. */
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/logic.js');
const { playPhase } = require('./robot.js');

const DT = 1 / 60;
const F = L.MODES.facil, N = L.MODES.normal, I = L.MODES.impossivel;
const idle = { dir: 0, spd: 0, jumpPressed: false, duck: false };
const inp = o => Object.assign({}, idle, o);
const GUARD = inp({ duck: true }), PUNCH = inp({ jumpPressed: true });
const iwaLvl = () => ({ id: 3, entities: [{ type: 'arena', wy: 100 }], guard: true, boss: 'iwa', end: 100 });
function run(W, secs, input) {
  const out = [];
  for (let t = 0; t < secs; t += DT) out.push(...L.stepWorld(W, typeof input === 'function' ? input(W) : (input || idle), DT).out);
  return out;
}
const damages = out => out.filter(o => o.kind === 'damage');
function arena(mode, next) {
  const W = L.newWorld(iwaLvl(), mode || F);
  run(W, 1);
  assert.ok(W.boss && W.boss.kind === 'iwa');
  W.boss.t = 99; W.boss.pt = 0.01;              // pula a entrada: ataca já
  if (next) W.boss.next = next;
  return W;
}
function until(W, phase, input, max) {
  const out = [];
  for (let t = 0; t < (max || 6) && W.boss.phase !== phase; t += DT) out.push(...L.stepWorld(W, input || idle, DT).out);
  assert.strictEqual(W.boss.phase, phase);
  return out;
}

test('Iwaashi: a arena para a tela, a Julia anda para todo lado e o PULA vira SOCO (não pula)', () => {
  const W = arena();
  const d = W.p.d;
  W.boss.next = 'calcanhar';
  run(W, 0.3, inp({ spd: 1, dir: 1, jumpPressed: true }));
  assert.strictEqual(W.p.d, d);
  assert.strictEqual(W.p.z, 0, 'não pula');
  assert.ok(W.p.ay > -60 && W.p.x > 180);
});

test('chute amarelo: sem defender leva', () => {
  const W = arena(F, 'chute');
  until(W, 'wind');
  assert.strictEqual(W.boss.color, 'y');
  assert.strictEqual(damages(run(W, 1.5)).length, 1);
});

test('chute amarelo: defendendo bloqueia (TOC!) e ele fica tonto', () => {
  const W = arena(F, 'chute');
  const out = run(W, 1.5, GUARD);
  assert.strictEqual(damages(out).length, 0);
  assert.ok(out.some(o => o.kind === 'block'));
  assert.strictEqual(W.boss.phase, 'stun');
});

test('tonto: o soco perto acerta; 6 socos vencem', () => {
  const W = arena(F);
  for (let k = 0; k < 6; k++) {
    W.boss.next = 'chute';
    until(W, 'stun', GUARD, 8);
    const out = run(W, 0.1, PUNCH);
    assert.ok(out.some(o => o.kind === 'boss-hit'), `soco ${k + 1}`);
    if (k < 5) until(W, 'idle', idle, 6);
  }
  assert.ok(W.boss.dead && W.done);
});

test('soco sem ele estar tonto não acerta; soco depois que a janela fecha também não', () => {
  const W = arena(F, 'chute');
  until(W, 'wind');
  assert.ok(!run(W, 0.1, PUNCH).some(o => o.kind === 'boss-hit'));
  W.boss.next = 'chute';
  until(W, 'stun', GUARD, 6);
  run(W, F.iw.stun + 0.1);
  assert.ok(!run(W, 0.1, PUNCH).some(o => o.kind === 'boss-hit'));
});

test('a janela do contra-ataque encurta com o modo (Fácil > Normal > Impossível)', () => {
  assert.ok(F.iw.stun > N.iw.stun && N.iw.stun > I.iw.stun);
  assert.ok(Math.abs(F.iw.stun - 1.2) < 1e-9 && Math.abs(N.iw.stun - 0.8) < 1e-9 && Math.abs(I.iw.stun - 0.5) < 1e-9);
});

test('combo de 3 chutes: só depois de defender o terceiro ele fica tonto', () => {
  const W = arena(N, 'combo');
  let blocks = 0, stunAt = -1;
  for (let t = 0; t < 5 && stunAt < 0; t += DT) {
    for (const o of L.stepWorld(W, GUARD, DT).out) if (o.kind === 'block') blocks++;
    if (W.boss.phase === 'stun') stunAt = blocks;
  }
  assert.strictEqual(stunAt, 3);
});

// Regra (Helder, 2026-11-29): sempre dá para defender. Vermelho só não abre o contra-ataque.
test('rasteira vermelha: sem defender leva; defendendo segura (TOC!) mas ele não fica tonto', () => {
  const a = arena(F, 'rasteira');
  until(a, 'swind');
  assert.strictEqual(a.boss.color, 'r');
  assert.strictEqual(damages(run(a, 1.5)).length, 1, 'parada sem defender leva');
  const b = arena(F, 'rasteira');
  let stun = false;
  const out = run(b, 2, W => { if (W.boss.phase === 'stun') stun = true; return GUARD; });
  assert.strictEqual(damages(out).length, 0);
  assert.ok(out.some(o => o.kind === 'block' && o.counter === false));
  assert.ok(!stun, 'vermelho não abre o soco');
  const c = arena(F, 'rasteira');                 // fugir do círculo também vale
  until(c, 'swind');
  const out2 = run(c, 1.5, W => { const dx = W.p.x - W.boss.x, dy = W.p.ay - W.boss.y; return inp({ dir: Math.sign(dx) || 1, spd: Math.sign(dy) || -1 }); });
  assert.strictEqual(damages(out2).length, 0);
});

test('calcanhar do céu vermelho: sem defender leva; defendendo segura, sem contra-ataque', () => {
  const a = arena(F, 'calcanhar');
  assert.strictEqual(damages(run(a, 3)).length, 1);
  const b = arena(F, 'calcanhar');
  let stun = false;
  const out = run(b, 3, W => { if (W.boss.phase === 'stun') stun = true; return GUARD; });
  assert.strictEqual(damages(out).length, 0);
  assert.ok(out.some(o => o.kind === 'block' && o.counter === false));
  assert.ok(!stun);
});

test('o aviso de cor vem no começo de todo golpe (não aparece do nada no fim)', () => {
  for (const [att, color] of [['chute', 'y'], ['combo', 'y'], ['rasteira', 'r'], ['calcanhar', 'r'], ['finta', 'y']]) {
    const W = arena(I, att);
    let first = null;
    for (let t = 0; t < 2 && !first; t += DT) {
      const out = L.stepWorld(W, idle, DT).out;
      first = out.find(o => o.kind === 'iwa-wind');
      if (!first && W.boss.phase !== 'idle') assert.fail(`${att}: começou (${W.boss.phase}) sem aviso`);
    }
    assert.ok(first, att); assert.strictEqual(first.color, color, att);
    assert.strictEqual(W.boss.color, color, att);
  }
});

test('finta (só no Impossível): começa amarela e vira vermelha — defendendo segura, mas sem soco', () => {
  assert.ok(I.iw.feint && !F.iw.feint && !N.iw.feint);
  const W = arena(I, 'finta');
  until(W, 'wind');
  assert.strictEqual(W.boss.color, 'y');
  until(W, 'swind', GUARD, 3);
  assert.strictEqual(W.boss.color, 'r');
  const out = run(W, 1, GUARD);
  assert.strictEqual(damages(out).length, 0);
  assert.notStrictEqual(W.boss.phase, 'stun');
});

test('com 3 socos ele tira os pesos e fica mais rápido', () => {
  const W = arena(F);
  assert.ok(W.boss.pesos);
  let out = [];
  for (let k = 0; k < 3; k++) {
    W.boss.next = 'chute';
    until(W, 'stun', GUARD, 8);
    out = out.concat(run(W, 0.1, PUNCH));
    if (k < 2) until(W, 'idle', idle, 6);
  }
  assert.ok(out.some(o => o.kind === 'pesos'));
  assert.strictEqual(W.boss.phase, 'pesos');
  until(W, 'idle', idle, 6);
  assert.strictEqual(W.boss.pesos, false);
  assert.ok(L.iwaFast(W.boss) > 1);
});

test('chefe é sólido: a Julia não passa por dentro dele', () => {
  const W = arena(F, 'calcanhar');
  W.boss.pt = 99; W.boss.phase = 'idle';
  W.p.x = W.boss.x; W.p.ay = W.boss.y - 60;
  run(W, 1, inp({ spd: 1 }));
  assert.ok(Math.hypot(W.p.x - W.boss.x, W.p.ay - W.boss.y) >= L.C.IWA_R + L.C.PW / 2 - 1);
});

test('defendendo ela anda mais devagar', () => {
  const a = arena(F), b = arena(F);
  a.boss.pt = b.boss.pt = 99;
  const x0 = a.p.x;
  run(a, 0.3, inp({ dir: 1 })); run(b, 0.3, inp({ dir: 1, duck: true }));
  assert.ok(b.p.x - x0 < (a.p.x - x0) * 0.6);
});

test('quem fica parada perde', () => {
  for (const input of [idle]) {
    const W = arena(F);
    let dead = false;
    for (let t = 0; t < 120 && !dead && !W.done; t += DT)
      for (const o of L.stepWorld(W, input, DT).out) if (o.kind === 'damage' && o.result === 'dead') dead = true;
    assert.ok(dead && !W.done);
  }
});

// "justa" = um robô com 0,25 s de reação, que enxerga ~1 s à frente, vence sem dano
for (const mode of Object.keys(L.MODES)) {
  test(`robô vence o Iwaashi sem dano no ${mode}, com várias sementes (a luta é justa)`, () => {
    for (const from of [0, 20, 50]) {              // começar de outro ponto muda a semente do sorteio
      const r = playPhase(iwaLvl(), { mode, from, maxT: 120 });
      assert.ok(r.done, `semente ${from}: Iwaashi ficou com ${r.bossHp}`);
      assert.strictEqual(r.hits, 0, `semente ${from}: ${r.hitAt.join(' ')}`);
    }
  });
}

test('depois do soco ele recua para longe da Julia e não sai da arena (nem no salto dos pesos)', () => {
  const W = arena(F);
  const A = L.ARENA;
  for (let k = 0; k < 3; k++) {
    W.boss.next = 'chute';
    until(W, 'stun', GUARD, 8);
    run(W, 0.05, PUNCH);
    const d0 = Math.hypot(W.p.x - W.boss.x, W.p.ay - W.boss.y);
    let dMin = Infinity;
    for (let t = 0; t < 1.6 && W.boss.phase !== 'idle'; t += DT) {
      L.stepWorld(W, idle, DT);
      const b = W.boss;
      assert.ok(b.x >= A.x0 && b.x <= A.x1 && b.y >= A.y0 && b.y <= A.y1, `soco ${k + 1}: fora da arena (${b.x | 0}, ${b.y | 0})`);
      dMin = Math.min(dMin, Math.hypot(W.p.x - b.x, W.p.ay - b.y));
    }
    assert.ok(dMin >= d0 - 1, `soco ${k + 1}: chegou mais perto (${d0 | 0} → ${dMin | 0})`);
    until(W, 'idle', idle, 6);
  }
});

test('quem só defende não perde, mas também não vence (tem que socar)', () => {
  const W = arena(F);
  const out = run(W, 40, GUARD);
  assert.strictEqual(damages(out).length, 0);
  assert.ok(!W.done && W.boss.hp === L.C.BOSS_HP);
});
