/* Captura gameplay de verdade para o vídeo: abre o jogo no Chrome sem janela, o robô dos
 * testes (tests/robot.js) joga, e o laço do jogo é avançado na mão — 4 passos de 1/120 s
 * por quadro = 30 fps exatos, sem depender da velocidade da máquina. Math.random tem semente
 * fixa: rodar de novo dá os mesmos quadros.
 *
 *   node scripts/capturar.mjs mapa   → public/gameplay/mapa.json (o que aparece em cada quadro)
 *   node scripts/capturar.mjs        → um JPG por quadro de cada trecho de clips.json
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
const W = 1600, H = 900;                     // 2,5× a tela lógica (640×360)
const STEPS_POR_QUADRO = 4;

function chrome() {
  const base = path.join(VIDEO, 'node_modules', '.remotion', 'chrome-headless-shell');
  for (const v of fs.existsSync(base) ? fs.readdirSync(base) : []) {
    const p = path.join(base, v, 'linux64', 'chrome-headless-shell-linux64', 'chrome-headless-shell');
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Chrome não achado: rode "npx remotion browser ensure"');
}

// servidor estático só da pasta do jogo (file:// "suja" o canvas e não deixa ler os pixels)
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json' };
function servir() {
  const srv = http.createServer((req, res) => {
    const nada = () => { res.writeHead(404); res.end(); };
    let rel;
    try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html'; } catch { return nada(); }
    const file = path.resolve(JOGO, rel);
    let arquivo = false;
    try { arquivo = fs.statSync(file).isFile(); } catch { /* não existe */ }
    if (!file.startsWith(JOGO + path.sep) || file.startsWith(VIDEO) || !arquivo) return nada();
    res.writeHead(200, { 'content-type': TIPOS[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).on('error', () => res.end()).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

// roda dentro da página: o robô dirige o jogo pelo gancho ?debug (window.__pdd)
function driver() {
  const P = window.__pdd, S = P.S, R = window.__robot;
  let rec = null;
  const step0 = window.Logic.stepWorld;
  window.Logic.stepWorld = function (...a) {                 // anota eventos só do jogo de verdade
    const r = step0.apply(this, a);
    if (rec) for (const o of r.out) rec.push(o.kind === 'item' || o.kind === 'damage' ? `${o.kind}:${o.type}` : o.kind);
    return r;
  };
  let k = 0, plan = null, seed = 0;
  window.__cap = {
    start(idx, mode) {
      seed = 20261129;
      Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
      P.setMode(mode); P.startPhase(idx, false); k = 0; plan = null;
    },
    // avança um quadro de vídeo; devolve o que interessa para os efeitos
    frame(draw) {
      const ev = [];
      for (let i = 0; i < 4; i++) {
        if (S.mode === 'play') {
          if (k % R.A_STEPS === 0) plan = R.choose(S);
          S.inputOverride = R.inputOf(plan.a, k % R.A_STEPS); k++;
        } else S.inputOverride = null;
        rec = ev; P.update(1 / 120); rec = null;
      }
      if (draw) P.draw();
      const cam = S.cam, vis = new Set();
      for (const e of S.ents) if (e.alive && e.x + e.w > cam && e.x < cam + 640) vis.add(e.type);
      return {
        mode: S.mode, x: Math.round(S.p.x - cam), y: Math.round(S.p.y), ev,
        vis: [...vis], sp: S.st.sp, cut: S.cut ? +S.cut.t.toFixed(2) : null,
      };
    },
  };
}

async function main() {
  const modo = process.argv[2] || 'clipes';
  const srv = await servir();
  const url = `http://127.0.0.1:${srv.address().port}/index.html?debug`;
  const browser = await puppeteer.launch({ executablePath: chrome(), headless: true, args: ['--no-sandbox', '--mute-audio'] });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
    page.on('pageerror', e => console.error('erro na página:', e.message));
    await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });  // laço parado: avançamos na mão
    await page.goto(url, { waitUntil: 'networkidle0' });
    await page.waitForFunction(() => window.__pdd && window.__pdd.S.mode === 'title', { timeout: 15000 });
    const robo = fs.readFileSync(path.join(JOGO, 'tests', 'robot.js'), 'utf8');
    await page.addScriptTag({ content: `(function(){var module={exports:{}};var require=function(){return window.Logic};${robo}\nwindow.__robot=module.exports;})();` });
    await page.evaluate(driver);
    fs.mkdirSync(SAIDA, { recursive: true });

    if (modo === 'mapa') {
      const mapa = {};
      for (let idx = 0; idx < 5; idx++) {
        await page.evaluate(i => window.__cap.start(i, 'facil'), idx);
        const quadros = [];
        for (let f = 0; f < 30 * 90; f++) {
          const q = await page.evaluate(() => window.__cap.frame(false));
          quadros.push(q);
          if (q.mode === 'done') break;
        }
        mapa[idx + 1] = quadros;
        console.log(`fase ${idx + 1}: ${quadros.length} quadros (${(quadros.length / 30).toFixed(1)} s)`);
      }
      fs.writeFileSync(path.join(SAIDA, 'mapa.json'), JSON.stringify(mapa));
      return;
    }

    const clips = JSON.parse(fs.readFileSync(path.join(VIDEO, 'clips.json'), 'utf8'));
    const meta = {};
    for (const c of clips) {
      const dir = path.join(SAIDA, c.id);
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
      await page.evaluate(i => window.__cap.start(i, 'facil'), c.fase - 1);
      for (let f = 0; f < c.de; f++) await page.evaluate(() => window.__cap.frame(false));
      const quadros = [];
      for (let f = 0; f < c.quadros; f++) {
        const q = await page.evaluate(() => window.__cap.frame(true));
        const jpg = await page.evaluate(() => document.getElementById('game').toDataURL('image/jpeg', 0.9));
        fs.writeFileSync(path.join(dir, String(f).padStart(4, '0') + '.jpg'), Buffer.from(jpg.split(',')[1], 'base64'));
        quadros.push({ x: q.x, y: q.y, ev: q.ev, mode: q.mode });
      }
      meta[c.id] = quadros;
      console.log(`${c.id}: fase ${c.fase}, quadros ${c.de}–${c.de + c.quadros}`);
    }
    fs.writeFileSync(path.join(VIDEO, 'src', 'gameplay.json'), JSON.stringify(meta));
  } finally {
    await browser.close();
    srv.close();
  }
}

main().catch(e => { console.error(e); process.exit(1); });
