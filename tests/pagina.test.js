// Vitrine (index.html da raiz): Umami em todas as páginas, eventos nos cliques que importam,
// e o recado do criador como card curto + janela da encomenda.  Rodar: node --test tests/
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

test('eventos do Umami nos cliques da vitrine', () => {
  for (const ev of ['Abriu encomenda', 'WhatsApp: Quero o meu', 'Instagram', 'LinkedIn', 'E-mail',
    'Jogar: Piscina do Douglinhas', 'Jogar: Julia-Naruta', 'Jogar: Barquinho 3D', 'Jogar: Batalha das Torres', 'Jogar: Ataque dos Monstros', 'Jogar: Torre', 'Jogar: Cobra', 'Jogar: Capivara Street', 'Jogar: Ninja das Sombras', 'Jogar: Conta Relâmpago', 'Vídeo: Ataque dos Monstros', 'Vídeo: Batalha das Torres', 'Vídeo: Piscina do Douglinhas', 'Vídeo: Julia-Naruta', 'Vídeo: Barquinho 3D'])
    assert.ok(html.includes(`data-umami-event="${ev}"`), `falta o evento "${ev}"`);
  // cada card de jogo: todo link de jogo tem evento
  for (const m of html.matchAll(/<a href="([\w-]+\/)"([^>]*)>/g))
    assert.match(m[2], /data-umami-event="Jogar: /, `link ${m[1]} sem evento`);
});

test('card do recado: só foto, "Recado do criador", nome e o botão — sem a apresentação', () => {
  const card = html.slice(html.indexOf('<section class="contato"'), html.indexOf('</section>'));
  assert.ok(card.includes('Recado do criador'));
  assert.ok(card.includes('Oi, eu sou o Helder!') && card.replace(/<\/?i>/g, '').includes('Quer um jogo desses com a sua cara ou com a cara de quem você ama?'));
  assert.ok(card.includes('id="abre-encomenda"') && card.includes('Quero o meu'));
  assert.ok(!card.includes('Liderança'), 'a apresentação vai só na janela');
  assert.ok(!html.includes('<details class="contato"'), 'o recado não é mais um details/collapse');
});

test('janela da encomenda: preço, passos, temas, quem criou e contatos', () => {
  const dlg = html.slice(html.indexOf('<dialog class="encomenda"'), html.indexOf('</dialog>', html.indexOf('<dialog class="encomenda"')));
  assert.ok(dlg.length > 0, 'sem <dialog class="encomenda">');
  for (const t of ['a partir de</span>', '79,90', '3 fases e um chefão garantidos', 'Consulte os preços', 'Você manda a foto pelo WhatsApp', 'Olá, meu nome é Helder!', 'Sou especialista e líder em desenvolvimento de sistemas há mais de 20 anos',
    'Aniversário', 'Namoro', 'Família', 'Time do trabalho', 'Escola', 'Empresa', 'Clientes',
    'wa.me/5515991641573', 'instagram.com/hrogamesx', 'youtube.com/@HROGAMESX', 'tiktok.com/@hrogamesx', 'mailto:hrogamesx@gmail.com', 'linkedin.com/in/helder-ramos', 'class="fechar"'])
    assert.ok(dlg.includes(t), `janela sem "${t}"`);
  assert.ok(dlg.indexOf('Olá, meu nome') < dlg.indexOf('Transformo você'), 'quem cria vem antes da oferta');
  assert.ok(/getElementById\('abre-encomenda'\)[\s\S]*showModal/.test(html), 'o botão precisa abrir a janela');
});

// comportamento de verdade: roda o script da janela num DOM falso mínimo
function montar({ comDialog = true } = {}) {
  const ouvintes = new Map(), on = (el, ev, fn) => ouvintes.set(el + ':' + ev, fn);
  const abertos = [];
  const comprar = { href: 'https://wa.me/x' };
  const dlg = { open: false, addEventListener: (ev, fn) => on('dlg', ev, fn),
    querySelector: q => (q === '.fechar' ? { addEventListener: (ev, fn) => on('fechar', ev, fn) } : comprar),
    close() { this.open = false; }, getBoundingClientRect: () => ({ left: 100, right: 500, top: 100, bottom: 500 }) };
  if (comDialog) dlg.showModal = function () { this.open = true; };
  const abre = { addEventListener: (ev, fn) => on('abre', ev, fn) };
  const js = html.match(/<script>\s*\(\(\) => \{\s*\/\/ janela da encomenda[\s\S]*?<\/script>/)[0].replace(/<\/?script>/g, '');
  new Function('document', 'window', js)({ getElementById: id => ({ encomenda: dlg, 'abre-encomenda': abre })[id] },
    { open: (...a) => abertos.push(a) });
  const disparar = (el, ev, e = {}) => ouvintes.get(el + ':' + ev)?.(e);
  return { dlg, disparar, abertos };
}

test('janela: abre no botão, fecha no ✕ e no clique fora; clique dentro ou arrasto de dentro não fecha', () => {
  const { dlg, disparar } = montar();
  disparar('abre', 'click'); assert.ok(dlg.open);
  disparar('fechar', 'click'); assert.ok(!dlg.open, '✕ fecha');
  disparar('abre', 'click');
  disparar('dlg', 'pointerdown', { target: dlg }); disparar('dlg', 'click', { target: dlg, clientX: 300, clientY: 300 });
  assert.ok(dlg.open, 'clique no padding (dentro do retângulo) não fecha');
  disparar('dlg', 'pointerdown', { target: {} }); disparar('dlg', 'click', { target: dlg, clientX: 10, clientY: 10 });
  assert.ok(dlg.open, 'toque que começou dentro e soltou fora não fecha');
  disparar('dlg', 'pointerdown', { target: dlg }); disparar('dlg', 'click', { target: dlg, clientX: 10, clientY: 10 });
  assert.ok(!dlg.open, 'clique fora fecha');
});

test('navegador sem <dialog>: o botão leva direto ao WhatsApp', () => {
  const { dlg, disparar, abertos } = montar({ comDialog: false });
  disparar('abre', 'click');
  assert.ok(!dlg.open);
  assert.deepStrictEqual(abertos, [['https://wa.me/x', '_blank', 'noopener']]);
});

// fases dos jogos: começou / perdeu / venceu vão para o Umami, sem quebrar o jogo se o Umami não carregar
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

test('abertura toca ao entrar e ao recarregar; não toca na volta de um jogo nem com menos movimento', () => {
  const jogo = 'https://hrogamesx.com.br/julia-naruta/';
  assert.ok(abertura());
  assert.ok(abertura({ referrer: 'https://hrcodes.github.io/apresentacoes/' }));
  assert.ok(abertura({ tipo: 'reload', referrer: jogo }));
  assert.ok(!abertura({ referrer: jogo }));
  assert.ok(!abertura({ tipo: 'back_forward' }));
  assert.ok(!abertura({ calmo: true }));
  assert.ok(!abertura({ antigo: true }), 'navegador sem @property vai direto para o site');
});

test('abertura dura no máximo 5 s e só aparece se o script ligar', () => {
  assert.match(html, /\.abertura \*\{animation-duration:5s/);
  assert.match(html, /\.abertura\{display:none\}/);
});

// roda o script da abertura com relógio, animações e eventos falsos
function tocar({ ligada = true } = {}) {
  const js = html.match(/<script>\s*\(\(\) => \{\s*\/\/ abertura:[\s\S]*?<\/script>/)[0].replace(/<\/?script>/g, '');
  const classes = new Set(ligada ? ['abrindo'] : []); classes.remove = classes.delete;
  const ouvintes = new Map(), timers = new Map(), pano = {}; let n = 0;
  const ab = { fora: false, classList: new Set(), remove() { this.fora = true; },
    querySelector: () => ({ addEventListener: (ev, fn) => { pano[ev] = fn; } }) };
  const anims = [{ animationName: 'ab-furo', currentTime: 500 }, { animationName: 'pulso', currentTime: 500 }];
  new Function('document', 'addEventListener', 'removeEventListener', 'setTimeout', 'clearTimeout', js)(
    { getElementById: () => ab, documentElement: { classList: { contains: c => classes.has(c), remove: c => classes.delete(c) } }, getAnimations: () => anims },
    (ev, fn) => ouvintes.set(ev, fn), ev => ouvintes.delete(ev),
    (fn, ms) => { timers.set(++n, { fn, ms }); return n; }, id => timers.delete(id));
  const vencer = () => { const [id, t] = [...timers][0]; timers.delete(id); t.fn(); return t.ms; };
  return { ab, classes, ouvintes, pano, anims, vencer };
}

test('abertura: clique, tecla ou rolagem pula e libera o site', () => {
  for (const ev of ['click', 'keydown', 'wheel', 'touchmove']) {
    const t = tocar(); t.ouvintes.get(ev)();
    assert.ok(t.ab.classList.has('aberto'), ev);
    assert.deepStrictEqual(t.anims.map(a => a.currentTime), [3350, 500], 'só mexe nas animações da abertura');
    assert.ok(!t.ouvintes.has(ev), 'não pula duas vezes');
  }
});

test('abertura: libera aos 3,35 s e sempre sai da página', () => {
  const a = tocar(); assert.strictEqual(a.vencer(), 3350);
  assert.ok(a.ab.classList.has('aberto') && !a.ab.fora);
  a.pano.animationend(); assert.ok(a.ab.fora && !a.classes.has('abrindo'), 'sai no fim da animação');
  const b = tocar(); b.vencer(); b.vencer(); assert.ok(b.ab.fora, 'sai mesmo sem o fim da animação');
  const c = tocar(); c.ouvintes.get('pageshow')({ persisted: true }); assert.ok(c.ab.fora, 'sai na volta pelo histórico');
  assert.ok(tocar({ ligada: false }).ab.fora, 'sai na hora quando não vai tocar');
});

test('abertura: sem botão de som; com o áudio bloqueado a animação segue muda, sem recomeçar', () => {
  const js = html.match(/<script>\s*\(\(\) => \{\s*\/\/ abertura:[\s\S]*?<\/script>/)[0].replace(/<\/?script>/g, '');
  const rodar = estado => {
    const classes = new Set(), timers = [], anims = [{ animationName: 'ab-furo', currentTime: 900 }];
    classes.remove = classes.delete;
    const ab = { classList: classes, remove() {}, querySelector: () => ({ addEventListener() {} }) };
    const no = () => new Proxy(() => {}, { get: (_, k) => (k === 'connect' ? () => no() : k === 'getChannelData' ? () => [] : no()), set: () => true, apply: () => no() });
    let tons = 0;
    class AC { constructor() { this.state = estado; this.currentTime = 0; this.sampleRate = 10; this.destination = {}; }
      createGain() { return no(); } createOscillator() { tons++; return no(); } createBuffer() { return { getChannelData: () => [] }; }
      createBufferSource() { return no(); } createBiquadFilter() { return no(); }
      resume() { this.state = 'running'; this.onstatechange(); return Promise.resolve(); } close() {} }
    new Function('document', 'addEventListener', 'removeEventListener', 'setTimeout', 'clearTimeout', 'AudioContext', js)(
      { getElementById: id => (id === 'abertura' ? ab : null),
        documentElement: { classList: { contains: () => true, remove() {} } }, getAnimations: () => anims },
      () => {}, () => {}, (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, () => {}, AC);
    return { classes, timers, anims, tons: () => tons };
  };
  const livre = rodar('running');
  assert.ok(livre.tons() > 0, 'áudio liberado toca direto');
  const preso = rodar('suspended');
  assert.strictEqual(preso.tons(), 0, 'bloqueado: silêncio');
  assert.deepStrictEqual(preso.timers.map(x => x.ms), [3350], 'nada além do relógio da abertura');
  assert.strictEqual(preso.anims[0].currentTime, 900, 'a animação não recomeça');
  assert.ok(!/ab-som|🔊/.test(html), 'sem botão de som na página');
});

test('cartão do link (WhatsApp): título, descrição e foto que existe e é leve', () => {
  const og = n => (html.match(new RegExp(`<meta property="og:${n}" content="([^"]+)"`)) || [])[1];
  assert.ok(og('title').includes('HRO Games X') && og('description'));
  const img = og('image'), base = 'https://hrogamesx.com.br/'; assert.ok(img.startsWith(base), 'a foto precisa do endereço completo');
  assert.ok(fs.statSync(path.join(raiz, img.slice(base.length).split('?')[0])).size < 300 * 1024, 'foto pesada: o WhatsApp pode não mostrar');
});

// lançou jogo novo? ponha o card em primeiro na vitrine dele, com NEW (só os personalizados não têm), e aponte o aviso "NOVO" para ele
const NOVO = 'conta-relampago', PERSONALIZADOS = ['julia-naruta', 'piscina-do-douglinhas'], GRATIS = ['conta-relampago', 'capivara-street', 'cobra', 'torre'], SO_SKINS = ['cobra']   /* o jogo todo é grátis e só vende skins */;
const vitrine = c => { const i = html.indexOf(`<section class="vitrine ${c}"`); return html.slice(i, html.indexOf('</section>', i)); };
const jogosDe = c => [...vitrine(c).matchAll(/<a href="([^"/]+)\/"/g)].map(m => m[1]);

test('ordem das vitrines: em destaque (começam grátis), 100% grátis e, por último, personalizados', () => {
  assert.deepEqual([...html.matchAll(/<section class="vitrine (\w+)"/g)].map(m => m[1]), ['comece', 'gratis', 'pers']);
  assert.ok(html.includes('href="#personalizados"') && html.includes('id="personalizados"'), 'o link do topo leva aos personalizados');
  assert.deepEqual(jogosDe('pers').sort(), [...PERSONALIZADOS].sort());
  assert.ok(jogosDe('comece').length > 0 && !jogosDe('comece').some(j => PERSONALIZADOS.includes(j)));
});

test('"Jogos em destaque": diz que começa grátis; o preço aparece uma vez, na frase da seção, e é o mesmo da loja de cada jogo; os cards dizem "Comece grátis" sem número de fases', () => {
  const LOJAS = { 'ninja-das-sombras': 'src/loja.js', 'ataque-dos-monstros': 'src/loja.js', 'batalha-das-torres': 'src/loja-site.js', 'barquinho-3d': 'src/loja-site.js' };
  assert.deepEqual(jogosDe('comece').sort(), Object.keys(LOJAS).sort());
  const precos = vitrine('comece').match(/R\$&nbsp;[\d,]+/g); assert.equal(precos.length, 1);
  for (const [j, f] of Object.entries(LOJAS)) assert.equal(ler(`${j}/${f}`).match(/\bPRECO(?:_PADRAO)? = 'R\$(?:\\u00a0|\s)([\d,]+)'/)[1], precos[0].split(';')[1], j);
  assert.ok(vitrine('comece').includes('>Jogos em destaque</h2>') && vitrine('comece').includes('Comece grátis:'));
  assert.ok(!/fases grátis|mares grátis/.test(html), 'os cards não falam em número de fases grátis');
  for (const j of jogosDe('comece')) assert.match(vitrine('comece'), new RegExp(`<a href="${j}/"[^>]*><b>[^<]+</b><span class="selo">Comece grátis</span>`), j);
  for (const j of jogosDe('gratis')) assert.match(vitrine('gratis'), new RegExp(`<a href="${j}/"[^>]*><b>[^<]+</b>(<span class="selos">)?<span class="selo">100% grátis</span>`), j);
});

test('"100% grátis": só jogo sem loja, que abre e joga, desafia um amigo e no fim convida para um pago e para o site', () => {
  assert.deepEqual(jogosDe('gratis'), GRATIS);
  const pagos = jogosDe('comece');
  // a Capivara é um arquivo só e escreve os convites na hora: os links saem do código dela
  const cap = ler('capivara-street/index.html'), jogos = cap.match(/NOMES = \{([^}]+)\}/)[1];
  assert.ok(!/supabase|loja/i.test(cap), 'capivara-street: tem loja');
  assert.ok(cap.includes("'Desafiar um amigo'") && cap.includes('wa.me/?text='), 'capivara-street: desafiar');
  assert.ok(cap.includes("SITE = 'https://hrogamesx.com.br/'") && cap.includes('<a class="todos" href="${SITE}"') && cap.includes('>Conheça nossos outros jogos</a>') && cap.includes('href="${SITE}${j}/"'), 'capivara-street: convite para o site e para os jogos');
  for (const p of pagos) assert.ok(jogos.includes(p), `capivara-street: falta o convite para ${p}`);
  for (const j of GRATIS.filter(j => !SO_SKINS.includes(j) && j !== 'capivara-street')) {
    const t = ler(`${j}/index.html`);
    assert.ok(!/supabase|loja/i.test(t), `${j}: tem loja`);
    assert.ok(t.includes('>Desafiar um amigo</button>') && t.includes('src/desafio.js'), j);
    assert.ok(pagos.some(p => t.includes(`href="../${p}/"`)), `${j}: falta o convite para um jogo pago`);
    assert.match(t, /<a class="site" href="\.\.\/"[^>]*><b>Conheça nossos outros jogos</, `${j}: o quadro que leva ao site`);
  }
});

test('o jogo mais novo vem primeiro na vitrine dele, todos menos os personalizados têm NEW, e o aviso NOVO leva até ele', () => {
  const cards = html.split('<div class="card-video"').slice(1);
  assert.deepEqual(cards.filter(c => c.includes('class="new"')).map(c => c.match(/<a href="([^"/]+)\//)[1]), [...jogosDe('comece'), ...jogosDe('gratis')]);
  const ondeEsta = PERSONALIZADOS.includes(NOVO) ? 'pers' : GRATIS.includes(NOVO) ? 'gratis' : 'comece';
  assert.equal(jogosDe(ondeEsta)[0], NOVO);
  const aviso = html.match(/<a class="novidade" href="([^"]+)"[^>]*>(.*?)<\/a>/);
  assert.ok(aviso && html.includes(`id="${aviso[1].slice(1)}"`) && vitrine(ondeEsta).includes(`id="${aviso[1].slice(1)}"`), 'o aviso aponta para a vitrine do jogo novo');
  assert.ok(aviso[2].includes(html.match(new RegExp(`<a href="${NOVO}/"[^>]*><b>([^<]+)</b>`))[1]), 'o aviso diz o nome do jogo novo');
});

test('o "Quero o meu" da vitrine de personalizados abre a encomenda', () => {
  assert.ok(vitrine('pers').includes('data-abre-encomenda'));
  assert.ok(/querySelectorAll\('\[data-abre-encomenda\]'\)[^\n]*getElementById\('abre-encomenda'\)\.click\(\)/.test(html));
});

test('o link #encomenda abre a janela da encomenda, e o Conta Relâmpago usa ele', () => {
  assert.ok(html.includes("location.hash === '#encomenda') addEventListener('load'") && ler('conta-relampago/index.html').includes('href="../#encomenda"'));
});

test('jogos com avatar de gente avisam na tela inicial que dá para ver a foto', () => {
  for (const f of ['julia-naruta/index.html', 'piscina-do-douglinhas/src/main.js']) {
    const t = ler(f); assert.ok(/Clique no avatar/.test(t) && /para ver a foto!/.test(t), f);
  }
});

test('cartão do link: cada jogo da vitrine tem título, descrição com o autor e foto própria', () => {
  const jogos = [...html.matchAll(/<a href="([\w-]+)\/"/g)].map(m => m[1]);
  assert.ok(jogos.length >= 3);
  for (const j of jogos) {
    const t = ler(`${j}/index.html`), og = p => (t.match(new RegExp(`<meta property="og:${p}" content="([^"]*)"`)) || [])[1] || '';
    assert.match(og('title'), /\| HRO Games X$/, j);
    assert.match(og('description'), /Por HRO Games X$/, j);
    assert.equal(og('url'), `https://hrogamesx.com.br/${j}/`);
    assert.ok(og('image').startsWith(`https://hrogamesx.com.br/img/compartilhar-${j}.jpg`), j);
    const foto = fs.statSync(path.join(raiz, `img/compartilhar-${j}.jpg`));
    assert.ok(foto.size < 300_000, `${j}: foto pesada demais para o WhatsApp`);
  }
});

test('marca: o logo de botões aparece no topo e serve de favicon', () => {
  const t = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
  assert.match(t, /<header>\s*<img class="logo" src="img\/marca\/logo.svg"/);
  assert.ok(t.includes('<link rel="icon" type="image/svg+xml" href="img/marca/logo.svg">'));
  const svg = fs.readFileSync(path.join(raiz, 'img/marca/logo.svg'), 'utf8');
  assert.ok(svg.length < 20000, 'o logo do topo tem de ser leve');
  for (const cor of ['#ffd166', '#4fd1ff', '#ff6b57', '#3be27a']) assert.ok(svg.includes(cor), cor);
});

test('topo: Instagram e YouTube ao lado do nome', () => {
  const t = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
  const topo = t.slice(t.indexOf('<header>'), t.indexOf('</header>'));
  assert.ok(topo.includes('href="https://www.instagram.com/hrogamesx/"'), 'falta o Instagram no topo');
  assert.ok(topo.includes('href="https://www.youtube.com/@HROGAMESX"'), 'falta o YouTube no topo');
  assert.ok(topo.includes('href="https://www.tiktok.com/@hrogamesx"'), 'falta o TikTok no topo');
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
