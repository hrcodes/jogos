// Direcional de celular (comum/joystick.js).  Rodar: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { create, directions, follow, RADIUS } = require('../comum/joystick.js');

const on = d => Object.keys(d).filter(k => d[k]).sort().join('+');

test('dedo parado não anda; cada lado e as diagonais funcionam', () => {
  assert.equal(on(directions(5, 5)), '');
  assert.equal(on(directions(30, 0)), 'right');
  assert.equal(on(directions(-30, 4)), 'left');
  assert.equal(on(directions(0, -30)), 'up');
  assert.equal(on(directions(3, 30)), 'down');
  assert.equal(on(directions(-30, -30)), 'left+up');
});

test('vertical maior: arrasto meio torto para o lado não vira cima/baixo', () => {
  assert.equal(on(directions(30, 20, null, 22.5)), 'down+right');
  assert.equal(on(directions(30, 20, null, 45)), 'right');
  assert.equal(on(directions(2, 30, null, 55)), 'down');
});

test('na divisa, a direção que já valia continua (não fica piscando)', () => {
  const dx = 30, dy = 30 * Math.tan(42 * Math.PI / 180);
  assert.equal(on(directions(dx, dy, null, 45)), 'right');
  assert.equal(on(directions(dx, dy, { right: true, down: true }, 45)), 'down+right');
});

test('a base acompanha o dedo que vai longe', () => {
  assert.deepEqual(follow({ x: 100, y: 100 }, 120, 100), { x: 100, y: 100 });
  assert.deepEqual(follow({ x: 100, y: 100 }, 200, 100), { x: 200 - RADIUS, y: 100 });
});

function fake() {
  const el = () => {
    const cls = new Set(), L = {};
    return { style: {}, L, cls, appendChild() {}, setPointerCapture() {},
      classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle: (c, v) => (v ? cls.add(c) : cls.delete(c)) },
      addEventListener: (t, f) => { L[t] = f; },
      fire(t, pointerId, clientX, clientY) { L[t]({ pointerId, clientX, clientY, preventDefault() {} }); } };
  };
  const zone = el(); zone.ownerDocument = { createElement: el, head: el() };
  const log = [];
  const stick = create({ zone, onDown: k => log.push('+' + k), onUp: k => log.push('-' + k) });
  stick.setActive(true);
  return { zone, log, stick };
}

test('troca de lado sem tirar o dedo e solta ao levantar', () => {
  const { zone, log } = fake();
  zone.fire('pointerdown', 1, 100, 300);
  zone.fire('pointermove', 1, 140, 300); zone.fire('pointermove', 1, 145, 300);
  zone.fire('pointermove', 1, 60, 300);
  zone.fire('pointerup', 1, 60, 300);
  assert.deepEqual(log, ['+right', '-right', '+left', '-left']);
});

test('segundo dedo não atrapalha; pausar no meio solta tudo', () => {
  const { zone, log, stick } = fake();
  zone.fire('pointerdown', 1, 100, 300); zone.fire('pointermove', 1, 140, 300);
  zone.fire('pointerdown', 2, 50, 300); zone.fire('pointermove', 2, 10, 300); zone.fire('pointerup', 2, 10, 300);
  assert.deepEqual(log, ['+right']);
  stick.setActive(false);
  assert.deepEqual(log, ['+right', '-right']);
  zone.fire('pointermove', 1, 20, 300);
  assert.deepEqual(log, ['+right', '-right']);
});

test('toque interrompido pelo celular ou release() soltam a direção', () => {
  for (const fim of ['pointercancel', 'lostpointercapture', 'release']) {
    const { zone, log, stick } = fake();
    zone.fire('pointerdown', 1, 100, 300); zone.fire('pointermove', 1, 140, 300);
    if (fim === 'release') stick.release(); else zone.fire(fim, 1, 140, 300);
    assert.deepEqual(log, ['+right', '-right'], fim);
    zone.fire('pointerdown', 2, 100, 300); zone.fire('pointermove', 2, 60, 300);
    assert.equal(log.at(-1), '+left', fim);
  }
});

test('os dois jogos carregam o direcional antes do main.js', () => {
  for (const j of ['julia-naruta', 'piscina-do-douglinhas']) {
    const t = fs.readFileSync(path.join(__dirname, '..', j, 'index.html'), 'utf8');
    const i = t.indexOf('../comum/joystick.js');
    assert.ok(i > 0 && i < t.indexOf('src/main.js'), j);
    assert.ok(t.includes('id="direcional"'), j);
  }
});
