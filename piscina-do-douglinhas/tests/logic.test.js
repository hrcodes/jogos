const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../src/logic.js');
const { PHASES } = require('../src/levels.js');
const { playPhase } = require('./robot.js');

const { C } = L;
const DT = 1 / 120;
const idle = { dir: 0, jump: false, jumpPressed: false, down: false };

function run(p, frames, input, solids = [], camX = 0) {
  const events = [];
  for (let i = 0; i < frames; i++) {
    events.push(...L.stepPlayer(p, typeof input === 'function' ? input(i) : input, DT, solids, camX));
  }
  return events;
}

test('pulo segurando chega a ~160 px; soltando cedo pula mais baixo', () => {
  const high = L.createPlayer(100);
  let minY = high.y;
  for (let i = 0; i < 120; i++) {
    L.stepPlayer(high, { ...idle, jump: true, jumpPressed: i === 0 }, DT, [], -1000);
    minY = Math.min(minY, high.y);
  }
  const h1 = (C.GROUND - C.PH) - minY;
  assert.ok(h1 > 150 && h1 < 170, `altura ${h1}`);

  const low = L.createPlayer(100);
  minY = low.y;
  for (let i = 0; i < 120; i++) {
    L.stepPlayer(low, { ...idle, jump: i < 4, jumpPressed: i === 0 }, DT, [], -1000);
    minY = Math.min(minY, low.y);
  }
  const h2 = (C.GROUND - C.PH) - minY;
  assert.ok(h2 < h1 * 0.4, `curto ${h2} vs longo ${h1}`);
  assert.ok(low.onGround, 'volta ao chão');
});

test('não pula duas vezes no ar', () => {
  const p = L.createPlayer(100);
  run(p, 1, { ...idle, jump: true, jumpPressed: true });
  run(p, 20, { ...idle, jump: true });
  const vy = p.vy;
  run(p, 1, { ...idle, jump: true, jumpPressed: true });
  assert.ok(p.vy > vy - 1e-9, 'segundo pulo ignorado');
});

test('pulo tolerante logo depois de sair da borda da caixa', () => {
  const box = L.spawn({ type: 'pr', x: 100 });
  const p = L.createPlayer(110);
  p.y = box.y - p.h; p.onGround = true; p.coyote = C.COYOTE;
  p.x = box.x + box.w + 1;            // acabou de sair da borda
  run(p, 2, idle, [box], 0);
  assert.equal(p.onGround, false);
  assert.ok(p.x > box.x + box.w - 2, 'fora da caixa');
  const ev = run(p, 1, { ...idle, jump: true, jumpPressed: true }, [box], 0);
  assert.ok(ev.includes('jump'));
});

test('cai em cima da caixa PR e fica de pé nela, sem dano', () => {
  const box = L.spawn({ type: 'pr', x: 200 });
  const p = L.createPlayer(180);     // anda junto com a rolagem: confere logo após pousar
  p.y = box.y - p.h - 40; p.onGround = false;
  run(p, 26, idle, [box], 0);
  assert.equal(p.y + p.h, box.y);
  assert.ok(p.onGround);
  assert.equal(L.hits(p, box), false);
});

test('encostar do lado da caixa machuca', () => {
  const box = L.spawn({ type: 'pr', x: 200 });
  const p = L.createPlayer(box.x - C.PW + 10);
  assert.equal(L.hits(p, box), true);
});

test('caixa empilhada fica em cima da outra', () => {
  const a = L.spawn({ type: 'pr', x: 100 });
  const b = L.spawn({ type: 'pr', x: 100, stack: 1 });
  assert.equal(b.y + b.h, a.y);
});

test('abaixar mantém o pé no chão e passa por baixo do Deploy; em pé, bate', () => {
  const rocket = L.spawn({ type: 'deploy', x: 100 });
  rocket.state = 'fly';
  const p = L.createPlayer(100);
  rocket.x = p.x;
  assert.equal(L.hits(p, rocket), true, 'em pé bate');
  run(p, 1, { ...idle, down: true });
  assert.ok(p.ducking);
  assert.equal(p.y + p.h, C.GROUND);
  assert.equal(L.hits(p, rocket), false, 'abaixado passa');
});

test('dano: escudo do Gartic segura uma, invencibilidade ignora, sem vidas = dead', () => {
  const p = L.createPlayer(0);
  p.shield = true;
  assert.equal(L.damage(p), 'shield');
  assert.equal(p.lives, C.LIVES);
  assert.equal(L.damage(p), 'ignored');
  p.inv = 0;
  assert.equal(L.damage(p), 'hurt');
  p.inv = 0; L.damage(p);
  p.inv = 0;
  assert.equal(L.damage(p), 'dead');
});

