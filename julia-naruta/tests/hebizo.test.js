/* Chefe Hebizō (fase 5): arena livre. O Rabluegan (esfera azul) carrega sozinho; cheio, encostar
 * nele tira 1 vida. Ele anda em volta da Julia mandando cobrinhas (mirada, leque, anel com brecha),
 * foge com a esfera cheia e dá o bote com a cobra da cintura em quem chega perto sem carga. Com 3
 * acertos troca de pele (mais rápido). 6 acertos vencem. Decisões em docs/plano-fase5.md. */
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/logic.js');
const { playPhase } = require('./robot.js');

const DT = 1 / 60;
const F = L.MODES.facil, N = L.MODES.normal, I = L.MODES.impossivel;
const idle = { dir: 0, spd: 0, jumpPressed: false, duck: false };
const inp = o => Object.assign({}, idle, o);
const hebiLvl = () => ({ id: 5, entities: [{ type: 'arena', wy: 100 }], chase: true, boss: 'hebi', end: 100 });
function run(W, secs, input) {
  const out = [];
  for (let t = 0; t < secs; t += DT) out.push(...L.stepWorld(W, typeof input === 'function' ? input(W) : (input || idle), DT).out);
  return out;
}
const damages = out => out.filter(o => o.kind === 'damage');
function arena(mode) {
  const W = L.newWorld(hebiLvl(), mode || F);
  run(W, 1);
  assert.ok(W.boss && W.boss.kind === 'hebi');
  return W;
}
function encosta(W) {                       // põe a Julia colada nele
  const b = W.boss;
  W.p.x = b.x; W.p.ay = b.y - (L.C.HEBI_R + 12);
}
const calm = W => { W.boss.t = 0; W.boss.pt = 99; W.boss.boteCd = 99; };   // ele não ataca

test('Hebizō: a arena para a tela, a Julia anda para todo lado e não pula', () => {
  const W = arena();
  calm(W);
  const d = W.p.d;
  run(W, 0.3, inp({ spd: 1, dir: 1, jumpPressed: true }));
  assert.strictEqual(W.p.d, d);
  assert.strictEqual(W.p.z, 0);
  assert.ok(W.p.ay > -60 && W.p.x > 180);
});

test('na luta, levar golpe tira vida (não é tropeço) e a corrida não continua', () => {
  const W = arena(); W.p.lives = 3;
  W.boss.t = 99; W.boss.pt = 0.01; W.boss.next = 'mira';
  const out = run(W, 3);
  assert.ok(damages(out).length >= 1);
  assert.ok(damages(out).every(o => !o.chase));
  assert.ok(W.p.lives < 3);
  assert.strictEqual(W.cobra, 0);
});

// o Rabluegan enche apertando o Ctrl sem parar (pedido do Helder, 2026-11-30); parado ou devagar, esvazia
const mash = (per) => { let f = 0; return () => inp({ pump: (f++ % per === 0) ? 1 : 0 }); };

test('sem apertar o Ctrl a esfera não enche (e esvazia o que tinha)', () => {
  const W = arena(F); calm(W);
  W.p.charge = 0.5;
  run(W, 2, W => { calm(W); return idle; });
  assert.ok(W.p.charge < 0.5 - F.hb.decay * 1.9, `${W.p.charge}`);
  run(W, 10, W => { calm(W); return idle; });
  assert.strictEqual(W.p.charge, 0);
  assert.ok(!W.p.full);
});

test('apertando rápido (6 por segundo) a esfera enche em todos os modos, mais devagar no Impossível', () => {
  const tempo = {};
  for (const m of [F, N, I]) {
    const W = arena(m); calm(W);
    const press = mash(10);
    let at = null;
    for (let t = 0; t < 30 && at == null; t += DT) {
      calm(W);
      if (L.stepWorld(W, press(), DT).out.some(o => o.kind === 'charged')) at = t;
    }
    assert.ok(at != null, m.id);
    tempo[m.id] = at;
  }
  assert.ok(tempo.facil < tempo.normal && tempo.normal < tempo.impossivel, JSON.stringify(tempo));
});

