// Regras de Batalha das Torres.  Rodar: node --test batalha-das-torres/tests/
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/logica.js');
const { joga } = require('./robo.js');
const roda = (J, s, dt = 1 / 30) => { for (let t = 0; t < s; t += dt) L.passo(J, dt); return J; };
// fase mínima: uma casa minha, um alvo neutro e um inimigo longe (para a partida não acabar), sem IA
function mini(nivelMeu = 20, nivelAlvo = 5, extra = []) {
  const J = L.nova(0); J.ias = []; J.calmo = false;      // fase 1 é o tutorial (calmo): aqui o inimigo joga
  J.predios = [[0, 4, 1, nivelMeu], [0, -2, 0, nivelAlvo], ...extra, [40, 40, 2, 1]].map(([x, z, dono, nivel, tipo], id) =>
    ({ id, tipo: tipo || 'casa', x, z, dono, nivel, wt: 1, max: 64, cresce: 0, tiro: 0, mira: 0 }));
  return J;
}

test('caminhos disponíveis: 1 abaixo de 10, 2 de 10 a 29, 3 a partir de 30', () => {
  assert.deepEqual([0, 9, 10, 29, 30, 64].map(L.vagas), [1, 1, 2, 2, 3, 3]);
});

test('tempo de crescer segue a curva da casa', () => {
  assert.ok(Math.abs(L.tempoCrescer(5) - 3.23) < 0.01);
  assert.ok(Math.abs(L.tempoCrescer(15) - (0.9 / Math.SQRT2 + 1) * 1.7) < 1e-9);
  assert.ok(L.tempoCrescer(35) < L.tempoCrescer(15));
});

test('casa só cresce sem caminho saindo; neutro não cresce', () => {
  const J = mini(20, 5);
  roda(J, 6.5);
  assert.equal(J.predios[0].nivel, 22, 'cresce ~1 nível a cada 2,8 s');
  assert.equal(J.predios[1].nivel, 5, 'neutro parado');
  L.cria(J, 0, 1);
  const n = J.predios[0].nivel; roda(J, 6);
  assert.equal(J.predios[0].nivel, n, 'mandando tropas não cresce');
});

test('mandar tropa não gasta nível; tropa que chega derruba o neutro e captura', () => {
  const J = mini(20, 3);
  L.cria(J, 0, 1); roda(J, 8);
  assert.equal(J.predios[0].nivel, 20);
  assert.equal(J.predios[1].dono, L.JOGADOR);
  assert.ok(J.eventos.some(e => e.tipo === 'captura' && e.id === 1));
});

test('tropa que chega em prédio do mesmo dono reforça', () => {
  const J = mini(20, 5); J.predios[1].dono = L.JOGADOR;
  L.cria(J, 0, 1); roda(J, 6);
  assert.ok(J.predios[1].nivel > 5);
});

test('envio fica mais rápido com o nível e cada caminho extra divide (UpdateSpawnWarriorTime)', () => {
  const p = { dono: L.JOGADOR, nivel: 10 }, q = { dono: L.JOGADOR, nivel: 40 };
  assert.ok(L.intervaloEnvio(q, 1) < L.intervaloEnvio(p, 1));
  assert.ok(Math.abs(L.intervaloEnvio(p, 2) / L.intervaloEnvio(p, 1) - 1.3) < 1e-9);
});

test('sem vaga não cria caminho novo (nem quebra o antigo nem a estrada de volta)', () => {
  const J = mini(5, 3, [[3, 0, 0, 3]]);
  L.cria(J, 0, 1);
  assert.equal(L.cria(J, 0, 2), null);
  assert.equal(L.semVaga(J, J.predios[0]), true);
  assert.deepEqual(J.caminhos.map(c => c.para), [1], 'o caminho antigo continua');
  L.corta(J, J.caminhos[0], 0); L.cria(J, 0, 2);
  assert.deepEqual(J.caminhos.map(c => c.para), [2], 'depois de cortar, libera a vaga');
  // casa cheia puxando contra uma estrada que vem até ela: não pode perder a estrada de volta
  J.predios[1].dono = L.JOGADOR; L.cria(J, 1, 0);
  assert.equal(L.cria(J, 0, 1), null);
  assert.deepEqual(J.caminhos.map(c => [c.de, c.para]).sort(), [[0, 2], [1, 0]], 'nada foi cortado');
});

test('evento "vaga" sai quando a casa ganha mais uma estrada (10 e 30), mesmo pulando níveis', () => {
  const J = mini(8, 3); J.predios[1].dono = L.JOGADOR;
  const c = L.cria(J, 0, 1); J.predios[0].nivel = 8;
  L.__chega(J, { dono: L.JOGADOR, atk: 3, para: 0, de: 1, volta: false });   // 8 → 11
  assert.deepEqual(J.eventos.filter(e => e.tipo === 'vaga').map(e => [e.id, e.vagas]), [[0, 2]]);
  J.eventos.length = 0; J.predios[0].nivel = 29;
  L.__chega(J, { dono: L.JOGADOR, atk: 1, para: 0, de: 1, volta: false });
  assert.deepEqual(J.eventos.filter(e => e.tipo === 'vaga').map(e => e.vagas), [3]);
  assert.ok(c);
});

test('puxar ao contrário de uma estrada própria inverte o sentido', () => {
  const J = mini(5, 3, [[3, 0, 0, 3]]);
  L.cria(J, 0, 2); J.predios[2].dono = L.JOGADOR; L.cria(J, 2, 0);
  assert.deepEqual(J.caminhos.map(c => [c.de, c.para]), [[2, 0]]);
});

