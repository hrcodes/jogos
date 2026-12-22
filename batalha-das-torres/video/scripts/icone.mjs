/* Ícone do app: o castelo azul do jogo (os mesmos modelos 3D) numa ilhota, sobre o mar.
 * Gera em saida/icone/: frente.png (só o castelo, fundo transparente), fundo.png (o mar) e icone.png (os dois juntos),
 * todos 1024x1024. Depois o scripts/icone-android.sh espalha os tamanhos no projeto Android e faz o 512 da Play Store.
 * Rodar: node scripts/icone.mjs   (precisa do Chrome do Remotion: npx remotion browser ensure; ou CHROME=/caminho) */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const puppeteer = require('puppeteer-core');
const VIDEO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const JOGO = path.join(VIDEO, '..');
const SAIDA = path.join(VIDEO, 'saida', 'icone');
const base = path.join(VIDEO, 'node_modules', '.remotion', 'chrome-headless-shell');
const exe = process.env.CHROME || (fs.existsSync(base) ? fs.readdirSync(base) : []).map(v => path.join(base, v, 'linux64', 'chrome-headless-shell-linux64', 'chrome-headless-shell')).find(p => fs.existsSync(p));
if (!exe) throw new Error('Chrome não achado: rode "npx remotion browser ensure" (ou passe CHROME=/caminho)');
const gl = process.env.GL === 'swiftshader' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan'];

const b = await puppeteer.launch({ executablePath: exe, headless: true, args: ['--no-sandbox', '--mute-audio', ...gl] });
const p = await b.newPage();
await p.setViewport({ width: 600, height: 900 });
await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);   // sem abertura
p.on('pageerror', e => console.log('[erro]', e.message));
await p.goto(pathToFileURL(path.join(JOGO, 'index.html')).href);
await p.waitForFunction(() => window.__torrinhas && window.__torrinhas.modelo);

