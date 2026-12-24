// Regras do Ataque dos Monstros.  Rodar: node --test ataque-dos-monstros/tests/*.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const L = require('../src/logica.js'), { TEMA, PAGO, arquivo, GRATIS, pula } = require('./completo.js'), Tut = require('../src/tutorial.js'), Loja = require('../src/loja.js'), Prog = require('../src/progresso.js');
const { INVASORES: INV, DEFENSORES: DEF, AJUDAS: AJU, FASES, ESTREIAS } = TEMA;
const le = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const roda = (J, s, dt = 0.05) => { const ev = []; for (let t = 0; t < s && J.estado === 'jogo'; t += dt) ev.push(...L.passo(J, dt)); return ev; };
const tipos = (ev, t) => ev.filter(e => e.tipo === t);
// sem ondas: um monstro lá no futuro segura o jogo aberto (fila vazia e tapete limpo = vitória)
const quieto = () => { const J = L.nova(TEMA, 0); J.fila = [{ em: 1e9, tipo: 'fantasma', linha: 0 }]; J.total = 1; J.proxCeu = 1e9; J.energia = 1000; for (const k in J.recarga) J.recarga[k] = 0; return J; };
const poe = (J, tipo, l, x) => L.poeMonstro(J, tipo, l, x);

test('colocar gasta luz, ocupa o quadrado e entra em recarga', () => {
  const J = L.nova(TEMA, 0);
  assert.equal(J.energia, 150);
  assert.ok(L.planta(J, 'soldado', 2, 1).ok); assert.equal(J.energia, 50);
  assert.equal(L.planta(J, 'abajur', 2, 1).erro, 'ocupado');
  assert.equal(L.planta(J, 'soldado', 3, 1).erro, 'falta energia');
  assert.equal(L.planta(J, 'urso', 3, 1).erro, 'recarregando', 'o urso começa recarregando');
  assert.equal(L.planta(J, 'abajur', 5, 0).erro, 'fora do tapete');
  J.energia = 500; assert.ok(L.planta(J, 'abajur', 3, 0).ok);
  assert.equal(L.planta(J, 'abajur', 4, 0).erro, 'recarregando');
  roda(J, DEF.abajur.recarga + 0.1); assert.ok(L.planta(J, 'abajur', 4, 0).ok);
});

test('a luz inicial cresce com as fases e chega na partida', { skip: pula }, () => {
  assert.equal(L.nova(TEMA, 0).energia, 150);
  FASES.forEach((f, i) => assert.equal(L.nova(TEMA, i).energia, f.luz));
  assert.ok(L.nova(TEMA, 25).energia > L.nova(TEMA, 0).energia);
});

test('guardar tira o brinquedo e libera o quadrado', () => {
  const J = quieto(); L.planta(J, 'abajur', 1, 1);
  assert.equal(L.remove(J, 1, 1).tipo, 'abajur'); assert.equal(J.grade[1][1], null); assert.equal(J.defs.length, 0); assert.equal(L.remove(J, 1, 1), null);
});

test('estrela de luz: cai, é pega uma vez só e some se ninguém pegar', () => {
  const J = quieto(); J.proxCeu = 0; const g = tipos(roda(J, 0.1), 'gota')[0].g; J.proxCeu = 1e9;
  assert.equal(L.coleta(J, g.id), 25); assert.equal(J.energia, 1025); assert.equal(L.coleta(J, g.id), 0);
  const g2 = L.soltaGota(J, 1, 1, 25, 'ceu');
  assert.equal(tipos(roda(J, g2.queda + TEMA.ENERGIA.some + 0.5), 'sumiu').length, 1); assert.equal(J.gotas.length, 0);
});

test('o abajur solta luz de tempos em tempos', () => {
  const J = quieto(); L.planta(J, 'abajur', 0, 0); const { primeiro, cada } = DEF.abajur.gera;
  assert.equal(tipos(roda(J, primeiro + cada + 0.2), 'gota').length, 2);
});

test('o soldadinho só atira na linha dele e acerta só o primeiro', () => {
  const J = quieto(); L.planta(J, 'soldado', 2, 3); poe(J, 'fantasma', 3, 8);
  assert.equal(tipos(roda(J, 3), 'tiro').length, 0);
  const atras = poe(J, 'fantasma', 2, 2.5), perto = poe(J, 'fantasma', 2, 6), longe = poe(J, 'fantasma', 2, 7);
  const ac = tipos(roda(J, 1.5), 'acerto'); assert.ok(ac.length >= 1 && ac.every(e => e.inv === perto));
  assert.equal(perto.vida, perto.max - DEF.soldado.tiro.dano * ac.length); assert.equal(atras.vida, atras.max); assert.equal(longe.vida, longe.max);
});

test('o monstro para na frente do brinquedo, derruba e segue; o urso segura bem mais', () => {
  const tempo = t => { const J = quieto(); L.planta(J, t, 0, 3); const v = poe(J, 'fantasma', 0, 3.6); L.passo(J, 0.05); L.passo(J, 0.05); assert.ok(v.comendo); const x = v.x; let s = 0; while (J.grade[0][3]) { L.passo(J, 0.05); s += 0.05; } assert.equal(v.x, x); roda(J, 2); assert.ok(v.x < x); return s; };
  assert.ok(tempo('urso') > 10 * tempo('abajur'));
});

