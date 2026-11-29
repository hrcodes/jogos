const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/logic.js');
const { PHASES } = require('../src/levels.js');
const { playPhase } = require('./robot.js');

const DT = 1 / 60;
const F = L.MODES.facil;
const lvl = ents => ({ id: 0, entities: ents, end: 99999 });
const idle = { dir: 0, spd: 0, jumpPressed: false, duck: false };
function run(W, secs, input) {
  const out = [];
  for (let t = 0; t < secs; t += DT) out.push(...L.stepWorld(W, typeof input === 'function' ? input(W) : (input || idle), DT).out);
  return out;
}
const damages = out => out.filter(o => o.kind === 'damage');

test('anda sozinha na velocidade base; ▲ acelera e ▼ freia', () => {
  const a = L.newWorld(lvl([]), F), b = L.newWorld(lvl([]), F), c = L.newWorld(lvl([]), F);
  run(a, 1); run(b, 1, Object.assign({}, idle, { spd: 1 })); run(c, 1, Object.assign({}, idle, { spd: -1 }));
  assert.ok(Math.abs(a.p.d - 150) < 3);
  assert.ok(b.p.d > a.p.d * 1.5 && c.p.d < a.p.d * 0.5);
});

test('não sai do caminho entre as árvores', () => {
  const W = L.newWorld(lvl([]), F);
  run(W, 3, Object.assign({}, idle, { dir: -1 }));
  assert.strictEqual(W.p.x, L.C.PATH_L + L.C.PW / 2);
});

test('tronco: bate se não pular; pulando passa', () => {
  const a = L.newWorld(lvl([{ type: 'tronco', wy: 100, x: 180, w: 280 }]), F);
  assert.strictEqual(damages(run(a, 1.5)).length, 1);
  const b = L.newWorld(lvl([{ type: 'tronco', wy: 100, x: 180, w: 280 }]), F);
  const out = run(b, 1.5, W => Object.assign({}, idle, { jumpPressed: W.p.d > 50 && W.p.d < 60 }));
  assert.strictEqual(damages(out).length, 0);
});

test('golpe: perde vida, cai no chão parada e fica piscando', () => {
  const W = L.newWorld(lvl([{ type: 'tronco', wy: 30, x: 180, w: 280 }, { type: 'tronco', wy: 60, x: 180, w: 280 }]), F);
  const out = run(W, 0.3);
  assert.strictEqual(W.p.lives, 2);
  assert.strictEqual(damages(out).length, 1, 'piscando não leva o segundo');
  const d = W.p.d; run(W, 0.2);
  assert.ok(W.p.d - d < 1, 'caída não anda');
});

test('pássaros: abaixada passa por baixo; em pé leva', () => {
  const mk = () => L.newWorld(lvl([{ type: 'passaros', wy: 300, x: 180, w: 90 }]), F);
  assert.strictEqual(damages(run(mk(), 3)).length, 1);
  assert.strictEqual(damages(run(mk(), 3, Object.assign({}, idle, { duck: true }))).length, 0);
});

test('shuriken: alta passa abaixando; baixa passa pulando, abaixar não adianta', () => {
  // é lançada para cruzar o meio do caminho bem quando a Julia chega em wy 300
  const mk = alt => L.newWorld(lvl([{ type: 'shuriken', wy: 300, from: 'L', alt, x: -40 }]), F);
  assert.strictEqual(damages(run(mk('high'), 3)).length, 1);
  assert.strictEqual(damages(run(mk('high'), 3, Object.assign({}, idle, { duck: true }))).length, 0);
  assert.strictEqual(damages(run(mk('low'), 3, Object.assign({}, idle, { duck: true }))).length, 1);
  const jump = W => Object.assign({}, idle, { jumpPressed: W.p.d > 280 && W.p.d < 284 });
  assert.strictEqual(damages(run(mk('low'), 3, jump)).length, 0);
});

test('kunai cai em linha reta: desviar para o lado escapa', () => {
  const mk = () => L.newWorld(lvl([{ type: 'kunai', wy: 400, x: 180 }]), F);
  assert.strictEqual(damages(run(mk(), 3)).length, 1);
  assert.strictEqual(damages(run(mk(), 3, Object.assign({}, idle, { dir: 1 }))).length, 0);
});

test('kunai acerta o corpo (não só o pé): encostar de lado na Julia já pega', () => {
  const W = L.newWorld(lvl([{ type: 'kunai', wy: 400, x: 198 }]), F);   // 18 px do centro
  assert.strictEqual(damages(run(W, 3)).length, 1);
  // e pega quando chega na cabeça, antes de chegar no pé
  const V = L.newWorld(lvl([{ type: 'kunai', wy: 400, x: 180 }]), F);
  let hitAhead = null;
  for (let t = 0; t < 3 && hitAhead === null; t += DT) {
    if (damages(L.stepWorld(V, idle, DT).out).length) hitAhead = V.ents[0].wy - V.p.d;
  }
  assert.ok(hitAhead > 40, `acertou só a ${Math.round(hitAhead)} do pé`);
});

// --- galhos e vãos ---
const galhos = (ents, branches) => ({ id: 0, entities: ents || [], branches, end: 99999 });
const DOIS = [{ wy0: 0, wy1: 300, x0: 60, x1: 300 }, { wy0: 360, wy1: 2000, x0: 60, x1: 300 }];

test('vão entre galhos: sem pular cai, perde vida e volta antes do vão', () => {
  const W = L.newWorld(galhos([], DOIS), F);
  const out = run(W, 3.5);
  assert.ok(out.some(o => o.kind === 'fall'));
  assert.strictEqual(W.p.lives < 3, true);
  const resp = out.find(o => o.kind === 'respawn');
  assert.ok(resp, 'voltou');
});

test('vão entre galhos: pulando na hora passa sem dano', () => {
  const W = L.newWorld(galhos([], DOIS), F);
  const out = run(W, 4, V => Object.assign({}, idle, { jumpPressed: V.p.d > 270 && V.p.d < 276 }));
  assert.strictEqual(damages(out).length, 0);
  assert.ok(W.p.d > 400);
});

