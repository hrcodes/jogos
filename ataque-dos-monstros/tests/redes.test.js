// Roteiro dos vídeos de rede social: a trilha tem que durar o mesmo que as cenas, e toda cena tem que existir
const test = require('node:test'), assert = require('node:assert/strict');
const redes = require('../video/src/redes.json'), propaganda = require('../video/src/cenas.json');

test('cada vídeo de rede social fecha com a trilha e só usa cenas que existem', async () => {
  const { REDES } = await import('../video/scripts/redes-cenas.mjs'), usadas = new Set();
  for (const v of redes) {
    const total = v.cenas.reduce((s, c) => s + c.quadros, 90); // 90: tela final
    assert.equal(v.compassos.length * 45, total, `${v.id}: compassos x cenas`);
    for (const [nome, em] of v.efeitos) assert.ok(em >= 0 && em < total, `${v.id}: ${nome} fora do vídeo`);
    for (const c of v.cenas) {
      usadas.add(c.id); if (REDES[c.id]) continue;
      const p = propaganda.find(x => x.id === c.id); assert.ok(p, `${v.id}: cena ${c.id} não existe`); assert.ok(c.quadros <= p.quadros, `${v.id}: ${c.id} tem quadros a mais`);
    }
  }
  for (const id in REDES) assert.ok(usadas.has(id), `cena ${id} sem uso`);
});
