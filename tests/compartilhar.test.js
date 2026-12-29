// Compartilhar nos cartões da página inicial e as frases dos jogos.  Rodar: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { manda, cartoes } = require('../comum/compartilhar.js');
const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const jogo = { nome: 'Torre', url: 'https://hrogamesx.com.br/torre/' };
const nav = erro => { const n = { foi: [], copiado: [], share: async d => { n.foi.push(d); if (erro) throw erro; }, clipboard: { writeText: async t => { n.copiado.push(t); } } }; return n; };

test('no celular abre a janela do aparelho com o link do jogo', async () => {
  const n = nav();
  assert.equal(await manda({ ...jogo, nav: n, toque: true }), 'mandou');
  assert.equal(n.foi[0].url, jogo.url);
  assert.deepEqual(n.copiado, []);
});
test('desistir não copia nada nem mostra aviso', async () => {
  const n = nav(Object.assign(new Error(), { name: 'AbortError' }));
  assert.equal(await manda({ ...jogo, nav: n, toque: true }), 'desistiu');
  assert.deepEqual(n.copiado, []);
});
test('computador, ou janela com erro: copia o link', async () => {
  const pc = nav(), ruim = nav(new Error('x'));
  assert.equal(await manda({ ...jogo, nav: pc, toque: false }), 'copiou');
  assert.deepEqual([pc.foi, pc.copiado], [[], [jogo.url]]);
  assert.equal(await manda({ ...jogo, nav: ruim, toque: true }), 'copiou');
  assert.equal(await manda({ ...jogo, nav: {}, toque: false }), 'falhou');
});
test('só a página inicial usa o botão, nenhum jogo', () => {
  assert.ok(ler('index.html').includes('Compartilhar.cartoes(document)'));
  for (const d of fs.readdirSync(path.join(__dirname, '..'))) {
    const f = path.join(d, 'index.html');
    if (fs.existsSync(path.join(__dirname, '..', f))) assert.ok(!ler(f).includes('comum/compartilhar.js'), f);
  }
});
test('frases dos jogos em destaque', () => {
  const html = ler('index.html');
  for (const [j, frase] of [['ninja-das-sombras', 'Sobreviva a milhares de inimigos e salve Aya!'], ['ataque-dos-monstros', 'Proteja a criança dos monstros!'],
    ['batalha-das-torres', 'Conquiste a ilha inteira!'], ['barquinho-3d', 'Você consegue vencer no modo impossível?']]) {
    const i = html.indexOf(`<a href="${j}/"`);
    assert.ok(html.slice(i, html.indexOf('</a>', i)).includes(`<span class="chamada">${frase}</span>`), j);
  }
});

// página de mentira: um cartão só, com o mínimo que cartoes() usa
function pagina(navigator) {
  const el = () => { const e = { attrs: {}, classes: new Set(), ouve: {}, setAttribute(k, v) { e.attrs[k] = v; }, removeAttribute(k) { delete e.attrs[k]; },
    addEventListener(t, f) { e.ouve[t] = f; }, classList: { add: c => e.classes.add(c), remove: c => e.classes.delete(c) } }; return e; };
  const filhos = [], a = { href: jogo.url, querySelector: () => ({ textContent: jogo.nome }) };
  const card = { querySelector: q => q === 'a' ? a : { append: (...x) => filhos.push(...x) } };
  const raiz = { navigator, eventos: [], pediu: [], umami: { track: n => raiz.eventos.push(n) }, prompt: (_, u) => raiz.pediu.push(u), matchMedia: () => ({ matches: !!navigator.share }) };
  cartoes({ querySelectorAll: () => [card], createElement: el }, raiz);
  return { raiz, botao: filhos[0], aviso: filhos[1] };
}
test('clique no botão: copia, avisa, conta no Umami e tem nome para leitor de tela', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const copiado = [], { raiz, botao, aviso } = pagina({ clipboard: { writeText: async u => { copiado.push(u); } } });
  await botao.ouve.click();
  assert.deepEqual([copiado, raiz.eventos, raiz.pediu], [[jogo.url], ['Compartilhar: Torre'], []]);
  assert.equal(botao.attrs['aria-label'], 'Compartilhar Torre');
  assert.ok(aviso.classes.has('ver') && aviso.textContent === 'Copiado');
  t.mock.timers.tick(2000);
  assert.ok(!aviso.classes.has('ver'));
});
test('toque duplo abre a janela uma vez só; sem como copiar, mostra o link', async () => {
  let solta, vezes = 0;
  const p = pagina({ share: () => { vezes++; return new Promise(r => { solta = r; }); } }), um = p.botao.ouve.click();
  await p.botao.ouve.click();
  assert.equal(vezes, 1);
  solta(); await um;
  assert.ok(!('aria-busy' in p.botao.attrs) && !p.aviso.classes.has('ver'));
  const q = pagina({}); await q.botao.ouve.click();
  assert.deepEqual(q.raiz.pediu, [jogo.url]);
});
