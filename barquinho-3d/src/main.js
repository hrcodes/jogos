/* Barquinho: liga as regras (logica.js) ao desenho, ao som e aos controles. */
'use strict';
const $ = id => document.getElementById(id);
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const toque = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

/* ---------- câmera e luz ---------- */
let R;
try { R = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('texto').textContent = 'Este navegador está sem aceleração 3D.'; throw e; }
R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.05;
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
document.body.prepend(R.domElement);
const cam = new T.PerspectiveCamera(50, 1, .3, 1400), ar = new T.HemisphereLight(), sol = new T.DirectionalLight(), apoio = new T.DirectionalLight('#fff0dd'), lanterna = new T.PointLight('#ffc978', 0, 26, 1.6);
cena.fog = new T.Fog('#ffffff', 110, 420);
sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -.0012; sol.shadow.normalBias = .04;
Object.assign(sol.shadow.camera, { left: -26, right: 26, top: 34, bottom: -26, near: 1, far: 140 });
apoio.position.set(6, 8, 14); cena.add(ar, sol, sol.target, apoio, lanterna);

/* ---------- barco e coisas fixas ---------- */
const barco = fazBarco(), pato = fazPato(); pato.g.position.set(0, .5, 1.25); pato.g.scale.setScalar(1.15); barco.g.add(pato.g); cena.add(barco.g);
// cinturão de escudinhos (ou de estrelinhas) girando em volta do barco; some quando o poder acaba
function fazCinto(geo, n, emissiva, { rx, rz, y, tam, gira, aro }) {
  const g = new T.Group(), m = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .4, emissive: emissiva, emissiveIntensity: .45 }), n); m.frustumCulled = false; m.castShadow = true; g.add(m);
  if (aro) { const a = new T.Mesh(new T.TorusGeometry(1, .03, 8, 60).rotateX(PI / 2), new T.MeshBasicMaterial({ color: aro })); a.scale.set(rx, 2, rz); g.add(a); }
  g.position.y = y; barco.g.add(g); let k = 0;
  return (dt, ligado, some = 1) => {
    k += ((ligado ? 1 : 0) - k) * min(1, dt * 9); g.visible = k > .03; if (!g.visible) return;
    g.scale.setScalar(mix(.5, 1, k));
    for (let i = 0; i < n; i++) { const a = tempo * gira + i / n * PI * 2; boneco.position.set(sin(a) * rx, sin(tempo * 4 + i * 2) * .1, cos(a) * rz); boneco.rotation.set(0, a + (aro ? 0 : tempo * 3), 0); boneco.scale.setScalar(tam * k * some); boneco.updateMatrix(); m.setMatrixAt(i, boneco.matrix); }
    m.instanceMatrix.needsUpdate = true;
  };
}
const cintoEscudo = fazCinto(gPoder.escudo, 9, '#1b5fc4', { rx: 2.05, rz: 3.2, y: .95, tam: .56, gira: 1.7, aro: '#58b4ff' }), cintoEstrela = fazCinto(gPoder.estrela, 8, '#c98a00', { rx: 1.75, rz: 2.7, y: 2.1, tam: .46, gira: -2.6 });
const canhao = malha(funde([peca(tubo(.2, .26, 1.3, 16), '#2b2d3a', [0, 1.5, -1.75], [-PI / 2 + .12, 0, 0]), peca(new T.TorusGeometry(.2, .07, 10, 20), '#d9a441', [0, 1.58, -2.4]), peca(caixa(.6, .35, .7, .05), '#8c4f2b', [0, 1.2, -1.55])]), matBarco); canhao.visible = false; barco.g.add(canhao);
function fazArco(texto, tinta, fundo) {
  const L2 = LADO + 3, poste = (x, y) => floor((y + .5) / 1.375) % 2 ? '#fff4dc' : tinta, g = new T.Group();
  const lona = verso => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const pinta = () => { x.fillStyle = verso ? tinta : fundo; x.fillRect(0, 0, 1024, 128); x.fillStyle = '#173e5c'; for (let i = 0; i < 32; i++) for (const j of [0, 1, 6, 7]) if ((i + j) % 2) x.fillRect(i * 32, j * 16, 32, 16); if (!verso) { x.fillStyle = tinta; x.font = '66px Shrikhand, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, 512, 67); } t.needsUpdate = true; };
    pinta(); if (document.fonts) document.fonts.load('66px Shrikhand').then(pinta).catch(() => {});
    return t;
  };
  g.add(malha(funde([-L2, L2].flatMap(x => [peca(tubo(.38, .38, 11, 16), poste, [x, 5, 0]), peca(bola, '#ffc52e', [x, 10.8, 0], [0, 0, 0], [.7, .7, .7]), peca(bola, '#ff7a2f', [x, .1, 0], [0, 0, 0], [1.5, .6, 1.5])]))));
  for (const r of [0, PI]) { const t = lona(!!r), p = new T.Mesh(new T.PlaneGeometry(L2 * 2 - .6, 3), new T.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .35 })); p.position.set(0, 8.6, r ? -.06 : .06); p.rotation.y = r; g.add(p); }
  cena.add(g); return g;
}
const chegada = fazArco('CHEGADA', '#dc2f2a', '#fff4dc'), save = fazArco('SAVE', '#1173c9', '#eaf7ff');
const golfinhos = [0, 1, 2, 3].map(i => { const m = malha(gGolfinho); m.visible = false; cena.add(m); return { m, lado: i % 2 ? 1 : -1, fase: i * .37, fora: false }; });
const matMoeda = new T.MeshStandardMaterial({ vertexColors: true, roughness: .35, emissive: '#b36a00', emissiveIntensity: .45 }), matPoder = matMoeda.clone(); matPoder.emissive.set('#333333');
const moedasM = new T.InstancedMesh(gMoeda, matMoeda, 160); moedasM.frustumCulled = false; cena.add(moedasM);
const matBolha = new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#bfeaff', emissiveIntensity: .4, transparent: true, opacity: .28, roughness: .05, depthWrite: false });
// chuva e neve: pontos e riscos que acompanham a câmera
const cai = {
  neve: new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ color: '#ffffff', size: .28, transparent: true, opacity: .9, depthWrite: false, fog: false })),
  chuva: new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: '#dfeef5', transparent: true, opacity: .35, depthWrite: false, fog: false })),
};
const gotasCeu = Array.from({ length: 420 }, () => [entre(-26, 26), entre(0, 22), entre(-34, 14)]);
{ // floco e brasa redondos
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 32; x.fillStyle = '#fff'; x.arc(16, 16, 15, 0, 7); x.fill();
  cai.neve.material.map = new T.CanvasTexture(c); cai.neve.material.alphaTest = .3;
}
cai.neve.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(420 * 3), 3)); cai.chuva.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(420 * 6), 3));
for (const k in cai) { cai[k].frustumCulled = false; cai[k].visible = false; cena.add(cai[k]); }

