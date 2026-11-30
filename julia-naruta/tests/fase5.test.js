/* Fase 5 "Ruínas da Cobra": corre sem parar com a cobra gigante atrás. Tropeçar faz a cobra
 * avançar; o 3º tropeço, ela pega. Só o lamen faz a cobra recuar. Decisões em docs/plano-fase5.md. */
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/logic.js');
const { PHASES } = require('../src/levels.js');
const { playPhase } = require('./robot.js');

const DT = 1 / 60;
const F = L.MODES.facil, N = L.MODES.normal, I = L.MODES.impossivel;
const ruinas = ents => ({ id: 5, entities: ents, chase: true, end: 11000 });
const idle = { dir: 0, spd: 0, jumpPressed: false, duck: false };
const inp = o => Object.assign({}, idle, o);
function run(W, secs, input) {
  const out = [];
  for (let t = 0; t < secs; t += DT) out.push(...L.stepWorld(W, typeof input === 'function' ? input(W) : (input || idle), DT).out);
  return out;
}
const trips = out => out.filter(o => o.kind === 'damage');
const jumpNear = (wy, a, b) => W => inp({ jumpPressed: wy - W.p.d < a && wy - W.p.d > b });
const FASE5 = PHASES.find(p => p.id === 5);

// ---------- correr sem parar ----------
test('corre sem parar: ▲ e ▼ não mudam a velocidade, e ela fica mais rápida com a distância', () => {
  const a = L.newWorld(ruinas([]), F), b = L.newWorld(ruinas([]), F), c = L.newWorld(ruinas([]), F);
  run(a, 1); run(b, 1, inp({ spd: 1 })); run(c, 1, inp({ spd: -1 }));
  assert.ok(a.p.d > 100, 'anda sozinha');
  assert.strictEqual(a.p.d, b.p.d); assert.strictEqual(a.p.d, c.p.d);
  const late = L.newWorld(ruinas([]), F, 9000);
  run(late, 0.1);
  assert.ok(late.p.speed > a.p.speed * 1.15, `${late.p.speed} > ${a.p.speed}`);
});

test('a velocidade vai do início ao fim de cada modo (Fácil 1,12→1,38; Normal 1,22→1,55; Impossível 1,48→1,92)', () => {
  for (const [m, v0, v1] of [[F, 1.12, 1.38], [N, 1.22, 1.55], [I, 1.48, 1.92]]) {
    const a = L.newWorld(ruinas([]), m); run(a, DT);
    assert.ok(Math.abs(a.p.speed - L.C.SPEED * v0) < 1, `${m.id} início ${a.p.speed}`);
    const b = L.newWorld(ruinas([]), m, 11000); run(b, DT);
    assert.ok(Math.abs(b.p.speed - L.C.SPEED * v1) < 1, `${m.id} fim ${b.p.speed}`);
  }
});

// ---------- tropeço e a cobra ----------
test('tropeçar não tira vida: a cobra chega mais perto e a Julia perde velocidade por um instante', () => {
  const W = L.newWorld(ruinas([{ type: 'raiz', wy: 200, x: 180, w: 120 }]), F);
  const out = run(W, 2);
  assert.strictEqual(trips(out).length, 1);
  assert.strictEqual(W.cobra, 1);
  assert.strictEqual(W.p.lives, F.lives);
  assert.ok(trips(out)[0].chase && trips(out)[0].result === 'hurt');
});

test('não tropeça duas vezes no mesmo obstáculo', () => {
  const W = L.newWorld(ruinas([{ type: 'coluna', wy: 200, x: 180, w: 180 }]), F);
  assert.strictEqual(trips(run(W, 3)).length, 1);
});

test('o 3º tropeço: a cobra pega a Julia (decisão do Helder)', () => {
  const ents = [300, 700, 1100].map(wy => ({ type: 'raiz', wy, x: 180, w: 120 }));
  const W = L.newWorld(ruinas(ents), F);
  const out = run(W, 9);
  const t = trips(out);
  assert.strictEqual(t.length, 3);
  assert.deepStrictEqual(t.map(o => o.result), ['hurt', 'hurt', 'dead']);
  assert.strictEqual(W.cobra, 3);
});