test('itens: rollback dá vida até o máximo, café dobra story points', () => {
  const p = L.createPlayer(0);
  const st = { sp: 0 };
  for (let i = 0; i < 5; i++) L.collect(p, { type: 'rollback' }, st);
  assert.equal(p.lives, C.MAX_LIVES);
  L.collect(p, { type: 'sp', value: 3 }, st);
  assert.equal(st.sp, 3);
  L.collect(p, { type: 'cafe' }, st);
  assert.ok(L.scrollSpeed(p) > C.SCROLL);
  L.collect(p, { type: 'sp', value: 3 }, st);
  assert.equal(st.sp, 9);
});

test('café acaba depois do tempo', () => {
  const p = L.createPlayer(0);
  L.collect(p, { type: 'cafe' }, { sp: 0 });
  run(p, Math.ceil(C.COFFEE_TIME / DT) + 2, idle, [], -1e6);
  assert.equal(p.coffee, 0);
  assert.equal(L.scrollSpeed(p), C.SCROLL);
});

test('Bug cai do céu quando o jogador chega perto, depois anda na direção dele', () => {
  const [b] = L.buildLevel({ entities: [{ type: 'bug', x: 600 }] });
  const p = L.createPlayer(100);
  L.stepEntities([b], DT, 0, p);
  assert.equal(b.state, 'idle');
  p.x = 600 - 190;
  L.stepEntities([b], DT, 0, p);
  assert.equal(b.state, 'fall');
  for (let i = 0; i < 200 && b.state === 'fall'; i++) L.stepEntities([b], DT, 0, p);
  assert.equal(b.state, 'walk');
  assert.equal(b.y + b.h, C.GROUND);
  const x0 = b.x;
  for (let i = 0; i < 60; i++) L.stepEntities([b], DT, 0, p);
  assert.ok(b.x < x0, 'anda para a esquerda');
  p.x = b.x; p.y = C.GROUND - p.h;
  assert.equal(L.hits(p, b), true, 'andando também machuca');
});

test('Bug pousa em cima da caixa e dá meia-volta quando bate em outra', () => {
  const ents = L.buildLevel({ entities: [{ type: 'pr', x: 300 }, { type: 'bug', x: 305 }, { type: 'pr', x: 200 }] });
  const bug = ents.find(e => e.type === 'bug'), box = ents[0];
  bug.state = 'fall';
  const far = L.createPlayer(-9999);
  for (let i = 0; i < 200 && bug.state === 'fall'; i++) L.stepEntities(ents, DT, 0, far);
  assert.equal(bug.y + bug.h, box.y, 'pousou na caixa');
  for (let i = 0; i < 240; i++) L.stepEntities(ents, DT, 0, far);
  assert.equal(bug.y + bug.h, C.GROUND, 'caiu da beirada para o chão');
  for (let i = 0; i < 240; i++) L.stepEntities(ents, DT, 0, far);
  assert.ok(bug.x >= 244 && bug.x + bug.w <= 300, `vai e volta entre as caixas sem atravessar (x=${bug.x})`);
});

test('pisar no Bug mata, quica e dá 1 SP', () => {
  const [b] = L.buildLevel({ entities: [{ type: 'bug', x: 200 }] });
  b.state = 'walk'; b.y = C.GROUND - b.h;
  const p = L.createPlayer(205);
  p.onGround = false; p.vy = 400; p.y = b.y + 6 - p.h;
  const st = { sp: 0 };
  const out = L.interact(p, [b], st);
  assert.ok(out.some(o => o.kind === 'stomp'));
  assert.equal(b.state, 'squashed');
  assert.ok(p.vy < 0, 'quicou');
  assert.equal(st.sp, 1);
  assert.equal(p.lives, C.LIVES);
});

test('Deploy baixo: abaixado bate, tem que pular', () => {
  const r = L.spawn({ type: 'deploy', x: 100, low: true });
  r.state = 'fly';
  const p = L.createPlayer(100);
  r.x = p.x;
  run(p, 1, { ...idle, down: true });
  assert.equal(L.hits(p, r), true, 'abaixado bate');
  p.y = C.GROUND - p.h - 40;
  assert.equal(L.hits(p, r), false, 'no ar passa');
});

test('Reunião-e-mail puxa o jogador para ele, mas segurar para frente vence o puxão', () => {
  const [m] = L.buildLevel({ entities: [{ type: 'email', x: 300 }] });
  const p = L.createPlayer(330);           // logo depois do e-mail
  const env = L.envFor(p, [m]);
  assert.ok(env.pull < 0, 'puxa para trás');
  const before = L.createPlayer(200);
  assert.ok(L.envFor(before, [m]).pull > 0, 'puxa para frente');
  // pior caso: colado e com sono, segurando para frente ainda avança
  const worst = C.SCROLL + C.MOVE * C.SLEEPY_MOVE - C.PULL;
  assert.ok(worst > 0, `velocidade no pior caso ${worst}`);
  assert.equal(L.envFor(L.createPlayer(1000), [m]).pull, 0, 'longe não puxa');
});

