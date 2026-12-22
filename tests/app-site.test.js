// Site como app (PWA) e loja do site do Batalha das Torres.  Rodar: node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const raiz = path.join(__dirname, '..');
const ler = f => fs.readFileSync(path.join(raiz, f), 'utf8');

test('manifests: nome, início, modo app e ícones que existem (192, 512 e mascarável)', () => {
  for (const [f, nome] of [['manifest.webmanifest', 'HRO Games'], ['batalha-das-torres/manifest.webmanifest', 'Batalha das Torres']]) {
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
  const arquivos = [...lista.matchAll(/'([^']+)'/g)].map(m => m[1]).filter(a => !['logica', 'biomas', 'tutorial', 'final', 'abertura', 'loja-site', 'main'].includes(a));
  for (const n of ['logica', 'biomas', 'tutorial', 'final', 'abertura', 'loja-site', 'main']) arquivos.push(`batalha-das-torres/src/${n}.js`);
  for (const a of arquivos) assert.ok(fs.existsSync(path.join(raiz, a.endsWith('/') ? a + 'index.html' : a)), `sw.js lista ${a}, que não existe`);
  const html = ler('batalha-das-torres/index.html');
  for (const m of html.matchAll(/<script src="([^"?]+)/g)) {
    const a = path.posix.normalize(path.posix.join('batalha-das-torres', m[1]));
    assert.ok(arquivos.includes(a), `o jogo usa ${a}, mas o sw.js não guarda ao instalar`);
  }
  assert.match(sw, /\.\(mp4\|apk/, 'vídeo e apk não vão para o cache');
});

test('loja do site: confere código pelo resumo, ignora traço e minúscula', async () => {
  const loja = require(path.join(raiz, 'batalha-das-torres/src/loja-site.js'));
  const { createHash } = require('node:crypto');
  const codigo = 'HRO-ABCD-2345';
  globalThis.CODIGOS_BATALHA = [createHash('sha256').update('hro:HROABCD2345').digest('hex')];
  try {
    assert.equal(await loja.resumo(codigo), globalThis.CODIGOS_BATALHA[0]);
    assert.ok(await loja.confere('hro abcd 2345'));
    assert.ok(!(await loja.confere('HRO-ABCD-2346')));
    assert.ok(!(await loja.confere('')));
  } finally { delete globalThis.CODIGOS_BATALHA; }
  assert.equal(loja.GRATIS, 11);
  assert.equal(loja.PRECO, 'R$ 4,90');
});

test('loja do site fica desligada sem link de pagamento ou sem códigos (site segue todo grátis)', () => {
  const t = ler('batalha-das-torres/src/loja-site.js');
  assert.match(t, /const ligada = \(\) => !!PAGAMENTO && codigos\(\)\.length > 0;/);
  assert.match(t, /if \(!ligada\(\)\) return;/);
  assert.match(t, /if \(root\.Loja \|\| root\.Capacitor\) return;/, 'no app Android, quem cobra é a Play');
  const html = ler('batalha-das-torres/index.html');
  assert.ok(html.indexOf('codigos.js') < html.indexOf('src/loja-site.js') && html.indexOf('src/loja-site.js') < html.indexOf('src/main.js'), 'ordem: codigos, loja-site, main');
});

test('codigos.js só tem resumos (64 hex), nunca o código em si', () => {
  const t = ler('batalha-das-torres/codigos.js');
  assert.ok(!/HRO-?[A-Z0-9]{4}-?[A-Z0-9]{4}/.test(t.replace(/\/\*[\s\S]*?\*\//, '')), 'tem código em claro no codigos.js');
  for (const m of t.matchAll(/'([^']*)'/g)) assert.match(m[1], /^[0-9a-f]{64}$/);
});

test('gerador de códigos: acrescenta só resumos no repo e grava os códigos fora dele', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hro-'));
  fs.mkdirSync(path.join(tmp, 'batalha-das-torres')); fs.mkdirSync(path.join(tmp, 'ferramentas'));
  fs.copyFileSync(path.join(raiz, 'batalha-das-torres/codigos.js'), path.join(tmp, 'batalha-das-torres/codigos.js'));
  fs.copyFileSync(path.join(raiz, 'ferramentas/codigos.mjs'), path.join(tmp, 'ferramentas/codigos.mjs'));
  const fora = path.join(tmp, 'fora', 'lista.txt');
  execFileSync(process.execPath, ['ferramentas/codigos.mjs', '3'], { cwd: tmp, env: { ...process.env, CODIGOS_ARQUIVO: fora } });
  execFileSync(process.execPath, ['ferramentas/codigos.mjs', '2'], { cwd: tmp, env: { ...process.env, CODIGOS_ARQUIVO: fora } });
  const codigos = fs.readFileSync(fora, 'utf8').trim().split('\n').map(l => l.split(' ')[0]);
  assert.equal(codigos.length, 5);
  for (const c of codigos) assert.match(c, /^HRO-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
  const js = fs.readFileSync(path.join(tmp, 'batalha-das-torres/codigos.js'), 'utf8');
  global.window = {}; new Function('window', js)(global.window);
  const { createHash } = require('node:crypto');
  const hashes = global.window.CODIGOS_BATALHA; delete global.window;
  assert.equal(hashes.length, 5);
  for (const c of codigos) assert.ok(hashes.includes(createHash('sha256').update('hro:' + c.replace(/-/g, '')).digest('hex')));
  assert.ok(!codigos.some(c => js.includes(c)), 'código em claro foi parar no repositório');
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('jogo: no site, links para fora abrem em aba nova e a loja do site tem o campo do código', () => {
  const m = ler('batalha-das-torres/src/main.js');
  assert.match(m, /const ehApp = !!\(Loja && !Loja\.web\);/);
  assert.ok(!m.includes('portao(url, !!Loja)') && !m.includes('app: !!Loja'), 'site não pode se passar por app');
  for (const id of ['lojaCodigo', 'bComprovante', 'codigo', 'bCodigo']) assert.ok(m.includes(`id="${id}"`), `falta #${id}`);
  assert.match(m, /Loja\.abrePagamento = \(\) => \{ abre\(Loja\.pagamento\)/, 'pagamento passa pela trava para adultos');
});