test('cortar o caminho faz as tropas de antes do corte voltarem para casa', () => {
  const J = mini(20, 30);
  const c = L.cria(J, 0, 1); roda(J, 2);
  const n = J.tropas.length; assert.ok(n > 0);
  L.corta(J, c, 0.99);
  assert.ok(J.tropas.every(t => t.volta));
  roda(J, 5);
  assert.equal(J.tropas.length, 0);
  assert.ok(J.predios[0].nivel > 20, 'quem voltou soma na casa');
});

test('estrada não passa por dentro nem raspando em outro prédio (tamanho desenhado: base ~0,9 de raio)', () => {
  // casa no meio, 0,85 ao lado da linha reta: no 3D a base dela cobre a estrada
  const J = mini(20, 5, [[0.85, 1, 0, 5], [0.6, 1, 0, 3, 'torre']]);
  J.predios.splice(3, 1);                              // só a casa do meio (a torre entra no 2º caso)
  assert.equal(L.cria(J, 0, 1), null, 'casa a 0,85 da linha bloqueia');
  const K = mini(20, 5, [[1.2, 1, 0, 5]]);
  assert.ok(L.cria(K, 0, 1), 'casa a 1,2 da linha não bloqueia');
  const T = mini(20, 5, [[0.65, 1, 0, 3, 'torre']]);
  assert.equal(L.cria(T, 0, 1), null, 'torre a 0,65 da linha bloqueia');
});

test('não dá para criar caminho atravessando pedra nem a partir de prédio alheio ou torre', () => {
  const J = mini(20, 5, [[0, 0, 1, 5, 'torre']]);
  J.pedras = [{ x: 0, z: 1, r: 0.6 }];
  assert.equal(L.cria(J, 0, 1), null);
  assert.equal(L.cria(J, 1, 0), null);
  assert.equal(L.cria(J, 2, 1), null);
});

test('tropas inimigas que se encontram se anulam', () => {
  const J = mini(20, 20); J.predios[1].dono = 2;
  L.cria(J, 0, 1); L.cria(J, 1, 0, 2); roda(J, 2.5);
  assert.ok(J.eventos.some(e => e.tipo === 'briga'));
});

test('torre com dono atira na tropa inimiga dentro do raio; neutra não atira', () => {
  const J = mini(20, 50, [[1, 1, 2, 10, 'torre']]); J.predios[1].dono = 2;
  L.cria(J, 0, 1); roda(J, 4);
  assert.ok(J.eventos.some(e => e.tipo === 'tiro'));
  const K = mini(20, 50, [[1, 1, 0, 10, 'torre']]);
  L.cria(K, 0, 1); roda(K, 4);
  assert.ok(!K.eventos.some(e => e.tipo === 'tiro'));
});

test('alcance da torre cresce por estágio: 1,6 abaixo de 10, 2,2 de 10 a 29, 2,8 de 30 a 63 e 3,4 no máximo', () => {
  const t = n => L.raioTorre({ tipo: 'torre', nivel: n, max: 64 });
  assert.deepEqual([0, 9, 10, 29, 30, 63, 64].map(t), [1.6, 1.6, 2.2, 2.2, 2.8, 2.8, 3.4]);
  assert.deepEqual([9, 10, 30, 64].map(n => L.estagioTorre({ nivel: n, max: 64 })), [0, 1, 2, 3]);
});

test('torre sem tropa inimiga por perto atira no prédio inimigo ao alcance e tira nível (sem capturar)', () => {
  // torre minha nível 30 (alcance 2,8) em (3,0); casa inimiga nível 3 a 2,5 dela; neutro a 2 dela não apanha
  const J = mini(20, 7, [[3, 0, 1, 30, 'torre'], [3, -2.5, 2, 3], [5, 0, 0, 6]]);
  roda(J, 8);
  assert.ok(J.eventos.some(e => e.tipo === 'tiroPredio' && e.id === 2 && e.alvo === 3), 'atirou na casa inimiga');
  assert.equal(J.predios[3].nivel, 0, 'tirou nível até zerar');
  assert.equal(J.predios[3].dono, 2, 'tiro não captura: precisa de tropa');
  assert.equal(J.predios[4].nivel, 6, 'neutro não apanha');
  assert.ok(J.predios[0].nivel > 20, 'o meu não apanha');
});

test('torre prefere a tropa inimiga ao prédio; prédio fora do alcance não apanha', () => {
  const J = mini(20, 7, [[3, 0, 1, 5, 'torre'], [3, -2.5, 2, 9]]);  // nível 5: alcance 1,6, casa a 2,5
  roda(J, 6);
  assert.ok(J.predios[3].nivel >= 9, 'não perdeu nível (ela até cresce)');
  const K = mini(20, 7, [[3, 0, 1, 30, 'torre'], [3, -2.5, 2, 9]]);
  K.tropas.push({ id: 900, c: -1, de: 3, para: 0, dono: 2, tipo: 1, hp: 50, atk: 1, vel: 0, ax: 3.5, az: 0, bx: 3.5, bz: 5, len: 5, s: 0.01, volta: false, ox: 0, oz: 0 });
  roda(K, 3);
  assert.ok(K.predios[3].nivel >= 9, 'com tropa inimiga no círculo, a torre cuida dela');
  assert.ok(K.tropas[0].hp < 50);
});

test('torre que passa de estágio avisa "alcance" (para a evolução na tela)', () => {
  const J = mini(20, 7, [[3, 0, 1, 9, 'torre']]);
  L.__chega(J, { dono: L.JOGADOR, atk: 1, para: 2, de: 0, volta: false });
  assert.deepEqual(J.eventos.filter(e => e.tipo === 'alcance').map(e => [e.id, e.estagio]), [[2, 1]]);
});

