// Marca d'água (comum/marca.js): está em todos os jogos, não atrapalha o toque e funciona sem internet.  Rodar: node --test tests/
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const raiz = path.join(__dirname, '..'), ler = f => fs.readFileSync(path.join(raiz, f), 'utf8'), fonte = ler('comum/marca.js');

function roda(dataset = {}, caixa = null) {
  const pai = nome => ({ nome, filhos: [], appendChild(e) { this.filhos.push(e); } }), body = pai('body'), jogo = pai('jogo'), ouve = {};
  const img = { style: {}, setAttribute() {} }, tela = { getBoundingClientRect: () => caixa };
  const w = { innerHeight: 390, addEventListener: (n, f) => { ouve[n] = f; }, document: { currentScript: { dataset }, body, createElement: () => img, querySelector: s => ({ '#jogo': jogo, '#game': tela })[s] || null } };
  w.window = w; vm.runInNewContext(fonte, w); return { img, body, jogo, ouve };
}

test('todo jogo da vitrine carrega a marca', () => {
  const jogos = [...ler('site/base.js').matchAll(/\{ id: '([\w-]+)'/g)].map(m => m[1]);   // os jogos da página inicial
  assert.ok(jogos.length >= 6);
  for (const j of jogos) assert.match(ler(j + '/index.html'), /<script src="\.\.\/comum\/marca\.js\?v=\d+"/, `${j} sem a marca`);
});
test('não recebe toque e fica na força aprovada', () => {
  const { img, body } = roda(); assert.deepEqual(body.filhos, [img]);
  assert.match(img.style.cssText, /pointer-events:none/); assert.match(img.style.cssText, /opacity:\.75/);
});
test('sem internet: a imagem vai no arquivo e o service worker guarda', () => {
  assert.match(roda().img.src, /^data:image\/webp;base64,/); assert.ok(!/https?:\/\//.test(fonte)); assert.ok(ler('sw.js').includes("'comum/marca.js'"));
});
test('data-dentro: só dentro da partida; sem achar, vai para a página', () => {
  const a = roda({ dentro: '#jogo' }); assert.equal(a.jogo.filhos.length, 1); assert.equal(a.body.filhos.length, 0);
  assert.equal(roda({ dentro: '#nada' }).body.filhos.length, 1);
});
test('data-tela: acompanha o canto do canvas quando a tela muda', () => {
  const caixa = { left: 76, bottom: 380, width: 693 }, { img, ouve } = roda({ tela: '#game' }, caixa);
  assert.match(img.style.left, /^calc\(81px/); assert.match(img.style.bottom, /^calc\(13px/);
  caixa.left = 0; caixa.bottom = 390; ouve.resize(); assert.match(img.style.left, /^calc\(5px/); assert.match(img.style.bottom, /^calc\(3px/);
});
test('data-lugar="centro"', () => { const { img } = roda({ lugar: 'centro' }); assert.equal(img.style.left, '50%'); });
// Cobra e Moto levam o arquivo dentro do HTML: fechar a tag num comentário já quebrou os dois (2026-12-26)
test('pode ir dentro de um HTML: não fecha a tag de script', () => { assert.ok(!/<\/script/i.test(fonte)); });