test('não coloca em cima de monstro nem depois do fim', () => {
  const J = quieto(); poe(J, 'fantasma', 2, 4);
  assert.equal(L.planta(J, 'soldado', 2, 4).erro, 'tem monstro'); assert.ok(L.planta(J, 'soldado', 2, 2).ok);
  J.estado = 'perdeu'; assert.equal(L.planta(J, 'abajur', 0, 0).erro, 'partida acabou');
});

test('um só monstro na cama = perdeu, e nada mais acontece', () => {
  const J = quieto(); poe(J, 'fantasminha', 4, 0.5);
  assert.equal(tipos(roda(J, 10), 'perdeu').length, 1); assert.equal(J.estado, 'perdeu'); assert.deepEqual(L.passo(J, 1), []);
});

test('Lobo Mau: com metade da vida fica bravo uma vez e corre', { skip: pula }, () => {
  const J = quieto(), v = poe(J, 'lobo', 0, 9); let x = v.x; roda(J, 1); const calmo = x - v.x;
  v.vida = v.max * 0.5; const ev = roda(J, 0.05); assert.equal(tipos(ev, 'furia').length, 1);
  x = v.x; assert.equal(tipos(roda(J, 1), 'furia').length, 0); assert.ok(Math.abs((x - v.x) / calmo - INV.lobo.furia.vel) < 0.05);
});

test('vampiro: recupera vida mordendo, sem passar do máximo e menos do que um soldadinho tira', { skip: pula }, () => {
  const J = quieto(); L.planta(J, 'urso', 1, 3); const v = poe(J, 'vampiro', 1, 3.6); v.vida = 500; roda(J, 1); assert.ok(v.vida > 500);
  v.vida = v.max - 1; roda(J, 2); assert.equal(v.vida, v.max);
  assert.ok(INV.vampiro.mordida * INV.vampiro.cura < DEF.soldado.tiro.dano / DEF.soldado.tiro.cada * 1.01);
});

test('Rei Papão: vem pelo meio e chama ajudantes nas linhas vizinhas', { skip: pula }, () => {
  for (let s = 1; s < 9; s++) assert.equal(L.nova(TEMA, 29, s).fila.find(n => n.tipo === 'rei').linha, 2);
  const J = quieto(); poe(J, 'rei', 2, 8); const ev = roda(J, INV.rei.chama.primeiro + 0.1);
  assert.equal(tipos(ev, 'chamou').length, 1); assert.deepEqual(tipos(ev, 'surgiu').map(e => e.inv.l).sort(), [1, 3]); assert.ok(tipos(ev, 'surgiu').every(e => e.inv.tipo === 'fantasminha'));
});

test('30 fases: a cada 2 estreia um monstro, que aparece nas duas; os últimos aguentam mais; chefão só na 30', { skip: pula }, () => {
  assert.equal(FASES.length, 30); assert.equal(ESTREIAS.length, 15); assert.equal(TEMA.CLIMAS.length, 6);
  const tem = (f, m) => f.ondas.some(o => o[m]);
  ESTREIAS.forEach((m, i) => {
    assert.equal(FASES.findIndex(f => tem(f, m)), i * 2, `${m} estreia na fase ${i * 2 + 1}`); assert.equal(FASES[i * 2].novo, m); assert.equal(FASES[i * 2 + 1].novo, null); assert.ok(INV[m].frase);
    for (const k of [0, 1]) { assert.ok(tem(FASES[i * 2 + k], m), `fase ${i * 2 + k + 1} tem ${m}`); if (i * 2 + k < 29) assert.equal(FASES[i * 2 + k].monstro, m); }
    if (i > 4) assert.ok(INV[m].vida > INV[ESTREIAS[i - 5]].vida, `${m} aguenta mais do que os antigos`);
  });
  assert.equal(FASES[29].monstro, 'rei'); assert.deepEqual(FASES.map((f, i) => tem(f, 'rei') || f.chefe ? i : -1).filter(i => i >= 0), [29]);
  assert.ok(INV.rei.vida > 2 * INV.papao.vida);
});

test('presentes: cada ajuda e brinquedo novo é anunciado na fase em que chega', { skip: pula }, () => {
  const extras = [...Object.entries(DEF), ...Object.entries(AJU)].filter(([, d]) => d.desde);
  assert.deepEqual(FASES.map((f, i) => f.presente && [f.presente, i + 1]).filter(Boolean).sort(), extras.map(([k, d]) => [k, d.desde]).sort());
  for (const [k, d] of extras) { assert.ok(d.frase && d.limite >= 1 && d.limite <= 2, k); assert.equal(L.nova(TEMA, d.desde - 2).restam[k], 0); assert.equal(L.nova(TEMA, d.desde - 1).restam[k], d.limite); }
});

test('brinquedo novo tem limite por fase, e guardar não devolve o uso', () => {
  const J = L.nova(TEMA, 5); J.energia = 9999; const poeRobo = c => { J.recarga.robo = 0; return L.planta(J, 'robo', 0, c); };
  assert.ok(poeRobo(1).ok); L.remove(J, 0, 1); assert.ok(poeRobo(2).ok); assert.equal(poeRobo(3).erro, 'acabou');
  const K = L.nova(TEMA, 0); K.energia = 9999; assert.equal(L.planta(K, 'robo', 0, 0).erro, 'acabou', 'antes da fase 6 não tem robô');
});