test('apertando muito devagar (1 por segundo) a esfera não enche', () => {
  for (const m of [F, N, I]) {
    const W = arena(m); calm(W);
    const press = mash(60);
    run(W, 20, W => { calm(W); return press(); });
    assert.ok(!W.p.full, m.id);
  }
});

test('cheia, a esfera fica cheia sem precisar apertar (dá para correr até ele)', () => {
  const W = arena(F); calm(W);
  W.p.charge = 0.95;
  const out = run(W, 0.1, inp({ pump: 1 }));
  assert.ok(out.some(o => o.kind === 'charged') && W.p.full);
  run(W, 5, W => { calm(W); return idle; });
  assert.ok(W.p.full && W.p.charge === 1);
});

test('caída depois de um golpe, apertar não carrega', () => {
  const W = arena(F); calm(W);
  W.p.charge = 0.2; W.p.hurt = 0.5;
  run(W, 0.3, inp({ pump: 1 }));
  assert.ok(W.p.charge <= 0.2);
});

test('encostar sem a esfera cheia não tira vida dele', () => {
  const W = arena(); calm(W);
  W.p.charge = 0.5;
  encosta(W);
  const out = run(W, 0.2, inp({ spd: 1 }));
  assert.ok(!out.some(o => o.kind === 'boss-hit'));
  assert.strictEqual(W.boss.hp, L.C.BOSS_HP);
});

test('com a esfera cheia, encostar tira 1 vida, zera a carga e ele sai para trás', () => {
  const W = arena(); calm(W);
  W.p.charge = 1; W.p.full = true;
  encosta(W);
  const x0 = W.boss.x, y0 = W.boss.y;
  const out = run(W, 0.1, inp({ spd: 1 }));
  assert.ok(out.some(o => o.kind === 'boss-hit'));
  assert.strictEqual(W.boss.hp, L.C.BOSS_HP - 1);
  assert.strictEqual(W.p.charge < 0.1, true);
  assert.ok(!W.p.full);
  run(W, L.C.HEBI_BACK);
  assert.ok(Math.hypot(W.boss.x - x0, W.boss.y - y0) > 60, 'recuou');
});

test('6 encostadas com a esfera cheia vencem', () => {
  const W = arena();
  for (let k = 0; k < 6; k++) {
    calm(W);
    while (W.boss.phase === 'back' || W.boss.phase === 'pele') { L.stepWorld(W, idle, DT); W.boss.t = 0; }
    W.p.charge = 1; W.p.full = true; W.p.inv = 9;
    encosta(W);
    const out = run(W, 0.05, inp({ spd: 1 }));
    assert.ok(out.some(o => o.kind === 'boss-hit'), `acerto ${k + 1}`);
  }
  assert.ok(W.boss.dead && W.done);
});

test('levar golpe gasta a carga conforme o modo: Fácil mantém, Normal perde metade, Impossível perde tudo', () => {
  for (const [m, left] of [[F, 0.8], [N, 0.4], [I, 0]]) {
    const W = arena(m); calm(W);
    W.p.charge = 0.8;
    W.boss.snakes.push({ x: W.p.x, y: W.p.ay, vx: 0, vy: 0, t: 0, curve: false });
    run(W, DT);
    assert.ok(Math.abs(W.p.charge - left) < 0.05, `${m.id}: ${W.p.charge}`);
  }
});