test('a cobra nunca passa de colada (3), mesmo tropeçando de novo depois', () => {
  const ents = [300, 700, 1100, 1500].map(wy => ({ type: 'raiz', wy, x: 180, w: 120 }));
  const W = L.newWorld(ruinas(ents), F);
  run(W, 12);
  assert.strictEqual(W.cobra, L.C.CHASE_MAX);
});

test('curva: segurar a seta do lado certo ao chegar na janela também vira (decisão: fácil para criança)', () => {
  const W = L.newWorld(ruinas([{ type: 'curva', wy: 400, side: 'L' }]), F);
  const out = run(W, 4, V => inp({ dir: 400 - V.p.d < 200 ? -1 : 0 }));
  assert.strictEqual(trips(out).length, 0);
});

test('a cobra só recua com o lamen: o tempo sem tropeçar não muda nada', () => {
  const W = L.newWorld(ruinas([{ type: 'raiz', wy: 200, x: 180, w: 120 }, { type: 'lamen', wy: 1500, x: 180 }]), F);
  run(W, 3);
  assert.strictEqual(W.cobra, 1, 'muito tempo sem tropeçar: continua perto');
  const out = run(W, 10);
  assert.ok(out.some(o => o.kind === 'lamen' && o.chase));
  assert.strictEqual(W.cobra, 0);
  assert.strictEqual(W.p.lives, F.lives, 'o lamen não dá vida na corrida');
});

test('lamen com a cobra longe: ela continua longe (nunca passa de "longe")', () => {
  const W = L.newWorld(ruinas([{ type: 'lamen', wy: 200, x: 180 }]), F);
  run(W, 2);
  assert.strictEqual(W.cobra, 0);
});

test('lamens da fase 5: 4 no Fácil, 2 no Normal e nenhum no Impossível', () => {
  const n = m => L.buildLevel(FASE5, 0, m).filter(e => e.type === 'lamen').length;
  assert.strictEqual(n(F), 4); assert.strictEqual(n(N), 2); assert.strictEqual(n(I), 0);
});

test('voltar pelo pergaminho: a cobra volta para longe', () => {
  const W = L.newWorld(ruinas([{ type: 'pergaminho', wy: 100, x: 180 }, ...[400, 800, 1200].map(wy => ({ type: 'raiz', wy, x: 180, w: 120 }))]), F);
  run(W, 10);
  assert.strictEqual(W.cobra, 3);
  const R = L.restart(W);
  assert.strictEqual(R.cobra, 0);
  assert.strictEqual(R.p.d, 100);
});

// ---------- obstáculos ----------
test('raiz e coluna: parada tropeça; pulando passa', () => {
  for (const e of [{ type: 'raiz', wy: 300, x: 180, w: 120 }, { type: 'coluna', wy: 300, x: 180, w: 180 }]) {
    assert.strictEqual(trips(run(L.newWorld(ruinas([e]), F), 3)).length, 1, e.type);
    assert.strictEqual(trips(run(L.newWorld(ruinas([Object.assign({}, e)]), F), 3, jumpNear(300, 40, 20))).length, 0, e.type);
  }
});

test('buraco: parada cai (tropeço, sem voltar ao pergaminho); pulando passa', () => {
  const mk = () => L.newWorld(ruinas([{ type: 'buraco', wy: 300, x: 180, w: 110 }]), F);
  const a = mk(), out = run(a, 3);
  assert.strictEqual(trips(out).length, 1);
  assert.ok(!out.some(o => o.kind === 'fall' || o.kind === 'respawn'));
  assert.ok(a.p.d > 300);
  assert.strictEqual(trips(run(mk(), 3, jumpNear(300, 40, 20))).length, 0);
});

test('arco baixo: parada tropeça; abaixando passa; pular não adianta', () => {
  const mk = () => L.newWorld(ruinas([{ type: 'arco', wy: 300 }]), F);
  assert.strictEqual(trips(run(mk(), 3)).length, 1);
  assert.strictEqual(trips(run(mk(), 3, W => inp({ duck: Math.abs(W.p.d - 300) < 40 }))).length, 0);
  assert.strictEqual(trips(run(mk(), 3, jumpNear(300, 30, 10))).length, 1);
});

