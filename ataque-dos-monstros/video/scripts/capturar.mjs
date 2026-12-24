/* Grava o jogo de verdade, um JPG por quadro (30 fps), em pé e deitado: public/gameplay/<formato>/<cena>/NNN.jpg
 * O relógio é na mão: requestAnimationFrame e performance.now só andam quando a captura manda. A câmera de cada cena está em CENAS.
 *   node scripts/capturar.mjs              → tudo (3 cenas por vez)
 *   node scripts/capturar.mjs rei susto    → só essas cenas
 *   node scripts/capturar.mjs redes        → as cenas dos vídeos de rede social (redes-cenas.mjs), só em pé
 *   SO=0,45,89 node scripts/capturar.mjs   → só esses quadros (para conferir o enquadramento)
 * As fases pagas vêm do pago.json do repositório privado: caminho em MONSTROS_PAGO, se não estiver no lugar de sempre. */
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core'; import { REDES } from './redes-cenas.mjs';
const VIDEO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), JOGO = path.join(VIDEO, '..');
const { PAGO } = createRequire(import.meta.url)('../../tests/completo.js'); if (!PAGO) throw new Error('Falta o pago.json (repositório privado)');
const base = path.join(VIDEO, 'node_modules', '.remotion', 'chrome-headless-shell');
const exe = (fs.existsSync(base) ? fs.readdirSync(base) : []).map(v => path.join(base, v, 'linux64', 'chrome-headless-shell-linux64', 'chrome-headless-shell')).find(p => fs.existsSync(p));
if (!exe) throw new Error('Chrome não achado: rode "npx remotion browser ensure"');
const pedidas = process.argv.slice(2), so = process.env.SO && process.env.SO.split(',').map(Number), le = f => JSON.parse(fs.readFileSync(path.join(VIDEO, 'src', f), 'utf8'));
const redes = le('redes.json').flatMap(v => v.cenas).filter(c => REDES[c.id]), cenas = [...le('cenas.json'), ...redes].filter(c => pedidas.length ? pedidas.includes(c.id) || (pedidas.includes('redes') && REDES[c.id]) : !REDES[c.id]);
const gl = process.env.GL === 'swiftshader' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan'];