test('todo ataque tem aviso: ele para com o braço brilhando antes de lançar', () => {
  for (const att of ['mira', 'leque', 'anel']) {
    const W = arena(N);
    W.boss.t = 99; W.boss.pt = 0.01; W.boss.next = att; W.boss.boteCd = 99;
    W.p.x = 60; W.p.ay = -100;
    let wind = null, cast = null;
    for (let t = 0; t < 3 && cast == null; t += DT) {
      const started = wind != null;                // a partir do quadro seguinte ao começo do aviso
      for (const o of L.stepWorld(W, idle, DT).out) {
        if (o.kind === 'hebi-wind' && wind == null) wind = W.t;
        if (o.kind === 'hebi-cast') cast = W.t;
      }
      if (started && cast == null) assert.ok(!W.boss.moving, 'parado no aviso (a brecha)');
    }
    assert.ok(wind != null && cast != null && cast - wind >= N.hb.wind - 0.05, `${att}: ${cast - wind}`);
  }
});

test('com o anel ativo ele também para no aviso e no bote (regressão da revisão)', () => {
  const W = arena(N);
  W.boss.ring = { t: 99, rot: 0, gap: 0 };
  W.boss.t = 99; W.boss.boteCd = 99; W.boss.phase = 'wind'; W.boss.pt = 1; W.boss.att = 'mira';
  W.p.x = 60; W.p.ay = -100; W.p.inv = 99;
  const x = W.boss.x, y = W.boss.y;
  run(W, 0.3);
  assert.strictEqual(W.boss.phase, 'wind');
  assert.ok(W.boss.x === x && W.boss.y === y, 'parado no aviso');
  W.boss.phase = 'bite'; W.boss.pt = 1;
  run(W, 0.2);
  assert.ok(W.boss.x === x && W.boss.y === y, 'parado no bote');
});

test('leque: 3 cobrinhas no Fácil e no Normal, 5 no Impossível', () => {
  for (const [m, n] of [[F, 3], [N, 3], [I, 5]]) {
    const W = arena(m);
    W.boss.t = 99; W.boss.pt = 0.01; W.boss.next = 'leque'; W.boss.boteCd = 99;
    W.p.x = 60; W.p.ay = -100;
    run(W, m.hb.wind + 0.1);
    assert.strictEqual(W.boss.snakes.length, n, m.id);
  }
});

test('anel: sempre tem uma brecha (2 cobras a menos) e some depois de um tempo', () => {
  const W = arena(F);
  W.boss.t = 99; W.boss.pt = 0.01; W.boss.next = 'anel'; W.boss.boteCd = 99;
  W.p.x = 60; W.p.ay = -100;
  run(W, F.hb.wind + 0.1);
  assert.ok(W.boss.ring);
  assert.strictEqual(L.ringSnakes(W.boss).length, L.C.RING_N - 2);
  run(W, L.C.RING_T + 0.1, W => { W.p.x = 60; W.p.ay = -100; return idle; });
  assert.ok(!W.boss.ring);
});

test('anel: dá para entrar pela brecha e encostar nele com a esfera cheia', () => {
  const W = arena(F); calm(W);
  W.boss.ring = { t: 3, rot: 0, gap: 0 };
  W.p.charge = 1; W.p.full = true; W.p.inv = 0;
  const gapA = W.boss.ring.rot + (0.5 + 0) * 2 * Math.PI / L.C.RING_N;   // meio da brecha
  W.p.x = W.boss.x + Math.cos(gapA) * 40; W.p.ay = W.boss.y + Math.sin(gapA) * 40;
  W.boss.ring.t = 99;
  const out = run(W, 0.05, W => inp({ dir: Math.sign(W.boss.x - W.p.x), spd: Math.sign(W.boss.y - W.p.ay) }));
  assert.ok(out.some(o => o.kind === 'boss-hit'));
  assert.strictEqual(damages(out).length, 0);
});

test('bote da cintura: perto dele sem carga, a cobra avisa e morde; saindo a tempo, escapa', () => {
  const mk = () => { const W = arena(F); W.boss.t = 99; W.boss.pt = 99; W.boss.boteCd = 0; W.p.charge = 0; W.p.full = false; encosta(W); return W; };
  const a = mk();
  const out = run(a, F.hb.bote + 0.4);
  assert.ok(out.some(o => o.kind === 'hebi-bote'));
  assert.strictEqual(damages(out).length, 1);
  const b = mk();
  const out2 = run(b, F.hb.bote + 0.4, W => inp({ spd: W.boss.phase === 'bote' ? -1 : 0 }));
  assert.ok(out2.some(o => o.kind === 'hebi-bote'));
  assert.strictEqual(damages(out2).length, 0);
});

