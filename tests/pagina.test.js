// Página inicial (index.html da raiz + site/base.js): carrossel dos jogos, lista, janela do jogo e a do jogo personalizado.
// Umami em todas as páginas e eventos nos cliques que importam.  Rodar: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '..');
const ler = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const UMAMI = '<script defer src="https://cloud.umami.is/script.js" data-website-id="561af630-d906-4919-968e-3b5ab3d055a1" data-domains="hrcodes.github.io,hrogamesx.com.br" data-exclude-search="true" data-exclude-hash="true"></script>';
const html = ler('index.html');

test('Umami no head da vitrine e de cada jogo', () => {
  for (const f of ['index.html', 'julia-naruta/index.html', 'piscina-do-douglinhas/index.html', 'barquinho-3d/index.html', 'batalha-das-torres/index.html', 'ataque-dos-monstros/index.html', 'torre/index.html', 'cobra/index.html', 'capivara-street/index.html', 'ninja-das-sombras/index.html', 'conta-relampago/index.html']) {
    const t = ler(f);
    const i = t.indexOf(UMAMI);
    assert.ok(i > 0 && i < t.indexOf('</head>'), `${f} sem o script do Umami no head`);
  }
});

test('jogos contam começou, perdeu e venceu por fase', () => {
  for (const [f, nome] of [['julia-naruta/src/main.js', 'Julia-Naruta'], ['piscina-do-douglinhas/src/main.js', 'Douglinhas'], ['barquinho-3d/src/main.js', 'Barquinho'], ['batalha-das-torres/src/main.js', 'Batalha das Torres'], ['ataque-dos-monstros/src/main.js', 'Monstros']]) {
    const js = ler(f);
    assert.ok(js.includes(`window.umami.track(\`${nome} F\${`), `${f}: nome do evento`);
    for (const a of ['começou', 'perdeu', 'venceu']) assert.ok(js.includes(`conta('${a}'`), `${f}: falta conta('${a}')`);
    assert.match(js, /try \{ if \(window\.umami\)/, `${f}: o track precisa ser protegido`);
  }
});

// abertura animada: quem vê e quem não vê
function abertura({ tipo = 'navigate', referrer = '', calmo = false, antigo = false } = {}) {
  const js = html.match(/<script>\s*\/\/ abertura animada[\s\S]*?<\/script>/)[0].replace(/<\/?script>/g, '');
  const classes = new Set();
  new Function('document', 'performance', 'location', 'matchMedia', 'window', js)(
    { referrer, documentElement: { classList: classes } }, { getEntriesByType: () => [{ type: tipo }] },
    { href: 'https://hrogamesx.com.br/' }, () => ({ matches: calmo }), antigo ? {} : { CSSPropertyRule: 1 });
  return classes.has('abrindo');
}

test('cartão do link (WhatsApp): título, descrição e foto que existe e é leve', () => {
  const og = n => (html.match(new RegExp(`<meta property="og:${n}" content="([^"]+)"`)) || [])[1];
  assert.ok(og('title').includes('HRO Games X') && og('description'));
  const img = og('image'), base = 'https://hrogamesx.com.br/'; assert.ok(img.startsWith(base), 'a foto precisa do endereço completo');
  assert.ok(fs.statSync(path.join(raiz, img.slice(base.length).split('?')[0])).size < 300 * 1024, 'foto pesada: o WhatsApp pode não mostrar');
});

test('jogos com avatar de gente avisam na tela inicial que dá para ver a foto', () => {
  for (const f of ['julia-naruta/index.html', 'piscina-do-douglinhas/src/main.js']) {
    const t = ler(f); assert.ok(/Clique no avatar/.test(t) && /para ver a foto!/.test(t), f);
  }
});

test('topo: Instagram, TikTok e YouTube ao lado do nome', () => {
  const t = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8'), b = fs.readFileSync(path.join(raiz, 'site/base.js'), 'utf8');
  const topo = t.slice(t.indexOf('<header>'), t.indexOf('</header>'));
  assert.ok(topo.includes('id="redesTopo"') && t.includes("getElementById('redesTopo').innerHTML = redes()"), 'o topo recebe as redes');
  const redes = b.slice(b.indexOf('const REDES'), b.indexOf('const redes ='));
  for (const u of ['https://www.instagram.com/hrogamesx/', 'https://www.youtube.com/@HROGAMESX', 'https://www.tiktok.com/@hrogamesx']) assert.ok(redes.includes(u), u);
});

test('a marca é sempre "HRO Games X", nunca só "HRO Games"', () => {
  const { execSync } = require('child_process');
  const achados = execSync('git grep -n -I -E "HRO (Games|GAMES)" -- ":!*.test.js"', { cwd: require('node:path').join(__dirname, '..') }).toString()
    .split('\n').filter(l => l && /HRO (Games|GAMES)(?! X)/.test(l));
  assert.deepEqual(achados, []);
});

test('Ninja das Sombras: o repositório público não tem as fases pagas, o modo de teste nem o pacote do banco, e os chefões não enchem o aparelho', () => {
  const w = {}; new Function('window', ler('ninja-das-sombras/src/cenas.js'))(w);
  assert.equal(w.CENAS.length, 16); for (const c of w.CENAS.slice(5)) assert.ok(!c.props && !c.chao, `fase ${c.n + 1} inteira no site`);
  assert.ok(ler('ninja-das-sombras/index.html').includes('window.NINJA_SITE = true')); assert.ok(!fs.existsSync(path.join(raiz, 'ninja-das-sombras/pago.json')));
  const guarda = new Function('url', 'self', 'return ' + ler('sw.js').match(/const guardavel = url => (.*);/)[1]), vai = p => guarda(new URL('https://hrogamesx.com.br/' + p), { location: { origin: 'https://hrogamesx.com.br' } });
  assert.ok(!vai('ninja-das-sombras/chefes/mestre.js')); assert.ok(vai('ninja-das-sombras/src/main.js') && vai('ninja-das-sombras/'));
});

// ---------- página inicial: carrossel (index.html) + dados e janelas (site/base.js) ----------
const base = ler('site/base.js');
const JOGOS = [...base.matchAll(/\{ id: '([\w-]+)', nome: '([^']+)', tipo: '(\w+)'(, novo: true)?/g)].map(m => ({ id: m[1], nome: m[2], tipo: m[3], novo: !!m[4] }));
const deTipo = t => JOGOS.filter(j => j.tipo === t).map(j => j.id);
const PERSONALIZADOS = ['julia-naruta', 'piscina-do-douglinhas'], GRATIS = ['conta-relampago', 'capivara-street', 'cobra', 'torre'], SO_SKINS = ['cobra'];   // a Cobra é toda grátis e só vende skins

test('os 10 jogos estão na página, cada um com pasta, vídeo em pé e deitado (com capa) e ícone', () => {
  assert.equal(JOGOS.length, 10);
  for (const j of JOGOS) {
    assert.ok(fs.existsSync(path.join(raiz, j.id, 'index.html')), `${j.id}: sem pasta do jogo`);
    for (const f of [`${j.id}-g.mp4`, `${j.id}-g.jpg`, `${j.id}.mp4`, `${j.id}.jpg`]) assert.ok(fs.existsSync(path.join(raiz, 'img/site', f)), `falta img/site/${f}`);
    for (const t of [192, 512]) assert.ok(fs.existsSync(path.join(raiz, `img/icones/${j.id}-${t}.png`)), `${j.id}: sem ícone ${t}`);
  }
});

test('prints: a conta de cada jogo bate com os arquivos, e são pelo menos 10', () => {
  const fotos = Object.fromEntries([...base.match(/const FOTOS = \{([^}]+)\}/)[1].matchAll(/'?([\w-]+)'?: (\d+)/g)].map(m => [m[1], +m[2]]));
  for (const j of JOGOS) {
    const n = fotos[j.id], pasta = path.join(raiz, 'img/site/fotos', j.id);
    assert.ok(n >= 10, `${j.id}: só ${n} prints`);
    assert.equal(fs.readdirSync(pasta).filter(f => /^\d\d\.jpg$/.test(f)).length, n, j.id);
  }
});

test('seções na ordem: Comece grátis (os que têm loja), 100% grátis e Personalizados', () => {
  const ordem = [...html.match(/const SECOES = \[([\s\S]*?)\];/)[1].matchAll(/tipo: '(\w+)'/g)].map(m => m[1]);
  assert.deepEqual(ordem, ['pago', 'gratis', 'pers']);
  assert.deepEqual(deTipo('pers').sort(), [...PERSONALIZADOS].sort());
  assert.deepEqual(deTipo('gratis'), GRATIS);
});

test('Comece grátis: o preço do jogo completo é um só e é o mesmo da loja de cada jogo', () => {
  const LOJAS = { 'ninja-das-sombras': 'src/loja.js', 'ataque-dos-monstros': 'src/loja.js', 'batalha-das-torres': 'src/loja-site.js', 'barquinho-3d': 'src/loja-site.js' };
  assert.deepEqual(deTipo('pago').sort(), Object.keys(LOJAS).sort());
  const preco = base.match(/pago: 'Primeiras fases grátis\. Jogo completo por R\$ ([\d,]+)\.'/)[1];
  for (const [j, f] of Object.entries(LOJAS)) assert.equal(ler(`${j}/${f}`).match(/\bPRECO(?:_PADRAO)? = 'R\$(?:\\u00a0|\s)([\d,]+)'/)[1], preco, j);
});

test('100% grátis: só jogo sem loja, que desafia um amigo e no fim convida para um pago e para o site', () => {
  const pagos = deTipo('pago');
  const cap = ler('capivara-street/index.html'), nomes = cap.match(/NOMES = \{([^}]+)\}/)[1];
  assert.ok(!/supabase|loja/i.test(cap), 'capivara-street: tem loja');
  assert.ok(cap.includes("'Desafiar um amigo'") && cap.includes('wa.me/?text='), 'capivara-street: desafiar');
  // o link do desafio não abre fase: só vale para quem já chegou nela pelo jogo
  assert.ok(cap.includes('duelo = () => chamado() && alcancou() &&') && cap.includes('joga(chamado() && alcancou() ? amigo.n : aberta())'), 'capivara-street: desafio abre fase que a pessoa não alcançou');
  assert.ok(cap.includes("SITE = 'https://hrogamesx.com.br/'") && cap.includes('>Conheça nossos outros jogos</a>'), 'capivara-street: convite para o site');
  for (const p of pagos) assert.ok(nomes.includes(p), `capivara-street: falta o convite para ${p}`);
  for (const j of GRATIS.filter(j => !SO_SKINS.includes(j) && j !== 'capivara-street')) {
    const t = ler(`${j}/index.html`);
    assert.ok(!/supabase|loja/i.test(t), `${j}: tem loja`);
    assert.ok(t.includes('>Desafiar um amigo</button>') && t.includes('src/desafio.js'), j);
    assert.ok(pagos.some(p => t.includes(`href="../${p}/"`)), `${j}: falta o convite para um jogo pago`);
    assert.match(t, /<a class="site" href="\.\.\/"[^>]*><b>Conheça nossos outros jogos</, `${j}: o quadro que leva ao site`);
  }
});