/* ---------- clima e mundo da fase ---------- */
let C = CLIMAS[0], J = null, coisas = [], enfeites = [], boias = [], poderesM = [];
const mundo = new T.Group(); cena.add(mundo);
const cachePedras = [], pedrasDe = f => cachePedras[f] || (cachePedras[f] = fazPedras(CLIMAS[f].pedra));
function aplicaClima(f) {
  C = CLIMAS[f]; uCeu.uH.value.set(C.ceu[0]); uCeu.uM.value.set(C.ceu[1]); uCeu.uZ.value.set(C.ceu[2]); uCeu.uG.value.setRGB(...C.brilho); cena.fog.color.set(C.ceu[0]);
  uAgua.uA.value.setRGB(...C.agua[0]); uAgua.uA2.value.setRGB(...C.agua[1]); uAgua.uA3.value.setRGB(...C.agua[2]); uAgua.uL.value.setRGB(...C.espuma);
  sol.color.set(C.luz[0]); sol.intensity = C.luz[1]; ar.color.set(C.ar[0]); ar.groundColor.set(C.ar[1]); ar.intensity = C.ar[2]; apoio.intensity = C.apoio;
  nuvens.material.color.set(C.nuvem); nuvens.material.emissive.set(C.nuvem).multiplyScalar(.8); uEstrelas.value = C.estrelas || 0; lanterna.intensity = C.lanterna || 0; R.toneMappingExposure = 1.05;
  for (const k in cai) cai[k].visible = C.cai === k; cai.neve.material.color.set(C.corCai || '#ffffff');
  matBala.color.set(C.margem === 'vulcao' ? '#5a2018' : '#22242e'); matBala.emissive.set(C.margem === 'vulcao' ? '#ff5a10' : '#000000');
}
const GEO = { tora: gTora, tubarao: gTubarao, tentaculo: gTentaculo };
const alvoG = new T.RingGeometry(.72, 1, 36).rotateX(-PI / 2), alvoP = new T.CircleGeometry(.42, 24).rotateX(-PI / 2);
const matAlvo = new T.MeshBasicMaterial({ color: '#ff2a1f', transparent: true, opacity: .9, depthWrite: false, depthTest: false, side: T.DoubleSide, toneMapped: false });
const matJato = new T.MeshBasicMaterial({ vertexColors: true }), matBoca = new T.MeshBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: .75, depthWrite: false });
const matBala = new T.MeshStandardMaterial({ color: '#22242e', roughness: .4 });
function montaMundo() {
  const f = J.f, N = J.nivel, gP = pedrasDe(f);
  mundo.clear(); coisas = []; enfeites = []; boias = []; poderesM = []; aplicaClima(f);
  for (const o of N.obst) {
    const v = { o, sobe: 0, caindo: false };
    if (o.tipo === 'bala') {
      v.m = new T.Group(); v.alvo = new T.Group(); v.alvo.add(new T.Mesh(alvoG, matAlvo), new T.Mesh(alvoP, matAlvo)); v.alvo.renderOrder = 3; v.alvo.children.forEach(c => { c.renderOrder = 3; });
      v.bola = new T.Mesh(bola, matBala); v.bola.scale.setScalar(.8); v.bola.castShadow = true; v.m.add(v.alvo, v.bola);
    } else if (o.tipo === 'geiser') {
      v.m = new T.Group(); v.jato = new T.Mesh(gJato, matJato); v.boca = new T.Mesh(alvoG, matBoca); v.m.add(v.jato, v.boca);
    } else if (GEO[o.tipo]) v.m = malha(GEO[o.tipo]);
    else { const alto = entre(.95, 1.4); v.m = malha(gP[floor(random() * 4)], matPedra); v.m.scale.set(o.r, o.r * (o.tipo === 'gelo' ? .95 : alto), o.r); v.m.rotation.y = random() * 6; }
    v.m.visible = false; mundo.add(v.m); coisas.push(v);
  }
  const temNavio = C.margem !== 'vulcao' && N.obst.some(o => o.tipo === 'bala'); // quem atira aparece: navio pirata na margem
  const ilha = (x, d, r, alto) => { const m = malha(gP[floor(random() * 4)], matPedra); m.scale.set(r, r * alto, r); m.position.set(x, -.3, -d); m.rotation.y = random() * 6; mundo.add(m); enfeites.push({ x, d, r, m }); return m; };
  const poe = (g, x, y, d, e, gira) => { const m = malha(g); m.position.set(x, y, -d); m.scale.setScalar(e); m.rotation.y = gira; mundo.add(m); return m; };
  for (let d = -140, s = 1, n = 0; d < N.fim + 60; d += 36, s = -s, n++) {
    const x = s * entre(22, 46), r = entre(3, 6.5);
    if (C.margem === 'vulcao' && n % 4 === 2) { const m = poe(gVulcao, s * entre(38, 56), -.5, d, entre(7, 11), random() * 6); enfeites.push({ x: m.position.x, d, r: 9, m }); continue; }
    if ((C.margem === 'navio' || temNavio) && n % 3 === 1) { const m = poe(gNavio, s * entre(24, 34), 0, d, 3, s * .25 + entre(-.3, .3)); enfeites.push({ x: m.position.x, d, r: 3.5, m, boia: true }); continue; }
    ilha(x, d, r, C.margem === 'pico' || C.margem === 'vulcao' ? 1.5 : C.margem === 'gelo' ? 1 : .55);
    if (C.margem === 'palma' || C.margem === 'navio') for (let i = 0; i < (r > 4 ? 3 : 1); i++) { const m = poe(gPalma, x + entre(-.35, .35) * r, r * .42, d + entre(-.35, .35) * r, entre(.9, 1.5), random() * 6); enfeites.push({ x, d, r: 0, m }); }
  }
  ilha(-27, N.fim + 34, 9, .4); poe(gFarol, -27, 2.6, N.fim + 34, 1, 0);
  for (let d = 20; d < N.fim; d += 26) for (const s of [-1, 1]) { const b = poe(gBoia, s * (LADO + 3), 0, d, 1, 0); b.userData.d = d; boias.push(b); }
  for (const o of N.poderes) { const g = new T.Group(), i = malha(gPoder[o.tipo], matPoder); g.add(i, new T.Mesh(bola, matBolha)); g.children[1].scale.setScalar(1.5); g.position.set(o.x, 1.7, -o.d); mundo.add(g); poderesM.push({ o, g, i }); }
  chegada.position.z = -N.fim; save.position.z = -N.meio;
}
const alturaMar = (x, d) => mar(x, -d);