test('Daily de 1 hora: dentro da zona o pulo é mais baixo', () => {
  const zone = L.spawn({ type: 'daily', x: 0, len: 500 });
  const p = L.createPlayer(100);
  const env = L.envFor(p, [zone]);
  assert.equal(env.sleepy, true);
  let minY = p.y;
  for (let i = 0; i < 120; i++) {
    L.stepPlayer(p, { ...idle, jump: true, jumpPressed: i === 0 }, DT, [], -1000, env);
    minY = Math.min(minY, p.y);
  }
  const h = (C.GROUND - C.PH) - minY;
  assert.ok(h > 88 && h < 110, `altura com sono ${h}: passa 2 caixas só por pouco`);
  assert.equal(L.envFor(L.createPlayer(600), [zone]).sleepy, false);
});

test('Code review atira comentários no padrão L/H e para quando você passa', () => {
  const ents = L.buildLevel({ entities: [{ type: 'review', x: 500, pattern: 'LH' }] });
  const p = L.createPlayer(100);
  for (let i = 0; i < 120 * 2.1; i++) L.stepEntities(ents, DT, 0, p);
  const shots = ents.filter(e => e.type === 'comment');
  assert.ok(shots.length >= 2, `${shots.length} comentários`);
  assert.ok(shots[0].y > shots[1].y, 'primeiro baixo, depois alto');
  assert.ok(shots[0].x < 500 - 26, 'voam para a esquerda');
  p.x = 480;                                 // chegou no monitor
  const n = ents.length;
  for (let i = 0; i < 240; i++) L.stepEntities(ents, DT, 0, p);
  assert.equal(ents.length, n, 'parou de atirar');
  // comentário alto: abaixado passa; baixo: pulando passa
  const hi = L.spawn({ type: 'comment', x: 100, y: C.GROUND - 84 }), lo = L.spawn({ type: 'comment', x: 100, y: C.GROUND - 22 });
  const q = L.createPlayer(100);
  assert.equal(L.hits(q, hi), true);
  run(q, 1, { ...idle, down: true });
  assert.equal(L.hits(q, hi), false);
  assert.equal(L.hits(q, lo), true);
});

test('jogador não sai pela esquerda da tela', () => {
  const p = L.createPlayer(50);
  run(p, 120, { ...idle, dir: -1 }, [], 400);
  assert.ok(p.x >= 400 + C.LEFT_MARGIN);
});

test('checkpoint grava posição e pontos; recomeçar ignora o que ficou para trás', () => {
  const level = { entities: [{ type: 'pr', x: 100 }, { type: 'checkpoint', x: 500 }, { type: 'pr', x: 900 }] };
  const ents = L.buildLevel(level);
  const st = { sp: 7, checkpoint: null };
  const p = L.createPlayer(510);
  const out = L.interact(p, ents, st);
  assert.ok(out.some(o => o.kind === 'checkpoint'));
  assert.deepEqual(st.checkpoint, { x: 500, sp: 7 });
  const again = L.buildLevel(level, st.checkpoint.x + 1);
  assert.deepEqual(again.map(e => e.x), [900]);
});

test('progresso: libera a próxima fase, guarda o melhor placar e aguenta lixo no storage', () => {
  let pr = L.newProgress();
  pr = L.completePhase(pr, 1, 20, 5);
  assert.equal(pr.unlocked, 2);
  pr = L.completePhase(pr, 1, 10, 5);
  assert.equal(pr.best[1], 20);
  pr = L.completePhase(pr, 5, 1, 5);
  assert.equal(pr.unlocked, 5);
  assert.deepEqual(L.parseProgress('{quebrado'), L.newProgress());
  assert.deepEqual(L.parseProgress(null), L.newProgress());
  assert.deepEqual(L.parseProgress(JSON.stringify(pr)), pr);
});

test('traje: fase N começa no estágio N-1', () => {
  assert.equal(L.stageForPhase(1), 0);
  assert.equal(L.stageForPhase(5), 4);
});

const playable = PHASES.filter(ph => !ph.soon);
const KNOWN = new Set(['pr', 'bug', 'deploy', 'email', 'review', 'daily', 'pit', 'hml', 'pacote', 'fortify', 'gate', 'card',
  'merge', 'agenda', 'poc', 'boss', 'cafe', 'gartic', 'rollback', 'sp', 'checkpoint']);