test('artilharia: mira só prédio inimigo ao alcance; lança míssil em arco que tira nível e acerta tropas perto (sem capturar)', () => {
  // canhão meu em (3,2); casa inimiga nível 12 em (3,-3) a 5 dele; neutro em (-3,2)
  const J = mini(20, 7, [[3, 2, 1, 10, 'canhao'], [3, -3, 2, 12], [-3, 2, 0, 5]]);
  assert.equal(L.mira(J, 2, 4), false, 'neutro não');
  assert.equal(L.mira(J, 2, 0), false, 'o meu não');
  assert.equal(L.mira(J, 2, 40), false, 'inexistente não');
  assert.equal(L.mira(J, 2, 3), true);
  J.tropas.push({ id: 900, c: -1, de: 3, para: 0, dono: 2, tipo: 1, hp: 1, atk: 1, vel: 0, ax: 3.2, az: -2.6, bx: 3.2, bz: 5, len: 7.6, s: 0.01, volta: false, ox: 0, oz: 0 });
  roda(J, L.ARTILHARIA.tiro + L.ARTILHARIA.voo + 0.3);
  assert.ok(J.eventos.some(e => e.tipo === 'missil' && e.id === 2 && e.alvo === 3));
  assert.ok(J.eventos.some(e => e.tipo === 'explode'));
  assert.ok(J.predios[3].nivel <= 12 - L.ARTILHARIA.dano + 1, 'tirou nível (a casa cresce um pouco no meio tempo)');
  assert.ok(!J.tropas.some(t => t.id === 900), 'a tropa perto da explosão morreu');
  roda(J, 40);
  assert.equal(J.predios[3].dono, 2, 'míssil não captura'); assert.ok(J.predios[3].nivel <= 1, 'fica no chão (cresce 1 e apanha de novo)');
});

test('artilharia: fora do alcance não mira; neutra não atira; capturada perde a mira', () => {
  const J = mini(20, 7, [[3, 2, 1, 10, 'canhao'], [3, 2 - L.ARTILHARIA.alcance - 0.5, 2, 12]]);
  assert.equal(L.mira(J, 2, 3), false);
  const K = mini(20, 7, [[3, 2, 0, 10, 'canhao'], [3, -2, 2, 12]]);
  K.predios[2].alvo = 3; roda(K, 8);
  assert.ok(!K.eventos.some(e => e.tipo === 'missil'), 'canhão neutro não atira');
  const M = mini(20, 7, [[3, 2, 1, 1, 'canhao'], [3, -2, 2, 12]]);
  L.mira(M, 2, 3);
  L.__chega(M, { dono: 2, atk: 3, para: 2, de: 3, volta: false });
  assert.equal(M.predios[2].dono, 2); assert.equal(M.predios[2].alvo, null, 'capturado: mira zerada');
});

test('IA mira o canhão dela sozinha no prédio do jogador mais perto', () => {
  const J = mini(20, 7, [[3, 0, 2, 10, 'canhao']]); J.predios[3].x = 3; J.predios[3].z = -3; J.predios[3].nivel = 30;
  J.ias = [{ dono: 2, ad: 0, rmin: 0.5, rmax: 0.5, prox: 0 }];
  roda(J, 1);
  assert.equal(J.predios[2].alvo, 0);
});

test('avião: estrada da base aérea passa por cima de prédio e pedra; não briga com tropa de chão; torre derruba', () => {
  const J = mini(20, 30, [[0, 1, 0, 3], [3, 0, 2, 64, 'torre']]); J.predios[0].wt = 4;
  J.pedras = [{ x: 0, z: 2.5, r: 0.6 }];
  assert.ok(L.cria(J, 0, 1), 'atravessa o neutro e a pedra');
  J.tropas.push({ id: 900, c: -1, de: 1, para: 0, dono: 2, tipo: 1, hp: 1, atk: 1, vel: 2, ax: 0, az: -1, bx: 0, bz: 3, len: 4, s: 0.01, volta: false, ox: 0, oz: 0 });
  roda(J, 1.2);
  assert.ok(J.tropas.some(t => t.tipo === 3), 'saiu avião');
  assert.equal(L.TROPA[3].hp, 1);
  assert.ok(!J.eventos.some(e => e.tipo === 'briga'), 'avião passa por cima da tropa');
  roda(J, 4);
  assert.ok(J.eventos.some(e => e.tipo === 'tiro' && e.id === 3), 'a torre atira no avião');
});

test('base aérea cheia não repassa soldado nem tanque (só avião voa por cima): a tropa some', () => {
  const J = mini(20, 64, [[0, -6, 0, 5]]); J.predios[1].dono = L.JOGADOR; J.predios[1].wt = 4;
  assert.ok(L.cria(J, 1, 2));
  const n = J.tropas.length;
  L.__chega(J, { dono: L.JOGADOR, atk: 1, para: 1, de: 0, volta: false, tipo: 1, hp: 1, vel: 2 });
  assert.equal(J.tropas.length, n, 'soldado não passa pela pista');
  L.__chega(J, { dono: L.JOGADOR, atk: 2, para: 1, de: 0, volta: false, tipo: 3, hp: 1, vel: 3 });
  assert.equal(J.tropas.length, n + 1, 'avião passa');
});

test('bala de torre em prédio que mudou de dono no caminho não tira nível', () => {
  const J = mini(20, 7, [[3, 0, 1, 30, 'torre'], [3, -2.5, 2, 9]]);
  J.balas.push({ id: 999, predio: 3, dono: 1, x: 3, z: 0, y: 1.1 });
  J.predios[3].dono = L.JOGADOR;
  roda(J, 0.5);
  assert.ok(J.predios[3].nivel >= 9);
});

