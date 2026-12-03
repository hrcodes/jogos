/* Grava o jogo de verdade, um JPG por quadro (30 fps), em pé e deitado: public/gameplay/<formato>/<cena>/NNN.jpg
 * O relógio é na mão e o robô de ../tests/robo.js pilota. Usa a placa de vídeo (ANGLE/Vulkan).
 *   node scripts/capturar.mjs            → tudo
 *   node scripts/capturar.mjs kraken     → só essas cenas (ids do src/cenas.json) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';

const VIDEO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), JOGO = path.join(VIDEO, '..');
const base = path.join(VIDEO, 'node_modules', '.remotion', 'chrome-headless-shell');
const exe = (fs.existsSync(base) ? fs.readdirSync(base) : []).map(v => path.join(base, v, 'linux64', 'chrome-headless-shell-linux64', 'chrome-headless-shell')).find(p => fs.existsSync(p));
if (!exe) throw new Error('Chrome não achado: rode "npx remotion browser ensure"');
const pedidas = process.argv.slice(2), cenas = JSON.parse(fs.readFileSync(path.join(VIDEO, 'src', 'cenas.json'), 'utf8')).filter(c => !pedidas.length || pedidas.includes(c.id));
const robo = fs.readFileSync(path.join(JOGO, 'tests', 'robo.js'), 'utf8').replace(/const L = require.*\n/, '').replace(/module\.exports.*/, '');

const b = await puppeteer.launch({ executablePath: exe, headless: true, args: ['--no-sandbox', '--mute-audio', '--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan'] });
for (const [formato, width, height] of [['em-pe', 1080, 1920], ['deitado', 1920, 1080]]) for (const c of cenas) {
  const p = await b.newPage(); await p.setViewport({ width, height }); p.on('pageerror', e => console.log('[erro]', e.message));
  await p.evaluateOnNewDocument(() => { window.teste = true; try { localStorage.clear(); } catch (_) { /* ok */ } let s = 7; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  await p.goto(pathToFileURL(path.join(JOGO, 'index.html')).href);
  await p.addStyleTag({ content: '#hud,#aviso,#poderes,#tela,#dor,#direcional{display:none!important}' });
  // anda até o momento certo da cena
  const onde = await p.evaluate(`(() => {
    const L = window.Logica, c = ${JSON.stringify(c)}; ${robo}
    const seg = s => { for (let i = 0; i < s * 60; i++) atualiza(1 / 60); };
    if (c.id === 'menu') { seg(3); return 'menu'; }
    let n = 0, a = 0; const bot = J => { if (n++ % 6 === 0) a = pilota(J); const e = a - J.x; return Math.abs(e) < .2 ? 0 : Math.sign(e); };
    window.piloto = c.id === 'batida' ? () => 0 : bot; dados.modo = 'medio'; comeca(c.fase);
    const N = J.nivel, ate = f => { for (let i = 0; i < 20000 && modo === 'jogo' && !f(); i++) atualiza(1 / 60); };
    if (c.id === 'batida') { const o = N.obst.find(q => Math.abs(q.x) < q.r + .8); ate(() => J.d > o.d - J.vel * 1.5); }
    else if (c.id === 'poder') { const o = N.poderes.find(q => q.tipo === 'estrela'); ate(() => J.d > o.d - J.vel * .8); }
    else if (c.id === 'festa') { ate(() => false); seg(.3); }
    else { // trecho de 3 s com mais perigos do tipo
      const m = N.obst.filter(o => o.tipo === c.perigo && o.d > 150 && o.d < N.fim - 120), vale = o => N.obst.filter(q => q.tipo === c.perigo && q.d >= o.d && q.d < o.d + 45).length;
      const o = m.reduce((x, y) => (vale(y) > vale(x) ? y : x)); ate(() => J.d > o.d - J.vel * 1.5);
    }
    return modo + ' d=' + J.d.toFixed(0) + ' vidas=' + J.vidas;
  })()`);
  const pasta = path.join(VIDEO, 'public', 'gameplay', formato, c.id); fs.rmSync(pasta, { recursive: true, force: true }); fs.mkdirSync(pasta, { recursive: true });
  for (let i = 0; i < c.quadros; i++) {
    await p.evaluate('atualiza(1/60);atualiza(1/60);R.render(cena,cam)');
    await p.screenshot({ path: path.join(pasta, String(i).padStart(3, '0') + '.jpg'), type: 'jpeg', quality: 90 });
  }
  console.log(formato, c.id, onde); await p.close();
}
await b.close();