test('caiu no vão: volta para o início (ou o pergaminho), não perto do buraco', () => {
  const W = L.newWorld(galhos([], DOIS), F);
  for (let t = 0; t < 5 && !W.p.respawn; t += DT) L.stepWorld(W, idle, DT);
  for (let t = 0; t < 1 && W.p.respawn; t += DT) L.stepWorld(W, idle, DT);
  assert.strictEqual(W.p.d, 0);
  assert.strictEqual(W.p.lives, 2, 'as vidas que sobraram continuam');
  const V = L.newWorld(galhos([], DOIS), F); V.checkpoint = 120;
  for (let t = 0; t < 5 && !V.p.respawn; t += DT) L.stepWorld(V, idle, DT);
  for (let t = 0; t < 1 && V.p.respawn; t += DT) L.stepWorld(V, idle, DT);
  assert.strictEqual(V.p.d, 120);
});

test('voltando da queda, os obstáculos de novo estão no lugar', () => {
  const W = L.newWorld(galhos([{ type: 'kunai', wy: 100, x: 300 }], DOIS), F);
  for (let t = 0; t < 5 && !W.p.respawn; t += DT) L.stepWorld(W, idle, DT);
  assert.ok(!W.ents.some(e => e.type === 'kunai' && e.alive), 'a kunai já tinha passado');
  for (let t = 0; t < 1 && W.p.respawn; t += DT) L.stepWorld(W, idle, DT);
  assert.ok(W.ents.some(e => e.type === 'kunai' && e.alive && e.wy > 90), 'a kunai voltou para o lugar');
});

test('galho deslocado: quem cai fora dele no pulo vai para o vão; ajeitando no ar pousa', () => {
  const B = [{ wy0: 0, wy1: 300, x0: 40, x1: 160 }, { wy0: 360, wy1: 2000, x0: 200, x1: 320 }];
  const jump = V => V.p.d > 270 && V.p.d < 276;
  const a = L.newWorld(galhos([], B), F); a.p.x = 100;
  assert.ok(run(a, 3, V => Object.assign({}, idle, { jumpPressed: jump(V) })).some(o => o.kind === 'fall'));
  const b = L.newWorld(galhos([], B), F); b.p.x = 150;
  const out = run(b, 3, V => Object.assign({}, idle, { jumpPressed: jump(V), dir: V.p.z > 0 ? 1 : 0 }));
  assert.ok(!out.some(o => o.kind === 'fall'));
});

test('no galho não dá para sair andando pelo lado', () => {
  const W = L.newWorld(galhos([], DOIS), F);
  run(W, 1, Object.assign({}, idle, { dir: -1, spd: -1 }));
  assert.strictEqual(W.p.x, 60 + L.C.PW / 2);
});

test('obstáculos da fase 1 ficam em cima de galho ou da ponte', () => {
  for (const e of fase1.entities) {
    if (!['tronco', 'kunai', 'lamen', 'pergaminho'].includes(e.type)) continue;
    const b = fase1.branches.find(b => e.wy >= b.wy0 && e.wy <= b.wy1);
    assert.ok(b && e.x >= b.x0 && e.x <= b.x1, `${e.type} em ${e.wy} fora do galho`);
  }
});

test('lamen dá +1 vida até no máximo 5', () => {
  const ents = [];
  for (let i = 1; i <= 4; i++) ents.push({ type: 'lamen', wy: i * 40, x: 180 });
  const W = L.newWorld(lvl(ents), F);
  const out = run(W, 2);
  assert.strictEqual(out.filter(o => o.kind === 'lamen').length, 4);
  assert.strictEqual(W.p.lives, 5);
});

test('no Impossível não tem lamen', () => {
  const W = L.newWorld(lvl([{ type: 'lamen', wy: 40, x: 180 }]), L.MODES.impossivel);
  assert.strictEqual(W.ents.length, 0);
});

test('pergaminho salva; sem vidas, volta dele com as vidas do modo', () => {
  const W = L.newWorld(lvl([{ type: 'pergaminho', wy: 50, x: 180 }]), F);
  const out = run(W, 1);
  assert.ok(out.some(o => o.kind === 'save'));
  W.p.lives = 0;
  const R = L.restart(W);
  assert.strictEqual(R.p.d, 50); assert.strictEqual(R.p.lives, 3);
});

test('ponte desaba: sem acelerar cai e volta para antes dela; acelerando atravessa', () => {
  const ponte = () => [{ type: 'ponte', wy: 100, wy1: 700, x0: 135, x1: 225 }];
  const a = L.newWorld(lvl(ponte()), F);
  const outA = [];
  for (let t = 0; t < 6 && !outA.some(o => o.kind === 'reset-ponte'); t += DT) outA.push(...L.stepWorld(a, idle, DT).out);
  assert.ok(outA.some(o => o.kind === 'reset-ponte'));
  assert.strictEqual(a.p.lives, 2);
  const b = L.newWorld(lvl(ponte()), F);
  const outB = run(b, 4, Object.assign({}, idle, { spd: 1 }));
  assert.strictEqual(damages(outB).length, 0);
  assert.ok(b.p.d > 700);
});

test('ponte prende a Julia na largura dela', () => {
  const W = L.newWorld(lvl([{ type: 'ponte', wy: 0, wy1: 700, x0: 135, x1: 225 }]), F);
  run(W, 0.5, Object.assign({}, idle, { dir: -1, spd: 1 }));
  assert.strictEqual(W.p.x, 135 + L.C.PW / 2);
});

test('chuva de kunais: quem passa direto leva; quem freia e espera passa', () => {
  const mk = () => L.newWorld(lvl([{ type: 'cortina', wy: 300, period: 1.8, onT: 0.45 }]), F);
  assert.strictEqual(damages(run(mk(), 3)).length, 1);
  // freia antes da fileira até ela bater, depois segue
  const W = mk();
  const out = run(W, 4, V => Object.assign({}, idle, { spd: V.p.d > 230 && V.t < 2.3 ? -1 : 0 }));
  assert.strictEqual(damages(out).length, 0);
});

test('fim da fase avisa uma vez', () => {
  const W = L.newWorld(lvl([{ type: 'fim', wy: 100 }]), F);
  assert.strictEqual(run(W, 2).filter(o => o.kind === 'end').length, 1);
});

// --- a fase de verdade ---
const fase1 = PHASES[0];
for (const mode of Object.keys(L.MODES)) {
  test(`robô zera a fase 1 sem dano no ${mode}`, () => {
    const r = playPhase(fase1, { mode });
    assert.ok(r.done, `parou em ${Math.round(r.d)}`);
    assert.strictEqual(r.hits, 0, r.hitAt.join(' '));
  });
}