test('fases jogáveis: dados válidos, sem Chamado e todo obstáculo antes da piscina', () => {
  assert.equal(PHASES.length, 5);
  assert.equal(playable.length, 5, 'todas as fases jogáveis');
  assert.equal(PHASES[4].entities.filter(e => e.type === 'boss').length, 1, 'chefão na fase 5');
  for (const ph of playable) {
    for (const e of ph.entities) {
      assert.ok(KNOWN.has(e.type), `fase ${ph.id}: ${e.type}`);
      assert.ok(e.x + (e.len || 0) < ph.end - 200, `fase ${ph.id}: ${e.type} em ${e.x}`);
    }
    assert.ok(ph.entities.some(e => e.type === 'checkpoint'), `fase ${ph.id} sem commit`);
  }
});

for (const mode of Object.keys(L.MODES)) for (const ph of playable) {
  for (const fromCheckpoint of [false, ...ph.entities.filter(e => e.type === 'checkpoint').map(e => e.x)]) {
    test(`${mode}: fase ${ph.id}${fromCheckpoint ? ` (voltando do commit ${fromCheckpoint})` : ''} dá para zerar: robô com 1/4 s de reação chega sem levar dano`, () => {
      const r = playPhase(ph, { fromCheckpoint, mode });
      assert.equal(r.dead, false, `morreu em x=${Math.round(r.x)}`);
      assert.equal(r.hits, 0, `levou dano: ${r.hitAt.join(' ')}`);
      assert.ok(r.x >= ph.end, `parou em ${Math.round(r.x)}`);
    });
  }
}

test('nenhuma zona (len) atravessa o checkpoint — sumiria ao voltar do commit', () => {
  for (const ph of playable) {
    for (const cp of ph.entities.filter(e => e.type === 'checkpoint').map(e => e.x)) {
      for (const e of ph.entities) if (e.len) assert.ok(e.x + e.len < cp || e.x > cp, `fase ${ph.id}: ${e.type} em ${e.x}`);
    }
  }
});

test('fase 1 não é mais passeio: só correndo e pulando caixa, morre', () => {
  const ph = PHASES[0];
  const W = { p: L.createPlayer(120, ph.speed), ents: L.buildLevel(ph), st: { sp: 0, checkpoint: null }, cam: 0 };
  let held = 0, dead = false;
  for (let i = 0; i < 120 * 90 && W.p.x < ph.end && !dead; i++) {
    const box = W.ents.find(e => e.alive && e.type === 'pr' && e.x > W.p.x && e.x - (W.p.x + W.p.w) < 40);
    if (box && W.p.onGround) held = 30;
    const input = { ...idle, jump: held > 0, jumpPressed: held === 30 };
    if (held > 0) held--;
    dead = L.stepWorld(W, input, DT).out.some(o => o.result === 'dead');
  }
  assert.equal(dead, true);
});

// ---- regressões da revisão da entrega 2 (2026-11-28) ----

test('regressão: pisar no bug ao lado de uma caixa não toma dano da caixa no mesmo quadro', () => {
  const ents = L.buildLevel({ entities: [{ type: 'pr', x: 160 }, { type: 'bug', x: 200 }] });
  const [box, b] = ents;
  b.state = 'walk'; b.y = C.GROUND - b.h;
  const p = L.createPlayer(185);              // encosta na lateral da caixa e em cima do bug
  p.onGround = false; p.vy = 300; p.y = b.y + 4 - p.h;
  const W = { p, ents, st: { sp: 0, checkpoint: null }, cam: 0 };
  const { out } = L.stepWorld(W, idle, DT);
  assert.ok(out.some(o => o.kind === 'stomp'), 'pisou');
  assert.ok(!out.some(o => o.kind === 'damage'), 'sem dano');
  assert.equal(p.lives, C.LIVES);
  assert.ok(L.hits(p, box) === false || p.vy < 0);
});

test('regressão: bug que pousa encostado numa caixa não a atravessa', () => {
  const ents = L.buildLevel({ entities: [{ type: 'pr', x: 200 }, { type: 'bug', x: 225 }] });
  const b = ents[1];
  b.state = 'fall'; b.y = C.GROUND - b.h - 1;     // centro fora da caixa, corpo já encostado nela
  b.x = 225; b.dir = -1;
  const far = L.createPlayer(-9999);
  for (let i = 0; i < 240; i++) L.stepEntities(ents, DT, 0, far);
  assert.ok(b.x >= 200 + 44 - 20, `não atravessou (x=${b.x})`);
});

test('regressão: jogador parado não fica preso dentro do e-mail', () => {
  const ents = L.buildLevel({ entities: [{ type: 'email', x: 400, amp: 0 }] });
  ents[0].baseY = -500;                         // fora de alcance: só o ímã importa
  const W = { p: L.createPlayer(200), ents, st: { sp: 0, checkpoint: null }, cam: 100 };
  for (let i = 0; i < 120 * 6; i++) L.stepWorld(W, idle, DT);
  assert.ok(W.p.x > 400 + 280, `passou do e-mail (x=${Math.round(W.p.x)})`);
});

