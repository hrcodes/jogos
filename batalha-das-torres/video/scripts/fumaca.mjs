/* Teste de fumaça no navegador: abre o jogo de verdade (Chrome sem janela, relógio na mão) e confere que
 * a abertura termina no menu, que dá para pular, que "Jogar" começa a fase e o jogo segue rodando, e o mesmo
 * com "reduzir movimento" (sem abertura). Falha com qualquer erro de JavaScript na página.
 * Rodar: node scripts/fumaca.mjs   (mesmo Chrome do vídeo: npx remotion browser ensure; ou CHROME=/caminho) */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const puppeteer = require('puppeteer-core');
const VIDEO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGINA = process.env.PAGINA || path.join(VIDEO, '..', 'index.html');
const base = path.join(VIDEO, 'node_modules', '.remotion', 'chrome-headless-shell');
const exe = process.env.CHROME || (fs.existsSync(base) ? fs.readdirSync(base) : []).map(v => path.join(base, v, 'linux64', 'chrome-headless-shell-linux64', 'chrome-headless-shell')).find(p => fs.existsSync(p));
if (!exe) throw new Error('Chrome não achado: rode "npx remotion browser ensure" (ou passe CHROME=/caminho)');

const b = await puppeteer.launch({ executablePath: exe, headless: true, args: ['--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function abre(reduz, comSom = false) {
  const p = await b.newPage(), erros = [];
  await p.setViewport({ width: 412, height: 860 });
  if (reduz) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  p.on('pageerror', e => erros.push(e.message));
  await p.evaluateOnNewDocument(som => {
    try { localStorage.clear(); localStorage.setItem('torrinhas.som', som ? '1' : '0'); localStorage.setItem('torrinhas.fase', '3'); } catch (_) { /* ok */ }
    let agora = 0, fila = [];
    performance.now = () => agora;
    window.requestAnimationFrame = fn => { fila.push(fn); return fila.length; };
    window.__corre = s => { for (let i = 0; i < s * 30; i++) { agora += 1000 / 30; const f = fila; fila = []; for (const fn of f) fn(agora); } };
  }, comSom);
  await p.goto(pathToFileURL(PAGINA).href);
  return { p, erros, corre: s => p.evaluate(x => window.__corre(x), s), visivel: id => p.evaluate(i => !document.getElementById(i).hidden, id) };
}
const passos = [];
const caso = async (nome, fn) => { await fn(); passos.push(nome); console.log('✔', nome); };

await caso('abertura toca até o fim e para no menu; Jogar começa a fase e o jogo segue', async () => {
  const { p, erros, corre, visivel } = await abre(false);
  await corre(1);
  assert.ok(await visivel('abertura'), 'abertura aparece ao abrir');
  assert.ok(!(await visivel('menu')));
  await corre(9);
  assert.ok(await visivel('menu'), 'menu aparece depois da abertura');
  await p.evaluate(() => document.getElementById('bJogar').click());
  await corre(5);
  assert.ok(await visivel('hud'), 'partida começou');
  assert.deepStrictEqual(erros, []);
  assert.strictEqual(await p.evaluate(() => window.__torrinhas.J.estado), 'jogando');
  await p.close();
});
await caso('tocar na abertura pula para o menu', async () => {
  const { p, erros, corre, visivel } = await abre(false);
  await corre(1);
  await p.evaluate(() => document.getElementById('abertura').dispatchEvent(new Event('pointerdown')));
  await corre(1);
  assert.ok(await visivel('menu'));
  assert.deepStrictEqual(erros, []);
  await p.close();
});
await caso('com "reduzir movimento" vai direto ao menu e joga', async () => {
  const { p, erros, corre, visivel } = await abre(true);
  await corre(0.5);
  assert.ok(!(await visivel('abertura')));
  assert.ok(await visivel('menu'));
  await p.evaluate(() => document.getElementById('bJogar').click());
  await corre(5);
  assert.deepStrictEqual(erros, []);
  await p.close();
});
await caso('com som ligado a abertura toca vento e espadas sem erro e chega ao menu', async () => {
  const { p, erros, corre, visivel } = await abre(false, true);
  await corre(10);
  assert.ok(await visivel('menu'));
  assert.deepStrictEqual(erros, []);
  await p.close();
});
await b.close();
console.log(`${passos.length} casos passaram`);