test('robô zera a fase 1 a partir do pergaminho', () => {
  const save = fase1.entities.find(e => e.type === 'pergaminho').wy;
  const r = playPhase(fase1, { mode: 'normal', from: save });
  assert.ok(r.done); assert.strictEqual(r.hits, 0);
});

test('não é passeio: quem não faz nada perde todas as vidas', () => {
  const W = L.newWorld(fase1, F);
  let dead = false;
  for (let t = 0; t < 120 && !dead && !W.done; t += DT) {
    for (const o of L.stepWorld(W, idle, DT).out) if (o.result === 'dead') dead = true;
  }
  assert.ok(dead && !W.done);
});

test('não é passeio: quem só pula o tempo todo também perde', () => {
  const W = L.newWorld(fase1, F);
  let dead = false;
  for (let t = 0; t < 120 && !dead && !W.done; t += DT) {
    for (const o of L.stepWorld(W, Object.assign({}, idle, { jumpPressed: W.p.z === 0 }), DT).out) if (o.result === 'dead') dead = true;
  }
  assert.ok(dead && !W.done);
});

// cada tipo de obstáculo da fase real tem que ameaçar quem não reage
for (const type of ['tronco', 'kunai', 'shuriken', 'passaros', 'cortina', 'ponte']) {
  test(`fase 1 de verdade: ${type} acerta quem fica parada no meio`, () => {
    for (const mode of Object.keys(L.MODES)) {
      const ph = Object.assign({}, fase1, { branches: null, entities: fase1.entities.filter(e => e.type === type || e.type === 'fim') });
      const W = L.newWorld(ph, L.MODES[mode]);
      W.p.lives = 99;
      let hits = 0;
      for (let t = 0; t < 120 && !W.done; t += DT) {
        for (const o of L.stepWorld(W, idle, DT).out) if (o.kind === 'damage') hits++;
      }
      assert.ok(hits > 0, `${type} não acertou ninguém no ${mode}`);
    }
  });
}

test('Impossível é bem mais difícil: obstáculos extras, galhos mais estreitos, sem lamen', () => {
  const f = L.newWorld(fase1, L.MODES.facil), i = L.newWorld(fase1, L.MODES.impossivel);
  const perigo = W => W.ents.filter(e => !['lamen', 'pergaminho', 'fim', 'ponte'].includes(e.type)).length;
  assert.ok(perigo(i) >= perigo(f) + 15, `${perigo(i)} contra ${perigo(f)}`);
  assert.ok(i.branches[0].x1 - i.branches[0].x0 < f.branches[0].x1 - f.branches[0].x0);
  assert.strictEqual(i.ents.filter(e => e.type === 'lamen').length, 0);
  assert.ok(L.MODES.impossivel.speed >= 1.4 && L.MODES.impossivel.foe >= 1.6);
});

test('obstáculos extras do Impossível não aparecem no Fácil nem no Normal', () => {
  for (const m of ['facil', 'normal']) assert.ok(!L.newWorld(fase1, L.MODES[m]).ents.some(e => e.hard));
});

test('cair no vão tira só 1 vida por queda (não cai de novo enquanto cai)', () => {
  const W = L.newWorld(galhos([], DOIS), F);
  const out = [];
  for (let t = 0; t < 5 && !out.some(o => o.kind === 'respawn'); t += DT) out.push(...L.stepWorld(W, idle, DT).out);
  assert.strictEqual(out.filter(o => o.kind === 'fall').length, 1);
  assert.strictEqual(W.p.lives, 2);
});

test('fase 1: cair da ponte volta para o início e a ponte se refaz', () => {
  const ponte = fase1.entities.find(e => e.type === 'ponte');
  const W = L.newWorld(fase1, F, ponte.wy - 20);
  W.checkpoint = null; W.p.lives = 9; W.p.inv = 0;
  const out = [];
  for (let t = 0; t < 8 && !out.some(o => o.kind === 'respawn'); t += DT) out.push(...L.stepWorld(W, idle, DT).out);
  assert.ok(out.some(o => o.kind === 'reset-ponte'));
  assert.strictEqual(W.p.d, 0);
  assert.strictEqual(W.ents.find(e => e.type === 'ponte').cf, undefined);
});

test('entrando na ponte vinda da beira do galho ela desliza para dentro (sem teletransporte)', () => {
  const W = L.newWorld(galhos([{ type: 'ponte', wy: 100, wy1: 700, x0: 135, x1: 225 }], [{ wy0: 0, wy1: 100, x0: 60, x1: 300 }]), F);
  W.p.x = 80;
  let maxJump = 0, last = W.p.x;
  for (let t = 0; t < 1.2; t += DT) { L.stepWorld(W, Object.assign({}, idle, { spd: 1 }), DT); maxJump = Math.max(maxJump, Math.abs(W.p.x - last)); last = W.p.x; }
  assert.ok(maxJump < 6, `pulou ${maxJump.toFixed(1)} px num quadro`);
  assert.ok(W.p.x >= 135 + L.C.PW / 2 - 0.01);
});

test('Impossível: cada obstáculo extra acerta quem fica parada no meio', () => {
  const extras = fase1.entities.filter(e => e.hard);
  let semEfeito = 0;
  for (const ex of extras) {
    const ph = Object.assign({}, fase1, { branches: null, entities: [ex, { type: 'fim', wy: ex.wy + 300 }] });
    const W = L.newWorld(ph, L.MODES.impossivel, Math.max(0, ex.wy - 700));
    W.p.lives = 9; W.p.inv = 0;
    if (ex.type === 'kunai' || ex.type === 'passaros') W.p.x = ex.x;   // vêm numa faixa: parada embaixo dela
    let hit = false;
    for (let t = 0; t < 10 && !W.done && !hit; t += DT) hit = L.stepWorld(W, idle, DT).out.some(o => o.kind === 'damage');
    if (!hit) semEfeito++;
  }
  assert.strictEqual(semEfeito, 0);
});