/* ---------- som ---------- */
let ac, mestre;
function ligaSom() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); mestre = ac.createGain(); mestre.gain.value = dados.som ? .6 : 0; mestre.connect(ac.destination);
    const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
    s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = .09; l.frequency.value = .22; lg.gain.value = .04; l.connect(lg).connect(g.gain); s.connect(f).connect(g).connect(mestre); s.start(); l.start();
  } catch (e) { ac = null; }
}
function nota(f, q, dur, tipo = 'triangle', v = .25, ate = f) { if (!ac) return; const t = ac.currentTime + q, o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(ate, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(mestre); o.start(t); o.stop(t + dur); }
// tambor da luta, enquanto o Kraken estiver de pé
function trilhaChefe() { let i = 0; clearInterval(trilhaChefe.t); trilhaChefe.t = setInterval(() => { if (!J.K || J.K.vida <= 0 || modo === 'menu' || modo === 'festa') return clearInterval(trilhaChefe.t); if (modo !== 'jogo') return; const n = i++ % 8; if ([0, 3, 4, 6].includes(n)) nota(95, 0, .2, 'sine', .3, 45); nota([110, 110, 131, 110, 147, 131, 110, 98][n], 0, .17, 'sawtooth', .035); }, 190); }
const toca = (fs, passo, dur, v) => fs.forEach((f, i) => nota(f, i * passo, dur, 'triangle', v));

/* ---------- o que fica guardado neste aparelho: recorde de moedas por modo e fase ---------- */
const dados = { modo: 'facil', fase: 0, som: true, melhor: {}, ultima: {} }; // melhor = recorde; ultima = moedas da última vez que chegou
try { const g = JSON.parse(localStorage.getItem('barquinho-2') || '{}'); if (MODOS[g.modo]) dados.modo = g.modo; if (FASES[g.fase]) dados.fase = g.fase; dados.som = g.som !== false; for (const k of ['melhor', 'ultima']) for (const m in MODOS) dados[k][m] = FASES.map((_, i) => Number(g[k] && g[k][m] && g[k][m][i]) || 0); }
catch (_) { for (const k of ['melhor', 'ultima']) for (const m in MODOS) dados[k][m] = FASES.map(() => 0); }
const guarda = () => { try { localStorage.setItem('barquinho-2', JSON.stringify(dados)); } catch (_) { /* ok */ } if (nuvem) nuvem.mudou(); };
// progresso na nuvem (comum/nuvem.js): quem entrou na conta leva os recordes de cada mar para qualquer aparelho
const nuvem = window.Nuvem && window.Loja && window.Loja.sb ? window.Nuvem.cria({ sb: window.Loja.sb, jogo: 'barquinho',
  le: () => ({ melhor: dados.melhor, ultima: dados.ultima }),
  poe: d => { for (const k of ['melhor', 'ultima']) dados[k] = d[k]; try { localStorage.setItem('barquinho-2', JSON.stringify(dados)); } catch (_) { /* ok */ } },
  junta: (a, b) => { const r = {}; for (const k of ['melhor', 'ultima']) { r[k] = {}; for (const m in MODOS) r[k][m] = FASES.map((_, i) => window.Nuvem.maior(a[k] && a[k][m] && a[k][m][i], b[k] && b[k][m] && b[k][m][i])); } return r; },
}) : null;
if (nuvem) nuvem.aoMudar(() => { if (modo === 'menu') menu(); });
function conta(acao) {
  const fase = J.f + 1;
  try { if (window.umami) window.umami.track(`Barquinho F${fase}: ${acao}`, { fase, modo: J.modo }); } catch (_) { /* sem analytics, o jogo segue */ }
}

/* ---------- telas ---------- */
let modo = 'menu', cena_t = 0, treme = 0, proxFogo = 0, combo = 0, comboT = 0, raio = 4, acao = null, atira = false;
const trilha = new Float32Array(2048) /* dá a volta: a luta com o Kraken não tem fim */, tr_ = i => trilha[i & 2047], teclas = new Set(), dedo = { left: false, right: false }, visao = { ang: 2.5, raio: 10, alt: 3.4, olha: 0, y: 1.5 };
const stick = window.Joystick && toque ? window.Joystick.create({ zone: $('direcional'), onDown: k => { dedo[k] = true; }, onUp: k => { dedo[k] = false; } }) : null;
function mostraHud() {
  $('moedas').lastElementChild.textContent = J.moedas; $('rota').lastElementChild.classList.toggle('ok', J.salvo);
  const K = J.K; $('rota').hidden = !!K; $('chefe').hidden = $('fogo').hidden = !K; canhao.visible = !!K; if (K) $('chefe').lastElementChild.firstElementChild.style.transform = `scaleX(${max(0, K.vida / K.max)})`;
}
function avisa(t) { $('aviso').textContent = t; $('aviso').animate([{ opacity: 0, transform: calmo ? 'none' : 'scale(.7)' }, { opacity: 1, transform: 'none', offset: .12 }, { opacity: 1, offset: .75 }, { opacity: 0 }], 1900); }
function tela(titulo, texto, botao, faz, { placar, menu = true, escolhas = false } = {}) {
  $('titulo').textContent = titulo; $('texto').replaceChildren(...texto); $('texto').hidden = !texto.length; $('ir').textContent = botao; acao = faz;
  $('placar').hidden = !placar; if (placar) $('placar').replaceChildren(...placar.map(l => { const d = document.createElement('div'); d.append(...l.map(t => { const s = document.createElement('span'); s.textContent = t; return s; })); return d; }));
  $('escolhas').hidden = !escolhas; $('menu').hidden = !menu; if ($('conta')) marca(); if ($('siga')) $('siga').hidden = !escolhas; $('tela').hidden = $('ir').hidden = false; $('hud').hidden = $('poderes').hidden = $('fogo').hidden = true; atira = false; if (stick) stick.setActive(false);
}
const forte = t => { const b = document.createElement('b'); b.textContent = t; return b; };
function joga() { if ($('siga')) $('siga').hidden = true; $('tela').hidden = true; $('hud').hidden = $('poderes').hidden = false; modo = 'jogo'; if (stick) stick.setActive(true); if (document.activeElement) document.activeElement.blur(); mostraHud(); }
function limpaCena() { cena_t = 0; treme = 0; combo = 0; golfinhos.forEach(g => { g.m.visible = false; }); for (const v of coisas) { v.sobe = 0; v.caindo = false; } }
/* ---------- loja do site: o 7º mar (Kraken) e os modos Médio e Impossível são pagos; loja-site.js e loja-tela.js só existem no site ---------- */
const Loja = window.Loja, travada = (f, m = dados.modo) => !!(Loja && Loja.travada(f, m));
function abreLoja(f, depois) {
  if (!window.LojaTela) return;
  modo = 'menu'; $('tela').hidden = true; if (stick) stick.setActive(false);
  window.LojaTela.abre(liberou => { if (liberou && depois) depois(); else if (liberou && f !== null && !travada(f)) comeca(f); else menu(); });
}
function comeca(f) {
  if (travada(f)) { abreLoja(f); return; }
  ligaSom(); dados.fase = f; guarda(); J = L.nova(f, dados.modo); trilha.fill(0); montaMundo(); limpaCena(); joga(); conta('começou');
  avisa(`${f + 1}. ${FASES[f].nome}`); nota(196, 0, .5, 'sawtooth', .08); nota(147, .05, .6, 'sawtooth', .08);
}
function denovo() { ligaSom(); L.volta(J); if (J.K) trilhaChefe(); trilha.fill(0); limpaCena(); joga(); }
function menu() {
  if (travada(0)) dados.modo = 'facil';                   // sem a compra, o menu fica no Fácil
  if (travada(dados.fase)) dados.fase = FASES.length - 2;   // e no último mar grátis
  modo = 'menu'; canhao.visible = false; J = L.nova(dados.fase, dados.modo); J.vel = 0; trilha.fill(0); montaMundo(); limpaCena(); marca();
  tela('Barquinho', [toque ? 'Arraste o dedo para desviar' : 'Use as setas para desviar'], 'Zarpar', () => comeca(dados.fase), { menu: false, escolhas: true });
}
function marca() {
  for (const [g, v] of [['modos', dados.modo], ['fases', String(dados.fase)]]) for (const b of $(g).children) b.setAttribute('aria-pressed', b.dataset.v === v);
  for (const b of $('fases').children) b.textContent = travada(+b.dataset.v) ? '🔒' : +b.dataset.v + 1;
  for (const b of $('modos').children) b.textContent = (travada(0, b.dataset.v) ? '🔒 ' : '') + MODOS[b.dataset.v].nome;
  const conta = $('conta'); if (conta) { conta.hidden = $('escolhas').hidden || (Loja.liberado() && !Loja.email()); conta.textContent = Loja.liberado() ? '👤 Minha conta' : '🐙 Derrote o Kraken'; }
}
for (const m in MODOS) { const b = document.createElement('button'); b.dataset.v = m; b.textContent = MODOS[m].nome; b.onclick = e => { if (e.detail) b.blur(); const vai = () => { dados.modo = m; guarda(); menu(); }; if (travada(0, m)) { abreLoja(null, vai); return; } vai(); }; $('modos').append(b); }
FASES.forEach((F, i) => { const b = document.createElement('button'); b.dataset.v = i; b.textContent = i + 1; b.setAttribute('aria-label', `Fase ${i + 1}: ${F.nome}`); b.onclick = e => { if (e.detail) b.blur(); if (travada(i)) { abreLoja(i); return; } dados.fase = i; guarda(); menu(); }; $('fases').append(b); });
// "Siga a gente": Instagram, YouTube e TikTok da HRO Games X, pequeno no canto do menu; abre só depois da trava para adultos
if (window.LojaTela) {
  const REDES = [
    ['Instagram', 'https://www.instagram.com/hrogamesx/', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/></svg>'],
    ['YouTube', 'https://www.youtube.com/@HROGAMESX', '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9.5 7.5v9l7.5-4.5z"/></svg>'],
    ['TikTok', 'https://www.tiktok.com/@hrogamesx', '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 3c.4 2 1.7 3.4 3.9 3.6v3a7 7 0 0 1-3.9-1.2v6.3a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v3.1a2.6 2.6 0 1 0 1.8 2.5V3z"/></svg>'],
  ];
  const s = document.createElement('div'); s.id = 'siga'; s.hidden = true;
  s.innerHTML = '<span>Siga a gente</span>' + REDES.map(([nome, , svg]) => `<button aria-label="${nome} da HRO Games X" title="${nome}">${svg}</button>`).join('');
  s.querySelectorAll('button').forEach((b, i) => { b.onclick = () => window.LojaTela.portao(REDES[i][1]); });
  document.body.append(s);
}
if (Loja && window.LojaTela) {                     // site: botão da loja no menu e a tela volta sozinha depois do Google
  const b = document.createElement('button'); b.id = 'conta'; b.onclick = () => abreLoja(null); $('menu').after(b);
  window.LojaTela.aoVoltar = liberou => { if (liberou) menu(); };
  Loja.aoMudar(() => { if (modo === 'menu') marca(); });
}
function pausa() { if (modo !== 'jogo') return; modo = 'pausa'; if (ac) ac.suspend(); tela('Pausa', [], 'Continuar', () => { ligaSom(); joga(); }); }
function totalDe(m) { return FASES.map((_, i) => L.gera(i, m).moedas.length); }
function venceu() {
  const ult = J.f === FASES.length - 1, n = J.moedas, de = J.nivel.moedas.length, rec = dados.melhor[J.modo], novo = n > rec[J.f] && rec[J.f] > 0; rec[J.f] = max(rec[J.f], n); dados.ultima[J.modo][J.f] = n; if (!ult) dados.fase = J.f + 1; guarda();
  const fim = [forte(n), ` de ${de} moedas${novo ? ' · recorde!' : ''}`];
  if (!ult) return tela('Chegou!', fim, `Fase ${J.f + 2}`, () => comeca(J.f + 1));
  const todas = totalDe(J.modo), viagem = dados.ultima[J.modo], soma = a => a.reduce((x, y) => x + y, 0);
  tela('Venceu!', [], 'Jogar de novo', () => comeca(0), { placar: [...FASES.map((F, i) => [F.nome, viagem[i]]), ['Total', `${soma(viagem)} de ${soma(todas)}`]] });
  if (window.Convite) window.Convite.mostra(() => modo === 'festa');
}

/* ---------- reação a cada acontecimento ---------- */
const cores = { pedra: () => C.pedra[3], gelo: () => '#d4effa', tora: () => '#8a5730', tubarao: () => '#8aa0b4', tentaculo: () => '#a552bd', geiser: () => '#ff8a2a', tinta: () => '#b9ff3d', patada: () => '#a552bd', kraken: () => '#a552bd', bala: () => '#ff9a2e' };
const estoura = (o, n) => { const x = L.ondeX(o, J.t); espirra(x, -o.d, n, 11); espirra(x, -o.d, n / 2, 9, cores[o.tipo]()); };
const reage = {
  moeda({ o }) { combo = comboT > 0 ? min(combo + 1, 9) : 0; comboT = .7; nota(880 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][combo] / 12), 0, .16, 'triangle', .13); for (let i = 0; i < 4; i++) gotas.solta(o.x, 1.4, -o.d, entre(-3, 3), entre(3, 7), -J.vel * .8 + entre(-2, 2), .4, .12, '#ffd84a'); },
  poder({ o }) { avisa({ escudo: 'Escudo!', estrela: 'Invencível!', ima: 'Ímã de moedas!' }[o.tipo]); toca([523, 784, 1047], .07, .25, .2); for (let i = 0; i < 18; i++) gotas.solta(o.x, 1.7, -o.d, entre(-6, 6), entre(2, 8), -J.vel * .8 + entre(-6, 6), .7, .14, i % 2 ? '#ffffff' : '#8fd8ff'); },
  save() { avisa('Salvo!'); toca([659, 880], .1, .3, .22); },
  quebrou({ o }) { estoura(o, 26); nota(200, 0, .25, 'square', .14, 60); },
  escudo({ o }) { estoura(o, 22); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28; gotas.solta(J.x + sin(a) * 2, 1.6, -J.d + cos(a) * 3, sin(a) * 8, entre(3, 8), cos(a) * 8 - J.vel * .8, .7, .16, i % 2 ? '#ffffff' : '#2f8df0'); } treme = calmo ? 0 : .5; nota(700, 0, .35, 'sine', .25, 180); },
  bateu({ o }) { estoura(o, 34); treme = calmo ? 0 : 1; $('dor').animate([{ opacity: calmo ? .3 : .9 }, { opacity: 0 }], 600); nota(130, 0, .4, 'square', .2, 40); nota(70, 0, .5, 'sine', .5, 30); },
  tiro() { nota(900, 0, L.BALA.aviso, 'sine', .07, 220); },
  caiu({ o }) { estoura(o, 24); if (!calmo) treme = max(treme, .45); nota(90, 0, .5, 'sine', .4, 30); },
  subiu({ o }) { espirra(L.ondeX(o, J.t), -o.d, 14, 9); },
  afundou() { modo = 'afundou'; cena_t = 0; conta('perdeu'); },
  chefe() { avisa('O Kraken!'); mostraHud(); trilhaChefe(); },
  abriu() { avisa('Atire!'); nota(660, 0, .2, 'triangle', .2, 990); },
  fechou() { nota(330, 0, .25, 'triangle', .12, 200); },
  cuspiu() { nota(260, 0, .3, 'sawtooth', .07, 90); },
  ergueu() { nota(80, 0, .9, 'sawtooth', .1, 180); },
  patada({ o }) { for (let i = 0; i < 4; i++) espirra(o.x, -J.d - i * 5 + 3, 14, 10); if (!calmo) treme = max(treme, .7); nota(80, 0, .5, 'sine', .45, 28); },
  atirou() { nota(170, 0, .22, 'square', .13, 50); for (let i = 0; i < 8; i++) gotas.solta(J.x + entre(-.3, .3), 1.9, -J.d - 2.8, entre(-2, 2), entre(0, 2.5), -J.vel - entre(2, 8), .45, .2, i % 3 ? '#ffffff' : '#ffb52e', 1, 1.5); },
  defendeu({ o }) { nota(900, 0, .12, 'square', .07, 500); for (let i = 0; i < 10; i++) gotas.solta(o.x, 4, -o.d, entre(-7, 7), entre(1, 7), entre(2, 8) - J.vel, .5, .16, '#dfe6ee'); },
  acertou({ o }) { kraken.dor = 1; nota(220, 0, .3, 'sawtooth', .16, 70); for (let i = 0; i < 20; i++) gotas.solta(o.x, 4.5, -o.d, entre(-9, 9), entre(0, 10), entre(2, 9) - J.vel, .7, .28, ['#ffb52e', '#ff5a1a', '#ffffff'][i % 3], 6); },
  derrotou() { avisa('Kraken derrotado!'); kraken.dor = 1; nota(120, 0, 2.2, 'sawtooth', .22, 25); if (!calmo) treme = 1; },
  chegou() {
    modo = 'festa'; cena_t = 0; proxFogo = .2; conta('venceu'); $('hud').hidden = $('poderes').hidden = $('fogo').hidden = true; atira = canhao.visible = false; if (stick) stick.setActive(false);
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { nota(f, i * .13, i > 5 ? 1 : .28); nota(f / 2, i * .13, .3, 'sine', .15); });
    golfinhos.forEach(g => { g.m.visible = true; g.fora = false; });
    for (let i = 0; i < 110; i++) papel.solta(J.x + entre(-9, 9), entre(7, 12), -J.d + entre(-14, 4), entre(-3, 3), entre(0, 5), entre(-9, 0), entre(3, 5.5), entre(.22, .42), FESTA[i % 6], 2.2);
  },
};

