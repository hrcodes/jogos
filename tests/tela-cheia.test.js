// Botão de tela cheia (comum/tela-cheia.js): está em todos os jogos, liga e desliga, não vira jogada e some onde o navegador não deixa.  Rodar: node --test tests/
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const raiz = path.join(__dirname, '..'), ler = f => fs.readFileSync(path.join(raiz, f), 'utf8'), fonte = ler('comum/tela-cheia.js');

// página falsa: o bastante para o script rodar; `vizinhos` são os botões do jogo, com a caixa de cada um
function roda({ dataset = {}, pode = true, app = false, vizinhos = {}, largura = 390, ua = 'Android', standalone } = {}) {
  const ouve = {}, pedidos = [];
  const novo = tag => {
    const e = { tag, style: {}, attrs: {}, ouve: {}, isConnected: false, setAttribute(k, v) { this.attrs[k] = v; }, blur() { this.focado = false; },
      addEventListener(n, f) { this.ouve[n] = f; } };
    // a caixa do botão sai do estilo: right/top em px ou o canto (10px da borda)
    e.getBoundingClientRect = () => {
      const px = v => /^-?[\d.]+px$/.test(v) ? parseFloat(v) : 10, w = 38;
      const left = e.style.left && e.style.left !== 'auto' ? px(e.style.left) : largura - px(e.style.right) - w;
      const top = e.style.top && e.style.top !== 'auto' ? px(e.style.top) : 800 - px(e.style.bottom) - w;
      return { left, right: left + w, top, bottom: top + w, width: w, height: w };
    };
    return e;
  };
  const doc = {
    fullscreenEnabled: pode, fullscreenElement: null, currentScript: { dataset },
    documentElement: { clientWidth: largura, requestFullscreen(o) { pedidos.push(['entra', o]); doc.fullscreenElement = this; return Promise.resolve(); } },
    exitFullscreen() { pedidos.push(['sai']); doc.fullscreenElement = null; return Promise.resolve(); },
    body: { filhos: [], appendChild(e) { this.filhos.push(e); e.isConnected = true; } },
    createElement: novo, addEventListener: (n, f) => { ouve[n] = f; }, getElementById: id => doc.body.filhos.find(e => e.id === id) || null,
    querySelector: s => vizinhos[s] ? { getBoundingClientRect: () => vizinhos[s] } : null
  };
  const w = { navigator: { userAgent: ua, standalone }, document: doc, innerHeight: 800, matchMedia: () => ({ matches: app }), addEventListener() {}, setInterval() {}, getComputedStyle: () => ({ visibility: 'visible' }) };
  w.window = w; vm.runInNewContext(fonte, w);
  return { w, doc, b: doc.body.filhos[0], ouve, pedidos };
}
const caixa = (left, top, t = 44) => ({ left, top, right: left + t, bottom: top + t, width: t, height: t });

