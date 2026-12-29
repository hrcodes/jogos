const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/logica.js'), D = require('../src/desafio.js'), T = require('../src/textos.js');
const marca = x => require('node:crypto').createHash('sha1').update(x.flat().map(q => q.disse + q.tempo).join()).digest('hex').slice(0, 12);
const todas = (n = 60, f = L.TODAS, t = 100) => Array.from({ length: n }, (_, s) => L.sorteia(s * 7919 + 1, f, t)[0]);
const conta = t => Function(`return ${t.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')}`)();

test('o que o jogo diz ser a resposta certa é mesmo, e o "certa ou errada" bate com o que aparece', () => {
  for (const q of todas().flat()) {
    const c = q.conta;
    if (c.tipo === 'maior') {
      assert.ok(conta(c.a) === c.va && conta(c.b) === c.vb && c.va !== c.vb, q.disse);
      assert.equal(conta(q.linhas[0]) > conta(q.linhas[2]), q.ok, q.disse);
      const [, g, vg, vp] = q.certo.match(/^O maior é (.+): (\d+) contra (\d+)$/); assert.ok(conta(g) === +vg && +vg === Math.max(c.va, c.vb) && +vp === Math.min(c.va, c.vb), q.certo);
      continue;
    }
    assert.equal(q.certo, `O certo é ${c.v}`);
    assert.ok(Number.isInteger(q.n) && q.n >= 0, q.disse); assert.equal(q.n === c.v, q.ok, q.disse);
    if (c.tipo === 'falta') assert.equal(conta(c.t.split(' = ')[0].replace('?', q.n)) === +c.t.split(' = ')[1], q.ok, q.disse);
    else assert.equal(conta(c.t) === q.n, q.ok, q.disse);
  }
});
test('padrão: 10 fases de 10 contas, na ordem', () => {
  const [l] = L.sorteia(5, L.TODAS, 100); assert.equal(l.length, 100); assert.deepEqual(l.map(q => q.fase), Array.from({ length: 100 }, (_, i) => Math.floor(i / 10)));
});
test('a escolha é respeitada: 50 só de multiplicação; 10 contas são uma de cada; sobra vai para as primeiras', () => {
  const m = L.sorteia(3, [2, 3], 50)[0]; assert.equal(m.length, 50); assert.ok(m.every(q => q.conta.t.includes('×'))); assert.equal(m.filter(q => q.fase === 2).length, 25);
  assert.deepEqual(L.sorteia(3, L.TODAS, 10)[0].map(q => q.fase), L.TODAS);
  assert.deepEqual([0, 1, 2].map(f => L.sorteia(3, [0, 1, 2], 20)[0].filter(q => q.fase === f).length), [7, 7, 6]);
});
test('a tabuada do 1 está na fase 3 e a do zero na fase 4, sempre; o zero engana mostrando o próprio número', () => {
  const fator = (q, n) => q.conta.t.split(' × ').includes(String(n)); let engano = 0;
  for (const l of todas()) {
    assert.ok(l.some(q => q.fase === 2 && fator(q, 1))); assert.ok(l.some(q => q.fase === 3 && fator(q, 0)));
    for (const q of l.filter(q => q.fase === 3 && fator(q, 0))) { assert.equal(q.conta.v, 0); if (!q.ok && fator(q, q.n)) engano++; }
  }
  assert.ok(engano > 10);
});
test('aleatório: partidas diferentes, sem conta repetida nas 100, e certas e erradas equilibradas', () => {
  const ls = todas(); assert.equal(new Set(ls.map(l => l.map(q => q.disse).join())).size, ls.length);
  for (const l of ls) {
    assert.equal(new Set(l.map(q => q.conta.chave)).size, 100);
    for (let i = 4; i < 100; i++) assert.ok(!l.slice(i - 4, i + 1).every(q => q.ok === l[i].ok), '5 iguais seguidas');
  }
  const ok = ls.flat().filter(q => q.ok).length / ls.flat().length; assert.ok(ok > 0.45 && ok < 0.55, ok);
});
test('100 contas de uma fase só: funciona em todas, e só repete quando acabam as novas, nunca perto', () => {
  for (const f of L.TODAS) for (let s = 0; s < 8; s++) {
    const [l] = L.sorteia(s, [f], 100); assert.equal(l.length, 100);
    for (let i = 1; i < 100; i++) assert.ok(!l.slice(Math.max(0, i - 4), i).some(q => q.conta.chave === l[i].conta.chave), `${L.FASES[f].nome}: ${l[i].disse}`);
  }
});
test('a mesma semente dá as mesmas contas: é o desafio justo', () => {
  assert.deepEqual(L.sorteia(99, [0, 4, 9], 50), L.sorteia(99, [0, 4, 9], 50));
  // se este valor mudar, os desafios já enviados mudam: aumente VERSAO em logica.js e desafio.js
  assert.equal(L.sorteia(12345, L.TODAS, 10)[0].map(q => q.disse).join(' | '), '8 + 6 = 14 | 9 − 2 = 8 | 5 × 3 = 17 | 8 × 4 = 32 | 54 ÷ 6 = 9 | 6 × ? = 48, ? = 9 | 6 × 8 é maior que 5 × 9 | 3 × 3 − 5 = 5 | 68 − 16 = 52 | 2 × 9 = 18');
  assert.equal(marca(L.sorteia(12345, L.TODAS, 100)), 'b5619678ace7'); assert.equal(marca(L.sorteia(6789, [2, 3], 50)), '9073ea15150f');
  assert.equal(L.VERSAO, D.VERSAO);
});
test('tela dividida: mesma operação, fase e tempo, com contas diferentes', () => {
  for (let s = 0; s < 40; s++) for (const [f, n] of [[L.TODAS, 100], [[2], 50], [[3], 100]]) {
    const [a, b] = L.sorteia(s, f, n, 2); assert.ok(a.length === n && b.length === n);
    const sinais = q => (q.conta.t || q.conta.a).replace(/[^+−×÷]/g, '').split('').sort().join('');
    a.forEach((q, i) => { assert.equal(q.fase, b[i].fase); assert.equal(q.tempo, b[i].tempo); assert.equal(sinais(q), sinais(b[i])); assert.notEqual(q.conta.chave, b[i].conta.chave); });
  }
});
test('o tempo diminui dentro da fase, e o Relâmpago é o mais apertado', () => {
  const l = todas(30); for (const x of l) for (let f = 0; f < 9; f++) { const t = x.filter(q => q.fase === f).map(q => q.tempo); assert.ok(t[9] < t[0]); }
  const media = f => { const t = l.flat().filter(q => q.fase === f).map(q => q.tempo); return t.reduce((a, b) => a + b) / t.length; }; assert.ok(L.TODAS.slice(0, 9).every(f => media(f) > 4) && l.flat().every(q => q.tempo >= 2.5));
});
test('tic-tac: acelera conforme o tempo acaba, sem virar um zumbido', () => {
  for (let k = 0.05; k <= 1; k += 0.05) assert.ok(L.tique(k) > L.tique(k - 0.05)); assert.ok(L.tique(1) <= 650 && L.tique(0) >= 150 && L.tique(-1) === L.tique(0));
});
test('relatório: % com a quantidade, por fase; tempo esgotado é erro; 100% só com tudo certo', () => {
  const [l] = L.sorteia(8, L.TODAS, 100), r = L.relatorio(l.map((q, i) => ({ q, disse: i < 82 ? q.ok : i < 90 ? null : !q.ok, ms: 1000 })));
  assert.deepEqual([r.acertos, r.erros, r.pctAcertos, r.pctErros, r.ms], [82, 18, 82, 18, 100000]); assert.deepEqual(r.fases[8], { fase: 8, total: 10, acertos: 2, pct: 20 }); assert.equal(r.erradas.length, 18);
  const vinte = L.relatorio(L.sorteia(8, [0], 20)[0].map((q, i) => ({ q, disse: i < 17 ? q.ok : !q.ok, ms: 1 }))); assert.deepEqual([vinte.pctAcertos, vinte.acertos, vinte.pctErros, vinte.erros], [85, 17, 15, 3]);
  const nada = L.relatorio([]); assert.deepEqual([nada.pctAcertos, nada.pctErros], [0, 0]);
});
test('treino: as mesmas contas que errou, todas elas', () => {
  const l = L.sorteia(4, L.TODAS, 20)[0].slice(0, 7), t = L.treino(1, l);
  assert.deepEqual(t.map(q => q.conta.chave).sort(), l.map(q => q.conta.chave).sort()); assert.deepEqual(t[0].conta, l.find(q => q.conta.chave === t[0].conta.chave).conta);
});
test('quem ganha: mais acertos; no empate, o mais rápido', () => {
  assert.equal(L.compara({ acertos: 9, ds: 900 }, { acertos: 8, ds: 100 }), 1); assert.equal(L.compara({ acertos: 8, ds: 300 }, { acertos: 8, ds: 200 }), -1); assert.equal(L.compara({ acertos: 8, ds: 200 }, { acertos: 8, ds: 200 }), 0);
});
const R = { semente: 4294967295, fases: [2, 3], total: 50, acertos: 41, ds: 1234 };
test('desafio: o link leva as mesmas contas e o resultado; código mexido não abre', () => {
  const u = new URL(D.link('https://hrogamesx.com.br/conta-relampago/?d=velho#x', R)); assert.deepEqual(D.le(u.search), R); assert.equal(u.hash, '');
  const d = u.searchParams.get('d'), p = d.split('.'); p[4] = '1e'; for (const m of ['', 'x', p.join('.'), d + 'a', '<b>']) assert.equal(D.le('?d=' + encodeURIComponent(m)), null, m);
});
test('desafio: manda a imagem com o texto; sem isso, o texto; sem nada, abre o WhatsApp', async () => {
  const foi = [], base = { r: R, venceu: false, pagina: 'https://hrogamesx.com.br/conta-relampago/', imagem: {}, abre: u => foi.push(u) };
  assert.equal(await D.manda({ ...base, nav: { canShare: () => true, share: async x => foi.push(x) } }), 'imagem'); assert.ok(foi[0].files && foi[0].text.includes('41 de 50') && foi[0].text.includes('?d='));
  assert.equal(await D.manda({ ...base, nav: { share: async () => {} } }), 'texto'); assert.equal(await D.manda({ ...base, nav: {} }), 'whatsapp'); assert.ok(foi[1].startsWith('https://wa.me/?text='));
  assert.equal(await D.manda({ ...base, nav: { share: async () => { throw Object.assign(new Error(), { name: 'AbortError' }); } } }), 'desistiu'); assert.ok(D.texto(R, true).startsWith('TE VENCI!')); assert.equal(D.tempo(1234), '2 min 03 s');
});
const conta1 = (ok, disse) => T.linha({ q: L.mostra({ tipo: 'igual', t: '9 × 10', v: 90, e: [99] }, L.dado(1), ok), disse }).replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
test('relatório: cada conta diz o que apareceu, o que a pessoa disse e, só se errou, a correção', () => {
  assert.equal(conta1(true, false), '|9 × 10 = 90|Você disse: |ERRADA|Estava |CERTA|'); assert.equal(conta1(false, true), '|9 × 10 = 99|Você disse: |CERTA|O certo é 90|');
  assert.equal(conta1(false, false), '|9 × 10 = 99|Você disse: |ERRADA|'); assert.equal(conta1(true, true), '|9 × 10 = 90|Você disse: |CERTA|');
  assert.equal(conta1(true, null), '|9 × 10 = 90|Tempo esgotado|'); assert.equal(conta1(false, null), '|9 × 10 = 99|Tempo esgotado|O certo é 90|');
  const q = L.sorteia(1, [0], 10)[0][0]; assert.ok(T.linha({ q, disse: q.ok }).includes('class="v">Você disse') && T.linha({ q, disse: !q.ok }).includes('class="x">Você disse'));
});
test('resultado: quem venceu, em dupla e no desafio; decidido no tempo mostra os décimos; parar no meio não tem vencedor', () => {
  const r = (acertos, ms) => ({ acertos, erros: 10 - acertos, pctAcertos: acertos * 10, ms }), dois = (a, b, parou) => T.resultado({ modo: 'dois', rs: [a, b], parou });
  assert.equal(dois(r(9, 9000), r(8, 100)).titulo, 'Azul venceu!'); assert.equal(dois(r(7, 1), r(8, 9000)).titulo, 'Vermelho venceu!'); assert.equal(dois(r(8, 5010), r(8, 5020)).titulo, 'Empate!');
  assert.match(dois(r(8, 5000), r(8, 5400)).recado, /mais rápido/); assert.equal(dois(r(9, 1), r(1, 1), true).ganhou, 0);
  const d = T.resultado({ modo: 'desafio', rs: [r(9, 20100)], amigo: { acertos: 9, ds: 204 } }); assert.equal(d.titulo, 'Você venceu!'); assert.equal(d.recado, 'Você: 9 em 20,1 s. Seu amigo: 9 em 20,4 s.');
  assert.equal(T.resultado({ modo: 'desafio', rs: [r(5, 1)], amigo: { acertos: 6, ds: 999 } }).titulo, 'Seu amigo venceu!'); assert.equal(T.resultado({ modo: 'treino', rs: [r(10, 1)] }).titulo, 'Aprendeu tudo!'); assert.equal(D.tempo(604, true), '1 min 00,4 s');
});
test('voltar da pausa troca a conta por outra da mesma fase e variação, que não está na partida', () => {
  for (let s = 0; s < 50; s++) { const ls = L.sorteia(s, L.TODAS, 20, 2), q = ls[0][s % 20], n = L.troca(s, q, ls); assert.ok(n.fase === q.fase && n.tempo === q.tempo && n.plano === q.plano); assert.ok(!ls.flat().some(x => x.conta.chave === n.conta.chave)); }
});
test('instala no celular com nome e ícone próprios, em tela inteira', () => {
  const fs = require('node:fs'), path = require('node:path'), d = path.join(__dirname, '..'), h = fs.readFileSync(path.join(d, 'index.html'), 'utf8'), m = JSON.parse(fs.readFileSync(path.join(d, 'manifest.webmanifest'), 'utf8'));
  for (const t of ['rel="manifest" href="manifest.webmanifest"', 'rel="apple-touch-icon" href="icone-apple-180.png"', 'apple-mobile-web-app-title', 'id="b-instala"', 'comum/instalar.js', 'comum/tela-cheia.js']) assert.ok(h.includes(t), t);
  assert.equal(m.display, 'fullscreen'); assert.equal(m.start_url, './');
  for (const [f, n] of [...m.icons.map(i => [i.src, +i.sizes.split('x')[0]]), ['icone-apple-180.png', 180]]) { const b = fs.readFileSync(path.join(d, f)); assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [n, n], f); }
});
test('dupla: o celularzinho do resultado mostra a metade em que cada um jogou', () => {
  const v = (n, d) => T.celular(n, d).match(/aria-label="([^"]+)"/)[1], metade = (n, d) => T.celular(n, d).match(/class="metade" d="([^"]+)"/)[1];
  assert.deepEqual([v('Azul', false), v('Vermelho', false), v('Azul', true), v('Vermelho', true)], ['jogou embaixo', 'jogou em cima', 'jogou à esquerda', 'jogou à direita']);
  assert.equal(new Set([metade('Azul', false), metade('Vermelho', false), metade('Azul', true), metade('Vermelho', true)]).size, 4);
});