test('artilharia não gasta míssil em alvo no nível 0; a IA troca para outro alvo vivo', () => {
  const J = mini(20, 7, [[3, 2, 1, 10, 'canhao'], [3, -2, 2, 0]]);
  L.mira(J, 2, 3); J.predios[3].cresce = -999;            // não cresce durante o teste
  roda(J, L.ARTILHARIA.tiro * 2);
  assert.ok(!J.eventos.some(e => e.tipo === 'missil'), 'sem míssil em prédio zerado');
  const K = mini(20, 7, [[3, 0, 2, 10, 'canhao'], [3, 3, 1, 0], [0, 3.5, 1, 20]]);
  K.predios[2].alvo = 3; K.ias = [{ dono: 2, ad: 0, rmin: 0.5, rmax: 0.5, prox: 0 }];
  roda(K, 1);
  assert.notEqual(K.predios[2].alvo, 3, 'largou o alvo zerado');
});

test('IA ataca com todas as casas livres na mesma rodada', () => {
  const J = mini(20, 5, [[-3, -3, 2, 20], [3, -3, 2, 20], [0, 0, 0, 3]]);
  J.ias = [{ dono: 2, ad: 0, rmin: 99, rmax: 99, prox: 0 }];
  roda(J, 0.1);
  const deIA = J.caminhos.filter(c => c.dono === 2).map(c => c.de).sort();
  assert.deepEqual([...new Set(deIA)], [2, 3], 'as duas casas abriram estrada na mesma decisão');
});

test('curva de dificuldade sobe devagar no meio e chega ao mesmo topo na fase 100', () => {
  assert.ok(L.gera(30, 0).d < 0.55, 'fase 30 mais leve que a reta antiga (0,75)');
  assert.ok(L.gera(50, 0).d < 1.0);
  assert.ok(Math.abs(L.gera(100, 0).d - 2.4) < 1e-9, 'topo igual');
});

test('ajuda: cada uma uma vez por mundo; alvo inválido não gasta', () => {
  const J = mini(20, 7, [[3, -3, 2, 30]]);
  assert.deepEqual(J.ajudas, { bomba: true, reforco: true, congela: true });
  assert.equal(L.ajuda(J, 'bomba', 1), false, 'neutro não é alvo de bombardeio');
  assert.equal(L.ajuda(J, 'bomba', 0), false, 'o meu também não');
  assert.equal(L.ajuda(J, 'xyz'), false);
  assert.equal(J.ajudas.bomba, true, 'tentativa inválida não gasta');
  assert.equal(L.ajuda(J, 'reforco'), true);
  assert.equal(J.ajudas.reforco, false);
  assert.equal(L.ajuda(J, 'reforco'), false, 'a mesma ajuda não repete');
  assert.equal(L.ajuda(J, 'congela'), true, 'outra ajuda ainda vale na mesma fase');
  assert.deepEqual(J.usadas, ['reforco', 'congela'], 'a fase anota o que gastou (o jogo guarda ao vencer)');
});

test('ajuda: a que já foi gasta neste mundo começa a fase indisponível', () => {
  const J = L.nova(12, 1, undefined, { bomba: true, reforco: false, congela: true });
  assert.equal(L.ajuda(J, 'reforco'), false);
  assert.equal(L.ajuda(J, 'congela'), true);
});

test('ajuda bombardeio: avião cruza e tira metade do nível do prédio inimigo e mata tropas perto', () => {
  const J = mini(20, 7, [[3, -3, 2, 30]]);
  J.predios[2].cresce = -99;                                   // sem crescer durante o voo
  const tropa = (id, dono, ax, az) => ({ id, c: -1, de: 2, para: 0, dono, tipo: 1, hp: 1, atk: 1, vel: 0, ax, az, bx: ax, bz: 4, len: 4 - az, s: 0.01, volta: false, ox: 0, oz: 0 });
  J.tropas.push(tropa(900, 2, 3.3, -2.5), tropa(901, 1, 2.6, -2.6), tropa(902, 2, 3, 0.5));
  assert.equal(L.ajuda(J, 'bomba', 2), true);
  assert.ok(J.eventos.some(e => e.tipo === 'bombardeio' && e.alvo === 2));
  roda(J, L.AJUDA.voo + 0.1);
  assert.ok(J.eventos.some(e => e.tipo === 'bomba'));
  assert.equal(J.predios[2].nivel, 15, 'metade');
  assert.equal(J.predios[2].dono, 2, 'não captura');
  assert.ok(!J.tropas.some(t => t.id === 900), 'tropa inimiga perto morreu');
  assert.ok(J.tropas.some(t => t.id === 901), 'tropa minha perto sobrevive');
  assert.ok(J.tropas.some(t => t.id === 902), 'tropa inimiga longe sobrevive');
});

test('ajuda bombardeio: se o alvo deixou de ser inimigo durante o voo, a ajuda volta', () => {
  const J = mini(20, 7, [[3, -3, 2, 30]]);
  assert.equal(L.ajuda(J, 'bomba', 2), true);
  J.predios[2].dono = 1;
  roda(J, L.AJUDA.voo + 0.1);
  assert.equal(J.ajudas.bomba, true, 'ajuda devolvida');
  assert.deepEqual(J.usadas, [], 'e não conta como gasta');
  assert.equal(J.predios[2].nivel, 30, 'nada perdido');
  assert.ok(J.eventos.some(e => e.tipo === 'bomba' && e.perdida));
});

