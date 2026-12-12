// Regras do Ataque dos Tomates.  Rodar: node --test ataque-dos-tomates/tests/
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/logica.js');
const TEMA = require('../src/tema.js');

const roda = (J, s, dt = 0.05) => { const ev = []; for (let t = 0; t < s && J.estado === 'jogo'; t += dt) ev.push(...L.passo(J, dt)); return ev; };
const tipos = (ev, t) => ev.filter(e => e.tipo === t);
// sem ondas: um tomate lá no futuro segura o jogo aberto (fila vazia e quintal limpo = vitória)
const semOndas = () => { const J = L.nova(TEMA, 0); J.fila = [{ em: 1e9, tipo: 'tomate', linha: 0 }]; J.total = 1; J.proxCeu = 1e9; return J; };
const poe = (J, tipo, l, x) => { const d = TEMA.INVASORES[tipo]; const v = { id: J.id++, tipo, l, x, vida: d.vida, max: d.vida, comendo: null }; J.invs.push(v); return v; };

// robô: pega toda energia, defende a linha atacada sem atirador e depois enche o quintal
function robo(J) {
  for (const g of [...J.gotas]) L.coleta(J, g.id);
  const tem = (tipo, l) => J.defs.some(d => d.tipo === tipo && d.l === l);
  for (const v of J.invs) if (v.x < 6 && !J.defs.some(d => d.l === v.l && d.c < v.x && d.c > v.x - 3))   // perto: barreira na frente
    for (let c = Math.floor(v.x - 0.5); c >= 1; c--) if (!L.podePlantar(J, 'grandao', v.l, c)) { L.planta(J, 'grandao', v.l, c); break; }
  for (const v of J.invs) if (!tem('atirador', v.l)) for (let c = 1; c < L.COLUNAS; c++) if (!L.podePlantar(J, 'atirador', v.l, c)) { L.planta(J, 'atirador', v.l, c); break; }
  const coletoras = J.defs.filter(d => d.tipo === 'coletora').length;
  if (coletoras < 5) { for (const l of [2, 1, 3, 0, 4]) if (!J.grade[l][0]) { L.planta(J, 'coletora', l, 0); break; } }
  else for (let c = 1; c < 4; c++) for (let l = 0; l < L.LINHAS; l++) if (!J.grade[l][c]) L.planta(J, 'atirador', l, c);
}
const joga = (J, ia = robo) => { while (J.estado === 'jogo' && J.t < 600) { ia(J); L.passo(J, 0.05); } return J; };

test('plantar gasta energia, ocupa o quadrado e entra em recarga', () => {
  const J = L.nova(TEMA, 0);
  assert.equal(J.energia, 150);
  assert.ok(L.planta(J, 'atirador', 2, 1).ok);
  assert.equal(J.energia, 50);
  assert.equal(L.planta(J, 'coletora', 2, 1).erro, 'ocupado');
  assert.equal(L.planta(J, 'atirador', 3, 1).erro, 'falta energia');
  assert.ok(L.planta(J, 'coletora', 3, 0).ok);
  J.energia = 500;
  assert.equal(L.planta(J, 'coletora', 4, 0).erro, 'recarregando');
  roda(J, TEMA.DEFENSORES.coletora.recarga + 0.1);
  assert.ok(L.planta(J, 'coletora', 4, 0).ok);
  assert.equal(L.planta(J, 'atirador', 5, 0).erro, 'fora do quintal');
});

test('o grandão começa recarregando', () => {
  const J = L.nova(TEMA, 0);
  assert.equal(L.planta(J, 'grandao', 0, 3).erro, 'recarregando');
});

test('a pá tira o defensor e libera o quadrado', () => {
  const J = L.nova(TEMA, 0);
  L.planta(J, 'coletora', 1, 1);
  assert.equal(L.remove(J, 1, 1).tipo, 'coletora');
  assert.equal(J.grade[1][1], null);
  assert.equal(J.defs.length, 0);
  assert.equal(L.remove(J, 1, 1), null);
});

test('energia cai do céu, pode ser pega e some se ninguém pegar', () => {
  const J = semOndas(); J.proxCeu = TEMA.ENERGIA.ceu.primeiro;
  const ev = roda(J, TEMA.ENERGIA.ceu.primeiro + 0.1);
  const g = tipos(ev, 'gota')[0].g;
  assert.equal(g.deOnde, 'ceu');
  assert.equal(L.coleta(J, g.id), 25);
  assert.equal(J.energia, 175);
  assert.equal(L.coleta(J, g.id), 0, 'não pega duas vezes');
  const K = semOndas(); K.proxCeu = 0;
  const g2 = tipos(roda(K, 0.1), 'gota')[0].g;
  K.proxCeu = 1e9;
  assert.ok(tipos(roda(K, g2.queda + TEMA.ENERGIA.some + 0.5), 'sumiu').length === 1);
  assert.equal(K.gotas.length, 0);
});