test('regressão: ímã não faz o bug cair mais cedo', () => {
  const ents = L.buildLevel({ entities: [{ type: 'bug', x: 1000 }] });
  const p = L.createPlayer(1000 - 200 - C.PW - 60);
  p.pull = 200; p.vx = L.scrollSpeed(p) + p.pull;
  L.stepEntities(ents, DT, 0, p);
  assert.equal(ents[0].state, 'idle');
});

test('regressão: review que já está na tela ao voltar do commit espera antes de atirar', () => {
  const ents = L.buildLevel({ entities: [{ type: 'review', x: 500 }] });
  L.stepEntities(ents, DT, 0, L.createPlayer(100));
  assert.equal(ents.length, 1);
});

test('mortos saem da lista com o tempo (celular)', () => {
  const ents = L.buildLevel({ entities: [{ type: 'sp', x: 50, value: 1 }, { type: 'pr', x: 5000 }] });
  ents[0].alive = false;
  const W = { p: L.createPlayer(100), ents, st: { sp: 0, checkpoint: null }, cam: 0 };
  for (let i = 0; i < 121; i++) L.stepWorld(W, idle, DT);
  assert.equal(W.ents.length, 1);
});

// ---- regressões da revisão (2026-11-28) ----

test('regressão: pousa na quina da caixa mesmo chegando uns pixels abaixo do topo', () => {
  const box = L.spawn({ type: 'pr', x: 200 });
  const p = L.createPlayer(box.x - C.PW + 6);
  p.onGround = false; p.vy = 300;
  p.y = box.y + 3 - p.h;               // pé 3 px abaixo do topo, caindo
  run(p, 1, idle, [box], 0);
  assert.equal(p.y + p.h, box.y, 'subiu na caixa');
  assert.equal(L.hits(p, box), false, 'sem dano');
});

test('regressão: Bug dispara mais cedo quando o jogador está rápido (café + avançar)', () => {
  const [t] = L.buildLevel({ entities: [{ type: 'bug', x: 1000 }] });
  const p = L.createPlayer(0);
  L.collect(p, { type: 'cafe' }, { sp: 0 });
  p.vx = L.scrollSpeed(p) + C.MOVE;
  p.x = 1000 - 300;                     // devagar não dispararia ainda (gatilho 200)
  L.stepEntities([t], DT, 0, p);
  assert.equal(t.state, 'fall');
});

test('regressão: Deploy que já estaria dentro da tela nasce na borda direita', () => {
  const [r] = L.buildLevel({ entities: [{ type: 'deploy', x: 3820 }] });
  const camX = 3420;                    // reinício do checkpoint
  L.stepEntities([r], DT, camX, L.createPlayer(camX + 130));
  assert.equal(r.state, 'fly');
  assert.ok(r.x >= camX + C.W, `nasceu em ${r.x}, tela vai até ${camX + C.W}`);
});

test('regressão: progresso adulterado é normalizado', () => {
  const pr = L.parseProgress(JSON.stringify({ unlocked: 9999, best: { 1: 'abc', 2: 12 } }), 5);
  assert.equal(pr.unlocked, 5);
  assert.deepEqual(pr.best, { 2: 12 });
  assert.deepEqual(L.parseProgress(JSON.stringify({ unlocked: 2, best: [1, 2] }), 5).best, {});
});

// ---- fases 3, 4 e 5 (2026-11-28) ----

function world(entities, px, cam) {
  return { p: L.createPlayer(px), ents: L.buildLevel({ entities }), st: { sp: 0, checkpoint: null }, cam: cam || 0 };
}

test('buraco: cai, perde 1 vida mesmo com escudo e volta do outro lado', () => {
  const W = world([{ type: 'pit', x: 200, len: 120 }], 230, 100);
  W.p.shield = true;
  let out = [];
  for (let i = 0; i < 120 && !out.length; i++) out = L.stepWorld(W, { ...idle, dir: -1 }, DT).out.filter(o => o.kind === 'damage');
  assert.equal(out[0].type, 'buraco');
  assert.equal(W.p.lives, C.LIVES - 1);
  assert.equal(W.p.shield, false);
  assert.ok(W.p.x >= 320 && W.p.onGround, 'voltou depois do buraco, no chão');
});