test('fase 1: depois de cair da ponte, voltando do save antes dela dá para atravessar acelerando', () => {
  const ponte = fase1.entities.find(e => e.type === 'ponte');
  const W = L.newWorld(fase1, F, ponte.wy - 20);
  W.checkpoint = ponte.wy - 20; W.p.lives = 9; W.p.inv = 0;
  let falls = 0, respawned = false;
  for (let t = 0; t < 12 && W.p.d < ponte.wy1 + 20; t += DT) {
    const out = L.stepWorld(W, Object.assign({}, idle, { spd: respawned ? 1 : 0 }), DT).out;
    falls += out.filter(o => o.kind === 'fall').length;
    if (out.some(o => o.kind === 'respawn')) respawned = true;
  }
  assert.strictEqual(falls, 1, 'caiu de novo depois de voltar');
  assert.ok(W.p.d > ponte.wy1);
});

// --- chefona Yorukage ---
const arena = () => {
  const ents = [{ type: 'arena', wy: 50 }];
  return L.newWorld({ id: 0, entities: ents, branches: null, end: 50 }, F);
};
const toArena = W => { for (let t = 0; t < 1 && !W.boss; t += DT) L.stepWorld(W, idle, DT); return W; };

test('arena: a Yorukage aparece e a tela para', () => {
  const W = toArena(arena());
  assert.ok(W.boss);
  const d = W.p.d; run(W, 2, Object.assign({}, idle, { spd: 1 }));
  assert.strictEqual(W.p.d, d);
  assert.strictEqual(W.boss.hp, 6);
});

test('arena: ABAIXA vira atirar; shuriken da Julia sobe e acerta a Yorukage', () => {
  const W = toArena(arena());
  W.mode = Object.assign({}, F, { dodge: 0, block: 0 });          // sem desviar/defender, para medir o acerto
  W.boss.vx = 0; W.boss.x = W.p.x; W.boss.cd = 99;
  const out = run(W, 2, Object.assign({}, idle, { shoot: true }));
  assert.ok(out.some(o => o.kind === 'throw'));
  assert.ok(out.some(o => o.kind === 'boss-hit'));
  assert.ok(W.boss.hp < 6);
});

test('Yorukage: piscando 1,3 s depois de um acerto, a shuriken passa direto (sem TINK)', () => {
  const W = toArena(arena());
  W.mode = Object.assign({}, F, { dodge: 0, block: 0 });
  W.boss.vx = 0; W.boss.x = W.p.x; W.boss.cd = 99; W.boss.t = -99;
  const out = run(W, 1.6, V => { V.boss.tele = 0; V.boss.x = V.p.x; return Object.assign({}, idle, { shoot: true }); });
  assert.strictEqual(out.filter(o => o.kind === 'boss-hit').length, 1);
  assert.ok(!out.some(o => o.kind === 'boss-block'), 'sem TINK');
});

test('Yorukage só defende com a kunai (TINK) no Impossível', () => {
  assert.strictEqual(L.MODES.facil.block, 0);
  assert.strictEqual(L.MODES.normal.block, 0);
  assert.ok(L.MODES.impossivel.block > 0);
  const shootAt = m => { const W = toArena(arena()); W.mode = L.MODES[m]; W.boss.cd = 999;
    return run(W, 15, V => { if (V.boss.tele === 0) V.boss.x = V.p.x; return Object.assign({}, idle, { shoot: true }); }); };
  const f = shootAt('facil');
  assert.ok(!f.some(o => o.kind === 'boss-block')); assert.ok(f.some(o => o.kind === 'boss-tele'));
  assert.ok(shootAt('impossivel').some(o => o.kind === 'boss-block'));
});

test('Yorukage: 6 acertos vencem a luta (fim da fase)', () => {
  const W = toArena(arena());
  W.mode = Object.assign({}, F, { dodge: 0, block: 0 });
  W.boss.cd = 999;
  const out = run(W, 20, V => { if (V.boss && !V.boss.dead) { V.boss.vx = 0; V.boss.x = V.p.x; V.boss.tele = 0; } return Object.assign({}, idle, { shoot: true }); });
  assert.strictEqual(out.filter(o => o.kind === 'boss-hit').length, 6);
  assert.ok(out.some(o => o.kind === 'boss-win'));
  assert.ok(W.done);
});

test('Yorukage desvia na fumaça (e a defesa com kunai ainda funciona se ligada)', () => {
  const W = toArena(arena());
  W.mode = Object.assign({}, F, { dodge: 0.5, block: 0.5 });
  W.boss.cd = 999;
  const out = run(W, 15, V => { if (V.boss.tele === 0) V.boss.x = V.p.x; return Object.assign({}, idle, { shoot: true }); });
  assert.ok(out.some(o => o.kind === 'boss-tele'), 'sumiu na fumaça');
  assert.ok(out.some(o => o.kind === 'boss-block'), 'defendeu');
});

test('shuriken da Yorukage acerta a Julia parada; desviando para o lado escapa', () => {
  const mk = () => { const W = toArena(arena()); W.boss.vx = 0; W.boss.x = W.p.x; W.boss.t = 99; W.boss.cd = 0.01; return W; };
  assert.ok(damages(run(mk(), 1.5)).length >= 1);
  const V = mk(); let thrown = false;
  const out = run(V, 1.5, S => { if (S.shots.length) thrown = true; return Object.assign({}, idle, { dir: thrown ? 1 : 0 }); });
  assert.strictEqual(damages(out).length, 0);
});

test('ataques ficam mais fortes por modo: Impossível sempre em leque', () => {
  const W = toArena(arena()); W.mode = L.MODES.impossivel; W.boss.t = 99; W.boss.cd = 0.01;
  run(W, 0.1);
  assert.strictEqual(W.shots.filter(s => s.own === 'y').length, 3);
  const V = toArena(arena()); V.boss.t = 99; V.boss.cd = 0.01;
  run(V, 0.1);
  assert.strictEqual(V.shots.filter(s => s.own === 'y').length, 1, 'Fácil começa com uma só');
});

test('fase 1: a arena vem depois do segundo pergaminho', () => {
  const saves = fase1.entities.filter(e => e.type === 'pergaminho').map(e => e.wy);
  const ar = fase1.entities.find(e => e.type === 'arena').wy;
  assert.strictEqual(saves.length, 2);
  assert.ok(saves[1] < ar && ar - saves[1] < 600);
});