test('estátua: os olhos acendem antes; a língua vem rente ao chão: parada tropeça, pulando passa', () => {
  const mk = () => L.newWorld(ruinas([{ type: 'estatua', wy: 400, side: 'L', alt: 'low' }]), F);
  const out = run(mk(), 4);
  assert.ok(out.some(o => o.kind === 'estatua'), 'avisa');
  assert.strictEqual(trips(out).length, 1);
  assert.strictEqual(trips(run(mk(), 4, W => inp({ jumpPressed: W.ents[0].warn && W.t > W.ents[0].t0 - 0.2 }))).length, 0);
});

test('estátua: defender com o Ctrl também segura a língua ("TOC!"), como nos bonecos', () => {
  const W = L.newWorld(ruinas([{ type: 'estatua', wy: 400, side: 'R', alt: 'low' }]), F);
  const out = run(W, 4, V => inp({ duck: Math.abs(V.p.d - 400) < 60 }));
  assert.strictEqual(trips(out).length, 0);
  assert.ok(out.some(o => o.kind === 'block'));
});

test('a fase 5 só tem língua de estátua baixa (decisão do Helder)', () => {
  assert.ok(FASE5.entities.filter(e => e.type === 'estatua').every(e => e.alt === 'low'));
});

test('estátua: o aviso dura o mesmo tempo antes da língua (dá para reagir)', () => {
  const W = L.newWorld(ruinas([{ type: 'estatua', wy: 400, side: 'R', alt: 'low' }]), F);
  let tw = null, th = null;
  for (let t = 0; t < 4 && th == null; t += DT) {
    L.stepWorld(W, idle, DT);
    if (W.ents[0] && W.ents[0].warn && tw == null) tw = W.t;
    if (W.ents[0] && W.ents[0].hot && th == null) th = W.t;
  }
  assert.ok(th - tw >= L.C.LING_WARN - 0.05, `${th - tw}`);
});

test('língua da cobra gigante: mira a faixa da Julia; ficando, tropeça; saindo para o lado, passa; pular não adianta', () => {
  const mk = () => L.newWorld(ruinas([{ type: 'lingua', wy: 100 }]), F);
  const a = mk(), out = run(a, 3);
  assert.ok(out.some(o => o.kind === 'lingua'));
  assert.strictEqual(trips(out).length, 1);
  const b = mk();
  assert.strictEqual(trips(run(b, 3, W => inp({ dir: W.ents[0] && W.ents[0].warn ? 1 : 0 }))).length, 0);
  const c = mk();
  assert.strictEqual(trips(run(c, 3, W => inp({ jumpPressed: W.ents[0] && W.ents[0].warn && W.t > W.ents[0].t0 - 0.2 }))).length, 1);
});

test('língua da cobra gigante: o aviso dura 1 s em todos os modos', () => {
  for (const m of [F, N, I]) {
    const W = L.newWorld(ruinas([{ type: 'lingua', wy: 50 }]), m);
    let at = null;
    for (let t = 0; t < 1 && at == null; t += DT) if (L.stepWorld(W, idle, DT).out.some(o => o.kind === 'lingua')) at = W.t;
    assert.ok(Math.abs(W.ents[0].t0 - at - L.C.TONGUE_WARN) < 1e-9, m.id);
  }
});

test('curva: o lado certo na hora vira sem tropeçar', () => {
  const W = L.newWorld(ruinas([{ type: 'curva', wy: 400, side: 'L' }]), F);
  const out = run(W, 4, V => inp({ dir: V.ents[0] && 400 - V.p.d < 50 && 400 - V.p.d > 0 ? -1 : 0 }));
  assert.ok(out.some(o => o.kind === 'curva' && !o.bump));
  assert.strictEqual(trips(out).length, 0);
});

test('curva: lado errado, atrasado ou cedo demais bate no muro (tropeço) e vira mesmo assim', () => {
  const mk = () => L.newWorld(ruinas([{ type: 'curva', wy: 400, side: 'R' }]), F);
  const errado = run(mk(), 4, V => inp({ dir: 400 - V.p.d < 50 && 400 - V.p.d > 0 ? -1 : 0 }));
  assert.strictEqual(trips(errado).length, 1);
  assert.ok(errado.some(o => o.kind === 'curva' && o.bump));
  assert.strictEqual(trips(run(mk(), 4)).length, 1, 'sem apertar');
  const cedo = run(mk(), 4, V => inp({ dir: 400 - V.p.d > 200 && 400 - V.p.d < 260 ? 1 : 0 }));
  assert.strictEqual(trips(cedo).length, 1, 'apertou antes da janela');
});