test('buraco: meio corpo na beirada não cai; pulando por cima passa', () => {
  const W = world([{ type: 'pit', x: 300, len: 120 }], 285);
  W.p.y = C.GROUND - W.p.h;
  const env = L.envFor(W.p, W.ents);
  assert.ok(env.holes.length === 1);
  L.stepPlayer(W.p, idle, DT, [], -1000, env);
  assert.ok(W.p.onGround, 'pé ainda na beirada');
  const J = world([{ type: 'pit', x: 300, len: 120 }], 240);
  let hurt = false;
  for (let i = 0; i < 120; i++) hurt = hurt || L.stepWorld(J, { ...idle, dir: 1, jump: true, jumpPressed: i === 0 }, DT).out.some(o => o.kind === 'damage');
  assert.equal(hurt, false);
  assert.ok(J.p.x > 420);
});

test('pacote quebrado: aguenta um instante depois que você pisa e cai', () => {
  const W = world([{ type: 'pacote', x: 100, alt: 40 }], 105);
  const box = W.ents[0];
  W.p.y = box.y - W.p.h; W.p.onGround = true;
  L.stepWorld(W, idle, DT);
  assert.equal(box.state, 'crack');
  for (let i = 0; i < 60; i++) L.stepWorld(W, idle, DT);
  assert.equal(box.state, 'fall');
  assert.equal(L.solidsOf(W.ents).length, 0, 'não segura mais ninguém');
});

test('homologação fora do ar: o chão some e volta', () => {
  const [h] = L.buildLevel({ entities: [{ type: 'hml', x: 100, len: 150 }] });
  const p = L.createPlayer(150);
  assert.equal(L.envFor(p, [h]).holes, null, 'no ar: chão no lugar');
  h.t = 2.0;                              // dentro da janela "fora do ar" (on 1.8 + off 1.2)
  assert.equal(L.envFor(p, [h]).holes.length, 1);
});

test('Fortify: o laser machuca só quando está ligado', () => {
  const [f] = L.buildLevel({ entities: [{ type: 'fortify', x: 100 }] });
  const p = L.createPlayer(95);
  f.t = 0.2; assert.equal(L.hits(p, f), true);
  f.t = 1.5; assert.equal(L.hits(p, f), false);
});

test('homologação demorada: parede até carregar 100%; depois abre', () => {
  const ents = L.buildLevel({ entities: [{ type: 'gate', x: 500, time: 2 }] });
  const g = ents[0];
  const p = L.createPlayer(100);
  L.stepEntities(ents, DT, 0, p);
  assert.equal(g.state, 'load');
  const q = L.createPlayer(490);
  assert.equal(L.hits(q, g), true, 'carregando: bate');
  for (let i = 0; i < 120 * 2.1; i++) L.stepEntities(ents, DT, 0, p);
  assert.equal(g.state, 'open');
  assert.equal(L.hits(q, g), false);
});

test('bloqueio do card: não machuca, mas trava os comandos por um tempo', () => {
  const W = world([{ type: 'card', x: 100, alt: 60, amp: 0 }], 100);
  const { out } = L.stepWorld(W, idle, DT);
  assert.ok(out.some(o => o.kind === 'block'));
  assert.equal(W.p.lives, C.LIVES);
  const ev = L.stepPlayer(W.p, { ...idle, jump: true, jumpPressed: true }, DT, [], -1000, {});
  assert.ok(!ev.includes('jump'), 'bloqueado não pula');
  for (let i = 0; i < 120 * C.BLOCK_TIME; i++) L.stepPlayer(W.p, idle, DT, [], -1000, {});
  assert.ok(L.stepPlayer(W.p, { ...idle, jump: true, jumpPressed: true }, DT, [], -1000, {}).includes('jump'), 'liberou');
});

test('merge conflict: espera, bate no chão, segura e sobe', () => {
  const ents = L.buildLevel({ entities: [{ type: 'merge', x: 200, delay: 0.1 }] });
  const m = ents[0], p = L.createPlayer(-9999);
  const seen = new Set();
  for (let i = 0; i < 120 * 4; i++) { L.stepEntities(ents, DT, 0, p); seen.add(m.state); }
  for (const st of ['slam', 'down', 'rise', 'up']) assert.ok(seen.has(st), st);
  m.state = 'down'; m.y = C.GROUND - m.h;
  assert.equal(L.hits(L.createPlayer(210), m), true);
});

test('erro de agendamento voa em onda; POC vem pulando e dá para pisar', () => {
  const ents = L.buildLevel({ entities: [{ type: 'agenda', x: 650 }, { type: 'poc', x: 500 }] });
  const p = L.createPlayer(-9999);
  const ys = new Set();
  for (let i = 0; i < 120; i++) { L.stepEntities(ents, DT, 0, p); ys.add(Math.round(ents[0].y / 10)); }
  assert.ok(ys.size > 3, 'sobe e desce');
  assert.ok(ents[1].x < 500, 'POC andou para a esquerda');
  const poc = ents[1]; poc.state = 'ground'; poc.y = C.GROUND - poc.h;
  const q = L.createPlayer(poc.x + 2); q.onGround = false; q.vy = 300; q.y = poc.y + 6 - q.h;
  const out = L.interact(q, [poc], { sp: 0 });
  assert.ok(out.some(o => o.kind === 'stomp'));
});

