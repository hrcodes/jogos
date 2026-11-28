const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../src/logic.js');
const { PHASES } = require('../src/levels.js');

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

test('Chamado cai quando o jogador chega perto e só machuca enquanto cai', () => {
  const [t] = L.buildLevel({ entities: [{ type: 'chamado', x: 600 }] });
  const p = L.createPlayer(100);
  L.stepEntities([t], DT, 0, p);
  assert.equal(t.state, 'idle');
  p.x = 600 - 200;
  L.stepEntities([t], DT, 0, p);
  assert.equal(t.state, 'fall');
  for (let i = 0; i < 200 && t.state === 'fall'; i++) L.stepEntities([t], DT, 0, p);
  assert.equal(t.state, 'landed');
  p.x = t.x;
  assert.equal(L.hits(p, t), false);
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

test('fase 1: dados válidos e todo obstáculo antes da piscina', () => {
  const ph = PHASES[0];
  const known = new Set(['pr', 'chamado', 'deploy', 'cafe', 'gartic', 'rollback', 'sp', 'checkpoint']);
  for (const e of ph.entities) {
    assert.ok(known.has(e.type), e.type);
    assert.ok(e.x < ph.end - 200, `${e.type} em ${e.x}`);
  }
  assert.equal(ph.entities.filter(e => e.type === 'checkpoint').length, 1);
  assert.equal(PHASES.length, 5);
});

test('fase 1 dá para zerar: um robô simples pulando/abaixando chega ao fim sem morrer', () => {
  const ph = PHASES[0];
  const ents = L.buildLevel(ph);
  const p = L.createPlayer(120);
  const st = { sp: 0, checkpoint: null };
  let camX = 0, dead = false, held = 0;
  for (let i = 0; i < 120 * 90 && p.x < ph.end; i++) {
    const solids = L.solidsOf(ents);
    // robô: olha o que vem pela frente
    const ahead = ents.filter(e => e.alive && e.x + e.w > p.x && e.x < p.x + 160);
    const rocket = ents.find(e => e.alive && e.type === 'deploy' && e.state === 'fly' && e.x < p.x + 260 && e.x + e.w > p.x - 10);
    const box = ahead.find(e => e.type === 'pr' && e.x - (p.x + p.w) < 40 && e.x > p.x);
    const ticket = ents.find(e => e.alive && e.type === 'chamado' && e.state === 'fall' && e.x < p.x + 120 && e.x + e.w > p.x - 30);
    let input = { ...idle };
    if (rocket) input.down = true;
    else if (box) { if (p.onGround) held = 30; }
    if (ticket && !rocket) input.dir = ticket.x > p.x ? -1 : 1;
    if (held > 0) { input.jump = true; input.jumpPressed = held === 30; held--; }
    L.stepPlayer(p, input, DT, solids, camX);
    L.stepEntities(ents, DT, camX, p);
    const out = L.interact(p, ents, st);
    if (out.some(o => o.result === 'dead')) { dead = true; break; }
    camX += L.scrollSpeed(p) * DT;
  }
  assert.equal(dead, false, `morreu em x=${Math.round(p.x)}`);
  assert.ok(p.x >= ph.end, `parou em ${Math.round(p.x)}`);
  assert.ok(st.sp > 0);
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

test('regressão: Chamado dispara mais cedo quando o jogador está rápido (café + avançar)', () => {
  const [t] = L.buildLevel({ entities: [{ type: 'chamado', x: 1000 }] });
  const p = L.createPlayer(0);
  L.collect(p, { type: 'cafe' }, { sp: 0 });
  p.vx = L.scrollSpeed(p) + C.MOVE;
  p.x = 1000 - 300;                     // devagar não dispararia ainda (gatilho 210)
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