test('a coletora solta energia de tempos em tempos', () => {
  const J = semOndas();
  L.planta(J, 'coletora', 0, 0);
  const { primeiro, cada } = TEMA.DEFENSORES.coletora.gera;
  assert.equal(tipos(roda(J, primeiro + cada + 0.2), 'gota').length, 2);
});

test('o atirador só atira quando tem tomate na linha dele, e derruba o tomate', () => {
  const J = semOndas();
  L.planta(J, 'atirador', 2, 0);
  assert.equal(tipos(roda(J, 5), 'tiro').length, 0, 'linha vazia, sem tiro');
  poe(J, 'tomate', 3, 8);
  assert.equal(tipos(roda(J, 3), 'tiro').length, 0, 'tomate em outra linha');
  J.invs = []; poe(J, 'tomate', 2, 8);
  const ev = roda(J, 40);
  assert.equal(tipos(ev, 'morreu').length, 1);
  assert.equal(J.invs.length, 0);
});

test('o tomate para e come quem está na frente, depois segue andando', () => {
  const J = semOndas();
  L.planta(J, 'coletora', 1, 4);
  const v = poe(J, 'tomate', 1, 6);
  roda(J, 8);
  assert.ok(v.comendo, 'está comendo');
  const x = v.x; roda(J, 1);
  assert.equal(v.x, x, 'parado enquanto come');
  const ev = roda(J, 10);
  assert.equal(tipos(ev, 'comido').length, 1);
  assert.equal(J.grade[1][4], null);
  roda(J, 2);
  assert.ok(v.x < x, 'voltou a andar');
});

test('o grandão segura o tomate muito mais tempo', () => {
  const tempo = tipo => { const J = semOndas(); J.recarga.grandao = 0; assert.ok(L.planta(J, tipo, 0, 3).ok); poe(J, 'tomate', 0, 3.6); let t = 0; while (J.grade[0][3]) { L.passo(J, 0.05); t += 0.05; } return t; };
  assert.ok(tempo('grandao') > 10 * tempo('coletora'));
});

test('não planta em cima de um tomate nem depois do fim', () => {
  const J = semOndas(); J.energia = 1000;
  poe(J, 'tomate', 2, 4.0);
  assert.equal(L.planta(J, 'atirador', 2, 4).erro, 'tem invasor');
  assert.ok(L.planta(J, 'atirador', 2, 2).ok, 'mais para trás pode');
  assert.equal(L.planta(J, 'coletora', 2.5, 1).erro, 'fora do quintal');
  J.estado = 'perdeu';
  assert.equal(L.planta(J, 'coletora', 0, 0).erro, 'partida acabou');
});

test('a mordida pega só o quadrado logo à frente: para em c+0.6, nunca morde coluna vazia', () => {
  const J = semOndas();
  L.planta(J, 'coletora', 0, 3);
  const v = poe(J, 'tomate', 0, 5);
  while (!v.comendo && v.x > 0) L.passo(J, 0.05);
  assert.equal(v.comendo, J.grade[0][3]);
  assert.ok(v.x <= 3.6 && v.x > 3.5, `parou em ${v.x}`);
  const K = semOndas(); const w = poe(K, 'tomate', 1, 3.5);
  roda(K, 3); assert.equal(w.comendo, null); assert.ok(w.x < 3.5);
});

test('o tiro acerta só o primeiro da linha, com o dano do tema, e não volta para trás', () => {
  const J = semOndas(); J.energia = 1000;
  L.planta(J, 'atirador', 2, 3);
  const atras = poe(J, 'tomate', 2, 2.5), perto = poe(J, 'tomate', 2, 6), longe = poe(J, 'tomate', 2, 7);
  const ev = roda(J, 1.5);
  const acertos = tipos(ev, 'acerto');
  assert.ok(acertos.length >= 1);
  assert.ok(acertos.every(e => e.inv === perto), 'só o primeiro à frente');
  assert.equal(perto.vida, perto.max - TEMA.DEFENSORES.atirador.tiro.dano * acertos.length);
  assert.equal(atras.vida, atras.max);
});

test('morrer e vencer no mesmo passo; depois do fim não coleta', () => {
  const J = L.nova(TEMA, 0); J.fila = []; J.total = 1; J.nasceram = 1;
  const v = poe(J, 'tomate', 0, 8); v.vida = 0;
  const ev = L.passo(J, 0.05);
  assert.deepEqual(ev.map(e => e.tipo).filter(t => t === 'morreu' || t === 'venceu'), ['morreu', 'venceu']);
  J.gotas.push({ id: 999, x: 1, l: 1, valor: 25, idade: 0, queda: 1 });
  assert.equal(L.coleta(J, 999), 0);
});