test('ajuda: não usa depois que a partida acabou', () => {
  const J = mini(20, 7); J.estado = 'venceu';
  assert.equal(L.ajuda(J, 'reforco'), false);
});

test('ajuda reforço: todas as casas do jogador ganham +10 na hora', () => {
  const J = mini(20, 7, [[-3, 4, 1, 50]]);
  L.ajuda(J, 'reforco');
  assert.equal(J.predios[0].nivel, 30); assert.equal(J.predios[2].nivel, 60);
  assert.equal(J.predios[1].nivel, 7, 'neutro não ganha');
});

test('ajuda congelar: por 8 s inimigo não produz, não anda, não atira e a IA não pensa', () => {
  const J = mini(20, 7, [[3, -3, 2, 30], [1.5, 3.5, 2, 30, 'torre'], [-3, -3, 2, 30, 'canhao']]);
  J.predios[4].alvo = 0;                                         // artilharia inimiga mirando o meu castelo
  J.ias = [{ dono: 2, ad: 0, rmin: 0.5, rmax: 0.5, prox: 0 }];
  J.tropas.push({ id: 901, c: -1, de: 0, para: 1, dono: 1, tipo: 1, hp: 1, atk: 1, vel: 0, ax: 1.5, az: 2.5, bx: 1.5, bz: -2, len: 4.5, s: 0.01, volta: false, ox: 0, oz: 0 });
  J.tropas.push({ id: 900, c: -1, de: 2, para: 0, dono: 2, tipo: 1, hp: 1, atk: 1, vel: 2, ax: 3, az: -2, bx: 3, bz: 4, len: 6, s: 0.5, volta: false, ox: 0, oz: 0 });
  assert.equal(L.ajuda(J, 'congela'), true);
  const nivel = J.predios[2].nivel;
  roda(J, L.AJUDA.congela - 0.2);
  assert.equal(J.tropas.find(t => t.id === 900).s, 0.5, 'tropa inimiga parada');
  assert.ok(!J.caminhos.some(c => c.dono === 2), 'IA não decidiu nada');
  assert.equal(J.predios[2].nivel, nivel, 'casa inimiga não cresce');
  assert.ok(!J.eventos.some(e => /^tiro/.test(e.tipo) && e.id === 3), 'torre inimiga não atira (com tropa minha no alcance)');
  assert.ok(!J.eventos.some(e => e.tipo === 'missil' && e.id === 4), 'artilharia inimiga não atira');
  roda(J, 1.3);                                                  // um intervalo de tiro da torre (~1 s)
  assert.ok(J.tropas.find(t => t.id === 900).s > 0.5, 'depois dos 8 s volta a andar');
  assert.ok(J.eventos.some(e => e.tipo === 'tiro' && e.id === 3), 'e a torre volta a atirar');
  roda(J, 4);
  assert.ok(J.eventos.some(e => e.tipo === 'missil' && e.id === 4), 'e a artilharia também');
});

test('no máximo 30 tropas de uma casa na rua', () => {
  const J = mini(64, 64, [[0, -8, 0, 64]]); J.predios[1].z = -30;
  J.predios[2].z = -30; J.predios[2].x = 6;
  L.cria(J, 0, 1); L.cria(J, 0, 2); roda(J, 12);
  assert.equal(J.tropas.filter(t => t.de === 0).length, 30, 'chega a 30 e para');
});

test('multiplicador de envio: jogador 1,7 (sc); IA 1,53 (balanceamento documentado no README)', () => {
  const j = L.intervaloEnvio({ dono: L.JOGADOR, nivel: 0 }, 1), ia = L.intervaloEnvio({ dono: 2, nivel: 0 }, 1);
  const base = 60 / 60.5;                            // nível mínimo 1 na fórmula
  assert.ok(Math.abs(j - base / 1.7) < 1e-9 && Math.abs(ia - base / 1.53) < 1e-9);
});

test('prédio capturado perde os caminhos que saíam dele; nível 0 ainda não troca de dono', () => {
  const J = mini(20, 1); J.predios[1].dono = 2;
  L.cria(J, 1, 0, 2);
  assert.equal(J.caminhos.length, 1);
  const t = { dono: L.JOGADOR, atk: 1, para: 1, de: 0, volta: false };
  L.__chega(J, t);
  assert.deepEqual([J.predios[1].dono, J.predios[1].nivel], [2, 0], 'nível 0 continua do dono');
  L.__chega(J, t);
  assert.deepEqual([J.predios[1].dono, J.predios[1].nivel], [L.JOGADOR, 1]);
  assert.equal(J.caminhos.length, 0, 'o caminho da IA foi destruído');
});

test('tropas de quem perdeu todos os prédios somem e não ressuscitam a partida', () => {
  const J = mini(20, 2, [[3, 0, 2, 30]]);           // a IA (dono 2) manda tropas no neutro
  J.predios.pop();                                    // tira o inimigo distante do mini
  L.cria(J, 2, 1, 2); roda(J, 1.5);
  assert.ok(J.tropas.some(t => t.dono === 2));
  J.predios[2].dono = L.JOGADOR;                       // o jogador toma a última casa da IA
  roda(J, 0.1);
  assert.ok(!J.tropas.some(t => t.dono === 2));
  assert.equal(J.estado, 'venceu');
  assert.equal(J.predios[1].dono, 0);
});

const FEITAS = L.FEITAS;
for (let f = 1; f < FEITAS; f++)                      // a fase 1 (tutorial) tem teste próprio
  test(`fase ${f + 1} (${L.FASES[f].nome}): dá para vencer e parado perde`, () => {
    const ganhou = [1, 2, 3, 4].filter(s => joga(L.nova(f, s)).estado === 'venceu').length;
    assert.ok(ganhou >= 2, `robô venceu ${ganhou} de 4`);       // o robô é mais fraco que uma pessoa
    const J = L.nova(f, 1); roda(J, 600, 1 / 20);
    assert.equal(J.estado, 'perdeu', 'sem jogar, a IA toma tudo');
  });