/* ---------- cada quadro ---------- */
function desenhaCoisas(dt) {
  for (const v of coisas) {
    const { o, m } = v, f = o.d - J.d, x = L.ondeX(o, J.t), z = -o.d, idade = o.t0 === null ? -1 : J.t - o.t0;
    if (o.tipo === 'bala') {
      m.visible = idade >= 0 && idade < L.BALA.aviso && !o.fora; if (!m.visible) continue;
      const k = idade / L.BALA.aviso; m.position.set(x, 0, z); v.alvo.position.y = alturaMar(x, o.d) + .25; v.alvo.scale.setScalar(o.r * (1 + .12 * sin(idade * 18))); v.bola.position.set((1 - k) * 9, 26 * (1 - k * k), (1 - k) * -14); continue;
    }
    if (o.fora) v.sobe = max(0, v.sobe - dt * 1.6);
    else if (v.sobe < 1 && f < 125 && (o.tipo !== 'tentaculo' || idade >= 0)) { if (!v.sobe && f > 20 && o.tipo === 'pedra') espirra(x, z, 6, 8); v.sobe = min(1, v.sobe + dt * (o.tipo === 'tentaculo' ? 2 : 1.1) * (J.modo === 'impossivel' ? 1.6 : 1)); }
    m.visible = v.sobe > 0 && f < 330 && f > -110; if (!m.visible) continue;
    const s = suave(0, 1, v.sobe) - 1, onda = alturaMar(x, o.d), vx = o.A ? cos(o.w * J.t + o.f) : 1;
    m.position.set(x, 0, z);
    if (o.tipo === 'pedra') m.position.y = s * o.r * 2.6;
    else if (o.tipo === 'geiser') {
      const k = L.jato(o, J.t), h = k < .25 ? 0 : k < .45 ? .06 + .05 * sin(tempo * 30) : sin((k - .45) / .55 * PI) ** .35;
      m.position.y = onda + .3 + s * 3; v.jato.visible = h > .01; { const g = (.9 + .1 * sin(tempo * 22)) * min(1, .35 + h); v.jato.scale.set(g, max(h, .01), g); } v.jato.rotation.y = tempo * 3; v.boca.scale.setScalar(1.35 + (k > .25 && k < .45 ? .25 * sin(tempo * 26) : 0));
      if (h > .5 && f > -4 && f < 70 && random() < dt * 12) gotas.solta(x, 5, z, entre(-4, 4), entre(2, 6), entre(-4, 4), .9, .2, random() < .5 ? '#ffd04a' : '#ff7a1a');
    } else if (o.tipo === 'gelo') { m.position.y = onda * .7 + s * 5; m.rotation.z = sin(tempo * 1.3 + o.d) * .07; }
    else if (o.tipo === 'tora') { m.position.y = onda + .12 + s * 3; m.rotation.set(x * 1.4, sin(tempo + o.d) * .12, sin(tempo * 1.6 + o.d) * .06, 'YZX'); }
    else if (o.tipo === 'tubarao') { m.position.y = onda * .8 + .12 + s * 3; m.rotation.set(0, -PI / 2 * clamp(vx * 5, -1, 1) + sin(tempo * 7 + o.d) * .1, 0); m.scale.setScalar(1.15); }
    else { m.position.y = s * 7; m.rotation.set(0, sin(tempo * 1.1 + o.d) * .5, sin(tempo * 2.2 + o.d) * .16 - vx * .12); }
  }
}
function atualiza(dt) {
  if (modo === 'pausa') return;
  tempo += dt; cena_t += dt; treme = max(0, treme - dt * 2.4); comboT -= dt;
  if (modo === 'jogo') {
    const dir = (teclas.has('ArrowRight') || teclas.has('d') || dedo.right ? 1 : 0) - (teclas.has('ArrowLeft') || teclas.has('a') || dedo.left ? 1 : 0);
    const ev = []; // passos curtos: em aparelho lento o barco não atravessa uma pedra entre dois quadros
    for (let r = dt; r > 1e-4; r -= 1 / 30) ev.push(...L.passo(J, min(r, 1 / 30), window.piloto ? window.piloto(J) : dir, atira || teclas.has(' ') || !!(window.piloto && J.K && J.K.aberto)));
    for (const e of ev) reage[e.tipo](e); if (ev.length && modo === 'jogo') mostraHud();
  } else { J.vx *= 1 - min(1, dt * 2); J.vel -= J.vel * min(1, dt * (modo === 'festa' ? 1.35 : 2.5)); J.x = clamp(J.x + J.vx * dt, -LADO, LADO); J.d += J.vel * dt; J.t += dt; }
  const z = -J.d, i0 = floor(J.d), festa = modo === 'festa'; trilha[i0 & 2047] = trilha[(i0 + 1) & 2047] = J.x;
  desenhaCoisas(dt); const distK = desenhaKraken(J, modo, dt, cena_t);

  // barco boiando
  const b = barco.g, hf = mar(J.x, z - 2), ht = mar(J.x, z + 2), he = mar(J.x - 1.1, z), hd = mar(J.x + 1.1, z), pulo = festa ? max(0, sin(cena_t * 3.2)) * max(0, 1 - cena_t / 2) * 1.4 : 0, af = modo === 'afundou' ? min(1, cena_t / 2.6) : 0;
  b.position.set(J.x, (hf + ht + he + hd) / 4 + .12 + pulo - af * 2.1, z);
  b.rotation.set(atan2(hf - ht, 4) + J.vel * .003 + pulo * .12 - af * .5, -J.vx * .035, atan2(hd - he, 2.2) - J.vx * .022 + af * .35);
  b.visible = !(modo === 'jogo' && J.livre > 0 && J.abalado && !J.estrela && !calmo && sin(J.livre * 32) > .55);
  cintoEscudo(dt, modo === 'jogo' && J.escudo); cintoEstrela(dt, modo === 'jogo' && J.estrela > 0, J.estrela < 1.5 && !calmo ? .65 + .35 * sin(J.estrela * 20) : 1);
  const inv = modo === 'jogo' && J.estrela > 0; matBarco.emissive.setHSL((tempo * (calmo ? .2 : .9)) % 1, 1, .5); matBarco.emissiveIntensity = inv ? (J.estrela < 1.5 && !calmo && sin(J.estrela * 20) > 0 ? .1 : .5) : 0;
  if (inv && random() < dt * 40) gotas.solta(J.x + entre(-1.4, 1.4), entre(.8, 2.8), z + entre(-2, 2), 0, 2, -J.vel * .6, .6, .13, FESTA[floor(random() * 6)], 0);
  const q = barco.pano.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, sin(q.getX(i) * 6 - tempo * 9) * .13 * q.getX(i)); q.needsUpdate = true;
  pato.g.position.y = .5 + (festa ? abs(sin(cena_t * 7)) * .38 : abs(sin(tempo * 3)) * .03); pato.g.rotation.z = festa ? sin(cena_t * 7) * .14 : J.vx * .02;
  pato.asas.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (festa ? 1.1 + sin(cena_t * 24) * .7 : .12); });
  if (random() < dt * 7 && modo !== 'afundou') gotas.solta(J.x, b.position.y + 2.5, z - .7, entre(-.3, .3), 1.6, -J.vel * .8 + entre(0, .8), J.vel > 10 ? .6 : 1.2, .12, '#ffffff', -.6, .7);
  if (J.vel > 10) for (const s of [-1, 1]) if (random() < dt * 26) gotas.solta(J.x + s * .7, .4, z - 2.1, s * entre(1.5, 3.5), entre(2, 4), -J.vel * .7, .5, entre(.04, .1), '#f2fffd');

  if (festa) {
    if ((proxFogo -= dt) < 0 && cena_t < 14) {
      proxFogo = entre(.3, .65); const x = J.x + entre(-17, 17), y = entre(10, 17), zf = z + entre(16, 26), c = FESTA[floor(random() * 6)]; nota(entre(300, 500), 0, .25, 'sine', .08, 80);
      for (let i = 0; i < 34; i++) { const u = random() * 2 - 1, a = random() * 6.28, k = Math.sqrt(1 - u * u), v = entre(8, 10); gotas.solta(x, y, zf, cos(a) * k * v, u * v, sin(a) * k * v, entre(1, 1.6), .17, random() < .25 ? '#ffffff' : c, 3); }
      for (let i = 0; i < 9; i++) papel.solta(J.x + entre(-8, 8), 9, z + entre(-6, 10), entre(-1, 1), 0, entre(-1, 1), 4, entre(.2, .36), FESTA[i % 6], 2);
    }
    for (const g of golfinhos) {
      const k = ((cena_t * .55 + g.fase) % 1) * 1.7, no = k < 1, x = J.x + g.lado * (4.8 + g.fase * 2.2), zg = z + mix(12, 1.5, k);
      g.m.visible = no; g.m.position.set(x, sin(k * PI) * 3.1 - .9, zg); g.m.rotation.x = cos(k * PI) * .95;
      const fora = no && k > .12 && k < .88; if (fora !== g.fora) { g.fora = fora; espirra(x, zg, 14, 6); }
    }
    if (cena_t > 1.4 && $('tela').hidden) venceu();
  }
  if (modo === 'afundou') { if (random() < dt * 14) espirra(J.x + entre(-1, 1), z + entre(-2, 2), 1, 3); if (cena_t > 1.3 && $('tela').hidden) tela('Afundou!', [], J.K ? 'Voltar ao Kraken' : J.salvo ? 'Voltar ao save' : 'Tentar de novo', denovo); }
  gotas.anda(dt); papel.anda(dt);

  // moedas, poderes, boias e margens
  let n = 0; for (const c of J.nivel.moedas) {
    const f = c.d - J.d; if (c.pega || f > 170 || f < -14 || n >= 160) continue;
    let x = c.x, zc = -c.d; if (J.ima > 0 && modo === 'jogo') { const k = suave(17, 8, hypot(c.x - J.x, f)); x = mix(x, J.x, k * .7); zc = mix(zc, z, k * .7); }
    boneco.position.set(x, alturaMar(c.x, c.d) + 1.25, zc); boneco.rotation.set(0, tempo * 3 + c.d * .2, 0); boneco.scale.setScalar(suave(170, 140, f)); boneco.updateMatrix(); moedasM.setMatrixAt(n++, boneco.matrix);
  }
  moedasM.count = modo === 'menu' ? 0 : n; moedasM.instanceMatrix.needsUpdate = true;
  for (const { o, g, i } of poderesM) { const f = o.d - J.d; if (g.visible = !o.pega && f < 200 && f > -12) { g.position.y = alturaMar(o.x, o.d) + 1.8 + sin(tempo * 2.4) * .2; i.rotation.y = sin(tempo * 1.8) * .7; } }
  const volta = (d0, vao) => (J.K ? d0 + vao * max(0, Math.ceil((J.d - 55 - d0) / vao)) : d0);
  for (const o of boias) { o.position.z = -volta(o.userData.d, boias.length * 13); const f = o.position.z - z; if (o.visible = f > -260 && f < 60) { o.position.y = mar(o.position.x, o.position.z); o.rotation.z = sin(tempo * 1.7 + o.position.z) * .16; } }
  for (const e of enfeites) { if (e.d0 === undefined) { e.d0 = e.d; e.z0 = e.m.position.z; } e.d = volta(e.d0, J.nivel.fim + 220); e.m.position.z = e.z0 - (e.d - e.d0); const f = e.d - J.d; e.m.visible = f < 420 && f > -420; if (e.boia) { e.m.position.y = mar(e.x, -e.d) + .6; e.m.rotation.z = sin(tempo + e.d) * .05; } }
  chegada.position.y = mar(0, -J.nivel.fim) * .4; save.position.y = mar(0, -J.nivel.meio) * .4; save.visible = chegada.visible = modo !== 'menu'; chegada.position.z = J.K && modo === 'festa' ? z + 16 : -J.nivel.fim;
  $('rota').firstElementChild.style.transform = `scaleX(${clamp(J.d / J.nivel.fim, 0, 1)})`;
  for (const s of $('poderes').children) { const p = s.dataset.p, v = p === 'escudo' ? +J.escudo : J[p] / L.DUR[p]; s.hidden = !(v > 0); s.style.setProperty('--p', v); }

  // câmera
  const emPe = clamp(1.25 - cam.aspect, 0, .7), frente = modo === 'menu' || festa, alvo = frente
    ? { ang: festa ? 2.3 + sin(cena_t * .25) * .25 : 2.5 + sin(tempo * .2) * .3, raio: 10.5 + emPe * 5, alt: 3.3, olha: 0, y: 1.6 }
    : { ang: 0, raio: 10.5 + emPe * 4, alt: 6.4 + emPe * 3, olha: modo === 'afundou' ? -5 : -9, y: .8 };
  for (const k in alvo) visao[k] += (alvo[k] - visao[k]) * min(1, dt * (frente ? 1.5 : 2.6));
  const tr = treme ** 2 * .5, cx = frente ? J.x : J.x * .8; visao.cx = mix(visao.cx || 0, cx, min(1, dt * 7));
  cam.position.set(visao.cx + sin(visao.ang) * visao.raio + entre(-tr, tr), visao.alt + entre(-tr, tr), z + cos(visao.ang) * visao.raio);
  cam.lookAt(visao.cx, visao.y, z + visao.olha);

  // chuva, neve e relâmpago
  if (C.cai) {
    const p = cai[C.cai].geometry.attributes.position, chuva = C.cai === 'chuva'; cai[C.cai].position.set(J.x, 0, z);
    gotasCeu.forEach((g, i) => { g[1] -= dt * (chuva ? 26 : 3.5); g[2] += dt * J.vel * .8; if (g[1] < 0) g[1] += 22; if (g[2] > 5) g[2] -= 48; const x = g[0] + (chuva ? 0 : sin(tempo + i) * .8); if (chuva) { p.setXYZ(i * 2, x, g[1], g[2]); p.setXYZ(i * 2 + 1, x + .08, g[1] + .9, g[2] - .25); } else p.setXYZ(i, x, g[1], g[2]); });
    p.needsUpdate = true;
  }
  if (C.raios && !calmo) { raio -= dt; if (raio < 0) { raio = entre(6, 11); if (modo === 'jogo') nota(60, .5, 1.6, 'sawtooth', .12, 28); } R.toneMappingExposure = 1.05 + .5 * suave(.35, 0, raio > 5.5 ? 1 : raio); }

  // o que o mar precisa saber: espuma e sombra em volta de cada coisa
  uMar.uT.value = tempo; uMar.uB.value.set(J.x, z, clamp(J.vel / 17, 0, 1) * (1 - af), 0);
  for (let i = 0; i < 42; i++) { const d = max(0, J.d - i), k = floor(d); uMar.uR.value[i] = mix(tr_(k), tr_(k + 1), d - k); }
  const vis = [];
  for (const v of coisas) { const f = v.o.d - J.d; if (f < 190 && f > -55 && v.sobe > 0) vis.push([abs(f), L.ondeX(v.o, J.t), -v.o.d, v.o.r, v.sobe]); }
  for (const e of enfeites) { const f = e.d - J.d; if (e.r && f < 190 && f > -55) vis.push([abs(f), e.x, -e.d, e.r, 1]); }
  if (distK) vis.push([0, J.K ? J.K.x : 0, -(J.d + distK), distK > 60 ? 9 : 7, 1]);
  vis.sort((a, c) => a[0] - c[0]);
  for (let i = 0; i < NP; i++) { const p = vis[i]; if (p) uMar.uP.value[i].set(p[1], p[2], p[3], p[4]); else uMar.uP.value[i].set(0, 9999, 0, 0); }
  agua.position.set(Math.round(J.x / .75) * .75, 0, Math.round(z / .605) * .605); domo.position.set(0, 0, z); nuvens.position.z = z;
  sol.target.position.set(J.x, 0, z - 8); sol.position.copy(sol.target.position).addScaledVector(SOL, 70); lanterna.position.set(J.x, 4.5, z - 4);
}

