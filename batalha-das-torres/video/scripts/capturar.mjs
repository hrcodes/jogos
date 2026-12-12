/* Grava o jogo de verdade, um JPG por quadro (30 fps), em pé e deitado: public/gameplay/<formato>/<cena>/NNN.jpg
 * O relógio é na mão: requestAnimationFrame e performance.now são trocados por um relógio que só anda quando a captura manda.
 *   node scripts/capturar.mjs            → tudo
 *   node scripts/capturar.mjs fogo       → só essas cenas (ids do src/cenas.json)
 *   GL=swiftshader node scripts/...      → sem placa de vídeo (bem mais lento) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';

const VIDEO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), JOGO = path.join(VIDEO, '..');
const base = path.join(VIDEO, 'node_modules', '.remotion', 'chrome-headless-shell');
const exe = (fs.existsSync(base) ? fs.readdirSync(base) : []).map(v => path.join(base, v, 'linux64', 'chrome-headless-shell-linux64', 'chrome-headless-shell')).find(p => fs.existsSync(p));
if (!exe) throw new Error('Chrome não achado: rode "npx remotion browser ensure"');
const pedidas = process.argv.slice(2), cenas = JSON.parse(fs.readFileSync(path.join(VIDEO, 'src', 'cenas.json'), 'utf8')).filter(c => !pedidas.length || pedidas.includes(c.id));
const gl = process.env.GL === 'swiftshader' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan'];
const formatos = (process.env.FORMATOS || 'em-pe,deitado').split(',');

const b = await puppeteer.launch({ executablePath: exe, headless: true, args: ['--no-sandbox', '--mute-audio', ...gl] });
for (const [formato, width, height] of [['em-pe', 1080, 1920], ['deitado', 1920, 1080]].filter(f => formatos.includes(f[0]))) for (const c of cenas) {
  const p = await b.newPage(); await p.setViewport({ width, height }); p.on('pageerror', e => console.log('[erro]', e.message));
  await p.evaluateOnNewDocument(() => {
    try { localStorage.clear(); localStorage.setItem('torrinhas.som', '0'); } catch (_) { /* ok */ }
    let s = 7; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    let agora = 0, fila = [];
    performance.now = () => agora;
    window.requestAnimationFrame = fn => { fila.push(fn); return fila.length; };
    window.__passa = ms => { agora += ms; const f = fila; fila = []; for (const fn of f) fn(agora); };
    window.__corre = s => { for (let i = 0; i < s * 30; i++) window.__passa(1000 / 30); };
  });
  await p.goto(pathToFileURL(path.join(JOGO, 'index.html')).href);
  await p.addStyleTag({ content: '#hud,#dica,#faixaBloco{display:none!important}' + (c.ajuda === 'congela' ? '' : '#geada{display:none!important}') + (c.id === 'festa' ? '' : '#fim{display:none!important}') });
  const onde = await p.evaluate(`(() => {
    const T = window.__torrinhas, L = T.L, c = ${JSON.stringify(c)};
    __corre(0.3); T.comeca(c.fase); __corre(1.6);                          // passa a entrada da câmera
    const J = T.J, meus = () => J.predios.filter(q => q.dono === L.JOGADOR);
    const perto = (m, f) => J.predios.filter(q => q.dono !== L.JOGADOR && f(q) && L.podeCriar(J, m, q, L.JOGADOR)).sort((u, v) => Math.hypot(u.x - m.x, u.z - m.z) - Math.hypot(v.x - m.x, v.z - m.z));
    const alvo = q => c.alvo === 'inimigo' ? q.dono > L.JOGADOR : true;
    // "ligar": as setas aparecem na tela (uma por vez, nos quadros de c.ligaEm); nas outras cenas já começam ligadas
    window.__liga = k => { for (const m of meus()) { const a = perto(m, alvo)[k]; if (a) L.cria(J, m.id, a.id, L.JOGADOR); } };
    for (const m of meus()) m.nivel = Math.max(m.nivel, c.nivel || 34);
    if (!c.ligaEm) { window.__liga(0); window.__liga(1); }
    if (c.id === 'festa') {                                                 // quase ganhou: só um inimigo fraco, e as tropas indo nele
      const inim = J.predios.filter(q => q.dono > L.JOGADOR);
      for (const q of inim.slice(1)) { q.dono = L.JOGADOR; q.nivel = 20; }
      inim[0].nivel = 3; for (const m of meus()) if (L.podeCriar(J, m, inim[0], L.JOGADOR)) L.cria(J, m.id, inim[0].id, L.JOGADOR);
      J.ias = [];
    }
    __corre(c.antes ?? 2.5);
    if (c.id === 'bomba') { const a = J.predios.filter(q => q.dono > L.JOGADOR).sort((u, v) => Math.hypot(u.x, u.z) - Math.hypot(v.x, v.z))[0]; L.ajuda(J, 'bomba', a.id); }
    return 'fase ' + (c.fase + 1) + ' tropas ' + J.tropas.length + ' estado ' + J.estado;
  })()`);
  const pasta = path.join(VIDEO, 'public', 'gameplay', formato, c.id); fs.rmSync(pasta, { recursive: true, force: true }); fs.mkdirSync(pasta, { recursive: true });
  for (let i = 0; i < c.quadros; i++) {
    const k = (c.ligaEm || []).indexOf(i); if (k >= 0) await p.evaluate(`__liga(${k})`);
    if (c.ajuda && i === c.ajudaEm) await p.evaluate(`window.__torrinhas.L.ajuda(window.__torrinhas.J, '${c.ajuda}')`);
    await p.evaluate('__passa(1000/30)');
    await p.screenshot({ path: path.join(pasta, String(i).padStart(3, '0') + '.jpg'), type: 'jpeg', quality: 90 });
  }
  console.log(formato, c.id, onde); await p.close();
}
await b.close();