test('tomate que chega na casa = derrota', () => {
  const J = semOndas();
  poe(J, 'cereja', 4, 0.5);
  const ev = roda(J, 10);
  assert.equal(tipos(ev, 'perdeu').length, 1);
  assert.equal(J.estado, 'perdeu');
  assert.deepEqual(L.passo(J, 1), [], 'depois de perder nada mais acontece');
});

test('a fila de cada fase tem todos os invasores, em ordem, e avisa a onda grande uma vez', () => {
  TEMA.FASES.forEach((fase, f) => {
    const J = L.nova(TEMA, f);
    const soma = fase.ondas.reduce((s, o) => s + Object.entries(o).filter(([k]) => k in TEMA.INVASORES).reduce((a, [, n]) => a + n, 0), 0);
    assert.equal(J.total, soma);
    for (let i = 1; i < J.fila.length; i++) assert.ok(J.fila[i].em >= J.fila[i - 1].em);
    assert.ok(J.fila.every(n => n.linha >= 0 && n.linha < L.LINHAS));
    J.energia = 1e9;
    const ev = []; while (J.estado === 'jogo' && J.t < 400) { robo(J); ev.push(...L.passo(J, 0.05)); }
    assert.equal(tipos(ev, 'grande').length, 1);
  });
  assert.deepEqual(L.nova(TEMA, 1).fila, L.nova(TEMA, 1).fila, 'a mesma fase sorteia igual');
});

test('o robô vence todas as fases; sem defender, perde', () => {
  TEMA.FASES.forEach((_, f) => {
    const J = joga(L.nova(TEMA, f));
    assert.equal(J.estado, 'venceu', `fase ${f + 1}: ${J.estado} em ${J.t.toFixed(0)}s`);
    assert.equal(L.progresso(J), 1);
    assert.equal(joga(L.nova(TEMA, f), () => {}).estado, 'perdeu');
  });
});

test('todo defensor e invasor do tema tem os números e o boneco', () => {
  for (const [k, d] of Object.entries(TEMA.DEFENSORES)) {
    for (const campo of ['nome', 'custo', 'recarga', 'vida']) assert.ok(d[campo] !== undefined, `${k}.${campo}`);
    assert.equal(typeof d.modelo, 'function', `${k}.modelo`);
    if (d.tiro) assert.equal(typeof d.projetil, 'function', `${k}.projetil`);
  }
  for (const [k, d] of Object.entries(TEMA.INVASORES))
    for (const campo of ['nome', 'vida', 'vel', 'mordida', 'modelo']) assert.ok(d[campo] !== undefined, `${k}.${campo}`);
  // o jogo lê estes textos e cores do tema (nada de tomate fixo no main.js)
  for (const k of ['titulo', 'venceu', 'venceuTudo', 'perdeu']) assert.equal(TEMA.TEXTOS[k].length, 2, `TEXTOS.${k}`);
  for (const k of ['frase', 'fraseVenceu', 'frasePerdeu', 'ondaGrande']) assert.equal(typeof TEMA.TEXTOS[k], 'string', `TEXTOS.${k}`);
  for (const k of ['suco', 'mancha', 'folha', 'tiro', 'terra']) assert.match(TEMA.CORES[k], /^#[0-9a-f]{6}$/i, `CORES.${k}`);
  assert.ok(TEMA.id && TEMA.ENERGIA.cor);
});

test('main.js não tem nada do tema escrito direto', () => {
  const main = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/main.js'), 'utf8');
  for (const proibido of ['tomate', 'Tomate', '#e8322b', '#c21f1a', 'localStorage.getItem(\'']) assert.ok(!main.includes(proibido), `main.js contém "${proibido}"`);
});

test('som suave: sem timbre de chip, sem começar no volume cheio, tiro com limite', () => {
  const main = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/main.js'), 'utf8');
  const som = main.slice(main.indexOf('// ---------- som'), main.indexOf('// ---------- bonecos'));
  for (const chip of ["'square'", "'sawtooth'"]) assert.ok(!som.includes(chip), `som usa ${chip}`);
  assert.ok(!/gain\.setValueAtTime\((?!0\.0001)/.test(som), 'todo som começa em ~0 e sobe (sem estalo)');
  assert.match(som, /lowpass/, 'passa por filtro que corta o agudo');
  assert.match(som, /ultimoTiro/, 'tiro tem limite por segundo');
  for (const m of som.matchAll(/vol: (0\.\d+)/g)) assert.ok(+m[1] <= 0.1, `volume ${m[1]} alto demais`);
});