test('Yorukage: o último acerto da Julia ganha de um golpe no mesmo instante', () => {
  const W = toArena(arena());
  W.mode = Object.assign({}, F, { dodge: 0, block: 0 });
  const b = W.boss; b.hp = 1; b.vx = 0; b.x = W.p.x; b.cd = 999; b.t = 99;
  W.p.lives = 1;
  // tiro da Yorukage vem antes na lista e chega na Julia no mesmo quadro do acerto final
  W.shots = [{ own: 'y', x: W.p.x, ay: 23, vx: 0, vay: 0 }, { own: 'j', x: b.x, ay: L.C.BOSS_AY, vx: 0, vay: 0 }];
  const { out } = L.stepWorld(W, idle, DT);
  assert.ok(out.some(o => o.kind === 'boss-win'));
  assert.ok(!out.some(o => o.kind === 'damage'));
  assert.strictEqual(W.p.lives, 1);
});

test('na luta a Julia não pula (o PULA some da tela)', () => {
  const W = toArena(arena());
  const out = run(W, 0.3, Object.assign({}, idle, { jumpPressed: true }));
  assert.ok(!out.some(o => o.kind === 'jump'));
});

test('fase 1: pisar no 2º pergaminho salva e morrer na arena volta dele, sem tiros nem chefona', () => {
  const saves = fase1.entities.filter(e => e.type === 'pergaminho').map(e => e.wy);
  const semVaos = Object.assign({}, fase1, { branches: null });   // só o save e a arena, sem cair nos vãos
  const W = L.newWorld(semVaos, F, saves[1] - 100);
  W.p.inv = 9;
  for (let t = 0; t < 6 && !W.boss; t += DT) L.stepWorld(W, idle, DT);
  assert.strictEqual(W.checkpoint, saves[1]);
  assert.ok(W.boss);
  W.p.inv = 0; W.p.lives = 1;
  let dead = false;
  for (let t = 0; t < 30 && !dead; t += DT) for (const o of L.stepWorld(W, idle, DT).out) if (o.result === 'dead') dead = true;
  assert.ok(dead);
  const R = L.restart(W);
  assert.strictEqual(R.p.d, saves[1]); assert.strictEqual(R.p.lives, 3);
  assert.strictEqual(R.boss, null); assert.deepStrictEqual(R.shots, []);
  assert.ok(R.ents.some(e => e.type === 'arena' && e.alive), 'a arena volta');
  for (let t = 0; t < 6 && !R.boss; t += DT) L.stepWorld(R, idle, DT);
  assert.ok(R.boss && R.boss.hp === 6);
});

// "justa" = um robô com 0,25 s de reação, que enxerga ~1 s à frente, vence sem dano.
// Rodamos com várias sementes de sorteio (largada, pergaminho, outras), não só uma.
for (const mode of Object.keys(L.MODES)) {
  test(`robô vence a Yorukage sem dano no ${mode}, com várias sementes (a luta é justa)`, () => {
    for (const from of [12600, 12700, 12900, 12990]) {
      const r = playPhase(fase1, { mode, from });
      assert.ok(r.done, `de ${from}: Yorukage ficou com ${r.bossHp}`);
      assert.strictEqual(r.hits, 0, `de ${from}: ` + r.hitAt.join(' '));
    }
  });
}

// ---------- fase 2: mar ----------
const fase2 = PHASES[1];
const water = ents => ({ id: 0, entities: ents, bounds: [24, 336], water: true, end: 99999 });

test('fase 2: na água a Julia vai quase de borda a borda e não cai em vão', () => {
  const W = L.newWorld(water([]), F);
  run(W, 3, Object.assign({}, idle, { dir: 1 }));
  assert.strictEqual(W.p.x, 336 - L.C.PW / 2);
  assert.strictEqual(W.p.lives, 3);
});

test('fase 2: barbatana corta a água rente — pulando passa, parada leva', () => {
  const a = L.newWorld(water([{ type: 'barbatana', wy: 300, from: 'L', x: -40 }]), F);
  assert.strictEqual(damages(run(a, 4)).length, 1);
  const b = L.newWorld(water([{ type: 'barbatana', wy: 300, from: 'L', x: -40 }]), F);
  assert.strictEqual(damages(run(b, 4, W => Object.assign({}, idle, { jumpPressed: W.p.d > 270 && W.p.z === 0 }))).length, 0);
});

test('fase 2: peixe alto passa abaixando; peixe rasante passa pulando', () => {
  const hi = () => L.newWorld(water([{ type: 'peixe', wy: 300, from: 'R', alt: 'high', x: 400 }]), F);
  assert.strictEqual(damages(run(hi(), 4)).length, 1);
  assert.strictEqual(damages(run(hi(), 4, Object.assign({}, idle, { duck: true }))).length, 0);
  const lo = () => L.newWorld(water([{ type: 'peixe', wy: 300, from: 'L', alt: 'low', x: -40 }]), F);
  assert.strictEqual(damages(run(lo(), 4, Object.assign({}, idle, { duck: true }))).length, 1, 'abaixar não adianta no rasante');
  assert.strictEqual(damages(run(lo(), 4, W => Object.assign({}, idle, { jumpPressed: W.p.d > 270 && W.p.z === 0 }))).length, 0);
});

test('fase 2: tubarão salta na sombra — parada leva; saindo para o lado ou freando escapa', () => {
  const mk = () => L.newWorld(water([{ type: 'tubarao', wy: 400, x: 180, w: 180 }]), F);
  assert.strictEqual(damages(run(mk(), 5)).length, 1);
  assert.strictEqual(damages(run(mk(), 5, Object.assign({}, idle, { dir: 1 }))).length, 0, 'saiu da sombra');
  assert.strictEqual(damages(run(mk(), 5, W => Object.assign({}, idle, { spd: W.p.d > 300 && W.t < 3.2 ? -1 : 0 }))).length, 0, 'freou e esperou');
});

test('fase 2: tubarão avisa com a sombra antes de saltar', () => {
  const W = L.newWorld(water([{ type: 'tubarao', wy: 600, x: 180, w: 180 }]), F);
  let warnAt = null, hotAt = null;
  for (let t = 0; t < 5; t += DT) {
    L.stepWorld(W, Object.assign({}, idle, { dir: 1 }), DT);
    const e = W.ents[0];
    if (e.warn && warnAt === null) warnAt = W.t;
    if (e.hot && hotAt === null) hotAt = W.t;
  }
  assert.ok(warnAt !== null && hotAt !== null && hotAt - warnAt >= 1, `${warnAt} → ${hotAt}`);
});