test('com a esfera cheia ele foge para mais longe', () => {
  const W = arena(F); calm(W);
  W.p.x = 180; W.p.ay = 0; W.p.charge = 0.2;
  run(W, 2.5, W => { calm(W); W.p.x = 180; W.p.ay = 0; return idle; });
  const perto = Math.hypot(W.boss.x - W.p.x, W.boss.y - W.p.ay);
  W.p.charge = 1; W.p.full = true;
  run(W, 2.5, W => { calm(W); W.p.x = 180; W.p.ay = 0; W.p.charge = 1; W.p.full = true; return idle; });
  const longe = Math.hypot(W.boss.x - W.p.x, W.boss.y - W.p.ay);
  assert.ok(longe > perto + 25, `${perto} → ${longe}`);
});

test('com 3 acertos ele troca de pele: deixa a pele velha no chão e fica mais rápido', () => {
  const W = arena(N);
  for (let k = 0; k < 3; k++) {
    calm(W);
    while (W.boss.phase === 'back') { L.stepWorld(W, idle, DT); W.boss.t = 0; }
    W.p.charge = 1; W.p.full = true; W.p.inv = 9; encosta(W);
    run(W, 0.05, inp({ spd: 1 }));
  }
  const out = run(W, L.C.HEBI_BACK + 0.1);
  assert.ok(out.some(o => o.kind === 'hebi-pele'));
  assert.strictEqual(W.boss.phase, 'pele');
  run(W, L.C.HEBI_PELE);
  assert.ok(W.boss.skin && W.boss.peles.length === 1);
});

test('cobrinhas que fazem curva: nunca no Fácil, depois da pele no Normal, sempre no Impossível', () => {
  const b = { skin: false }, s = { skin: true };
  assert.ok(!L.hebiCurve({ mode: F }, b) && !L.hebiCurve({ mode: F }, s));
  assert.ok(!L.hebiCurve({ mode: N }, b) && L.hebiCurve({ mode: N }, s));
  assert.ok(L.hebiCurve({ mode: I }, b) && L.hebiCurve({ mode: I }, s));
});

test('cobrinha de curva vira na direção da Julia; a reta não', () => {
  const mk = curve => { const W = arena(F); calm(W); W.p.x = 300; W.p.ay = -100; W.boss.snakes = [{ x: 100, y: 200, vx: 0, vy: -165, t: 0, curve }]; return W; };
  const a = mk(false), b = mk(true);
  run(a, 0.8, W => { calm(W); return idle; }); run(b, 0.8, W => { calm(W); return idle; });
  assert.strictEqual(Math.round(a.boss.snakes[0].x), 100);
  assert.ok(b.boss.snakes[0].x > 120);
});

test('quem fica parada perde a luta', () => {
  for (const m of [F, I]) {
    const W = L.newWorld(hebiLvl(), m);
    let dead = false;
    for (let t = 0; t < 90 && !dead; t += DT) dead = L.stepWorld(W, idle, DT).out.some(o => o.kind === 'damage' && o.result === 'dead');
    assert.ok(dead, m.id);
  }
});

for (const mode of ['facil', 'normal', 'impossivel']) {
  test(`robô vence o Hebizō sem levar golpe (${mode}, 3 sementes)`, () => {
    for (const seed of [1, 777, 424242]) {
      const lvl = hebiLvl();
      const r = playPhase(lvl, { mode, maxT: 160, seed });
      assert.ok(r.done, `${seed}: vida dele ${r.bossHp}`);
      assert.strictEqual(r.hits, 0, `${seed}: ${r.hitAt.join(' ')}`);
    }
  });
}