const comTudo = () => { const J = quieto(); for (const k in J.restam) J.restam[k] = 9; return J; };
const anda = (J, v, s = 1) => { const x = v.x; roda(J, s); return x - v.x; };

test('poção: deixa lento por um tempo, uma vez só, e o Frankenstein nem liga', { skip: pula }, () => {
  const J = L.nova(TEMA, 1); J.fila = [{ em: 1e9, tipo: 'fantasma', linha: 0 }]; const v = poe(J, 'mumia', 0, 9), f = poe(J, 'franken', 1, 9), n = anda(J, v), nf = INV.franken.vel;
  assert.ok(L.usa(J, 'pocao')); assert.equal(L.usa(J, 'pocao'), false); const xf = f.x; assert.ok(Math.abs(anda(J, v) / n - AJU.pocao.fator) < 0.05); assert.ok(Math.abs(xf - f.x - nf) < 0.02);
  const ev = roda(J, AJU.pocao.dura); assert.equal(tipos(ev, 'passou').length, 1); assert.ok(Math.abs(anda(J, v) - n) < 0.01); assert.equal(L.usa(J, 'pocao'), false, 'acabou');
  assert.equal(L.usa(L.nova(TEMA, 0), 'pocao'), false, 'na fase 1 ainda não tem');
});

test('super rolha: o tiro tira o dobro enquanto dura', { skip: pula }, () => {
  const J = comTudo(); L.planta(J, 'soldado', 0, 1); const v = poe(J, 'papao', 0, 5); const dano = () => { const ev = tipos(roda(J, 3), 'tiro'); return ev[0].tiro.dano; };
  assert.equal(dano(), 20); L.usa(J, 'raio'); assert.equal(dano(), 40); roda(J, AJU.raio.dura); assert.equal(dano(), 20); assert.ok(v.vida < v.max);
});

test('robô soca só quem está perto; lanterna acerta a linha toda; foguete limpa a linha e vai embora', { skip: pula }, () => {
  let J = comTudo(); L.planta(J, 'robo', 0, 2); const longe = poe(J, 'mumia', 0, 8), perto = poe(J, 'mumia', 0, 3); roda(J, 0.1); assert.equal(perto.vida, perto.max - DEF.robo.soco.dano); assert.equal(longe.vida, longe.max);
  J = comTudo(); L.planta(J, 'lanterna', 0, 1); const a = poe(J, 'mumia', 0, 4), b = poe(J, 'mumia', 0, 8), fora = poe(J, 'mumia', 1, 4); roda(J, 0.1); for (const v of [a, b]) assert.equal(v.vida, v.max - DEF.lanterna.facho.dano); assert.equal(fora.vida, fora.max);
  J = comTudo(); L.planta(J, 'foguete', 0, 1); poe(J, 'mumia', 0, 6); poe(J, 'lobo', 0, 8); const outro = poe(J, 'mumia', 1, 6); roda(J, DEF.foguete.lanca.espera + 0.2); assert.deepEqual(J.invs, [outro]); assert.equal(J.grade[0][1], null);
});

test('morcego voa por cima do urso, mas para no soldadinho', () => {
  const J = comTudo(); L.planta(J, 'urso', 0, 4); L.planta(J, 'abajur', 0, 1); const v = poe(J, 'morcego', 0, 5); roda(J, 5); assert.ok(v.x < 4); assert.equal(J.grade[0][4].vida, DEF.urso.vida); roda(J, 6); assert.ok(!J.grade[0][1] || J.grade[0][1].vida < 300);
});

test('esqueleto desmonta, ninguém acerta enquanto está no chão, e levanta uma vez só', () => {
  const J = comTudo(), v = poe(J, 'esqueleto', 0, 8); v.vida = 0; assert.equal(tipos(roda(J, 0.05), 'caiu').length, 1); L.planta(J, 'soldado', 0, 1); const vida = v.vida; assert.equal(vida, v.max * 0.6);
  roda(J, 1.5); assert.equal(v.vida, vida); assert.equal(tipos(roda(J, 1), 'remontou').length, 1); v.vida = 0; assert.equal(tipos(roda(J, 0.05), 'morreu').length, 1);
});

test('aranha pula o primeiro brinquedo e para no segundo', { skip: pula }, () => {
  const J = comTudo(); L.planta(J, 'urso', 0, 4); J.recarga.urso = 0; L.planta(J, 'urso', 0, 2); const v = poe(J, 'aranha', 0, 4.7); assert.equal(tipos(roda(J, 8), 'pulou').length, 1); assert.equal(J.grade[0][4].vida, DEF.urso.vida); assert.equal(v.comendo, J.grade[0][2]);
});

test('bruxa faz dormir, e o brinquedo acorda depois', { skip: pula }, () => {
  const J = comTudo(); L.planta(J, 'soldado', 0, 1); const s = J.grade[0][1]; poe(J, 'bruxa', 0, 8.5); assert.equal(tipos(roda(J, INV.bruxa.dorme.cada + 0.1), 'feitico').length, 1); assert.ok(s.dorme > 0);
  assert.equal(tipos(roda(J, INV.bruxa.dorme.dura - 0.5), 'tiro').length, 0); assert.ok(tipos(roda(J, 1.9), 'tiro').length > 0);
});