test('fase 2: tronco boiando anda de lado e volta na borda', () => {
  const W = L.newWorld(water([{ type: 'tronco', wy: 5000, x: 180, w: 100, vx: 60 }]), F);
  const log = W.ents[0];
  run(W, 1);
  assert.ok(log.x > 220);
  run(W, 4);
  assert.ok(log.vx < 0 && log.x + log.w / 2 <= 336);
});

test('fase 2: correnteza empurra de lado; andando contra ela dá para ficar', () => {
  const W = L.newWorld(water([{ type: 'correnteza', wy: 0, wy1: 2000, vx: 75 }]), F);
  run(W, 1);
  assert.ok(W.p.x > 240, `${W.p.x}`);
  const V = L.newWorld(water([{ type: 'correnteza', wy: 0, wy1: 2000, vx: 75 }]), F);
  run(V, 1, Object.assign({}, idle, { dir: -1 }));
  assert.ok(V.p.x < 180);
});

test('fase 2: voltando do pergaminho dentro de uma correnteza, ela continua valendo', () => {
  const ph = water([{ type: 'correnteza', wy: 0, wy1: 2000, vx: 75 }]);
  const W = L.newWorld(ph, F, 500);
  assert.ok(W.ents.some(e => e.type === 'correnteza'));
});

for (const mode of Object.keys(L.MODES)) {
  test(`robô zera a fase 2 sem dano no ${mode}`, () => {
    const r = playPhase(fase2, { mode });
    assert.ok(r.done, `parou em ${Math.round(r.d)}`);
    assert.strictEqual(r.hits, 0, r.hitAt.join(' '));
  });
}

test('fase 2: não é passeio — quem não faz nada perde todas as vidas', () => {
  const W = L.newWorld(fase2, F);
  let dead = false;
  for (let t = 0; t < 120 && !dead && !W.done; t += DT) {
    for (const o of L.stepWorld(W, idle, DT).out) if (o.result === 'dead') dead = true;
  }
  assert.ok(dead && !W.done);
});

for (const type of ['tronco', 'peixe', 'barbatana', 'tubarao', 'passaros']) {
  test(`fase 2 de verdade: ${type} acerta quem fica parada no meio`, () => {
    for (const mode of Object.keys(L.MODES)) {
      const ph = Object.assign({}, fase2, { entities: fase2.entities.filter(e => e.type === type || e.type === 'fim') });
      const W = L.newWorld(ph, L.MODES[mode]);
      W.p.lives = 99;
      let hits = 0;
      for (let t = 0; t < 120 && !W.done; t += DT) for (const o of L.stepWorld(W, idle, DT).out) if (o.kind === 'damage') hits++;
      assert.ok(hits > 0, `${type} não acertou ninguém no ${mode}`);
    }
  });
}

test('fase 2: Impossível tem obstáculos extras e não tem lamen', () => {
  const f = L.newWorld(fase2, L.MODES.facil), i = L.newWorld(fase2, L.MODES.impossivel);
  const perigo = W => W.ents.filter(e => !['lamen', 'pergaminho', 'fim', 'correnteza'].includes(e.type)).length;
  assert.ok(perigo(i) >= perigo(f) + 6, `${perigo(i)} contra ${perigo(f)}`);
  assert.strictEqual(i.ents.filter(e => e.type === 'lamen').length, 0);
});

test('fases destravam: começa só a 1; vencer a 1 libera a 2; valor estranho volta para 1', () => {
  assert.strictEqual(L.parseUnlocked(null, 2), 1);
  assert.strictEqual(L.parseUnlocked('lixo', 2), 1);
  assert.strictEqual(L.parseUnlocked('9', 2), 2);
  assert.strictEqual(L.unlockAfter(1, 1, 2), 2);
  assert.strictEqual(L.unlockAfter(2, 1, 2), 2);
  assert.strictEqual(L.unlockAfter(2, 2, 2), 2);
});

test('fase 2: caída no chão depois de um golpe, a correnteza não arrasta a Julia', () => {
  const W = L.newWorld(water([{ type: 'correnteza', wy: 0, wy1: 2000, vx: 75 }]), F);
  W.p.hurt = 0.8;
  const x = W.p.x;
  run(W, 0.5);
  assert.strictEqual(W.p.x, x);
});

// ---------- chefona Momohana: arena livre ----------
const momoLvl = () => ({ id: 2, entities: [{ type: 'arena', wy: 100 }], bounds: [24, 336], water: true, boss: 'momo', end: 100 });
function arenaMomo(mode) {
  const W = L.newWorld(momoLvl(), mode || F);
  run(W, 1);
  assert.ok(W.boss && W.boss.kind === 'momo');
  return W;
}
function until(W, phase, input, max) {
  for (let t = 0; t < (max || 8) && W.boss.phase !== phase; t += DT) L.stepWorld(W, input || idle, DT);
  assert.strictEqual(W.boss.phase, phase);
}
const go = (dir, spd) => Object.assign({}, idle, { dir, spd });
const at = (W, x, y) => { W.p.x = x; W.p.ay = y; };
const noRocks = W => W.boss.rocks.forEach(r => { r.alive = false; r.resp = 99; });

test('Momohana: arena livre — ▲▼ andam para cima e para baixo, ◀▶ para os lados; a tela não anda', () => {
  const W = arenaMomo();
  noRocks(W);
  const d = W.p.d; at(W, 100, -60);
  run(W, 0.5, go(0, 1));
  assert.ok(W.p.ay > 20, `subiu ${W.p.ay}`);
  assert.strictEqual(W.p.d, d);
  run(W, 0.5, go(1, -1));
  assert.ok(W.p.x > 160 && W.p.ay < 0);
});

test('arena livre: a Julia vira o corpo para o lado que anda (lado vence na diagonal) e guarda parada', () => {
  const W = arenaMomo();
  noRocks(W); at(W, 100, -60);
  assert.strictEqual(W.p.face, 'up', 'começa de costas, como chegou');
  run(W, 0.1, go(0, -1)); assert.strictEqual(W.p.face, 'down');
  run(W, 0.1, go(1, 0)); assert.strictEqual(W.p.face, 'right');
  run(W, 0.1, go(-1, -1)); assert.strictEqual(W.p.face, 'left', 'diagonal: de lado');
  run(W, 0.1, go(0, 1)); assert.strictEqual(W.p.face, 'up');
  run(W, 0.3); assert.strictEqual(W.p.face, 'up', 'parada continua virada');
});

