// Robô dos testes: joga como uma pessoa atenta — uma ação por vez, e perde parte da luz que cai.
const L = require('../src/logica.js');
function robo({ ritmo = 0.9, perde = 0.12, pega = 1 } = {}) {
  let prox = 0, relogio = 0; const visto = new Map(); let s = 11; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return (J, dt) => {
    relogio += dt;
    for (const g of [...J.gotas]) { if (!visto.has(g.id)) visto.set(g.id, sorte() < perde); if (!visto.get(g.id) && g.idade > g.queda + pega) L.coleta(J, g.id); }
    if (relogio < prox) return;
    const tenta = (t, l, c) => { if (L.podePlantar(J, t, l, c)) return false; L.planta(J, t, l, c); prox = relogio + ritmo; return true; };
    const conta = (t, l) => J.defs.filter(d => d.tipo === t && (l === undefined || d.l === l)).length;
    const perigo = l => J.invs.filter(v => v.l === l).reduce((a, v) => a + v.vida * (1.6 - v.x / 10), 0) / (conta('soldado', l) + 0.4);
    const linhas = [0, 1, 2, 3, 4].sort((a, b) => perigo(b) - perigo(a));
    // ajudas quando aperta; brinquedos de uso limitado na linha mais perigosa
    const aperto = J.invs.reduce((m, v) => m + (v.x < 4.5 ? v.vida : 0), 0), noTapete = J.invs.reduce((m, v) => m + (v.x < 8.5 ? v.vida : 0), 0);
    if (aperto > 500 && L.usa(J, 'pocao')) { prox = relogio + ritmo; return; }
    if (noTapete > 1100 && conta('soldado') > 3 && L.usa(J, 'raio')) { prox = relogio + ritmo; return; }
    const linhaCheia = [0, 1, 2, 3, 4].map(l => [J.invs.filter(v => v.l === l && v.x < 7).reduce((m, v) => m + v.vida, 0), l]).sort((a, b) => b[0] - a[0])[0];
    if (linhaCheia[0] > 1300) for (let c = 1; c < 5; c++) if (tenta('foguete', linhaCheia[1], c)) return;
    if (linhaCheia[0] > 600) { for (let c = 1; c < 4; c++) if (conta('soldado', linhaCheia[1]) && tenta('lanterna', linhaCheia[1], c)) return; for (let c = 4; c >= 2; c--) if (tenta('robo', linhaCheia[1], c)) return; }
    // barreira na frente de quem está perto ou é forte
    for (const l of linhas) { const v = J.invs.filter(v => v.l === l).sort((a, b) => a.x - b.x)[0]; if (v && (v.x < 6 || v.vida > 500) && !J.defs.some(d => d.tipo === 'urso' && d.l === l && d.c < v.x)) for (let c = Math.min(6, Math.floor(v.x - 0.7)); c >= 1; c--) if (tenta('urso', l, c)) return; }
    for (const l of linhas) if (perigo(l) > 0 && !conta('soldado', l)) for (let c = 1; c < 6; c++) if (tenta('soldado', l, c)) return;
    if (conta('abajur') < 5 && !(linhas.some(l => perigo(l) > 0 && !conta('soldado', l)))) for (const l of [2, 1, 3, 0, 4]) if (tenta('abajur', l, 0)) return;
    if (conta('abajur') >= 3) for (const l of linhas.slice().sort((a, b) => (perigo(b) - perigo(a)) || conta('soldado', a) - conta('soldado', b))) for (let c = 1; c < 6; c++) if (tenta('soldado', l, c)) return;
  };
}
function joga(J, ia = robo(), max = 900) { let t = 0; J.maisPerto = 9; while (J.estado === 'jogo' && t < max) { if (ia) ia(J, 0.05); L.passo(J, 0.05); t += 0.05; for (const v of J.invs) J.maisPerto = Math.min(J.maisPerto, v.x); } J.durou = t; return J; }
module.exports = { robo, joga };
