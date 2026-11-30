/* Captura gameplay de verdade para o vídeo: abre o jogo no Chrome sem janela, para o relógio
 * (requestAnimationFrame e performance.now na mão) e avança 2 passos de 1/60 s por quadro de
 * vídeo = 30 fps exatos. O robô dos testes (tests/robot.js) joga as fases; na fase 4 um
 * "jogador" aperta a sequência certa a cada 0,3 s. Math.random tem semente fixa: sai sempre igual.
 *
 *   node scripts/capturar.mjs mapa   → public/gameplay/mapa.json + linha do tempo no terminal
 *   node scripts/capturar.mjs        → um JPG por quadro de cada trecho de clips.json
 *   node scripts/capturar.mjs tronco amigos → refaz só esses trechos (ids do clips.json)
 *
 * Cena (clips.json): "prologo" (piquenique + transformação), "fase:N" (do começo),
 * "chefe:N" (do pergaminho antes do chefe), "final" (luta do Hebizō até o fim; conta do
 * começo do final). "de" = quadros pulados antes de gravar.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const VIDEO = path.join(AQUI, '..');
const JOGO = path.join(VIDEO, '..');
const SAIDA = path.join(VIDEO, 'public', 'gameplay');
const W = 1080, H = 1920;                      // 3× a tela lógica (360×640)

function chrome() {
  const base = path.join(VIDEO, 'node_modules', '.remotion', 'chrome-headless-shell');
  for (const v of fs.existsSync(base) ? fs.readdirSync(base) : []) {
    const p = path.join(base, v, 'linux64', 'chrome-headless-shell-linux64', 'chrome-headless-shell');
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Chrome não achado: rode "npx remotion browser ensure"');
}

// servidor estático só da pasta do jogo (file:// "suja" o canvas e não deixa ler os pixels)
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
function servir() {
  const srv = http.createServer((req, res) => {
    const nada = () => { res.writeHead(404); res.end(); };
    let rel;
    try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html'; } catch { return nada(); }
    const file = path.resolve(JOGO, rel);
    let arquivo = false;
    try { arquivo = fs.statSync(file).isFile(); } catch { /* não existe */ }
    if (!file.startsWith(JOGO + path.sep) || file.startsWith(VIDEO + path.sep) || !arquivo) return nada();
    res.writeHead(200, { 'content-type': TIPOS[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).on('error', () => res.end()).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

// antes do jogo carregar: relógio parado e laço guardado (avançamos na mão)
function relogio() {
  window.__now = 1000;
  performance.now = () => window.__now;
  window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
  try { localStorage.setItem('jn-modo', 'facil'); localStorage.setItem('jn-mudo', '1'); } catch { /* ok */ }
}

// roda dentro da página: o robô dirige o jogo trocando a entrada do Logic.stepWorld
function driver() {
  const J = window.__jn, R = window.__robot, step0 = window.Logic.stepWorld, press0 = window.Tronco.press;
  let ev = [], entrada = null, mundo = null, k = 0, plano = null, espera = 0, seed = 0;
  window.Logic.stepWorld = function (Wd, input, dt) {
    const r = step0.call(this, Wd, entrada || input, dt);
    for (const o of r.out) ev.push(o.kind === 'boss-hit' || o.kind === 'damage' ? `${o.kind}:${o.type || ''}` : o.kind);
    return r;
  };
  window.Tronco.press = function (g, key) {
    const out = press0.call(this, g, key);
    for (const o of out) ev.push('t-' + o.kind);
    return out;
  };
  const passo = () => {
    const Wd = J.W, st = J.state;
    entrada = null;
    if (Wd !== mundo) { mundo = Wd; k = 0; plano = null; espera = 0; }
    if (st === 'play' && Wd && !Wd.tronco) {
      if (k % 15 === 0 || !plano) plano = R.choose(Wd);
      entrada = R.inputOf(plano.a, k % 15, Wd._fr = (Wd._fr || 0) + 1); k++;
      J.keys.left = entrada.dir < 0; J.keys.right = entrada.dir > 0;   // some com o COMO JOGAR, como uma pessoa
    } else if (st === 'play' && Wd && Wd.tronco) {
      const g = Wd.g;
      if (Wd.sub === 'play' && g.phase === 'play') { if (++espera >= 16) { espera = 0; J.presses.push(g.seq[g.pos]); } }
      else espera = 8;                                                    // a 1ª tecla de cada sequência sai mais rápido
    }
    window.__now += 1000 / 60;
    const cb = window.__raf; window.__raf = null; cb(window.__now);
  };
  window.__cap = {
    async start(cena) {
      seed = 20261130;
      Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
      const [tipo, n] = cena.split(':');
      const fase = tipo === 'prologo' ? 1 : tipo === 'final' ? 5 : +n;
      J.choosePhase(fase);
      J.startGame();
      if (tipo === 'fase' && fase === 1) J.startPhase(0);
      if (tipo === 'chefe' || tipo === 'final') J.startPhase(window.Logic.bossCheckpoint(window.Levels.PHASES[fase - 1]));
      mundo = null;
    },
    // um quadro de vídeo = 2 passos de 1/60 s
    frame() {
      ev = [];
      passo(); passo();
      const Wd = J.W;
      return { st: J.state, ev, boss: Wd && Wd.boss ? `${Wd.boss.kind || 'yoru'}:${Wd.boss.hp}` : null,
        sub: Wd && Wd.tronco ? `${Wd.sub}:${Wd.g.round}` : null, d: Wd && Wd.p ? Math.round(Wd.p.d) : null };
    },
  };
}

async function main() {
  const modo = process.argv[2] || 'clipes';
  const srv = await servir();
  const url = `http://127.0.0.1:${srv.address().port}/index.html?debug`;
  const browser = await puppeteer.launch({ executablePath: chrome(), headless: true, args: ['--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
    page.on('pageerror', e => console.error('erro na página:', e.message));
    await page.evaluateOnNewDocument(relogio);
    await page.goto(url, { waitUntil: 'networkidle0' });
    await page.waitForFunction(() => window.__jn && window.Tronco && window.Levels, { timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    const robo = fs.readFileSync(path.join(JOGO, 'tests', 'robot.js'), 'utf8');
    // o robô simula com uma cópia do Logic: a troca de entrada vale só para o jogo de verdade
    await page.addScriptTag({ content: `(function(){var module={exports:{}};var require=function(){return Object.assign({},window.Logic)};${robo}\nwindow.__robot=module.exports;})();` });
    await page.evaluate(driver);
    fs.mkdirSync(SAIDA, { recursive: true });

    // grava/avança uma cena; final: espera o state 'final' antes de contar
    async function rodar(cena, de, quadros, gravar, aoQuadro, cada = 1) {
      await page.evaluate(c => window.__cap.start(c), cena);
      if (cena === 'final') {
        let n = 0;
        while ((await page.evaluate(() => window.__cap.frame())).st !== 'final') if (++n > 30 * 240) throw new Error('não chegou no final');
      }
      for (let f = 0; f < de; f++) await page.evaluate(() => window.__cap.frame());
      for (let f = 0; f < quadros; f++) {
        const q = await page.evaluate(() => window.__cap.frame());
        if (gravar && f % cada === 0) {
          const jpg = await page.evaluate(() => document.getElementById('game').toDataURL('image/jpeg', 0.88));
          fs.writeFileSync(path.join(gravar, String(f).padStart(4, '0') + '.jpg'), Buffer.from(jpg.split(',')[1], 'base64'));
        }
        if (aoQuadro && aoQuadro(q, f) === false) break;
      }
    }

    if (modo === 'folha') {                    // 1 quadro a cada 10, para escolher os trechos
      const [cena, de = 0, quadros = 600] = process.argv.slice(3);
      const dir = path.join(SAIDA, 'folha', cena.replace(':', '-'));
      fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
      await rodar(cena, +de, +quadros, dir, null, 10);
      return;
    }
    if (modo === 'mapa') {
      const CENAS = { prologo: 30 * 18, 'fase:1': 30 * 30, 'chefe:1': 30 * 40, 'fase:2': 30 * 30, 'chefe:2': 30 * 50,
        'fase:3': 30 * 40, 'chefe:3': 30 * 60, 'fase:4': 30 * 80, 'fase:5': 30 * 40, 'chefe:5': 30 * 90, final: 30 * 36 };
      const mapa = {};
      for (const [cena, max] of Object.entries(CENAS)) {
        const linha = [];
        mapa[cena] = [];
        let ultimo = '';
        await rodar(cena, 0, max, null, (q, f) => {
          mapa[cena].push(q);
          const est = `${q.st}${q.sub ? ' ' + q.sub : ''}${q.boss ? ' ' + q.boss : ''}`;
          if (est !== ultimo || q.ev.some(e => !/^(jump|step|throw|t-ok)$/.test(e))) {
            linha.push(`${f}:${est !== ultimo ? '[' + est + ']' : ''}${q.ev.filter(e => !/^(jump|step|t-ok)$/.test(e)).join(',')}`);
            ultimo = est;
          }
          if (q.st === 'victory' && f > 0 && mapa[cena].filter(x => x.st === 'victory').length > 60) return false;
        });
        console.log(`\n== ${cena} (${mapa[cena].length} quadros)\n${linha.join('  ')}`);
      }
      fs.writeFileSync(path.join(SAIDA, 'mapa.json'), JSON.stringify(mapa));
      return;
    }

    const clips = JSON.parse(fs.readFileSync(path.join(VIDEO, 'clips.json'), 'utf8'));
    const so = process.argv.slice(2);           // ids do clips.json; vazio = todos
    const desconhecidos = so.filter(id => !clips.some(c => c.id === id));
    if (desconhecidos.length) throw new Error(`id fora do clips.json: ${desconhecidos.join(', ')}`);
    const metaArq = path.join(VIDEO, 'src', 'gameplay.json');
    // refazendo todos, começa do zero (não sobra trecho que saiu do clips.json)
    const meta = so.length && fs.existsSync(metaArq) ? JSON.parse(fs.readFileSync(metaArq, 'utf8')) : {};
    for (const c of clips) {
      if (so.length && !so.includes(c.id)) continue;
      const dir = path.join(SAIDA, c.id);
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
      const quadros = [];
      await rodar(c.cena, c.de, c.quadros, dir, q => { quadros.push({ ev: q.ev.filter(e => !/^(jump|step|t-ok)$/.test(e)) }); });
      meta[c.id] = quadros;
      console.log(`${c.id}: ${c.cena}, quadros ${c.de}–${c.de + c.quadros}`);
    }
    fs.writeFileSync(metaArq, JSON.stringify(meta));
  } finally {
    await browser.close();
    srv.close();
  }
}

main().catch(e => { console.error(e); process.exit(1); });