test('bruxa ignora o urso e põe para dormir quem está atrás dele', { skip: pula }, () => {
  const J = comTudo(); L.planta(J, 'soldado', 0, 1); L.planta(J, 'urso', 0, 4); poe(J, 'bruxa', 0, 8.5); const ev = tipos(roda(J, INV.bruxa.dorme.cada + 0.1), 'feitico'); assert.equal(ev[0].def.tipo, 'soldado');
});

test('super rolha vale para soco, facho e foguete também', { skip: pula }, () => {
  for (const [t, dano, x] of [['robo', DEF.robo.soco.dano, 2], ['lanterna', DEF.lanterna.facho.dano, 5], ['foguete', DEF.foguete.lanca.dano, 6]]) { const J = comTudo(); L.planta(J, t, 0, 1); const v = poe(J, 'rei', 0, x); L.usa(J, 'raio'); let n = 0; while (v.vida === v.max && n++ < 40) L.passo(J, 0.05); assert.equal(v.max - v.vida, dano * 2, t); }
});

test('foguete: esqueleto em pé desmonta; no chão, escapa', () => {
  for (const caido of [0, 5]) { const J = comTudo(), v = poe(J, 'esqueleto', 0, 7); v.caido = caido; v.remontou = !!caido; L.planta(J, 'foguete', 0, 1); assert.equal(tipos(roda(J, 1.6), 'caiu').length, caido ? 0 : 1); assert.equal(J.invs.length, 1); }
});

test('Cuca cura só os vizinhos machucados, sem passar do máximo', { skip: pula }, () => {
  const J = comTudo(); poe(J, 'cuca', 2, 8.5); const p = poe(J, 'mumia', 1, 8), l = poe(J, 'mumia', 4, 8); p.vida = p.max - 50; l.vida = 300; roda(J, INV.cuca.benze.cada + 0.1); assert.equal(p.vida, p.max); assert.equal(l.vida, 300);
});

test('Palhaço solta três fantasminhas ao sumir; Boitatá queima dois brinquedos', { skip: pula }, () => {
  let J = comTudo(); poe(J, 'palhaco', 0, 6).vida = 0; const ev = tipos(roda(J, 0.05), 'surgiu'); assert.equal(ev.length, 3); assert.ok(ev.every(e => e.inv.tipo === 'fantasminha' && e.inv.l >= 0)); assert.equal(J.estado, 'jogo');
  J = comTudo(); L.planta(J, 'urso', 0, 3); L.planta(J, 'soldado', 0, 2); poe(J, 'boitata', 0, 3.6); roda(J, 1); assert.ok(J.grade[0][3].vida < DEF.urso.vida && J.grade[0][2].vida < DEF.soldado.vida);
});

test('chefão derrotado: os outros fogem e a fase está vencida na hora', () => {
  const J = quieto(); poe(J, 'papao', 0, 3); poe(J, 'rei', 2, 5).vida = 0; const ev = roda(J, 0.05); assert.equal(J.estado, 'venceu'); assert.equal(tipos(ev, 'morreu').length, 2);
  // mesmo que, no mesmo instante, outro monstro chegue na cama
  for (const ordem of [[0, 1], [1, 0]]) { const K = quieto(); for (const i of ordem) i ? poe(K, 'rei', 2, 5).vida = 0 : poe(K, 'fantasma', 0, L.CASA + 0.001); const e = roda(K, 0.05); assert.equal(K.estado, 'venceu'); assert.equal(tipos(e, 'perdeu').length, 0); }
});

test('historinhas: abertura, manhã e susto rodam do começo ao fim e devolvem o quarto como era', () => {
  const T = {}; new Function('window', 'self', 'module', 'exports', 'define', fs.readFileSync(path.join(__dirname, '../../barquinho-3d/lib/three-0.170.0.min.js'), 'utf8') + ';window.THREE = window.THREE || THREE')(T, T);
  const cama = [], monta = () => { const m = new T.THREE.Mesh(new T.THREE.BoxGeometry(1, 1, 1), new T.THREE.MeshBasicMaterial()); m.geometry.computeBoundingBox(); m.userData.u = { uAnda: { value: new T.THREE.Vector3() }, uPisca: { value: new T.THREE.Vector4() } }; return m; };
  const w = { THREE: T.THREE, Cenario: { monta, geo: () => monta().geometry } }; new Function('window', le('src/animacoes.js'))(w);
  let dia = 0; const mundo = { cama: (k, d) => { cama[0] = k; cama[1] = d; }, zzz() {}, escuro() {}, dia: k => { dia = k; } }, cena = new T.THREE.Scene(), V = (x, y, z) => new T.THREE.Vector3(x, y, z), jogo = () => [V(0, 9, 12), V(0, 0, 0)];
  const som = {}; new Function('window', 'AudioContext', le('src/som.js'))(som, function () {});
  for (const faz of [() => w.Animacoes.abertura(cena, mundo, jogo), () => w.Animacoes.manha(cena, mundo, jogo, { x: 3, z: 0 }, [], { espirra() {} }), () => w.Animacoes.susto(cena, mundo, jogo, monta()), () => w.Animacoes.susto(cena, mundo, jogo, null), () => w.Animacoes.armario(cena, mundo, jogo, monta(), 1, [[monta(), 1, 0], [monta(), 2, 2]])]) { const a = faz();
    for (let t = 0; t <= a.dura; t += 0.05) for (const v of a.anda(t)) assert.ok([v.x, v.y, v.z].every(Number.isFinite), `câmera em ${t}`);
    a.sons.forEach(([em, k], i) => { assert.ok(em <= a.dura && (!i || em >= a.sons[i - 1][0])); assert.equal(typeof som.Som.SOM[k], 'function', `som ${k}`); });
    a.fim(); assert.equal(cena.children.length, 0, 'nada fica para trás'); assert.deepEqual(cama, [1, true]); assert.equal(dia, 0);
  }
});

