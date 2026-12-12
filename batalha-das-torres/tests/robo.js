/* Robô que joga Batalha das Torres como uma pessoa atenta: concentra todas as casas num alvo fraco,
 * defende quem apanha e corta caminhos para prédios já seus (assim eles voltam a crescer). */
const L = require('../src/logica.js');

function decide(J) {
  const P = J.predios, eu = L.JOGADOR;
  const minhas = P.filter(p => p.dono === eu && p.tipo === 'casa');
  // corta reforço desnecessário
  for (const c of J.caminhos.slice()) {
    if (c.dono !== eu) continue;
    const a = P[c.para];
    if (a.dono === eu && (a.nivel >= a.max - 4 || (L.chegando(J, a).c === 0 && a.nivel >= 15))) L.corta(J, c, 0);   // reforço que já não precisa
  }
  // defesa
  for (const p of P.filter(q => q.dono === eu)) {
    const { a, c } = L.chegando(J, p);
    if (c > p.nivel + a) {
      const h = minhas.filter(x => x !== p && L.livre(J, x, p) && !L.saindo(J, x).some(k => k.para === p.id))
        .sort((x, y) => y.nivel - x.nivel)[0];
      if (h) L.cria(J, h.id, p.id, eu);
    }
  }
  // ataque: cada casa com vaga livre escolhe o alvo mais barato que ela alcança
  const meusIndo = p => J.tropas.reduce((s, t) => s + (t.dono === eu && !t.volta && t.para === p.id ? t.atk : 0), 0);
  for (const h of minhas) {
    if (L.saindo(J, h).length >= L.vagas(h.nivel) || h.nivel < 6) continue;
    let alvo = null;
    for (const p of P) {
      if (p.dono === eu || !L.livre(J, h, p) || L.saindo(J, h).some(k => k.para === p.id)) continue;
      const falta = p.nivel + L.chegando(J, p).a - meusIndo(p);
      const nota = falta + Math.hypot(h.x - p.x, h.z - p.z) * 1.5 + (p.tipo === 'torre' && p.dono !== L.NEUTRO ? (p.nivel < 20 ? -4 : 12) : 0);
      if (falta > h.nivel * 2.5 + 6) continue;
      if (!alvo || nota < alvo.nota) alvo = { p, nota };
    }
    if (alvo) L.cria(J, h.id, alvo.p.id, eu);
  }
  // casa sem alvo ao alcance (bloqueada ou longe) reforça a casa minha que está mais perto da briga
  const frente = minhas.filter(h => L.saindo(J, h).some(k => P[k.para].dono !== eu)).sort((a, b) => a.nivel - b.nivel)[0];
  if (frente) for (const h of minhas) if (h !== frente && !L.saindo(J, h).length && h.nivel >= 12 && L.livre(J, h, frente)) L.cria(J, h.id, frente.id, eu);
}

function joga(J, max = 900, dt = 1 / 60, cada = 0.8) {
  let prox = 0.5;
  while (J.estado === 'jogando' && J.t < max) {
    L.passo(J, dt); J.eventos.length = 0;
    if ((prox -= dt) <= 0) { decide(J); prox = cada; }
  }
  return J;
}

module.exports = { joga, decide };
