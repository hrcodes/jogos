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
  await p.addStyleTag({ content: '#hud,#fogo,#aviso,#poderes,#tela,#dor,#direcional{display:none!important}' });
  // anda até o momento certo da cena
  const onde = await p.evaluate(`(() => {
    const L = window.Logica, c = ${JSON.stringify(c)}; ${robo}
    const seg = s => { for (let i = 0; i < s * 60; i++) atualiza(1 / 60); };
    if (c.id === 'menu') { seg(3); return 'menu'; }
    let n = 0, a = 0; const bot = J => { if (n++ % 6 === 0) a = J.K ? pilotaChefe(J) : pilota(J); atira = !!J.K && J.K.aberto; const e = a - J.x; return Math.abs(e) < .2 ? 0 : Math.sign(e); };
    window.piloto = bot; dados.modo = 'medio'; comeca(c.fase);
    const N = J.nivel, ate = f => { for (let i = 0; i < 20000 && modo === 'jogo' && !f(); i++) atualiza(1 / 60); };
    if (c.id === 'kraken' || c.id === 'canhao') { J.d = N.fim - 1; ate(() => J.K); }
    if (c.id === 'kraken') ate(() => J.K.t > 3 && J.K.golpes.some(g => g.tipo === 'patada'));
    else if (c.id === 'canhao') { ate(() => J.K.aberto); J.K.vida = 4; }
    else if (c.id === 'poder') { J.escudo = true; const o = N.poderes.find(q => q.tipo === 'estrela'); ate(() => J.d > o.d - J.vel * 1.2); Object.assign(J, { escudo: true, abalado: false, livre: 1.5 }); window.piloto = J => (o.pega ? bot(J) : Math.abs(o.x - J.x) < .3 ? 0 : Math.sign(o.x - J.x)); }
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
