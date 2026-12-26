// Site como app (PWA) e loja do site do Batalha das Torres.  Rodar: node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const raiz = path.join(__dirname, '..');
const ler = f => fs.readFileSync(path.join(raiz, f), 'utf8');

test('manifests: nome, início, modo app e ícones que existem (192, 512 e mascarável)', () => {
  for (const [f, nome] of [['manifest.webmanifest', 'HRO Games X'], ['batalha-das-torres/manifest.webmanifest', 'Batalha das Torres']]) {
    const m = JSON.parse(ler(f)), dir = path.dirname(f);
    assert.equal(m.name, nome);
    assert.equal(m.start_url, './'); assert.equal(m.scope, './');
    assert.ok(['standalone', 'fullscreen'].includes(m.display));
    for (const t of ['192x192', '512x512']) assert.ok(m.icons.some(i => i.sizes === t && i.purpose === 'any'), `${f}: falta ícone ${t}`);
    assert.ok(m.icons.some(i => i.purpose === 'maskable'), `${f}: falta ícone mascarável`);
    for (const i of m.icons) assert.ok(fs.existsSync(path.join(raiz, dir, i.src)), `${f}: ícone ${i.src} não existe`);
  }
});

test('vitrine e Batalha ligam o manifest, o ícone do iPhone e o instalar.js', () => {
  for (const [f, ic, js] of [['index.html', 'img/app/hro-apple-180.png', 'comum/instalar.js'], ['batalha-das-torres/index.html', 'icone-apple-180.png', '../comum/instalar.js']]) {
    const t = ler(f), dir = path.dirname(f);
    assert.ok(t.includes('<link rel="manifest" href="manifest.webmanifest">'), f);
    assert.ok(t.includes(`<link rel="apple-touch-icon" href="${ic}">`) && fs.existsSync(path.join(raiz, dir, ic)), f);
    assert.ok(t.includes(`<script src="${js}`), `${f} sem instalar.js`);
  }
  assert.ok(ler('index.html').includes('id="instalar" hidden'), 'botão de instalar começa escondido');
  assert.ok(ler('batalha-das-torres/index.html').includes('id="bInstala" hidden'), 'botão de instalar do jogo começa escondido');
});

test('service worker: guarda o que o Batalha precisa e tudo o que ele lista existe', () => {
  const sw = ler('sw.js');
  const lista = sw.slice(sw.indexOf('const INSTALA'), sw.indexOf('];', sw.indexOf('const INSTALA')));
  const arquivos = [...lista.matchAll(/'([^']+)'/g)].map(m => m[1]).filter(a => !['logica-site', 'biomas', 'tutorial', 'final', 'abertura', 'loja-site', 'main'].includes(a));
  for (const n of ['logica-site', 'biomas', 'tutorial', 'final', 'abertura', 'loja-site', 'main']) arquivos.push(`batalha-das-torres/src/${n}.js`);
  for (const a of arquivos) assert.ok(fs.existsSync(path.join(raiz, a.endsWith('/') ? a + 'index.html' : a)), `sw.js lista ${a}, que não existe`);
  const html = ler('batalha-das-torres/index.html');
  for (const m of html.matchAll(/<script src="([^"?]+)/g)) {
    const a = path.posix.normalize(path.posix.join('batalha-das-torres', m[1]));
    assert.ok(arquivos.includes(a), `o jogo usa ${a}, mas o sw.js não guarda ao instalar`);
  }
  assert.match(sw, /\.\(mp4\|apk/, 'vídeo e apk não vão para o cache');
});

test('site carrega só as fases grátis: logica-site.js sem gerador e igual ao logica.js até a fase 20 (mundos 1 e 2)', () => {
  const site = require(path.join(raiz, 'batalha-das-torres/src/logica-site.js'));
  const cheio = require(path.join(raiz, 'batalha-das-torres/src/logica.js'));
  assert.equal(site.FASES.length, 100);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(site.FASES.slice(0, 20))), JSON.parse(JSON.stringify(cheio.FASES.slice(0, 20))));
  for (let i = 20; i < 100; i++) assert.ok(site.FASES[i].bloqueada && !site.FASES[i].p.length, `fase ${i + 1} veio com mapa no site`);
  const t = ler('batalha-das-torres/src/logica-site.js');
  assert.ok(!/function gera/.test(t) && !t.includes(JSON.stringify(cheio.VARIANTES)), 'gerador de fases no arquivo do site');
  for (let i = 20; i < 100; i++) assert.ok(!t.includes(JSON.stringify(cheio.FASES[i].p)), `mapa da fase ${i + 1} no arquivo do site`);
  const html = ler('batalha-das-torres/index.html');
  assert.ok(html.includes('src/logica-site.js') && !/src\/logica\.js/.test(html), 'a página do site usa o logica-site.js');
});