test('toda fase: ondas em ordem, uma só gigante (a última) e fila completa', { skip: pula }, () => {
  FASES.forEach((f, i) => {
    f.ondas.forEach((o, k) => { if (k) assert.ok(o.em > f.ondas[k - 1].em); assert.equal(!!o.grande, k === f.ondas.length - 1); });
    const J = L.nova(TEMA, i), soma = f.ondas.reduce((s, o) => s + Object.keys(o).reduce((a, k) => a + (INV[k] ? o[k] : 0), 0), 0);
    assert.equal(J.total, soma); assert.ok(J.fila.every(n => n.linha >= 0 && n.linha < 5));
  });
  assert.deepEqual(L.nova(TEMA, 1).fila, L.nova(TEMA, 1).fila);
});

test('tutorial: do começo ao fim, só deixa fazer o que a lição pede, e depois solta a fase', () => {
  const J = L.nova(TEMA, 0), T = Tut.novo(J), vistos = [];
  for (let s = 0; s < 4000 && !Tut.acabou(T); s++) {
    const p = Tut.passo(T); if (vistos.at(-1) !== p.id) vistos.push(p.id);
    if (p.botao) T.ok = true;
    else if (p.id === 'estrela') { assert.equal(J.gotas.length, 1); L.coleta(J, J.gotas[0].id); }
    else if (p.so) {
      const { tipo, l, c } = p.so; for (const k in DEF) assert.equal(Tut.pode(T, k), k === tipo); assert.ok(!Tut.pode(T, tipo, l, c + 1));
      assert.ok(L.planta(J, tipo, l, c).ok, `${p.id}: dá para colocar`);
    }
    if (!p.pausa) L.passo(J, 0.05);
    assert.equal(J.estado, 'jogo'); assert.equal(J.t, 0, 'o relógio da fase espera'); Tut.avanca(T, J);
  }
  assert.deepEqual(vistos, ['cama', 'estrela', 'abajur', 'soldado', 'atira', 'urso', 'vence', 'linhas', 'rapido']);
  assert.equal(J.calmo, false); assert.ok(J.energia >= 150); assert.ok(Tut.pode(T, 'soldado', 0, 0)); roda(J, 15); assert.ok(J.t > 14 && J.nasceram > 0);
});

test('pular o tutorial em qualquer lição solta a fase', () => {
  for (let i = 0; i < Tut.PASSOS.length - 1; i++) { const J = L.nova(TEMA, 0), T = Tut.novo(J);
    for (let s = 0; T.i < i && s < 4000; s++) { const p = Tut.passo(T); if (p.botao) T.ok = true; else if (p.so) L.planta(J, p.so.tipo, p.so.l, p.so.c); else for (const g of [...J.gotas]) L.coleta(J, g.id); if (!p.pausa) L.passo(J, 0.05); Tut.avanca(T, J); }
    assert.equal(T.i, i); Tut.pula(T, J); assert.ok(Tut.acabou(T)); assert.equal(J.calmo, false); roda(J, 15); assert.ok(J.nasceram > 0); }
});

test('evolução: cada brinquedo ganha um nível a cada 5 fases, sempre melhor, e chega na versão final entre a 23 e a 25', { skip: pula }, () => {
  const quando = k => FASES.map((f, i) => f.evolui === k ? i + 1 : 0).filter(Boolean);
  assert.deepEqual(quando('abajur'), [3, 8, 13, 18, 23]); assert.deepEqual(quando('soldado'), [4, 9, 14, 19, 24]); assert.deepEqual(quando('urso'), [5, 10, 15, 20, 25]);
  const w = {}; new Function('window', le('src/modelos.js'))(w);
  const forca = { abajur: d => d.gera.valor / d.gera.cada, soldado: d => d.tiro.dano * (d.tiro.rolhas || 1) / d.tiro.cada, urso: d => d.vida };
  for (const k in forca) { assert.equal(DEF[k].niveis.length, TEMA.NIVEIS - 1);
    for (let n = 2; n <= TEMA.NIVEIS; n++) { const a = L.ficha(DEF[k], n - 1), b = L.ficha(DEF[k], n); assert.ok(forca[k](b) > forca[k](a), `${k} ${n}`); assert.equal(b.custo, DEF[k].custo); assert.ok(w.MODELOS[k + n], `peça ${k}${n}`); }
    assert.equal(L.nova(TEMA, 0).fichas[k], DEF[k]); assert.notEqual(L.ficha(DEF[k], 6).nome, DEF[k].nome); assert.ok(DEF[k].fraseNivel && L.ficha(DEF[k], 6).frase); }
  assert.deepEqual(FASES[29].nivel, { abajur: 6, soldado: 6, urso: 6 });
});