test('chefão: trava a tela, ataca, e cada hotfix tira 1 de vida até cair', () => {
  const W = world([{ type: 'boss', x: 500, hp: 2 }], 130);
  L.stepWorld(W, idle, DT);
  assert.equal(W.ents[0].state, 'fight');
  const cam = W.cam;
  for (let i = 0; i < 120 * 3; i++) L.stepWorld(W, { ...idle, dir: -1 }, DT);
  assert.equal(W.cam, cam, 'tela parada');
  assert.ok(W.ents.some(e => e.type === 'comment' || e.type === 'bug'), 'atacou');
  assert.ok(W.ents.some(e => e.alive && e.type === 'hotfix'), 'hotfix apareceu');
  for (let k = 0; k < 20 && W.ents[0].state === 'fight'; k++) { L.collect(W.p, { type: 'hotfix' }, W.st); L.stepWorld(W, idle, DT); }
  const boss = W.ents.find(e => e.type === 'boss');
  assert.equal(boss.state, 'stomp', 'derrotado: começa o pisão gigante');
  assert.ok(W.finale);
  const px = W.p.x;
  let giant = false;
  for (let i = 0; i < 120 * L.FINALE.end + 2 && W.finale; i++) giant = L.stepWorld(W, { ...idle, dir: 1 }, DT).out.some(o => o.kind === 'giant') || giant;
  assert.ok(giant, 'pisão');
  assert.equal(W.p.x, px, 'durante a cena o jogador não anda');
  assert.equal(boss.alive, false);
  assert.equal(W.finale, null);
  for (let i = 0; i < 10; i++) L.stepWorld(W, idle, DT);
  assert.ok(W.cam > cam, 'tela voltou a andar');
});

// ---- regressões da revisão da entrega 3 (2026-11-28) ----

for (const ph of playable) {
  for (const c of ph.entities.filter(e => e.type === 'card')) for (const mode of Object.keys(L.MODES)) {
    test(`regressão: ${mode}, fase ${ph.id}, quem encosta no card ${c.x} ainda consegue se safar do que vem depois`, () => {
      const r = playPhase(ph, { blockAt: c.x, mode });
      assert.equal(r.hits, 0, `levou dano: ${r.hitAt.join(' ')}`);
    });
  }
}

test('regressão: o chefão não solta "500" colado no jogador encostado na direita', () => {
  const W = world([{ type: 'boss', x: 500 }], 130);
  const seen = new Set();
  let shots = 0;
  for (let i = 0; i < 120 * 8; i++) {
    L.stepWorld(W, { ...idle, dir: 1 }, DT);    // grudado na direita
    W.p.inv = 9;                                 // ignora dano: só importa onde o tiro nasce
    for (const e of W.ents) {
      if (e.type === 'comment' && !seen.has(e)) {
        seen.add(e); shots++;
        assert.ok(e.x - (W.p.x + W.p.w) >= 80, `nasceu a ${Math.round(e.x - (W.p.x + W.p.w))} px`);
      }
    }
  }
  assert.ok(shots > 0, 'mesmo colado na direita os 500 vêm (com espaço para desviar)');
});

test('regressão: card não derruba quem está agachado', () => {
  const p = L.createPlayer(100);
  L.stepPlayer(p, { ...idle, down: true }, DT, [], -1000, {});
  p.blocked = 1;
  L.stepPlayer(p, { ...idle, down: true }, DT, [], -1000, {});
  assert.ok(p.ducking, 'continua agachado');
});

test('regressão: bug e POC caem no buraco em vez de andar no ar', () => {
  const ents = L.buildLevel({ entities: [{ type: 'pit', x: 200, len: 120 }, { type: 'bug', x: 330 }, { type: 'poc', x: 420 }] });
  const [, bug, poc] = ents;
  bug.state = 'walk'; bug.y = C.GROUND - bug.h;
  const far = L.createPlayer(-9999);
  for (let i = 0; i < 120 * 6; i++) L.stepEntities(ents, DT, 0, far);
  assert.equal(bug.alive, false, 'bug caiu');
  assert.equal(poc.alive, false, 'POC caiu');
});

test('regressão: cair no buraco com 1 vida é fim de jogo', () => {
  const W = world([{ type: 'pit', x: 200, len: 120 }], 230, 100);
  W.p.lives = 1;
  let res = null;
  for (let i = 0; i < 120 && !res; i++) {
    const d = L.stepWorld(W, { ...idle, dir: -1 }, DT).out.find(o => o.kind === 'damage');
    if (d) res = d.result;
  }
  assert.equal(res, 'dead');
});