test('há 100 fases; as geradas são sempre iguais, cabem na ilha e não se sobrepõem', () => {
  assert.equal(L.FASES.length, L.TOTAL); assert.equal(L.TOTAL, 100);
  for (let n = FEITAS + 1; n <= L.TOTAL; n++) {
    const F = L.FASES[n - 1];
    assert.ok(F.gerada, `fase ${n} é gerada`);
    assert.deepEqual(F, L.gera(n, L.VARIANTES[n - FEITAS - 1]), 'a fase do jogo é o gerador com a variante da tabela');
    assert.ok(F.p.some(q => q[3] === L.JOGADOR), `fase ${n} tem castelo do jogador`);
    for (const dono of Object.keys(F.ia)) assert.ok(F.p.some(q => q[3] === +dono && q[0] === 'c'), `fase ${n}: IA ${dono} tem casa`);
    for (const [, x, z, , , wt] of F.p) assert.ok(Math.abs(x) <= 4 && (wt === 5 ? Math.abs(z) === L.PORTO.borda : z >= -6.6 && z <= 6.2), `fase ${n}: prédio fora da ilha em ${x},${z}`);   // porto fica na borda, encostado no mar
    for (let i = 0; i < F.p.length; i++) for (let j = i + 1; j < F.p.length; j++)
      assert.ok(Math.hypot(F.p[i][1] - F.p[j][1], F.p[i][2] - F.p[j][2]) >= 2.29, `fase ${n}: prédios colados`);
  }
});

test('tabela de variantes: uma por fase gerada, todas conferidas (inteiro >= 0)', () => {
  assert.equal(L.VARIANTES.length, L.TOTAL - FEITAS);
  for (const v of L.VARIANTES) assert.ok(Number.isInteger(v) && v >= 0, `variante inválida: ${v}`);
});

test('a dificuldade das fases do jogo sobe (IA pensa mais rápido e inimigos mais fortes)', () => {
  const forca = n => L.FASES[n - 1].p.filter(q => q[3] >= 2).reduce((s, q) => s + q[4], 0);
  const pensa = n => Object.values(L.FASES[n - 1].ia)[0][2];
  const media = (a, b, f) => { let s = 0; for (let n = a; n <= b; n++) s += f(n); return s / (b - a + 1); };
  assert.ok(media(90, 100, forca) > media(9, 19, forca) * 1.5, 'inimigos mais fortes no fim');
  assert.ok(media(90, 100, pensa) < media(9, 19, pensa), 'IA mais rápida no fim');
});

// amostra das fases geradas (o script tools/escolhe-fases.js confere todas): o robô vence e quem fica parado perde
// TODAS_AS_FASES=1 confere as 92 (uns 3 min); sem ela, a amostra
const amostra = process.env.TODAS_AS_FASES ? Array.from({ length: L.TOTAL - FEITAS }, (_, i) => FEITAS + 1 + i) : [10, 20, 30, 45, 60, 75, 90, 100];
for (const n of amostra)
  test(`fase gerada ${n} (${L.FASES[n - 1].nome}): dá para vencer e parado perde`, () => {
    const precisa = n <= 30 ? 2 : 1;
    const ganhou = [1, 2, 3, 4].filter(s => joga(L.nova(n - 1, s)).estado === 'venceu').length;
    assert.ok(ganhou >= precisa, `robô venceu ${ganhou} de 4`);
    const J = L.nova(n - 1, 1); roda(J, 600, 1 / 60);
    assert.equal(J.estado, 'perdeu', 'sem jogar, a IA toma tudo');
  });

test('repasse: castelo no máximo deixa a tropa amiga passar direto, mais rápida, pela estrada dele', () => {
  const J = mini(20, 64, [[0, -6, 0, 5]]); J.predios[1].dono = L.JOGADOR;
  L.cria(J, 1, 2);                                     // o castelo cheio (64) tem estrada para o neutro
  J.eventos.length = 0;
  const antes = J.tropas.length;
  L.__chega(J, { dono: L.JOGADOR, atk: 1, para: 1, de: 0, volta: false, tipo: 1, hp: 1, vel: L.TROPA[1].vel });
  assert.equal(J.predios[1].nivel, 64, 'continua no máximo');
  const nova = J.tropas.slice(antes);
  assert.equal(nova.length, 1, 'a tropa seguiu viagem');
  assert.equal(nova[0].de, 1); assert.equal(nova[0].para, 2);
  assert.ok(nova[0].vel > L.TROPA[1].vel, 'repassada anda mais rápido');
  assert.ok(J.eventos.some(e => e.tipo === 'repasse' && e.id === 1));
});

test('repasse alterna entre as estradas do castelo cheio; sem estrada, a tropa some (sem reserva)', () => {
  const J = mini(20, 64, [[-3, -4, 0, 5], [3, -4, 0, 5]]); J.predios[1].dono = L.JOGADOR;
  L.cria(J, 1, 2); L.cria(J, 1, 3);
  const t = () => ({ dono: L.JOGADOR, atk: 1, para: 1, de: 0, volta: false, tipo: 1, hp: 1, vel: L.TROPA[1].vel });
  const n0 = J.tropas.length; L.__chega(J, t()); L.__chega(J, t());
  assert.deepEqual(J.tropas.slice(n0).map(q => q.para).sort(), [2, 3]);
  const K = mini(20, 64); K.predios[1].dono = L.JOGADOR;
  L.__chega(K, t());
  assert.equal(K.tropas.length, 0); assert.equal(K.predios[1].nivel, 64);
  assert.ok(!K.eventos.some(e => e.tipo === 'repasse'), 'sem estrada não repassa');
});