test('Capitão atira duas rolhas, Cavaleiro nasce com a vida nova, e os monstros apertam o passo com as fases', { skip: pula }, () => {
  const J = L.nova(TEMA, 29); J.fila = [{ em: 1e9, tipo: 'fantasma', linha: 0 }]; J.energia = 999; J.recarga.urso = 0; L.planta(J, 'soldado', 0, 1); assert.equal(L.planta(J, 'urso', 1, 3).def.vida, PAGO.niveis.urso[2].vida);
  const v = poe(J, 'papao', 0, 8), x = v.x, ev = roda(J, 1); assert.equal(tipos(ev, 'tiro').length, 2); assert.ok(x - v.x > INV.papao.vel * 1.2); roda(J, 1); const t = PAGO.niveis.soldado[2].tiro; assert.equal(v.max - v.vida, t.dano * t.rolhas);
});

test('quando ensinar: sempre ao entrar na fase 1 e nas de presente; tentar de novo vai direto', () => {
  const e = (f, como, naLicao) => Prog.ensina(f, FASES[f], como, naLicao); assert.ok(e(0, 'entrar')); assert.ok(e(1, 'entrar')); assert.equal(e(2, 'entrar'), false);
  for (const f of [0, 1]) { assert.equal(e(f, 'deNovo', {}), false); assert.equal(e(f, 'recomecar', null), false); assert.ok(e(f, 'recomecar', {})); }
  const main = le('src/main.js'); assert.match(main, /repetindo = true; comeca\(f, 'deNovo'\)/); assert.match(main, /vistaJogo\), \(\) => comeca\(0, 'entrar'\)/); assert.match(main, /T_ && !Tut\.podeAjuda\(T_, k\)/);
});

test('menu: mostra todos os monstros de cada fase, e a derrota passa pelo susto', { skip: pula }, () => {
  FASES.forEach((fa, i) => { const m = Prog.monstros(fa, ESTREIAS), nas = new Set(fa.ondas.flatMap(o => Object.keys(o).filter(k => INV[k]))); assert.deepEqual(new Set(m), nas, `fase ${i + 1}`); assert.ok(m.length <= 16); });
  assert.deepEqual(Prog.monstros(FASES[0], ESTREIAS), ['fantasma']); assert.equal(Prog.monstros(FASES[29], ESTREIAS).at(-1), 'rei'); assert.match(le('src/main.js'), /e\.tipo === 'perdeu'\) \{[^}]*tocaSusto/);
});

test('botão do menu: joga, abre a loja ou diz o que falta', () => {
  const b = f => Prog.botao(f, x => x <= 6, x => x >= 10); assert.deepEqual([0, 6, 7, 10, 29].map(b), ['joga', 'joga', 'falta', 'loja', 'loja']);
});