test('logica-site.js está em dia com o logica.js (rode node ferramentas/monta-logica-site.mjs)', () => {
  const { execFileSync } = require('node:child_process');
  const antes = ler('batalha-das-torres/src/logica-site.js');
  execFileSync(process.execPath, [path.join(raiz, 'ferramentas/monta-logica-site.mjs')]);
  assert.equal(ler('batalha-das-torres/src/logica-site.js'), antes);
});

test('loja do site: protegida, chave pública só, fases vindas do banco, compra só com venda aberta', () => {
  const t = ler('batalha-das-torres/src/loja-site.js');
  assert.match(t, /from\('batalha_fases'\)/);
  assert.match(t, /sb_publishable_/);
  assert.ok(!/service_role|sb_secret_/.test(t), 'chave secreta no site');
  assert.match(t, /venda_aberta/);
  assert.match(t, /if \(root\.Loja \|\| root\.Capacitor/, 'no app Android, quem cobra é a Play');
  const html = ler('batalha-das-torres/index.html');
  const i = n => html.indexOf(n);
  assert.ok(i('lib/supabase-') > 0 && i('lib/supabase-') < i('src/loja-site.js') && i('src/loja-site.js') < i('src/main.js'), 'ordem: supabase, loja-site, main');
  assert.ok(i('src/logica-site.js') < i('src/loja-site.js'), 'a loja mexe nas fases do Logica');
  assert.ok(!html.includes('https://'.concat('cdn.')), 'biblioteca guardada no repositório, sem CDN');
});

test('funções do pagamento: confere no Mercado Pago, valor e referência, e não guardam segredo', () => {
  const criar = ler('servidor/supabase/functions/pagamento-criar/index.ts');
  const aviso = ler('servidor/supabase/functions/pagamento-aviso/index.ts');
  assert.match(criar, /venda_aberta/);
  assert.match(criar, /ref: `\$\{jogo\}\|\$\{email\}`/);
  assert.match(aviso, /api\.mercadopago\.com\/v1\/payments\/\$\{avisado\}/, 'busca o pagamento no Mercado Pago, não confia no aviso');
  assert.match(aviso, /avalia\(pg, antes, porItem \? cfg\.preco_min : cfg\.preco\)/, 'status, valor e moeda: regras.mjs, testado em estorno.test.js');
  for (const t of [criar, aviso]) assert.ok(!/APP_USR-|TEST-\d/.test(t), 'token no código');
});

test('jogo: no site, links para fora abrem em aba nova e a loja do site tem entrada por Google ou e-mail', () => {
  const m = ler('batalha-das-torres/src/main.js');
  assert.match(m, /const ehApp = !!\(Loja && !Loja\.web\);/);
  assert.ok(!m.includes('portao(url, !!Loja)') && !m.includes('app: !!Loja'), 'site não pode se passar por app');
  for (const id of ['lojaEntrar', 'bGoogle', 'lojaQuem']) assert.ok(m.includes(`id="${id}"`), `falta #${id}`);
  assert.match(m, /Final\.portao\(r\.link, false\)/, 'pagamento passa pela trava para adultos');
});

test('site: entra com o Google ou com qualquer e-mail e senha; esqueci a senha manda código', () => {
  const m = fs.readFileSync(path.join(raiz, 'batalha-das-torres/src/main.js'), 'utf8');
  const l = fs.readFileSync(path.join(raiz, 'batalha-das-torres/src/loja-site.js'), 'utf8');
  for (const id of ['bComEmail', 'lEmail', 'lSenha', 'bEntrar', 'bCriar', 'bEsqueci', 'bSair', 'lCodigo', 'bCodigo', 'lNova', 'bNova']) assert.ok(m.includes(`id="${id}"`), `falta #${id}`);
  assert.match(l, /signInWithPassword/); assert.match(l, /signUp\(/);
  assert.match(l, /signInWithOtp\(\{ email: limpo, options: \{ shouldCreateUser: false \} \}\)/, 'esqueci a senha não pode criar conta');
  assert.match(l, /verifyOtp/); assert.match(l, /updateUser\(\{ password/);
  assert.ok(!m.includes('id="lSenha" type="text"'), 'senha em campo de senha');
});

test('mundo 2 mostra o avião antes da compra (base aérea para capturar nas fases 16 e 18)', () => {
  const site = require(path.join(raiz, 'batalha-das-torres/src/logica-site.js'));
  for (const n of [16, 18]) assert.ok(site.FASES[n - 1].p.some(q => q[0] === 'c' && q[5] === 4), `fase ${n} sem base aérea`);
  assert.match(ler('batalha-das-torres/src/loja-site.js'), /const GRATIS = 20;/);
});