test('selo NOVO só no Ninja das Sombras e na Conta Relâmpago, na carta e no ícone da lista', () => {
  assert.deepEqual(JOGOS.filter(j => j.novo).map(j => j.id).sort(), ['conta-relampago', 'ninja-das-sombras']);
  assert.equal((html.match(/\$\{j\.novo \? '<span class="novo">NOVO<\/span>' : ''\}/g) || []).length, 2);
});

test('Jogar leva ao jogo na mesma aba e conta o clique; pedido do jogo personalizado e WhatsApp contam também', () => {
  assert.ok(html.includes('<a href="${url(j)}" aria-label="Jogar ${j.nome}" data-umami-event="Jogar: ${j.nome}">'));
  assert.ok(base.includes('<a class="bt-jogar" href="${url(j)}" aria-label="Jogar ${j.nome}" data-umami-event="Jogar: ${j.nome}">'));
  assert.ok(base.includes("const url = j => j.id + '/';"));
  assert.equal((html.match(/data-encomenda data-umami-event="Abriu encomenda"/g) || []).length, 2);
  assert.ok(base.includes('data-umami-event="WhatsApp: Quero o meu"'));
  assert.ok(html.includes('data-umami-event="Instalar no celular"'));
});

test('janela do jogo personalizado: quem cria, preço, passos e contatos; #encomenda abre ela, e o Conta Relâmpago usa o link', () => {
  for (const t of ['Olá, meu nome é Helder!', 'Desenvolvo sistemas há mais de 20 anos.', 'R$ 79,90', 'Quero o meu', 'https://wa.me/5515991641573', 'https://www.instagram.com/hrogamesx/'])
    assert.ok(base.includes(t), `falta "${t}"`);
  assert.ok(base.includes("if (h === 'encomenda') enc.showModal();"));
  assert.ok(ler('conta-relampago/index.html').includes('href="../#encomenda"'));
});