test('para que serve cada um: fica na pausa, e tocar na carta não abre nada em cima do jogo', () => {
  const main = le('src/main.js'), explica = main.match(/function explica\([\s\S]*?\n  \}/)[0]; assert.match(le('index.html'), /<div id="parado"[^>]*><h1>Pausa<\/h1><ul id="paraque">/); assert.match(main, /ui = 'pausa'; paraQue\(\)/);
  assert.ok(!/'click'|'touch|'pointerdown'/.test(explica)); for (const [, corpo] of explica.matchAll(/addEventListener\('\w+', e => (.*)\);/g)) assert.match(corpo, /pointerType === 'mouse'/);
});

test('todo brinquedo e ajuda explica para que serve, em pouco texto', () => {
  for (const [k, d] of [...Object.entries(DEF), ...Object.entries(AJU)]) assert.ok(d.dica && d.dica.length <= 64, k);
  for (const k in AJU) assert.ok(AJU[k].dica.includes(`${AJU[k].dura} segundos`), `${k}: a dica diz o tempo certo`); assert.match(DEF.urso.dica, /só defende/);
});

test('novidades: uma tela para cada, na ordem monstro, presente, evolução', () => {
  assert.deepEqual(Prog.novidades(FASES[4]), [['monstro', 'abobora'], ['evolui', 'urso']]); assert.deepEqual(Prog.novidades(FASES[9]), [['presente', 'lanterna'], ['evolui', 'urso']]); assert.deepEqual(Prog.novidades(FASES[29]), [['chefe', 'rei']]); assert.deepEqual(Prog.novidades(FASES[11]), []);
});

test('cada presente tem lição na fase em que chega, e depois a fase começa com a luz e os limites certos', { skip: pula }, () => {
  FASES.forEach((fa, f) => { const k = fa.presente; if (!k) return;
    for (const pulaEm of [null, 0, 1]) {
      const J = L.nova(TEMA, f), luz = J.energia, T = Tut.novo(J, k); let s = 0;
      for (; s < 1000 && !Tut.acabou(T); s++) {
        if (T.i === pulaEm) { Tut.pula(T, J); break; }
        const p = Tut.passo(T); assert.equal(J.estado, 'jogo');
        for (const a in AJU) assert.equal(Tut.podeAjuda(T, a), p.ajuda === a);
        if (p.ajuda) assert.ok(L.usa(J, k)); else if (p.so) { assert.equal(p.so.tipo, k); assert.ok(L.planta(J, k, p.so.l, p.so.c).ok); }
        if (!p.pausa) L.passo(J, 0.05); Tut.avanca(T, J);
      }
      assert.ok(Tut.acabou(T), k); assert.ok(s * 0.05 < 15, `${k}: lição curta`);
      assert.equal(J.calmo, false); assert.equal(J.energia, luz); assert.equal(J.invs.length, 0); assert.equal(J.t, 0); assert.ok(Object.values(J.efeito).every(e => e === 0));
      const cheio = L.nova(TEMA, f).restam[k], ficou = J.defs.some(d => d.tipo === k); assert.equal(J.restam[k], ficou ? cheio - 1 : cheio, `${k}: limite`); if (AJU[k]) assert.equal(J.defs.length, 0, 'nada de graça no tapete');
      roda(J, 30); assert.ok(J.nasceram > 0);
    }
  });
  assert.deepEqual(Object.keys(Tut.PRESENTES).sort(), FASES.map(f => f.presente).filter(Boolean).sort());
});

test('trava: 10 fases grátis, da 11 em diante fechado no site', () => {
  const tema = { completa: () => true }, em = (hostname, search = '', mais = {}) => Loja.cria(tema, { location: { hostname, search }, PAGO: {}, ...mais });
  for (const l of [em('hrcodes.github.io'), em('hrcodes.github.io', '?livre'), em('localhost', '?trava'), em('localhost', '', { PAGO: null })]) FASES.forEach((_, f) => assert.equal(l.travada(f), f >= 10));
  assert.equal(em('localhost').travada(29), false); assert.equal(em('').travada(29), false); assert.equal(em('hrcodes.github.io').venda(), 'semrede', 'sem a biblioteca, o jogo grátis segue');
});

test('tela de pagar: promete só o que existe, e só mostra Comprar com a venda aberta', () => {
  assert.equal(FASES.slice(Loja.GRATIS).filter(f => f.novo).length, 10); assert.equal(FASES[Loja.GRATIS].monstro, 'mumia'); assert.equal(FASES[Loja.GRATIS - 1].presente, 'lanterna'); assert.ok(FASES.slice(Loja.GRATIS).some(f => f.nivel.urso === 6));
  const loja = le('index.html').match(/<div id="loja"[\s\S]*?<\/small><\/div>/)[0], main = le('src/main.js'); assert.match(loja, /Pague uma vez só/); assert.match(loja, /sem anúncios/); assert.ok(!/adsbygoogle|googlesyndication|doubleclick/.test(le('index.html') + main), 'prometeu sem anúncios');
  assert.match(loja, /id="compra"[^>]*hidden/); assert.match(main, /\$\('#compra'\)\.hidden = v !== 'aberta'; \$\('#ja-comprei'\)\.hidden = !Loja\.conta \|\| Loja\.liberado\(\)/, 'quem já comprou entra mesmo com a venda fechada'); assert.match(main, /return telaLoja\(f\)/); assert.match(Loja.PRECO, /^R\$\u00a04,90$/);
});

test('o site não leva a parte paga: nem ondas, nem força dos monstros, nem níveis finais', () => {
  const publico = {}; new Function('window', le('src/fases.js') + le('src/tema.js'))(publico); const T = publico.TEMA;
  T.FASES.forEach((f, i) => { assert.equal(!!f.paga, i >= 10); assert.equal('ondas' in f, i < 10, `fase ${i + 1}`); assert.equal('luz' in f, i < 10); });
  T.ESTREIAS.forEach((m, i) => assert.equal('vida' in T.INVASORES[m], i < 5, m)); assert.equal('vida' in T.INVASORES.rei, false);
  for (const k of ['abajur', 'soldado', 'urso']) assert.deepEqual(T.DEFENSORES[k].niveis.slice(2), [{}, {}, {}], k);
  for (const f of T.FASES.slice(0, 10)) for (const o of f.ondas) for (const k in o) if (T.INVASORES[k]) assert.ok(T.INVASORES[k].vida, k);
  for (const f of T.FASES) for (const k in f.nivel) if (!f.paga && f.nivel[k] > 1) assert.ok(Object.keys(T.DEFENSORES[k].niveis[f.nivel[k] - 2]).length, 'nível usado no grátis existe');
  for (const ruim of [null, {}, { fases: [], monstros: {}, niveis: {} }, { fases: Array(20).fill({}), monstros: {}, niveis: {} }]) assert.equal(T.completa(ruim), false); assert.ok(T.FASES[10].paga, 'dado ruim não mexe em nada');
  const fases = Array(20).fill({ ondas: [], nivel: {} }), m = { vida: 1, vel: 1, mordida: 1 }, monstros = Object.fromEntries([...T.ESTREIAS, 'rei'].map(k => [k, m])), niveis = { abajur: [1, 1, 1], soldado: [1, 1, 1], urso: [1, 1, 1] };
  assert.equal(T.completa({ fases, monstros, niveis: {} }), false, 'sem os níveis'); assert.equal(T.completa({ fases, monstros: { ...monstros, rei: { vida: 1 } }, niveis }), false, 'monstro sem velocidade'); assert.ok(T.FASES[10].paga);
});

test('com o que o banco manda, o jogo fica completo; o arquivo público está em dia com a fonte', { skip: pula }, async () => {
  assert.equal(GRATIS.length, 30); assert.equal(PAGO.fases.length, 20); assert.ok(FASES.every(f => f.ondas)); assert.equal(TEMA.completa(PAGO), true, 'juntar de novo não estraga');
  const os = require('node:os'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'monstros-')); fs.mkdirSync(path.join(tmp, 'jogo/src'), { recursive: true }); fs.writeFileSync(path.join(tmp, 'jogo/src/tema.js'), '');
  for (const f of ['fases.js', 'pago.js', 'monta.mjs']) fs.copyFileSync(path.join(path.dirname(arquivo), f), path.join(tmp, f));
  require('node:child_process').execFileSync(process.execPath, [path.join(tmp, 'monta.mjs'), path.join(tmp, 'jogo')]);
  assert.equal(fs.readFileSync(path.join(tmp, 'jogo/src/fases.js'), 'utf8'), le('src/fases.js'), 'rode monta.mjs'); assert.deepEqual(JSON.parse(fs.readFileSync(path.join(tmp, 'pago.json'), 'utf8')), PAGO); fs.rmSync(tmp, { recursive: true });
});