test('fora da arena livre a Julia corre sempre de costas', () => {
  const W = L.newWorld({ id: 9, entities: [], bounds: [24, 336], end: 9999 }, F);
  run(W, 0.3, go(1, 0));
  assert.strictEqual(W.p.face, 'up');
});

test('Momohana: a Julia não sai da água nem passa por dentro da Momohana', () => {
  const W = arenaMomo();
  noRocks(W);
  run(W, 3, go(-1, -1));
  assert.strictEqual(W.p.x, L.ARENA.x0); assert.strictEqual(W.p.ay, L.ARENA.y0);
  at(W, L.MOMO_HOME.x, L.MOMO_HOME.y - 80);
  W.boss.pt = 99;                                         // ela fica no meio, descansando
  run(W, 1.5, go(0, 1));
  assert.ok(L.MOMO_HOME.y - W.p.ay >= L.R_MOMO + L.C.PW / 2 - 0.01, `encostou: ${W.p.ay}`);
  assert.strictEqual(W.p.lives, 3, 'esbarrar nela não tira vida');
});

test('Momohana: o alvo segue a Julia para qualquer lado; parada embaixo do soco, ela leva', () => {
  const W = arenaMomo();
  noRocks(W);
  at(W, 80, 240);
  until(W, 'lock');
  assert.ok(Math.hypot(W.boss.tx - 80, W.boss.ty - 240) < 20);
  assert.strictEqual(damages(run(W, 1)).length, 1);
});

test('Momohana: colada numa pedra e saindo na hora, ela soca a pedra, se machuca e a pedra ressurge em outro lugar', () => {
  const W = arenaMomo();
  const r = W.boss.rocks[2];
  at(W, r.x, r.y - L.ROCK_LIM);                            // encostada embaixo da pedra
  until(W, 'lock');
  const out = run(W, 1.2, go(-1, 0));                      // sai para o lado
  assert.strictEqual(damages(out).length, 0);
  assert.ok(out.some(o => o.kind === 'boss-hit'));
  assert.strictEqual(W.boss.hp, 5);
  const [ox, oy] = [r.x, r.y];
  run(W, 1.5);
  assert.ok(r.alive && Math.hypot(r.x - ox, r.y - oy) >= 70, `${ox},${oy} → ${r.x},${r.y}`);
});

test('Momohana: pedra segura a Julia no chão; pulando passa por cima', () => {
  const W = arenaMomo();
  const r = W.boss.rocks[2];
  W.boss.pt = 99;
  at(W, r.x - L.ROCK_LIM - 2, r.y);
  run(W, 0.4, go(1, 0));
  assert.ok(Math.hypot(W.p.x - r.x, W.p.ay - r.y) >= L.ROCK_LIM - 0.01);
  at(W, r.x - L.ROCK_LIM - 2, r.y);
  run(W, 0.7, w => Object.assign({}, go(1, 0), { jumpPressed: w.p.z === 0 && w.p.x < r.x }));
  assert.ok(W.p.x > r.x);
});

test('Momohana: soco na água faz onda em anel — parada leva, pulando passa', () => {
  const mk = () => { const W = arenaMomo(); noRocks(W); at(W, 80, -100); until(W, 'lock'); at(W, 200, -100); return W; };
  const A = mk(), out = run(A, 1.5);
  assert.ok(out.some(o => o.kind === 'momo-slam'));
  assert.strictEqual(damages(out).filter(o => o.type === 'onda').length, 1);
  const B = mk();
  const o2 = run(B, 1.5, w => Object.assign({}, idle, { jumpPressed: w.p.z === 0 && w.boss.waves.some(k => Math.abs(Math.hypot(w.p.x - k.x, w.p.ay - k.y) - k.r) < 40) }));
  assert.strictEqual(damages(o2).length, 0);
});

test('Momohana: 6 machucados vencem a luta (fim da fase)', () => {
  const W = arenaMomo();
  let wins = 0;
  for (let i = 0; i < 6; i++) {
    W.p.inv = 99;
    const r = W.boss.rocks.find(k => k.alive);
    until(W, 'lock', idle, 12);
    W.boss.tx = r.x; W.boss.ty = r.y;
    wins += run(W, 1.3).filter(o => o.kind === 'boss-win').length;
  }
  assert.strictEqual(W.boss.hp, 0); assert.ok(W.done); assert.strictEqual(wins, 1);
});

test('Momohana no Impossível: errou na água → soca duas vezes seguidas; machucada → descansa', () => {
  const W = arenaMomo(L.MODES.impossivel);
  noRocks(W); W.p.inv = 99;
  let slams = 0, t0 = null, t1 = null;
  for (let t = 0; t < 6 && slams < 2; t += DT) for (const o of L.stepWorld(W, idle, DT).out) if (o.kind === 'momo-slam') { slams++; if (slams === 1) t0 = W.t; else t1 = W.t; }
  assert.strictEqual(slams, 2);
  assert.ok(t1 - t0 < 2, `${t1 - t0}`);   // sem os dois socos, o próximo vem só depois de ~3 s
  const V = arenaMomo(L.MODES.impossivel);
  const r = V.boss.rocks[0]; V.p.inv = 99;
  until(V, 'lock', idle, 8);
  V.boss.tx = r.x; V.boss.ty = r.y;
  run(V, 0.5);
  assert.strictEqual(V.boss.hp, 5);
  until(V, 'idle', idle, 3);
  assert.ok(V.boss.pt >= L.MODES.impossivel.cd - 0.05, `descanso ${V.boss.pt}`);
});