const imgs = await p.evaluate(() => {
  const { T, M, modelo, ESC } = window.__torrinhas, N = 1024;
  // ---- frente: a ilha conquistada: castelo azul no máximo, a torre, um soldadinho dando tchau com a bandeira e confete ----
  // a grama passa da borda de baixo do recorte (redondo ou squircle): embaixo nunca aparece água
  const cena = new T.Scene();
  cena.add(new T.HemisphereLight(0xfff3dc, 0x3e7f88, 1.0));
  const sol = new T.DirectionalLight(0xfff4e0, 2.8); sol.position.set(-5, 12, 8); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 });
  sol.shadow.bias = -0.0008; sol.shadow.normalBias = 0.02; cena.add(sol);
  const ilhota = new T.Group(); cena.add(ilhota);
  const topo = new T.Mesh(new T.CylinderGeometry(7.0, 6.8, 0.7, 64), [M.terra, M.grama, M.terra]); topo.position.y = -0.35; topo.receiveShadow = true; ilhota.add(topo);
  const praia = new T.Mesh(new T.CylinderGeometry(7.5, 7.55, 0.3, 64), M.areia); praia.position.y = -0.62; praia.receiveShadow = true; ilhota.add(praia);
  const poe = (g, x, z, s, ry = 0) => { g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = ry; g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); ilhota.add(g); return g; };
  poe(modelo('casa', 1, 3), 0.15, -0.25, ESC * 1.05);                      // castelo azul, estágio máximo, com bandeira
  poe(modelo('torre', 1, 3), -1.35, 0.75, ESC * 0.8, 0.5);                 // torre com aro dourado
  // soldadinho azul do jogo (mesmas medidas e cores dos que marcham), com o braço direito para cima acenando
  const boneco = () => {
    const g = new T.Group(), m = c => new T.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true });
    const azul = m(0x3d8bfd), elmo = m(0x3170ca), escuro = m(0x2a2320);
    const p3 = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
    p3(new T.CapsuleGeometry(0.075, 0.12, 3, 8), azul, 0, 0.15, 0);                          // corpo
    p3(new T.CapsuleGeometry(0.026, 0.07, 2, 6), azul, -0.1, 0.17, 0, 0, 0, -0.35);           // braço esquerdo, baixo
    p3(new T.SphereGeometry(0.024, 6, 5), M.pele, -0.118, 0.11, 0.01);                        // mão esquerda
    p3(new T.CapsuleGeometry(0.026, 0.09, 2, 6), azul, 0.115, 0.29, 0, 0, 0, -0.45);          // braço direito, para cima
    p3(new T.SphereGeometry(0.028, 6, 5), M.pele, 0.145, 0.355, 0.005);                       // mão acenando
    p3(new T.SphereGeometry(0.084, 14, 10), M.pele, 0, 0.345, 0);                             // cabeça
    for (const x of [-0.03, 0.03]) p3(new T.SphereGeometry(0.016, 8, 6), escuro, x, 0.36, 0.075).scale.set(1, 1.4, 0.7);   // olhos
    p3(new T.TorusGeometry(0.022, 0.0065, 4, 10, Math.PI), escuro, 0, 0.325, 0.08, 0, 0, Math.PI);   // sorriso
    p3(new T.SphereGeometry(0.089, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2.6), elmo, 0, 0.352, -0.012, -0.85);   // capacete
    for (const x of [-0.035, 0.035]) p3(new T.BoxGeometry(0.05, 0.04, 0.075), escuro, x, 0.02, 0.012);         // botas
    p3(new T.CylinderGeometry(0.008, 0.008, 0.62, 6), M.madeira, -0.125, 0.36, 0.02);           // mastro na mão esquerda
    const pano = new T.Shape(); pano.moveTo(0, 0); pano.lineTo(-0.2, -0.05); pano.lineTo(0, -0.12); pano.lineTo(0, 0);   // bandeira de conquista
    p3(new T.ShapeGeometry(pano), new T.MeshStandardMaterial({ color: 0x3d8bfd, roughness: 0.8, side: T.DoubleSide }), -0.125, 0.665, 0.02);
    return g;
  };
  poe(boneco(), -0.6, 0.85, 3.2, 0.4);                                      // entre a torre e o castelo (a porta fica à mostra), virado para quem olha
  // confete da vitória: azul, dourado e branco
  let sc = 3; const rc = () => ((sc = (sc * 16807) % 2147483647) / 2147483647);
  const cores = [0x3d8bfd, 0xffd166, 0xffffff, 0x7cc4ff, 0xf5b301];
  for (let i = 0; i < 34; i++) {
    const c = new T.Mesh(new T.BoxGeometry(0.16, 0.035, 0.1), new T.MeshStandardMaterial({ color: cores[i % cores.length], roughness: 0.6 }));
    c.position.set((rc() - 0.5) * 5.2, 1.6 + rc() * 3.0, -0.8 + rc() * 2.8); c.rotation.set(rc() * 6, rc() * 6, rc() * 6); ilhota.add(c);
  }
  for (const [x, z, k] of [[2.1, 0.4, 0.55], [1.9, 1.9, 0.45], [0.9, 2.6, 0.5], [-2.2, -0.6, 0.5], [2.2, -1.3, 0.45], [-2.4, 1.9, 0.5], [-3.4, 0.6, 0.55], [3.3, 0.9, 0.5], [-1.4, 3.1, 0.45], [2.6, 3.0, 0.5]]) {   // arbustos
    const a = new T.Mesh(new T.IcosahedronGeometry(k * 0.55, 0), M.folha2); a.position.set(x, k * 0.25, z); a.castShadow = true; ilhota.add(a);
  }
  ilhota.rotation.y = -0.35;
  const cam = new T.PerspectiveCamera(30, 1, 0.1, 100);
  cam.position.set(-0.45, 9.0, 14.6); cam.lookAt(-0.45, 1.3, 0);   // castelo e soldadinho no meio do recorte; a grama passa da borda de baixo
  const cv = document.createElement('canvas'); cv.width = cv.height = N;
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(N, N, false); r.setClearColor(0x000000, 0); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.outputColorSpace = T.SRGBColorSpace;
  r.render(cena, cam);
  const frente = cv.toDataURL('image/png');

  // ---- fundo: o mar do jogo (raso no meio, fundo nas bordas) com uns brilhos ----
  const f = document.createElement('canvas'); f.width = f.height = N; const x = f.getContext('2d');
  const gr = x.createRadialGradient(N / 2, N * 0.55, N * 0.08, N / 2, N * 0.55, N * 0.75);
  gr.addColorStop(0, '#7ff0e2'); gr.addColorStop(0.45, '#2fb8c4'); gr.addColorStop(1, '#0f6f8c');
  x.fillStyle = gr; x.fillRect(0, 0, N, N);
  let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const cx = rnd() * N, cy = rnd() * N, w = 30 + rnd() * 60; x.lineWidth = 6 + rnd() * 6; x.beginPath(); x.moveTo(cx - w / 2, cy); x.quadraticCurveTo(cx, cy - 12, cx + w / 2, cy); x.stroke(); }
  const fundo = f.toDataURL('image/png');

  // ---- os dois juntos ----
  const j = document.createElement('canvas'); j.width = j.height = N; const y = j.getContext('2d');
  return new Promise(ok => {
    const a = new Image(); a.onload = () => { y.drawImage(f, 0, 0); y.drawImage(a, 0, 0); ok({ frente, fundo, icone: j.toDataURL('image/png') }); }; a.src = frente;
  });
});
fs.mkdirSync(SAIDA, { recursive: true });
for (const [nome, url] of Object.entries(imgs)) fs.writeFileSync(path.join(SAIDA, nome + '.png'), Buffer.from(url.split(',')[1], 'base64'));
await b.close();
console.log('ícone pronto em', SAIDA);
