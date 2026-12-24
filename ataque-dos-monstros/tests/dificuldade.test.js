// O robô joga as 30 fases: dá para vencer todas, ninguém vence parado, e a dificuldade cresce.
// 12 sorteios por fase: com menos, uma fase boa reprova por azar (medido com 30: o atento vence de 60% a 100%).
const test = require('node:test'), assert = require('node:assert');
const L = require('../src/logica.js'), { TEMA, pula } = require('./completo.js'), { robo, joga } = require('./robo.js');
const SEMENTES = Array.from({ length: 12 }, (_, i) => (i + 1) * 13);
const vitorias = (f, jeito) => SEMENTES.filter(s => joga(L.nova(TEMA, f, s), robo(jeito)).estado === 'venceu').length;
const ATENTO = { ritmo: 0.9, perde: 0.12 }, MEDIO = { ritmo: 1.8, perde: 0.3, pega: 1.6 }, DISTRAIDO = { ritmo: 3.2, perde: 0.45, pega: 2.5 };

TEMA.FASES.forEach((fase, f) => test(`fase ${f + 1}: quem joga atento vence; parado, perde`, { skip: f >= 10 && pula }, () => {
  const v = vitorias(f, ATENTO); assert.ok(v >= 6, `venceu ${v} de 12`);
  assert.equal(joga(L.nova(TEMA, f, 13), null).estado, 'perdeu');
}));
test('as primeiras fases perdoam até quem é distraído', () => { for (const f of [0, 1, 2]) { const v = vitorias(f, DISTRAIDO); assert.ok(v >= 4, `fase ${f + 1}: ${v} de 12`); } });
test('a dificuldade cresce: no fim, quem joga mais ou menos perde bem mais do que no começo', { skip: pula }, () => {
  const media = fs => fs.reduce((s, f) => s + vitorias(f, MEDIO), 0) / fs.length / 12, comeco = media([1, 2, 3, 4]), fim = media([26, 27, 28, 29]);
  assert.ok(comeco > 0.9 && fim < comeco - 0.25, `começo ${comeco}, fim ${fim}`);
});
