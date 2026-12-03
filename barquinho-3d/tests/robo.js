/* Robô que joga o Barquinho: a cada 0,1 s imagina ir para vários lados e escolhe o que não bate. */
const L = require('../src/logica.js');

function pilota(J) {
  const prox = J.nivel.rota.find(r => r.d > J.d) || { x: 0 }, dt = 0.05;
  const perto = J.nivel.obst.filter(o => !o.fora && o.d > J.d - 4 && o.d < J.d + J.vel * 2.3 + 8);
  let melhor = null;
  for (let alvo = -9; alvo <= 9; alvo += 0.75) {
    const p = { x: J.x, vx: J.vx }; let d = J.d, livre = 2.2, aperto = 0;
    for (let s = 0; s < 2.2; s += dt) {
      const e = alvo - p.x; L.anda(p, Math.abs(e) < 0.3 ? 0 : Math.sign(e), dt, J.modo); d += J.vel * dt;
      const g = perto.reduce((m, o) => (Math.abs(o.d - d) < 6 && L.ativo(o, J.t + s) ? Math.min(m, L.folga(o, J.t + s, p.x, d)) : m), 9);
      if (g < 0.15) { livre = s; break; }
      if (g < 0.6) aperto += dt;
    }
    const nota = livre * 100 - aperto * 10 - Math.abs(alvo - prox.x) - Math.abs(alvo - J.x) * 0.1;
    if (!melhor || nota > melhor.nota) melhor = { nota, alvo };
  }
  return melhor.alvo;
}

/* No chefão: foge dos golpes que já vêm vindo e, se der, fica na frente do Kraken para atirar. */
function pilotaChefe(J) {
  const K = J.K, dt = 0.04; let melhor = null;
  for (let alvo = -9; alvo <= 9; alvo += 0.6) {
    const p = { x: J.x, vx: J.vx }; let livre = 1.6;
    for (let s = 0; s < 1.6; s += dt) {
      const e = alvo - p.x; L.anda(p, Math.abs(e) < 0.3 ? 0 : Math.sign(e), dt, J.modo);
      if (K.golpes.some(g => L.acerta(g, K.t + s, p.x) || L.acerta(g, K.t + s, p.x + 0.4) || L.acerta(g, K.t + s, p.x - 0.4))) { livre = s; break; }
    }
    const nota = livre * 100 - Math.abs(alvo - K.x) * 0.6 - Math.abs(alvo - J.x) * 0.2;
    if (!melhor || nota > melhor.nota) melhor = { nota, alvo };
  }
  return melhor.alvo;
}

/* Joga até o fim da fase (ou afundar). piloto: função que devolve o x desejado. */
function joga(J, piloto = pilota, passos = 60 * 240) {
  let alvo = 0; const eventos = [];
  for (let i = 0; i < passos && J.estado === 'jogo'; i++) {
    if (i % 6 === 0) alvo = J.K && piloto === pilota ? pilotaChefe(J) : piloto(J);
    const e = alvo - J.x; eventos.push(...L.passo(J, 1 / 60, Math.abs(e) < 0.2 ? 0 : Math.sign(e), !!J.K && J.K.aberto));
  }
  return eventos;
}
module.exports = { pilota, pilotaChefe, joga };