test('carrossel: um jogo por passo, começa mudo e o botão de som liga', () => {
  assert.ok(!/scroll-snap/.test(html), 'o carrossel não usa mais a rolagem com encaixe');
  assert.ok(html.includes("const lado = dx < -passo * .18 || v < -.35 ? 1 : dx > passo * .18 || v > .35 ? -1 : 0;"), 'ao soltar, passa ou volta');
  assert.ok(html.includes('<video muted loop playsinline preload="none"'));
  assert.ok(html.includes("v.muted = !comSom;") && html.includes("somC.addEventListener('click'"));
});

test('rodapé: Instalar no celular escondido no começo e o link da privacidade', () => {
  const rodape = html.slice(html.indexOf('<footer>'), html.indexOf('</footer>'));
  assert.ok(rodape.includes('href="privacidade.html"') && fs.existsSync(path.join(raiz, 'privacidade.html')));
  assert.ok(html.includes('<script src="comum/instalar.js?v=1"></script>'));
});

test('cartão do link: cada jogo da página tem título, descrição com o autor e foto própria', () => {
  for (const { id: j } of JOGOS) {
    const t = ler(`${j}/index.html`), og = p => (t.match(new RegExp(`<meta property="og:${p}" content="([^"]*)"`)) || [])[1] || '';
    assert.match(og('title'), /\| HRO Games X$/, j);
    assert.match(og('description'), /Por HRO Games X$/, j);
    assert.equal(og('url'), `https://hrogamesx.com.br/${j}/`);
    assert.ok(og('image').startsWith(`https://hrogamesx.com.br/img/compartilhar-${j}.jpg`), j);
    assert.ok(fs.statSync(path.join(raiz, `img/compartilhar-${j}.jpg`)).size < 300_000, `${j}: foto pesada demais para o WhatsApp`);
  }
});

test('marca: o logo aparece no topo e serve de favicon; a página oficial aparece no Google', () => {
  assert.match(html, /<img src="img\/marca\/logo\.svg"/);
  assert.ok(html.includes('<link rel="icon" type="image/svg+xml" href="img/marca/logo.svg">'));
  assert.ok(!html.includes('name="robots" content="noindex"'), 'a página oficial não pode ficar fora do Google');
  const svg = ler('img/marca/logo.svg');
  assert.ok(svg.length < 20000);
  for (const cor of ['#ffd166', '#4fd1ff', '#ff6b57', '#3be27a']) assert.ok(svg.includes(cor), cor);
});
