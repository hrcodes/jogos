/* Barquinho: liga as regras (logica.js) ao desenho, ao som e aos controles. */
'use strict';
const $ = id => document.getElementById(id), L = window.Logica, { LADO, FASES, MODOS } = L;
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
const bolha = new T.Mesh(new T.SphereGeometry(1, 28, 18), new T.MeshStandardMaterial({ color: '#8fd8ff', emissive: '#4fb4ff', emissiveIntensity: .5, transparent: true, opacity: .26, roughness: .1, depthWrite: false }));
bolha.scale.set(2.3, 2.5, 3.6); bolha.position.y = 1.1; barco.g.add(bolha);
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
  for (const k in cai) cai[k].visible = C.cai === k;
}
const GEO = { tora: gTora, tubarao: gTubarao, tentaculo: gTentaculo };
const alvoG = new T.RingGeometry(.72, 1, 36).rotateX(-PI / 2), alvoP = new T.CircleGeometry(.42, 24).rotateX(-PI / 2);
const matAlvo = new T.MeshBasicMaterial({ color: '#ff2a1f', transparent: true, opacity: .9, depthWrite: false, depthTest: false, side: T.DoubleSide, toneMapped: false });
const matBala = new T.MeshStandardMaterial({ color: '#22242e', roughness: .4 });
function montaMundo() {
  const f = J.f, N = J.nivel, gP = pedrasDe(f);
  mundo.clear(); coisas = []; enfeites = []; boias = []; poderesM = []; aplicaClima(f);
  for (const o of N.obst) {
    const v = { o, sobe: 0, caindo: false };
    if (o.tipo === 'bala') {
      v.m = new T.Group(); v.alvo = new T.Group(); v.alvo.add(new T.Mesh(alvoG, matAlvo), new T.Mesh(alvoP, matAlvo)); v.alvo.renderOrder = 3; v.alvo.children.forEach(c => { c.renderOrder = 3; });
      v.bola = new T.Mesh(bola, matBala); v.bola.scale.setScalar(.8); v.bola.castShadow = true; v.m.add(v.alvo, v.bola);
    } else if (GEO[o.tipo]) v.m = malha(GEO[o.tipo]);
    else { const alto = entre(.95, 1.4); v.m = malha(gP[floor(random() * 4)], matPedra); v.m.scale.set(o.r, o.r * (o.tipo === 'gelo' ? .95 : alto), o.r); v.m.rotation.y = random() * 6; }
    v.m.visible = false; mundo.add(v.m); coisas.push(v);
  }
  const ilha = (x, d, r, alto) => { const m = malha(gP[floor(random() * 4)], matPedra); m.scale.set(r, r * alto, r); m.position.set(x, -.3, -d); m.rotation.y = random() * 6; mundo.add(m); enfeites.push({ x, d, r, m }); return m; };
  const poe = (g, x, y, d, e, gira) => { const m = malha(g); m.position.set(x, y, -d); m.scale.setScalar(e); m.rotation.y = gira; mundo.add(m); return m; };
  for (let d = -140, s = 1, n = 0; d < N.fim + 60; d += 36, s = -s, n++) {
    const x = s * entre(22, 46), r = entre(3, 6.5);
    if (C.margem === 'navio' && n % 3 === 1) { const m = poe(gNavio, s * entre(24, 34), 0, d, 3, s * .25 + entre(-.3, .3)); enfeites.push({ x: m.position.x, d, r: 3.5, m, boia: true }); continue; }
    ilha(x, d, r, C.margem === 'pico' ? 1.5 : C.margem === 'gelo' ? 1 : .55);
    if (C.margem === 'palma' || C.margem === 'navio') for (let i = 0; i < (r > 4 ? 3 : 1); i++) { const m = poe(gPalma, x + entre(-.35, .35) * r, r * .42, d + entre(-.35, .35) * r, entre(.9, 1.5), random() * 6); enfeites.push({ x, d, r: 0, m }); }
  }
  ilha(-27, N.fim + 34, 9, .4); poe(gFarol, -27, 2.6, N.fim + 34, 1, 0);
  for (let d = 20; d < N.fim; d += 26) for (const s of [-1, 1]) { const b = poe(gBoia, s * (LADO + 3), 0, d, 1, 0); boias.push(b); }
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
const toca = (fs, passo, dur, v) => fs.forEach((f, i) => nota(f, i * passo, dur, 'triangle', v));

/* ---------- o que fica guardado neste aparelho: recorde de moedas por modo e fase ---------- */
const dados = { modo: 'medio', fase: 0, som: true, melhor: {}, ultima: {} }; // melhor = recorde; ultima = moedas da última vez que chegou
try { const g = JSON.parse(localStorage.getItem('barquinho') || '{}'); if (MODOS[g.modo]) dados.modo = g.modo; if (FASES[g.fase]) dados.fase = g.fase; dados.som = g.som !== false; for (const k of ['melhor', 'ultima']) for (const m in MODOS) dados[k][m] = FASES.map((_, i) => Number(g[k] && g[k][m] && g[k][m][i]) || 0); }
catch (_) { for (const k of ['melhor', 'ultima']) for (const m in MODOS) dados[k][m] = FASES.map(() => 0); }
const guarda = () => { try { localStorage.setItem('barquinho', JSON.stringify(dados)); } catch (_) { /* ok */ } };
function conta(acao) {
  const fase = J.f + 1;
  try { if (window.umami) window.umami.track(`Barquinho F${fase}: ${acao}`, { fase, modo: J.modo }); } catch (_) { /* sem analytics, o jogo segue */ }
}

/* ---------- telas ---------- */
let modo = 'menu', cena_t = 0, treme = 0, proxFogo = 0, combo = 0, comboT = 0, raio = 4, acao = null;
const trilha = new Float32Array(2000), teclas = new Set(), dedo = { left: false, right: false }, visao = { ang: 2.5, raio: 10, alt: 3.4, olha: 0, y: 1.5 };
$('vidas').innerHTML = '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="10" fill="none" stroke="#fff4dc" stroke-width="8"/><circle cx="16" cy="16" r="10" fill="none" stroke="#d92f2b" stroke-width="8" stroke-dasharray="7.854"/></svg>'.repeat(L.VIDAS);
const stick = window.Joystick && toque ? window.Joystick.create({ zone: $('direcional'), onDown: k => { dedo[k] = true; }, onUp: k => { dedo[k] = false; } }) : null;
function mostraHud() {
  [...$('vidas').children].forEach((s, i) => s.classList.toggle('foi', i >= J.vidas)); $('vidas').setAttribute('aria-label', J.vidas + ' boias');
  $('moedas').lastElementChild.textContent = J.moedas; $('rota').lastElementChild.classList.toggle('ok', J.salvo);
}
function avisa(t) { $('aviso').textContent = t; $('aviso').animate([{ opacity: 0, transform: calmo ? 'none' : 'scale(.7)' }, { opacity: 1, transform: 'none', offset: .12 }, { opacity: 1, offset: .75 }, { opacity: 0 }], 1900); }
function tela(titulo, texto, botao, faz, { placar, menu = true, escolhas = false } = {}) {
  $('titulo').textContent = titulo; $('texto').replaceChildren(...texto); $('texto').hidden = !texto.length; $('ir').textContent = botao; acao = faz;
  $('placar').hidden = !placar; if (placar) $('placar').replaceChildren(...placar.map(l => { const d = document.createElement('div'); d.append(...l.map(t => { const s = document.createElement('span'); s.textContent = t; return s; })); return d; }));
  $('escolhas').hidden = !escolhas; $('menu').hidden = !menu; $('tela').hidden = $('ir').hidden = false; $('hud').hidden = $('poderes').hidden = true; if (stick) stick.setActive(false);
}
const forte = t => { const b = document.createElement('b'); b.textContent = t; return b; };
function joga() { $('tela').hidden = true; $('hud').hidden = $('poderes').hidden = false; modo = 'jogo'; if (stick) stick.setActive(true); if (document.activeElement) document.activeElement.blur(); mostraHud(); }
function limpaCena() { cena_t = 0; treme = 0; combo = 0; golfinhos.forEach(g => { g.m.visible = false; }); for (const v of coisas) { v.sobe = 0; v.caindo = false; } }
function comeca(f) {
  ligaSom(); dados.fase = f; guarda(); J = L.nova(f, dados.modo); trilha.fill(0); montaMundo(); limpaCena(); joga(); conta('começou');
  avisa(`${f + 1}. ${FASES[f].nome}`); nota(196, 0, .5, 'sawtooth', .08); nota(147, .05, .6, 'sawtooth', .08);
}
function denovo() { ligaSom(); L.volta(J); trilha.fill(0); limpaCena(); joga(); }
function menu() {
  modo = 'menu'; J = L.nova(dados.fase, dados.modo); J.vel = 0; trilha.fill(0); montaMundo(); limpaCena(); marca();
  tela('Barquinho', [toque ? 'Arraste o dedo para desviar' : 'Use as setas para desviar'], 'Zarpar', () => comeca(dados.fase), { menu: false, escolhas: true });
}
function marca() { for (const [g, v] of [['modos', dados.modo], ['fases', String(dados.fase)]]) for (const b of $(g).children) b.setAttribute('aria-pressed', b.dataset.v === v); }
for (const m in MODOS) { const b = document.createElement('button'); b.dataset.v = m; b.textContent = MODOS[m].nome; b.onclick = e => { if (e.detail) b.blur(); dados.modo = m; guarda(); menu(); }; $('modos').append(b); }
FASES.forEach((F, i) => { const b = document.createElement('button'); b.dataset.v = i; b.textContent = i + 1; b.setAttribute('aria-label', `Fase ${i + 1}: ${F.nome}`); b.onclick = e => { if (e.detail) b.blur(); dados.fase = i; guarda(); menu(); }; $('fases').append(b); });
function pausa() { if (modo !== 'jogo') return; modo = 'pausa'; if (ac) ac.suspend(); tela('Pausa', [], 'Continuar', () => { ligaSom(); joga(); }); }
function totalDe(m) { return FASES.map((_, i) => L.gera(i, m).moedas.length); }
function venceu() {
  const ult = J.f === FASES.length - 1, n = J.moedas, de = J.nivel.moedas.length, rec = dados.melhor[J.modo], novo = n > rec[J.f] && rec[J.f] > 0; rec[J.f] = max(rec[J.f], n); dados.ultima[J.modo][J.f] = n; if (!ult) dados.fase = J.f + 1; guarda();
  const fim = [forte(n), ` de ${de} moedas${novo ? ' · recorde!' : ''}`];
  if (!ult) return tela('Chegou!', fim, `Fase ${J.f + 2}`, () => comeca(J.f + 1));
  const todas = totalDe(J.modo), viagem = dados.ultima[J.modo], soma = a => a.reduce((x, y) => x + y, 0);
  tela('Venceu!', [], 'Jogar de novo', () => comeca(0), { placar: [...FASES.map((F, i) => [F.nome, viagem[i]]), ['Total', `${soma(viagem)} de ${soma(todas)}`]] });
}

/* ---------- reação a cada acontecimento ---------- */
const cores = { pedra: () => C.pedra[3], gelo: () => '#d4effa', tora: () => '#8a5730', tubarao: () => '#8aa0b4', tentaculo: () => '#a552bd', bala: () => '#ff9a2e' };
const estoura = (o, n) => { const x = L.ondeX(o, J.t); espirra(x, -o.d, n, 11); espirra(x, -o.d, n / 2, 9, cores[o.tipo]()); };
const reage = {
  moeda({ o }) { combo = comboT > 0 ? min(combo + 1, 9) : 0; comboT = .7; nota(880 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][combo] / 12), 0, .16, 'triangle', .13); for (let i = 0; i < 4; i++) gotas.solta(o.x, 1.4, -o.d, entre(-3, 3), entre(3, 7), -J.vel * .8 + entre(-2, 2), .4, .12, '#ffd84a'); },
  poder({ o }) { avisa({ escudo: 'Escudo!', estrela: 'Invencível!', ima: 'Ímã de moedas!' }[o.tipo]); toca([523, 784, 1047], .07, .25, .2); for (let i = 0; i < 18; i++) gotas.solta(o.x, 1.7, -o.d, entre(-6, 6), entre(2, 8), -J.vel * .8 + entre(-6, 6), .7, .14, i % 2 ? '#ffffff' : '#8fd8ff'); },
  save() { avisa('Salvo!'); toca([659, 880], .1, .3, .22); },
  quebrou({ o }) { estoura(o, 26); nota(200, 0, .25, 'square', .14, 60); },
  escudo({ o }) { estoura(o, 22); treme = calmo ? 0 : .5; nota(700, 0, .35, 'sine', .25, 180); },
  bateu({ o }) { estoura(o, 34); treme = calmo ? 0 : 1; $('dor').animate([{ opacity: calmo ? .3 : .9 }, { opacity: 0 }], 600); nota(130, 0, .4, 'square', .2, 40); nota(70, 0, .5, 'sine', .5, 30); },
  tiro() { nota(900, 0, L.BALA.aviso, 'sine', .07, 220); },
  caiu({ o }) { estoura(o, 24); if (!calmo) treme = max(treme, .45); nota(90, 0, .5, 'sine', .4, 30); },
  subiu({ o }) { espirra(L.ondeX(o, J.t), -o.d, 14, 9); },
  afundou() { modo = 'afundou'; cena_t = 0; conta('perdeu'); },
  chegou() {
    modo = 'festa'; cena_t = 0; proxFogo = .2; conta('venceu'); $('hud').hidden = $('poderes').hidden = true; if (stick) stick.setActive(false);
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
    else if (o.tipo === 'gelo') { m.position.y = onda * .7 + s * 5; m.rotation.z = sin(tempo * 1.3 + o.d) * .07; }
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
    for (let r = dt; r > 1e-4; r -= 1 / 30) ev.push(...L.passo(J, min(r, 1 / 30), window.piloto ? window.piloto(J) : dir));
    for (const e of ev) reage[e.tipo](e); if (ev.length) mostraHud();
  } else { J.vx *= 1 - min(1, dt * 2); J.vel -= J.vel * min(1, dt * (modo === 'festa' ? 1.35 : 2.5)); J.x = clamp(J.x + J.vx * dt, -LADO, LADO); J.d += J.vel * dt; J.t += dt; }
  const z = -J.d, i0 = floor(J.d), festa = modo === 'festa'; trilha[i0] = trilha[i0 + 1] = J.x;
  desenhaCoisas(dt);

  // barco boiando
  const b = barco.g, hf = mar(J.x, z - 2), ht = mar(J.x, z + 2), he = mar(J.x - 1.1, z), hd = mar(J.x + 1.1, z), pulo = festa ? max(0, sin(cena_t * 3.2)) * max(0, 1 - cena_t / 2) * 1.4 : 0, af = modo === 'afundou' ? min(1, cena_t / 2.6) : 0;
  b.position.set(J.x, (hf + ht + he + hd) / 4 + .12 + pulo - af * 2.1, z);
  b.rotation.set(atan2(hf - ht, 4) + J.vel * .003 + pulo * .12 - af * .5, -J.vx * .035, atan2(hd - he, 2.2) - J.vx * .022 + af * .35);
  b.visible = !(modo === 'jogo' && J.livre > 0 && J.vidas < L.VIDAS && !calmo && sin(J.livre * 32) > .55);
  bolha.visible = modo === 'jogo' && J.escudo; bolha.material.opacity = .17 + sin(tempo * 4) * .04;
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
  if (modo === 'afundou') { if (random() < dt * 14) espirra(J.x + entre(-1, 1), z + entre(-2, 2), 1, 3); if (cena_t > 1.3 && $('tela').hidden) tela('Afundou!', [], J.salvo ? 'Voltar ao save' : 'Tentar de novo', denovo); }
  gotas.anda(dt); papel.anda(dt);

  // moedas, poderes, boias e margens
  let n = 0; for (const c of J.nivel.moedas) {
    const f = c.d - J.d; if (c.pega || f > 170 || f < -14 || n >= 160) continue;
    let x = c.x, zc = -c.d; if (J.ima > 0 && modo === 'jogo') { const k = suave(17, 8, hypot(c.x - J.x, f)); x = mix(x, J.x, k * .7); zc = mix(zc, z, k * .7); }
    boneco.position.set(x, alturaMar(c.x, c.d) + 1.25, zc); boneco.rotation.set(0, tempo * 3 + c.d * .2, 0); boneco.scale.setScalar(suave(170, 140, f)); boneco.updateMatrix(); moedasM.setMatrixAt(n++, boneco.matrix);
  }
  moedasM.count = modo === 'menu' ? 0 : n; moedasM.instanceMatrix.needsUpdate = true;
  for (const { o, g, i } of poderesM) { const f = o.d - J.d; if (g.visible = !o.pega && f < 200 && f > -12) { g.position.y = alturaMar(o.x, o.d) + 1.8 + sin(tempo * 2.4) * .2; i.rotation.y = sin(tempo * 1.8) * .7; } }
  for (const o of boias) { const f = o.position.z - z; if (o.visible = f > -260 && f < 60) { o.position.y = mar(o.position.x, o.position.z); o.rotation.z = sin(tempo * 1.7 + o.position.z) * .16; } }
  for (const e of enfeites) { const f = e.d - J.d; e.m.visible = f < 420 && f > -420; if (e.boia) { e.m.position.y = mar(e.x, -e.d) + .6; e.m.rotation.z = sin(tempo + e.d) * .05; } }
  chegada.position.y = mar(0, -J.nivel.fim) * .4; save.position.y = mar(0, -J.nivel.meio) * .4; save.visible = chegada.visible = modo !== 'menu';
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
    gotasCeu.forEach((g, i) => { g[1] -= dt * (chuva ? 26 : 3.5); g[2] += dt * J.vel * .8; if (g[1] < 0) g[1] += 22; if (g[2] > 14) g[2] -= 48; const x = g[0] + (chuva ? 0 : sin(tempo + i) * .8); if (chuva) { p.setXYZ(i * 2, x, g[1], g[2]); p.setXYZ(i * 2 + 1, x + .08, g[1] + .9, g[2] - .25); } else p.setXYZ(i, x, g[1], g[2]); });
    p.needsUpdate = true;
  }
  if (C.raios && !calmo) { raio -= dt; if (raio < 0) { raio = entre(6, 11); if (modo === 'jogo') nota(60, .5, 1.6, 'sawtooth', .12, 28); } R.toneMappingExposure = 1.05 + .5 * suave(.35, 0, raio > 5.5 ? 1 : raio); }

  // o que o mar precisa saber: espuma e sombra em volta de cada coisa
  uMar.uT.value = tempo; uMar.uB.value.set(J.x, z, clamp(J.vel / 17, 0, 1) * (1 - af), 0);
  for (let i = 0; i < 42; i++) { const d = max(0, J.d - i), k = floor(d); uMar.uR.value[i] = mix(trilha[k], trilha[k + 1], d - k); }
  const vis = [];
  for (const v of coisas) { const f = v.o.d - J.d; if (f < 190 && f > -55 && v.sobe > 0) vis.push([abs(f), L.ondeX(v.o, J.t), -v.o.d, v.o.r, v.sobe]); }
  for (const e of enfeites) { const f = e.d - J.d; if (e.r && f < 190 && f > -55) vis.push([abs(f), e.x, -e.d, e.r, 1]); }
  vis.sort((a, c) => a[0] - c[0]);
  for (let i = 0; i < NP; i++) { const p = vis[i]; if (p) uMar.uP.value[i].set(p[1], p[2], p[3], p[4]); else uMar.uP.value[i].set(0, 9999, 0, 0); }
  agua.position.set(Math.round(J.x / .75) * .75, 0, Math.round(z / .605) * .605); domo.position.set(0, 0, z); nuvens.position.z = z;
  sol.target.position.set(J.x, 0, z - 8); sol.position.copy(sol.target.position).addScaledVector(SOL, 70); lanterna.position.set(J.x, 4.5, z - 4);
}

/* ---------- controles, tamanho e qualidade automática ---------- */
const tecla = e => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
addEventListener('keydown', e => {
  const k = tecla(e); if (k.startsWith('Arrow')) e.preventDefault(); teclas.add(k); if (e.repeat) return;
  if (k === 'm') $('som').click();
  if (k === 'p' || k === 'Escape') { if (modo === 'jogo') pausa(); else if (modo === 'pausa') acao(); }
  else if ((k === 'Enter' || k === ' ') && !$('tela').hidden && !$('ir').hidden && !(document.activeElement && document.activeElement.tagName === 'BUTTON')) { e.preventDefault(); acao(); }
});
addEventListener('keyup', e => teclas.delete(tecla(e)));
const larga = () => { teclas.clear(); if (stick) stick.release(); };
addEventListener('blur', larga);
document.addEventListener('visibilitychange', () => { if (document.hidden) { larga(); pausa(); if (ac) ac.suspend(); } else if (ac && modo !== 'pausa') ac.resume(); });
addEventListener('contextmenu', e => e.preventDefault());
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