test('evento "maximo" sai quando o castelo chega no 64', () => {
  const J = mini(20, 63); J.predios[1].dono = L.JOGADOR;
  L.__chega(J, { dono: L.JOGADOR, atk: 2, para: 1, de: 0, volta: false });
  assert.equal(J.predios[1].nivel, 64);
  assert.deepEqual(J.eventos.filter(e => e.tipo === 'maximo').map(e => e.id), [1]);
});

test('repasse com rua cheia: a tropa some (sem reserva) e não trava a produção do castelo cheio', () => {
  const J = mini(20, 64, [[0, -30, 0, 5]]); J.predios[1].dono = L.JOGADOR;
  L.cria(J, 1, 2);
  const t = () => ({ dono: L.JOGADOR, atk: 1, para: 1, de: 0, volta: false, tipo: 1, hp: 1 });
  for (let i = 0; i < 60; i++) L.__chega(J, t());
  assert.equal(J.tropas.filter(q => q.de === 1 && q.turbo).length, L.CASA.maxRepasse, 'rua de repasse tem teto');
  assert.equal(J.tropas.filter(q => q.turbo).length, L.CASA.maxRepasse, 'o resto some: nenhuma tropa extra');
  assert.equal(J.predios[1].nivel, 64, 'e o nível não muda');
  const n = J.tropas.filter(q => q.de === 1 && !q.turbo).length;
  roda(J, 2);
  assert.ok(J.tropas.filter(q => q.de === 1 && !q.turbo).length > n, 'a produção própria continua');
});

test('tropa repassada não some depois de vários castelos (efeito bola de neve)', () => {
  const J = mini(64, 64, [[3, 1, 1, 64]]); J.predios[1].dono = L.JOGADOR;
  L.cria(J, 0, 1); L.cria(J, 1, 2); L.cria(J, 2, 0);
  let t = { dono: L.JOGADOR, atk: 1, para: 1, de: 0, volta: false, tipo: 1, hp: 1 };
  let saltos = 0;
  while (saltos < 10) {
    const antes = J.tropas.length; L.__chega(J, t);
    if (J.tropas.length === antes) break;
    t = J.tropas[J.tropas.length - 1]; J.tropas.pop(); saltos++;
  }
  assert.equal(saltos, 10);
});

test('tropa que volta (corte) para um castelo cheio também é repassada', () => {
  const J = mini(64, 5, [[4, -4, 0, 5]]);
  L.cria(J, 0, 2);
  const n = J.tropas.length;
  L.__chega(J, { dono: L.JOGADOR, atk: 1, para: 1, de: 0, volta: true, tipo: 1, hp: 1 });
  assert.equal(J.tropas.length, n + 1);
  assert.equal(J.predios[0].nivel, 64);
});

test('tanque atira de longe em tropa inimiga e não atira em amiga', () => {
  const J = mini(20, 50, [[3, 0, 2, 50]]); J.predios[1].dono = 2;
  const tanque = { id: 900, c: -1, de: 0, para: 1, dono: L.JOGADOR, tipo: 2, hp: 2, atk: 2, vel: 0, ax: 0, az: 0, bx: 0, bz: -5, len: 5, s: 0.01, volta: false, ox: 0, oz: 0 };
  const inimigo = { id: 901, c: -1, de: 1, para: 0, dono: 2, tipo: 1, hp: 1, atk: 1, vel: 0, ax: 1.0, az: 0, bx: 1.0, bz: 5, len: 5, s: 0.01, volta: false, ox: 0, oz: 0 };
  const amigo = { ...inimigo, id: 902, dono: L.JOGADOR, ax: -1.0, bx: -1.0 };
  J.tropas.push(tanque, inimigo, amigo);
  roda(J, L.TANQUE.tiro + 0.6);
  assert.ok(J.eventos.some(e => e.tipo === 'tiroTanque'), 'o tanque atirou');
  assert.ok(!J.tropas.some(t => t.id === 901), 'o inimigo morreu');
  assert.ok(J.tropas.some(t => t.id === 902), 'o amigo continua');
});

const tq = (id, x, dono, hp = 2) => ({ id, c: -1, de: 0, para: 1, dono, tipo: 2, hp, atk: 2, vel: 0, ax: x, az: 0, bx: x, bz: -5, len: 5, s: 0.01, volta: false, ox: 0, oz: 0 });
const alvo = (id, x, hp) => ({ id, c: -1, de: 1, para: 0, dono: 2, tipo: 1, hp, atk: 1, vel: 0, ax: x, az: 0, bx: x, bz: 5, len: 5, s: 0.01, volta: false, ox: 0, oz: 0 });

test('tanque mira a tropa inimiga mais próxima e respeita a cadência', () => {
  const J = mini(20, 50); J.predios[1].dono = 2;
  J.tropas.push(tq(900, 0, L.JOGADOR), alvo(901, 1.2, 100), alvo(902, 0.8, 100));
  roda(J, L.TANQUE.tiro * 3 + 0.05);
  const tiros = J.eventos.filter(e => e.tipo === 'tiroTanque');
  assert.equal(tiros.length, 3, 'um tiro a cada ' + L.TANQUE.tiro + ' s, sem rajada');
  assert.ok(J.tropas.find(t => t.id === 902).hp < 100, 'acertou a mais próxima');
  assert.equal(J.tropas.find(t => t.id === 901).hp, 100, 'a mais longe ficou intacta');
});