test('todo jogo da vitrine carrega o botão', () => {
  const jogos = [...new Set([...ler('index.html').matchAll(/<a href="([\w-]+)\/"/g)].map(m => m[1]))];
  assert.ok(jogos.length >= 8);
  for (const j of jogos) assert.match(ler(j + '/index.html'), /<script src="\.\.\/comum\/tela-cheia\.js\?v=\d+"/, `${j} sem o botão de tela cheia`);
});
test('liga e desliga, e o ícone acompanha (também quando sai pelo Esc)', async () => {
  const { b, doc, ouve, pedidos } = roda();
  assert.equal(b.attrs['aria-label'], 'Tela cheia');
  b.ouve.click({ stopPropagation() {} }); await null;
  assert.deepEqual(pedidos[0][0], 'entra'); ouve.fullscreenchange(); assert.equal(b.attrs['aria-label'], 'Sair da tela cheia');
  b.ouve.click({ stopPropagation() {} }); assert.deepEqual(pedidos[1], ['sai']);
  doc.fullscreenElement = null; ouve.fullscreenchange(); assert.equal(b.attrs['aria-label'], 'Tela cheia');
});
test('o toque no botão não vira jogada e não deixa o foco nele', () => {
  const { b } = roda(); let parou = 0, impediu = 0; const ev = { stopPropagation: () => parou++, preventDefault: () => impediu++ };
  for (const n of ['pointerdown', 'touchstart', 'mousedown', 'keydown', 'click']) b.ouve[n](ev);
  assert.equal(parou, 5); assert.equal(impediu, 1);
});
test('navegador sem tela cheia (fora do iPhone) ou app instalado em tela cheia: não aparece', () => {
  const a = roda({ pode: false }); assert.equal(a.doc.body.filhos.length, 0); assert.equal(a.w.TelaCheia.pode, false);
  const b = roda({ app: true }); assert.equal(b.doc.body.filhos.length, 0);
});
test('iPhone: o botão mostra os passos da Tela de Início; aberto pelo ícone, some', () => {
  const { b, doc, pedidos } = roda({ pode: false, ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X)' });
  assert.ok(b); b.ouve.click({ stopPropagation() {} });
  const folha = doc.body.filhos[1]; assert.equal(folha.id, 'tela-cheia-passos'); assert.match(folha.innerHTML, /Adicionar à Tela de Início/); assert.equal(pedidos.length, 0);
  assert.equal(roda({ pode: false, ua: 'iPhone', standalone: true }).doc.body.filhos.length, 0);
});
test('cada jogo tem nome e ícone próprios na Tela de Início', () => {
  const jogos = [...new Set([...ler('index.html').matchAll(/<a href="([\w-]+)\/"/g)].map(m => m[1]))];
  for (const j of jogos) {
    const h = ler(j + '/index.html'), m = JSON.parse(ler(j + '/manifest.webmanifest'));
    assert.match(h, /<link rel="manifest" href="manifest\.webmanifest">/, j); assert.match(h, /<link rel="apple-touch-icon" href="icone-apple-180\.png">/, j);
    assert.match(h, /apple-mobile-web-app-title/, j); assert.equal(m.start_url, './', j);
    for (const f of ['icone-apple-180.png', ...m.icons.map(i => i.src)]) assert.ok(fs.existsSync(path.join(raiz, j, f)), `${j}/${f}`);
  }
});
test('o navegador recusar não quebra o jogo', () => {
  const { b, doc } = roda(); doc.documentElement.requestFullscreen = () => Promise.reject(new Error('não'));
  assert.doesNotThrow(() => b.ouve.click({ stopPropagation() {} }));
});
test('canto de cima à direita por padrão; data-canto muda', () => {
  const a = roda().b.style; assert.match(a.right, /^calc\(10px/); assert.match(a.top, /^calc\(10px/); assert.equal(a.left, 'auto');
  const b = roda({ dataset: { canto: 'esquerda-baixo' } }).b.style; assert.match(b.left, /^calc\(10px/); assert.match(b.bottom, /^calc\(10px/);
});
test('data-junto: com a pausa no canto, vai para a esquerda dela; sem pausa, fica no canto', () => {
  const { b } = roda({ dataset: { junto: '#pausa' }, vizinhos: { '#pausa': caixa(330, 12) } });
  assert.equal(b.style.right, `${390 - (330 - 8)}px`); assert.equal(b.style.top, `${12 + (44 - 38) / 2}px`);
  const longe = roda({ dataset: { junto: '#pausa' }, vizinhos: { '#pausa': caixa(150, 12) } }).b;   // pausa no meio (computador): não muda
  assert.match(longe.style.right, /^calc\(10px/);
});
test('data-junto com dois botões lado a lado: passa dos dois, em qualquer ordem', () => {
  for (const junto of ['#pausa,#som', '#som,#pausa']) {
    const { b } = roda({ dataset: { junto }, vizinhos: { '#som': caixa(338, 8), '#pausa': caixa(290, 8) } });
    assert.equal(b.style.right, `${390 - (290 - 8)}px`, junto);
  }
});
test('data-lado="abaixo": embaixo do botão, alinhado à direita dele', () => {
  const { b } = roda({ dataset: { junto: '#pausar', lado: 'abaixo' }, vizinhos: { '#pausar': caixa(334, 14) } });
  assert.equal(b.style.top, `${14 + 44 + 8}px`); assert.equal(b.style.right, `${390 - (334 + 44)}px`);
});
test('sem internet: o service worker guarda; pode ir dentro de um HTML', () => {
  assert.ok(ler('sw.js').includes("'comum/tela-cheia.js'")); assert.ok(!/https?:\/\//.test(fonte)); assert.ok(!/<\/script/i.test(fonte));
});