/* Em pé a lente abre mais (46 graus). monta: prepara a cena na página. cam: [em pé, deitado], cada uma [[câmera, alvo] no começo, [câmera, alvo] no fim] ou null (a do jogo) */
const CENAS = {
  dormir: { monta: () => { __jogo.tocaAbertura(); corre(1.1); }, cam: [[[[-6.2, 4.4, 11.5], [-9.4, 2, 0.4]], [[-7, 4.2, 8], [-10, 2, 0]]], [[[-5.4, 4.2, 10.4], [-9, 1.5, 1]], [[-6.1, 4.6, 8], [-10, 1.5, -0.3]]]] },
  armario: { monta: () => { __jogo.tocaAbertura(); corre(8.7); }, cam: [[[[3.4, 4.6, 11], [11.4, 3.4, -0.3]], [[5.4, 3.8, 7.6], [12, 3.2, -0.3]]], [[[2.4, 5.2, 10], [11, 2.6, -0.3]], [[5, 4, 7], [12, 2.6, -0.3]]]] },
  brinquedos: { monta: () => { fase(8); turma([['abajur', 0], ['soldado', 1]], [0, 1, 2, 3, 4]); poe('urso', 1, 3); poe('urso', 3, 3); solta([['fantasma', 0, 5.6], ['fantasma', 1, 4.6], ['abobora', 2, 6.2], ['fantasma', 3, 5], ['morcego', 4, 6.4], ['esqueleto', 1, 7], ['fantasma', 2, 7.4]]); corre(0.6); }, cam: [[[[-6.4, 7, 12], [-2.6, 1.4, 0]], [[-4.6, 7.4, 12.6], [-0.8, 1.4, 0]]], [[[-7, 6.5, 12.5], [-2, 0.6, 0]], [[-4.4, 7, 13], [-0.6, 0.6, 0]]]] },
  monstros: { monta: () => { fase(17); turma([['soldado', 1]], [0, 1, 2, 3, 4]); solta([['bruxa', 0, 5.6], ['lobo', 1, 5.4], ['mumia', 2, 5], ['aranha', 3, 5.6], ['mula', 4, 8.4], ['esqueleto', 1, 7.4], ['abobora', 3, 7.6], ['fantasma', 4, 6], ['lobo', 2, 7.2]]); corre(0.2); }, cam: [[[[-1.6, 6, 12.6], [2.8, 1.8, 0]], [[-0.4, 4.8, 11.2], [3, 1.9, 0]]], [[[-3, 5, 11.5], [3, 1, 0]], [[-1.2, 4.2, 10.6], [3.6, 1, 0]]]] },
  foguete: { monta: () => { fase(17); turma([['abajur', 0], ['soldado', 1]], [0, 1, 3, 4]); poe('lanterna', 1, 2); poe('robo', 3, 3); solta([['fantasma', 2, 4], ['abobora', 2, 5], ['esqueleto', 2, 6], ['bruxa', 2, 7], ['fantasma', 2, 8], ['lobo', 1, 6], ['mumia', 3, 4], ['morcego', 0, 6]]); corre(0.2); poe('foguete', 2, 1); }, cam: [[[[-6.6, 6.4, 12], [-2.6, 1.5, 0]], [[-1, 6.6, 12.6], [2.6, 1.5, 0]]], [[[-6, 6, 12], [-1.5, 0.8, 0]], [[-1, 6, 13], [2.5, 0.8, 0]]]] },
  evolui: { monta: () => { fase(27); turma([['abajur', 0], ['soldado', 1]], [0, 1, 2, 3, 4]); for (const l of [0, 2, 4]) poe('urso', l, 3); poe('soldado', 1, 2); poe('soldado', 3, 2); solta([['vampiro', 0, 7], ['palhaco', 1, 7], ['franken', 2, 7.6], ['cuca', 3, 7], ['boitata', 4, 7.4]]); corre(0.4); }, cam: [[[[-9, 4.2, 10], [-5.2, 1.8, 0.3]], [[-6, 4.8, 11], [-3, 1.8, 0.2]]], [[[-8.6, 3.8, 10.4], [-4.8, 1.1, 0.4]], [[-5, 4.4, 11.6], [-1.8, 1, 0.2]]]] },
  susto: { monta: () => { fase(8); const v = solta([['fantasma', 1, -0.55]])[0]; void v; corre(0.75); }, cam: [[[[-6, 4.6, 9.6], [-8.9, 2.3, -0.8]], [[-6, 4.2, 8.6], [-9, 2.4, -0.8]]], null] },
  rei: { monta: () => { fase(29); turma([['abajur', 0], ['soldado', 1], ['soldado', 2]], [0, 1, 2, 3, 4]); poe('urso', 1, 3); poe('urso', 2, 3); poe('urso', 3, 3); solta([['rei', 2, 5.4], ['papao', 0, 7.2], ['franken', 4, 6.8], ['vampiro', 1, 7.6], ['fantasminha', 1, 5], ['fantasminha', 3, 5.2]]); corre(0.3); }, cam: [[[[-1.4, 5, 14], [1.9, 2.8, 0]], [[-0.6, 3.4, 11.6], [2.2, 2.9, 0]]], [[[-3, 5, 14], [1.6, 1.6, 0]], [[-1, 3.6, 11.6], [2.2, 1.8, 0]]]] },
  manha: { monta: () => { fase(29); turma([['abajur', 1]], [0, 3]); turma([['soldado', 2]], [1, 3]); poe('urso', 0, 3); poe('urso', 2, 3); __jogo.tocaManha(); corre(8.9); }, cam: [[[[-6, 5, 11.5], [-8.6, 2.2, -0.6]], [[-6.6, 4.8, 9], [-9.4, 2.4, -0.6]]], [[[-4.8, 4.4, 11.4], [-7.6, 1.8, -0.6]], [[-5.6, 4.2, 9.4], [-8.3, 1.9, -0.8]]]] },
};
for (const k in REDES) CENAS[k] = { ...REDES[k], cam: [REDES[k].cam] };
const b = await puppeteer.launch({ executablePath: exe, headless: true, protocolTimeout: 120000, args: ['--no-sandbox', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', ...gl] });
const fila = [['em-pe', 1080, 1920, 0], ['deitado', 1920, 1080, 1]].filter(f => (process.env.FORMATOS || 'em-pe,deitado').split(',').includes(f[0])).flatMap(f => cenas.filter(c => f[3] === 0 || !REDES[c.id]).map(c => [f, c]));
async function grava([[formato, width, height, lado], c]) {
  const p = await b.newPage(); await p.setViewport({ width, height }); p.on('pageerror', e => { console.log('[erro]', c.id, e.message); process.exitCode = 1; });
  await p.evaluateOnNewDocument(pago => {
    window.PAGO = pago; try { localStorage.clear(); localStorage.setItem('monstros-mudo', '1'); } catch (_) { /* ok */ }
    let s = 7; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    let agora = 0, fila = []; performance.now = () => agora;
    window.requestAnimationFrame = fn => { fila.push(fn); return fila.length; };
    window.passa = (k = 1) => { agora += k * 1000 / 30; const f = fila; fila = []; for (const fn of f) fn(agora); };
    window.corre = s => { for (let i = 0; i < s * 30; i++) passa(); };
    // atalhos das cenas
    window.fase = f => { __jogo.comeca(f, 'video'); const J = __jogo.J; J.fila = J.fila.filter(x => x.em > 200); J.fila.push({ em: 1e9, tipo: 'fantasma', linha: 0 }); J.proxCeu = 1e9; for (const k in J.restam) J.restam[k] = 99; };
    window.poe = (k, l, c) => { const J = __jogo.J; J.energia += 999; J.recarga[k] = 0; const r = Logica.planta(J, k, l, c); if (!r.ok) throw new Error(`${k} ${l},${c}: ${r.erro}`); __jogo.criaDef(r.def, true); };
    window.turma = (quais, linhas) => { for (const l of linhas) for (const [k, c] of quais) poe(k, l, c); };
    window.solta = lista => lista.map(([t, l, x]) => { const inv = Logica.poeMonstro(__jogo.J, t, l, x); __jogo.trataEventos([{ tipo: 'surgiu', inv }]); return inv; });
  }, PAGO);
  await p.goto(pathToFileURL(path.join(JOGO, 'index.html')).href); await p.evaluate(() => corre(0.2));
  await p.addStyleTag({ content: 'body>*:not(canvas){display:none!important}' });
  await p.evaluate(typeof CENAS[c.id].monta === 'string' ? `(() => { ${CENAS[c.id].monta} })()` : `(${CENAS[c.id].monta})()`);
  await p.evaluate((cam, n, em, fov) => { window.__n = 0; if (cam) window.__filma = camera => { if (em === 'em-pe' && camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } const k = Math.min(1, window.__n / n), m = k * k * (3 - 2 * k), v = (i, j) => cam[0][i][j] + (cam[1][i][j] - cam[0][i][j]) * m; camera.position.set(v(0, 0), v(0, 1), v(0, 2)); camera.lookAt(v(1, 0), v(1, 1), v(1, 2)); camera.updateMatrixWorld(); }; }, CENAS[c.id].cam[lado], c.quadros, formato, CENAS[c.id].fov || 46);
  if (CENAS[c.id].semBarra) await p.evaluate(() => { THREE.InstancedMesh.prototype.updateMatrixWorld = function () { this.visible = this.renderOrder !== 20 && this.renderOrder !== 21; THREE.Object3D.prototype.updateMatrixWorld.apply(this, arguments); }; }); // 20 e 21: as barrinhas (cenario.js)
  const ritmo = i => (CENAS[c.id].ritmo || [[0, 1]]).filter(r => r[0] <= i).pop()[1];
  const pasta = path.join(VIDEO, 'public/gameplay', formato, c.id); fs.rmSync(pasta, { recursive: true, force: true }); fs.mkdirSync(pasta, { recursive: true });
  for (let i = 0; i < c.quadros; i++) { await p.evaluate(k => { window.__n++; passa(k); }, ritmo(i)); if (!so || so.includes(i)) await p.screenshot({ path: path.join(pasta, String(i).padStart(3, '0') + '.jpg'), type: 'jpeg', quality: 90 }); }
  console.log(formato, c.id, await p.evaluate(() => __jogo.ui)); await p.close();
}
await Promise.all([1, 2, 3].map(async () => { while (fila.length) await grava(fila.shift()); }));
await b.close();