test('progresso: lê save estranho, avança só para a frente e o menu nunca abre numa fase trancada', () => {
  for (const [v, r] of [[null, 0], ['x', 0], ['-3', 0], ['7', 7], ['999', 29]]) assert.equal(Prog.le(v, 30), r);
  assert.equal(Prog.aoVencer(3, 3, 30), 4); assert.equal(Prog.aoVencer(0, 9, 30), 9); assert.equal(Prog.aoVencer(29, 29, 30), 29);
  const trava = f => f >= 10; assert.equal(Prog.inicial(10, trava), 9); assert.equal(Prog.inicial(4, trava), 4); assert.equal(Prog.inicial(20, () => false), 20);
});

test('para onde vai: fase paga cai na loja, a 1 abre com a historinha, novidade é apresentada, o resto joga; e o main.js obedece', () => {
  const trava = f => f >= 10, vai = (f, t = trava) => Prog.destino(f, FASES[f], t), nao = () => false;
  assert.equal(vai(0), 'abertura'); assert.equal(vai(2), 'apresenta', 'monstro novo'); assert.equal(vai(3), 'apresenta', 'presente'); assert.equal(vai(11), 'loja'); assert.equal(vai(1, nao), 'apresenta', 'presente'); assert.equal(vai(11, nao), 'jogo', 'a 12 não tem novidade'); assert.equal(vai(10), 'loja'); assert.equal(vai(10, nao), 'apresenta'); assert.equal(vai(29, nao), 'apresenta');
  assert.match(le('src/main.js'), /Prog\.destino\(f, TEMA\.FASES\[f\], Loja\.travada\); if \(vai === 'loja'\) return telaLoja\(f\)/);
});

test('a barra do Rei Papão some quando a partida acaba, mesmo com ele vivo', () => {
  const J = quieto(); assert.equal(Prog.chefeVisivel(null, INV), null); poe(J, 'rei', 2, 5); assert.equal(Prog.chefeVisivel(J, INV).tipo, 'rei'); J.estado = 'perdeu'; assert.equal(Prog.chefeVisivel(J, INV), null);
});

test('todo monstro e brinquedo tem modelo e números; a página carrega tudo na ordem', { skip: pula }, () => {
  const w = {}; new Function('window', le('src/modelos.js'))(w);
  for (const [k, d] of [...Object.entries(DEF), ...Object.entries(INV)]) { assert.ok(w.MODELOS[d.boneco || k], k); for (const c of ['nome', 'vida', 'escala']) assert.ok(d[c], `${k}.${c}`); }
  for (const k of ['quarto', 'estrela', 'rolha', 'coroa', 'coberta', 'dorminhoco', 'crianca', 'feliz', 'susto', ...Object.keys(AJU)]) assert.ok(w.MODELOS[k]);
  const html = le('index.html'), ordem = [...html.matchAll(/src="src\/(\w+)\.js/g)].map(m => m[1]); assert.deepEqual(ordem, ['modelos', 'fases', 'tema', 'logica', 'tutorial', 'loja', 'progresso', 'som', 'cenario', 'animacoes', 'main']);
  for (const id of le('src/main.js').matchAll(/\$\('#([\w-]+)'\)/g)) assert.ok(html.includes(`id="${id[1]}"`), `#${id[1]} existe na página`);
});

test('som suave: sem timbre de chip, sem começar no volume cheio, tiro com limite', () => {
  const som = le('src/som.js'); for (const c of ["'square'", "'sawtooth'"]) assert.ok(!som.includes(c));
  assert.ok(!/gain\.setValueAtTime\((?!0\.0001)/.test(som)); assert.match(som, /lowpass/);  for (const m of som.matchAll(/vol: (0\.\d+)/g)) assert.ok(+m[1] <= 0.1);
});

test('tiros seguidos: só o primeiro faz som', () => {
  let sons = 0, agora = 1000; const no = () => new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 1 : k === 'getChannelData' ? () => [] : no(), set: () => true, apply: () => no() });
  class AudioContext { constructor() { this.currentTime = 0; this.sampleRate = 10; } createOscillator() { sons++; return no(); } } for (const k of ['createGain', 'createBiquadFilter', 'createDynamicsCompressor', 'createBuffer', 'createBufferSource']) AudioContext.prototype[k] = no;
  const w = {}; new Function('window', 'AudioContext', 'performance', le('src/som.js'))(w, AudioContext, { now: () => agora });
  w.Som.SOM.tiro(); agora += 50; w.Som.SOM.tiro(); assert.equal(sons, 1); agora += 200; w.Som.SOM.tiro(); assert.equal(sons, 2);
});