test('curva: o aviso começa antes da janela de virar', () => {
  const W = L.newWorld(ruinas([{ type: 'curva', wy: 600, side: 'L' }]), F);
  let warnAt = null;
  for (let t = 0; t < 4 && warnAt == null; t += DT) { L.stepWorld(W, idle, DT); if (W.ents[0].warn) warnAt = 600 - W.p.d; }
  assert.ok(warnAt > W.p.speed * L.C.CURVA_WIN + 60, `aviso a ${warnAt}`);
});

test('pedra do teto: a sombra avisa; parada embaixo tropeça; saindo de baixo passa', () => {
  const mk = () => L.newWorld(ruinas([{ type: 'teto', wy: 400, x: 180 }]), F);
  const a = mk(); let warned = false;
  const out = run(a, 4, V => { if (V.ents[0] && V.ents[0].warn) warned = true; return idle; });
  assert.ok(warned);
  assert.strictEqual(trips(out).length, 1);
  assert.strictEqual(trips(run(mk(), 4, V => inp({ dir: V.ents[0] && V.ents[0].warn ? 1 : 0 }))).length, 0);
});

// ---------- a fase inteira ----------
test('fase 5 na lista: perseguição com o chefe Hebizō, lamens marcados e pergaminho antes do portão', () => {
  assert.ok(FASE5 && FASE5.chase && FASE5.boss === 'hebi');
  const arena = FASE5.entities.find(e => e.type === 'arena');
  assert.ok(arena);
  assert.strictEqual(L.bossCheckpoint(FASE5), 10800);
  assert.ok(FASE5.entities.some(e => e.type === 'pergaminho' && e.wy === 5600), 'pergaminho do meio');
  for (const t of ['raiz', 'coluna', 'buraco', 'arco', 'estatua', 'lingua', 'curva', 'teto']) assert.ok(FASE5.entities.some(e => e.type === t), t);
});

for (const mode of ['facil', 'normal', 'impossivel']) {
  test(`robô zera a corrida das ruínas sem tropeçar e vence o Hebizō sem dano (${mode})`, () => {
    const r = playPhase(FASE5, { mode, maxT: 200 });
    assert.ok(r.done, `parou em ${Math.round(r.d)}`);
    assert.strictEqual(r.hits, 0, r.hitAt.join(' '));
  });
}

test('robô zera a partir do pergaminho do meio (Impossível)', () => {
  const r = playPhase(FASE5, { mode: 'impossivel', from: 5600, maxT: 200 });
  assert.ok(r.done); assert.strictEqual(r.hits, 0, r.hitAt.join(' '));
});

test('quem fica parado, só pula ou só abaixa é pego pela cobra', () => {
  for (const input of [idle, inp({ jumpPressed: true }), inp({ duck: true })]) {
    const W = L.newWorld(FASE5, F);
    let caught = false;
    for (let t = 0; t < 80 && !caught; t += DT) caught = L.stepWorld(W, input, DT).out.some(o => o.kind === 'damage' && o.result === 'dead');
    assert.ok(caught, JSON.stringify(input));
  }
});

// ---------- arte e ordem do final (main.js não tem teste de tela; estes pegam o essencial) ----------
const fs = require('node:fs');
const path = require('node:path');
function pngSize(file) {                         // largura e altura do cabeçalho IHDR do PNG
  const b = fs.readFileSync(file);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}
test('amigos.png tem os 13 quadros que o jogo usa (amigos, Julia comendo, medo, coragem)', () => {
  assert.deepStrictEqual(pngSize(path.join(__dirname, '../arte/amigos.png')), [13 * 64, 104]);
});
test('o final vai na ordem: jaula → cura (amigos de volta) → volta ao normal → lamen → FIM', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/main.js'), 'utf8');
  assert.ok(src.includes("const order = ['jaula', 'cura', 'volta', 'lamen', 'fim'];"));
});
