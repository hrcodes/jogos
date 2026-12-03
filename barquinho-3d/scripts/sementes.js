/* Procura, para cada fase e dificuldade, um mapa que o robô vença sem bater, do começo e do save.
 * Mudou a geração dos mapas? Rode `node barquinho-3d/scripts/sementes.js` e copie o resultado para SEMENTES (logica.js). */
const L = require('../src/logica.js'), { joga } = require('../tests/robo.js');
const limpa = (f, m, s, doSave) => {
  const J = L.nova(f, m, s); if (doSave) { J.salvo = true; L.volta(J); }
  const ev = joga(J); return J.estado === 'chegou' && !ev.some(e => e.tipo === 'bateu');
};
const retoPerde = (f, m, s) => { const J = L.nova(f, m, s); joga(J, () => 0); return J.estado === 'afundou'; };
const saida = {};
for (const m in L.MODOS) saida[m] = L.FASES.map((_, f) => {
  for (let s = 0; s < 400; s++) if (limpa(f, m, s) && limpa(f, m, s, true) && retoPerde(f, m, s)) return s;
  return -1;
});
console.log(JSON.stringify(saida).replace(/"/g, ''));