test('regressão: pacote que cai leva o jogador junto (sai do chão)', () => {
  const W = world([{ type: 'pit', x: 60, len: 200 }, { type: 'pacote', x: 100, alt: 40 }], 105, 50);
  const box = W.ents[1];
  W.p.y = box.y - W.p.h; W.p.onGround = true;
  for (let i = 0; i < 70; i++) { L.stepWorld(W, idle, DT); W.p.x = 105; }
  assert.equal(box.state, 'fall');
  assert.equal(W.p.onGround, false, 'caindo junto');
});

// ---- modos de dificuldade e pisão gigante (2026-11-28) ----

test('modos: Normal e Impossível são mais rápidos e mais duros que o Fácil', () => {
  const { facil, normal, impossivel } = L.MODES;
  assert.ok(facil.speed < normal.speed && normal.speed < impossivel.speed, 'rolagem');
  assert.ok(facil.foe < normal.foe && normal.foe < impossivel.foe, 'inimigos');
  assert.ok(facil.inv > normal.inv && normal.inv > impossivel.inv, 'invencibilidade');
  assert.ok(facil.boss < normal.boss && normal.boss < impossivel.boss, 'vida do chefão');
  const p = L.createPlayer(0, 1, impossivel);
  assert.ok(L.scrollSpeed(p) > L.scrollSpeed(L.createPlayer(0, 1, facil)));
  L.damage(p);
  assert.ok(p.inv < C.INVULN, 'pisca menos depois do hit');
});

test('Impossível: sem café, Gartic e Rollback; inimigos mais rápidos; chefão com mais vida', () => {
  const ph = PHASES[4];
  const easy = L.buildLevel(ph, 0, L.MODES.facil), hard = L.buildLevel(ph, 0, L.MODES.impossivel);
  assert.ok(easy.some(e => e.type === 'gartic' || e.type === 'rollback'));
  assert.ok(!hard.some(e => ['cafe', 'gartic', 'rollback'].includes(e.type)));
  const d = t => hard.find(e => e.type === t);
  assert.ok(d('deploy').speed > easy.find(e => e.type === 'deploy').speed);
  assert.equal(d('boss').hp, L.MODES.impossivel.boss);
  assert.equal(easy.find(e => e.type === 'boss').hp, L.MODES.facil.boss);
});

test('recorde por modo: o do Normal não mistura com o do Fácil', () => {
  let pr = L.completePhase(L.newProgress(), 3, 50, 5);
  pr = L.completePhase(pr, 3, 20, 5, 'normal-3');
  assert.equal(pr.best[3], 50);
  assert.equal(pr.best['normal-3'], 20);
  assert.deepEqual(L.parseProgress(JSON.stringify(pr), 5).best, pr.best);
});

test('regressão: cair no buraco usa a invencibilidade do modo', () => {
  const W = { p: L.createPlayer(230, 1, L.MODES.impossivel), ents: L.buildLevel({ entities: [{ type: 'pit', x: 200, len: 120 }] }, 0, L.MODES.impossivel),
    st: { sp: 0, checkpoint: null }, cam: 100 };
  for (let i = 0; i < 120 && W.p.lives === 3; i++) L.stepWorld(W, { ...idle, dir: -1 }, DT);
  assert.ok(Math.abs(W.p.inv - C.INVULN * L.MODES.impossivel.inv) < 0.02, `inv=${W.p.inv}`);
});

test('pisão gigante: nada machuca durante a cena e o jogador sai com um fôlego', () => {
  const W = world([{ type: 'boss', x: 500 }, { type: 'deploy', x: 520 }], 130);
  L.stepWorld(W, idle, DT);
  W.st.bossHit = 99;
  L.stepWorld(W, idle, DT);
  assert.ok(W.finale);
  const lives = W.p.lives;
  let squashed = false;
  while (W.finale) { const r = L.stepWorld(W, idle, DT); squashed = squashed || r.out.some(o => o.kind === 'giant'); }
  assert.ok(squashed);
  assert.equal(W.p.lives, lives);
  assert.ok(Math.abs(W.p.inv - 0.5) < 1e-9);
});

test('chefão de cada modo: o robô só chega ao fim da fase 5 derrotando o chefão (com mais vida a cada modo)', () => {
  assert.ok(L.MODES.facil.boss >= 6 && L.MODES.normal.boss > L.MODES.facil.boss && L.MODES.impossivel.boss > L.MODES.normal.boss);
  const r = playPhase(PHASES[4], { mode: 'impossivel', fromCheckpoint: PHASES[4].entities.filter(e => e.type === 'checkpoint').pop().x });
  assert.equal(r.hits, 0);
  assert.ok(r.sp >= 5 * L.MODES.impossivel.boss, `pegou ${r.sp / 5} hotfix`);
});