test('tanque não atira em tropa já morta', () => {
  const J = mini(20, 50); J.predios[1].dono = 2;
  J.tropas.push(tq(900, 0, L.JOGADOR), alvo(901, 0.8, 0));
  roda(J, L.TANQUE.tiro * 2);
  assert.ok(!J.eventos.some(e => e.tipo === 'tiroTanque'));
});

test('tanque fora do alcance não atira', () => {
  const J = mini(20, 50); J.predios[1].dono = 2;
  J.tropas.push({ id: 900, c: -1, de: 0, para: 1, dono: L.JOGADOR, tipo: 2, hp: 2, atk: 2, vel: 0, ax: 0, az: 0, bx: 0, bz: -5, len: 5, s: 0.01, volta: false, ox: 0, oz: 0 },
    { id: 901, c: -1, de: 1, para: 0, dono: 2, tipo: 1, hp: 1, atk: 1, vel: 0, ax: L.TANQUE.alcance + 1, az: 0, bx: L.TANQUE.alcance + 1, bz: 5, len: 5, s: 0.01, volta: false, ox: 0, oz: 0 });
  roda(J, L.TANQUE.tiro * 2);
  assert.ok(!J.eventos.some(e => e.tipo === 'tiroTanque'));
});

test('fase 1 é o tutorial: inimigo parado e sem IA até a hora da luta', () => {
  assert.equal(L.FASES[0].tutorial, true);
  const J = L.nova(0, 1), inimigo = J.predios.find(p => p.dono === 2), nivel = inimigo.nivel;
  assert.equal(J.calmo, true); assert.equal(J.ias.length, 0);
  roda(J, 20);
  assert.equal(inimigo.nivel, nivel, 'inimigo não cresce nem ataca enquanto ensina');
  assert.ok(!J.caminhos.some(c => c.dono === 2));
});

test('tutorial: crescer mais rápido quando o jogo pede (esperar o nível 10)', () => {
  const lento = mini(3, 5), rapido = mini(3, 5); rapido.cresceX = 3;
  roda(lento, 6.5); roda(rapido, 6.5);
  assert.ok(rapido.predios[0].nivel - 3 >= 3 * (lento.predios[0].nivel - 3) - 1);
});

test('tutorial: depois de ensinar, dá para vencer a luta e parado perde', () => {
  const vence = [1, 2, 3].filter(s => { const J = L.nova(0, s); L.luta(J); return joga(J).estado === 'venceu'; }).length;
  assert.equal(vence, 3);
  const J = L.nova(0, 1); L.luta(J); roda(J, 600, 1 / 60);
  assert.equal(J.estado, 'perdeu');
});

test('ajuda: bomba ainda no ar quando a fase acaba não conta como gasta', () => {
  const J = mini(20, 7, [[3, -3, 2, 30]]);
  assert.equal(L.ajuda(J, 'bomba', 2), true);
  J.predios[2].dono = L.JOGADOR; J.predios[3].dono = L.JOGADOR;   // vence antes de o avião chegar
  roda(J, 0.1);
  assert.equal(J.estado, 'venceu');
  assert.deepEqual(J.usadas, [], 'a bomba não explodiu: não gasta');
  assert.equal(J.ajudas.bomba, true);
});

test('ajudas por mundo: o que sobra e o que fica gasto, separado por mundo', () => {
  assert.deepEqual(L.sobram({}, 1), { bomba: true, reforco: true, congela: true });
  let g = L.anotaGastas({}, 1, ['reforco']);
  g = L.anotaGastas(g, 1, ['reforco', 'bomba']);
  assert.deepEqual(g, { 1: ['reforco', 'bomba'] }, 'sem repetir');
  assert.deepEqual(L.sobram(g, 1), { bomba: false, reforco: false, congela: true });
  assert.deepEqual(L.sobram(g, 2), { bomba: true, reforco: true, congela: true }, 'outro mundo começa com tudo');
  assert.deepEqual(L.anotaGastas(g, 2, []), g, 'vitória sem ajuda não muda nada');
  for (const ruim of [null, [], 'x', 3]) assert.deepEqual(L.sobram(ruim, 1), { bomba: true, reforco: true, congela: true }, 'dado estragado não quebra o jogo');
});

test('porto: navio sai para o mar, desembarca na praia mais perto do alvo e segue a pé', () => {
  const n = L.FASES.findIndex(f => f.p.some(q => q[5] === 5));
  assert.equal(n + 1, 31, 'o porto chega na fase 31');
  const J = L.nova(n, 1), porto = J.predios.find(q => q.wt === 5), alvo = J.predios.find(q => q.dono >= 2);
  assert.equal(Math.abs(porto.z), L.PORTO.borda, 'porto na beira da água');
  porto.dono = L.JOGADOR; porto.nivel = 40;
  const c = L.cria(J, porto.id, alvo.id);
  assert.ok(c && c.pts.length >= 4 && c.sMar < c.len, 'rota com trecho no mar e trecho a pé');
  for (const [x, z] of c.pts.slice(1, -2)) assert.ok(Math.abs(x) >= L.PORTO.X - 1e-6 || Math.abs(z) >= L.PORTO.Z - 1e-6, 'trecho do meio é no mar');
  for (let i = 0; i < 600 && !J.tropas.length; i++) L.passo(J, 1 / 60);
  const t = J.tropas[0]; assert.equal(t.tipo, 4); assert.ok(L.noMar(t), 'sai como navio');
  t.s = c.sMar + 0.1; assert.ok(!L.noMar(t), 'na praia vira soldado');
});