test('Momohana: pedra ressurge dentro da água, longe da Julia, das outras pedras e do meio', () => {
  for (let seed = 1; seed < 40; seed++) {
    const W = arenaMomo(L.MODES.impossivel);
    W.rng = seed * 7919;
    const r = W.boss.rocks[0];
    at(W, 40 + (seed * 37) % 280, -100 + (seed * 53) % 380);
    r.alive = false; r.resp = 0.01;
    W.boss.pt = 99;
    run(W, 0.1);
    assert.ok(r.alive && r.x - L.ROCK_LIM >= L.ARENA.x0 - 0.01 && r.x + L.ROCK_LIM <= L.ARENA.x1 + 0.01, `semente ${seed}: ${r.x}`);
    assert.ok(Math.hypot(r.x - W.p.x, r.y - W.p.ay) >= L.ROCK_LIM, `semente ${seed}: em cima da Julia`);
    assert.ok(Math.hypot(r.x - L.MOMO_HOME.x, r.y - L.MOMO_HOME.y) >= 60, `semente ${seed}: em cima da Momohana`);
  }
});

test('Momohana: quem fica parada perde todas as vidas', () => {
  const W = arenaMomo();
  let dead = false;
  for (let t = 0; t < 60 && !dead; t += DT) for (const o of L.stepWorld(W, idle, DT).out) if (o.result === 'dead') dead = true;
  assert.ok(dead && !W.done);
});

test('fase 2: a arena vem depois do segundo pergaminho; morrer na luta volta dele sem chefona', () => {
  const saves = fase2.entities.filter(e => e.type === 'pergaminho').map(e => e.wy);
  const arena = fase2.entities.find(e => e.type === 'arena').wy;
  assert.strictEqual(saves.length, 2);
  assert.ok(saves[1] < arena);
  const W = L.newWorld(fase2, F, saves[1]);
  W.checkpoint = saves[1];
  for (let t = 0; t < 6 && !W.boss; t += DT) L.stepWorld(W, idle, DT);
  assert.ok(W.boss && W.boss.kind === 'momo');
  const R = L.restart(W);
  assert.strictEqual(R.p.d, saves[1]); assert.strictEqual(R.boss, null); assert.strictEqual(R.p.ay, 0);
});

test('robô zera a fase 2 a partir do pergaminho do meio', () => {
  const save = fase2.entities.find(e => e.type === 'pergaminho').wy;
  const r = playPhase(fase2, { mode: 'normal', from: save });
  assert.ok(r.done, `parou em ${Math.round(r.d)}`); assert.strictEqual(r.hits, 0, r.hitAt.join(' '));
});

for (const mode of Object.keys(L.MODES)) {
  test(`robô vence a Momohana sem dano no ${mode}, com várias sementes (a luta é justa)`, () => {
    for (const from of [11750, 11800, 11900, 11990]) {
      const r = playPhase(fase2, { mode, from });
      assert.ok(r.done, `de ${from}: Momohana ficou com ${r.bossHp}`);
      assert.strictEqual(r.hits, 0, `de ${from}: ` + r.hitAt.join(' '));
    }
  });
}

test('fase 2: tubarão aparece de longe e, se ela vem acelerando, salta antes (acelerar não passa por baixo)', () => {
  const W = L.newWorld(water([{ type: 'tubarao', wy: 700, x: 180, w: 180 }]), F);
  run(W, 0.6);
  assert.ok(W.ents[0].on, 'já está na tela');
  const A = L.newWorld(water([{ type: 'tubarao', wy: 700, x: 180, w: 180 }]), F);
  assert.strictEqual(damages(run(A, 5, Object.assign({}, idle, { spd: 1 }))).length, 1);
});

test('fase 2: tubarão sempre dá o aviso vermelho inteiro antes de saltar, até acelerando', () => {
  for (const spd of [0, 1]) {
    const W = L.newWorld(water([{ type: 'tubarao', wy: 900, x: 180, w: 180 }]), F);
    let redAt = null, hotAt = null;
    for (let t = 0; t < 6 && hotAt === null; t += DT) {
      L.stepWorld(W, Object.assign({}, idle, { spd, dir: W.t > 1 ? 1 : 0 }), DT);
      const e = W.ents[0];
      if (e.on && e.warn && W.t - e.t0 > -L.C.SHARK_WARN - 1e-9 && redAt === null) redAt = W.t;
      if (e.hot) hotAt = W.t;
    }
    assert.ok(redAt !== null && hotAt - redAt >= L.C.SHARK_WARN - 0.05, `spd ${spd}: ${redAt} → ${hotAt}`);
  }
});

test('fase 2: acelerando e saindo da sombra, o tubarão não pega', () => {
  const W = L.newWorld(water([{ type: 'tubarao', wy: 700, x: 180, w: 180 }]), F);
  const out = run(W, 5, w => Object.assign({}, idle, { spd: 1, dir: w.ents[0] && w.ents[0].warn && w.ents[0].t0 - w.t < L.C.SHARK_WARN ? 1 : 0 }));
  assert.strictEqual(damages(out).length, 0);
});

test('Momohana: onda acerta uma vez só, mesmo com o jogo lento (quadros de 0,05 s)', () => {
  const W = arenaMomo(L.MODES.impossivel);
  noRocks(W);
  W.boss.pt = 99;
  W.boss.waves.push({ x: 180, y: -100, r: 6 });
  at(W, 180, 100);
  let hits = 0;
  for (let t = 0; t < 2; t += 0.05) for (const o of L.stepWorld(W, go(0, -1), 0.05).out) if (o.kind === 'damage') hits++;
  assert.strictEqual(hits, 1);
});

test('▲▼ só andam para cima/baixo na arena da Momohana (fase 1 e Yorukage não)', () => {
  const W = L.newWorld(lvl([]), F);
  run(W, 1, Object.assign({}, idle, { spd: 1 }));
  assert.strictEqual(W.p.ay, 0);
});

test('Momohana: voltando para o meio com a Julia lá, ela empurra a Julia aos poucos (sem pulo de 30 px)', () => {
  const W = arenaMomo();
  noRocks(W);
  W.boss.pt = 99;
  at(W, L.MOMO_HOME.x + 2, L.MOMO_HOME.y);
  let maxJump = 0, px = W.p.x, py = W.p.ay;
  for (let t = 0; t < 0.5; t += DT) {
    L.stepWorld(W, idle, DT);
    maxJump = Math.max(maxJump, Math.hypot(W.p.x - px, W.p.ay - py)); px = W.p.x; py = W.p.ay;
  }
  assert.ok(maxJump <= 6.5, `${maxJump}`);
  assert.ok(Math.hypot(W.p.x - L.MOMO_HOME.x, W.p.ay - L.MOMO_HOME.y) >= L.R_MOMO + L.C.PW / 2 - 0.01);
});