/* ---------- controles, tamanho e qualidade automática ---------- */
const tecla = e => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
addEventListener('keydown', e => {
  const k = tecla(e); if (k.startsWith('Arrow')) e.preventDefault(); teclas.add(k); if (e.repeat) return;
  if (k === ' ' && modo === 'jogo') e.preventDefault();
  if (k === 'm') $('som').click();
  if (k === 'p' || k === 'Escape') { if (modo === 'jogo') pausa(); else if (modo === 'pausa') acao(); }
  else if ((k === 'Enter' || k === ' ') && !$('tela').hidden && !$('ir').hidden && !(document.activeElement && document.activeElement.tagName === 'BUTTON')) { e.preventDefault(); acao(); }
});
addEventListener('keyup', e => teclas.delete(tecla(e)));
const larga = () => { teclas.clear(); atira = false; if (stick) stick.release(); };
addEventListener('blur', larga);
document.addEventListener('visibilitychange', () => { if (document.hidden) { larga(); pausa(); if (ac) ac.suspend(); } else if (ac && modo !== 'pausa') ac.resume(); });
addEventListener('contextmenu', e => e.preventDefault());
for (const [ev, v] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false], ['pointerleave', false]]) $('fogo').addEventListener(ev, e => { e.preventDefault(); atira = v; });
$('ir').onclick = () => acao(); $('menu').onclick = menu; $('pausa').onclick = pausa;
const pintaSom = () => $('som').setAttribute('aria-pressed', dados.som); pintaSom();
$('som').onclick = () => { dados.som = !dados.som; guarda(); pintaSom(); if (mestre) mestre.gain.value = dados.som ? .6 : 0; $('som').blur(); };
let nitidez = min(devicePixelRatio || 1, 2);
function mede() { R.setPixelRatio(nitidez); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 64 : 50; cam.updateProjectionMatrix(); }
addEventListener('resize', mede); mede(); menu();

const CHEIA = nitidez; let antes = performance.now(), quadros = 0, soma = 0, ruins = 0, fpsAntes = 0, desiste = false;
R.setAnimationLoop(agora => {
  const dt = (agora - antes) / 1000; antes = agora; if (window.teste) return;
  atualiza(clamp(dt, 0, .1));
  R.render(cena, cam);
  if (modo !== 'jogo' || desiste) { quadros = soma = ruins = 0; return; }
  if (dt < .5) { quadros++; soma += dt; }
  if (soma < 1) return;
  const fps = quadros / soma; quadros = soma = 0; ruins = fps < 48 ? ruins + 1 : 0;
  if (ruins < 2 || nitidez <= .7) return;
  ruins = 0;
  // baixar não ajudou (celular economizando bateria trava em 30): volta a nitidez e não mexe mais
  if (fpsAntes && fps < fpsAntes * 1.08) { nitidez = CHEIA; desiste = true; } else { fpsAntes = fps; nitidez = max(.7, nitidez * .75); }
  mede();
});
