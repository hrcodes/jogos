/* Julia-Naruta — navegador: transformação, fase vertical, controles, sons e telas. */
(function () {
  'use strict';
  const { C } = Logic;
  const PHASES = Levels.PHASES;
  const FONT = '"Press Start 2P", monospace';
  const SW = 64, SH = 104;               // quadro do sprite

  // mesma versão do index.html (?v=...) nas imagens: o celular não fica com arte velha no cache
  const VER = ((document.currentScript && document.currentScript.src) || '').split('?')[1] || '';
  const img = src => { const i = new Image(); i.src = VER ? `${src}?${VER}` : src; return i; };
  const SPR = { costas: img('arte/julia-costas.png'), casual: img('arte/julia-frente.png'),
    ninja: img('arte/julia-ninja.png'), yoru: img('arte/yorukage.png'),
    momo: img('arte/momohana.png'), obj2: img('arte/fase2-objetos.png'),
    lados: img('arte/julia-lados.png'), obj3: img('arte/fase3-objetos.png'), iwa: img('arte/iwaashi.png'),
    gin: img('arte/ginkaze.png'), amarrada: img('arte/julia-amarrada.png'), obj4: img('arte/fase4-objetos.png'),
    hebi: img('arte/hebizo.png'), cobra: img('arte/cobra-gigante.png'), obj5: img('arte/fase5-objetos.png'),
    fim5: img('arte/fase5-final.png'), amigos: img('arte/amigos.png') };   // amigos: 0 yoru, 1 momo, 2 iwa, 3 gin (versão amiga), 4-6 Julia normal comendo, 7-10 amigos com medo, 11 Julia com medo, 12 Julia com coragem   // frente 0-3, lado (direita) 4-7, defende 8, soco 9
  // recortes de arte/fase2-objetos.png (gerado por arte/sprite_fase2.py)
  const OBJ2 = { peixe: [0, 46, 28], barbatana: [46, 40, 26], tubarao: [86, 106, 48], pedra: [192, 48, 38],
    quebrada: [240, 48, 38], tronco: [288, 76, 20] };
  // recortes de arte/fase3-objetos.png (gerado por arte/sprite_fase3.py)
  const OBJ3 = { pedra0: [0, 40, 40], pedra1: [40, 40, 40], estaca0: [80, 44, 34], estaca1: [124, 44, 34],
    estaca2: [168, 44, 34], tora: [212, 76, 30], boneco: [288, 64, 64], chute: [352, 64, 64], muro: [416, 40, 36] };
  function obj3(name, cx, cy, sc, flip) {         // desenha centrado; flip = espelhado
    const [sx, w, h] = OBJ3[name], dw = w * sc, dh = h * sc;   // a folha alinha tudo embaixo (64 de altura)
    ctx.save(); ctx.translate(Math.round(cx), Math.round(cy)); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(SPR.obj3, sx, 64 - h, w, h, -dw / 2, -dh / 2, dw, dh); ctx.restore();
  }
  // recortes de arte/fase5-objetos.png (gerado por arte/sprite_fase5.py; folha alinhada embaixo, 116 de altura)
  const OBJ5 = { raiz: [0, 64, 18], coluna: [64, 100, 30], buraco: [164, 64, 44], arco: [228, 128, 34],
    estatua: [356, 44, 52], 'estatua-acesa': [400, 44, 52], 'muro-curva': [444, 128, 44], 'pedra-teto': [572, 30, 28],
    cobrinha0: [602, 30, 12], cobrinha1: [632, 30, 12], 'pele-velha': [662, 44, 60], jaula: [706, 84, 116],
    portao: [790, 160, 64], lingua: [950, 16, 36] };
  function obj5(name, cx, cy, sc, flip, rot) {     // desenha centrado; flip = espelhado; rot = ângulo
    const [sx, w, h] = OBJ5[name], dw = w * sc, dh = h * sc;
    ctx.save(); ctx.translate(Math.round(cx), Math.round(cy)); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(SPR.obj5, sx, 116 - h, w, h, -dw / 2, -dh / 2, dw, dh); ctx.restore();
  }
  // arte/fase5-final.png (180 de altura, alinhada embaixo): barraca, potes, Julia comendo (3), Julia sorrindo
  const FIM5 = { barraca: [0, 240, 180], vazio: [240, 18, 12], cheio: [258, 18, 12], comendo0: [276, 64, 104],
    comendo1: [340, 64, 104], comendo2: [404, 64, 104], sorri: [468, 64, 104] };
  function fim5(name, x, y, sc, crop) {             // pelo canto de cima; crop = altura visível (atrás do balcão)
    const [sx, w, h] = FIM5[name], k = sc || 1, vh = crop ? Math.min(h, crop) : h;
    ctx.drawImage(SPR.fim5, sx, 180 - h, w, vh, Math.round(x), Math.round(y), w * k, vh * k);
  }
  // Hebizō: 0-1 parado, 2-3 andando, 4 lança, 5 rindo, 6 machucado, 7 trocando de pele, 8 preso
  function hebiFrame(f, cx, foot, flip, sc) {
    const k = sc || 1;
    ctx.save(); ctx.translate(Math.round(cx), Math.round(foot - (SH - 6) * k)); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(SPR.hebi, f * SW, 0, SW, SH, -SW * k / 2, 0, SW * k, SH * k); ctx.restore();
  }
  function obj2(name, cx, cy, sc, flip) {         // desenha centrado; flip = virado para a esquerda
    const [sx, w, h] = OBJ2[name], dw = w * sc, dh = h * sc;
    ctx.save(); ctx.translate(Math.round(cx), Math.round(cy)); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(SPR.obj2, sx, 0, w, h, -dw / 2, -dh / 2, dw, dh); ctx.restore();
  }

  // ---------- tela ----------
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  function resize() {
    const s = Math.min(innerWidth / C.W, innerHeight / C.H);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = Math.floor(C.W * s) + 'px';
    canvas.style.height = Math.floor(C.H * s) + 'px';
    canvas.width = Math.round(C.W * s * dpr);
    canvas.height = Math.round(C.H * s * dpr);
    ctx.setTransform(canvas.width / C.W, 0, 0, canvas.height / C.H, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }
  addEventListener('resize', resize);
  resize();

  function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function ellipse(x, y, rx, ry, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
  function text(str, x, y, size, color, align) {
    ctx.font = `${size}px ${FONT}`; ctx.textAlign = align || 'center'; ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(60,20,0,.75)'; ctx.fillText(str, Math.round(x) + 2, Math.round(y) + 2);
    ctx.fillStyle = color; ctx.fillText(str, Math.round(x), Math.round(y));
  }
  const hash = n => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };

  // ---------- som (8-bit gerado na hora) ----------
  let actx = null, muted = false;
  try { muted = localStorage.getItem('jn-mudo') === '1'; } catch (_) { /* sem storage */ }
  function audio() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return null; } }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  function tone(a, f, d, type, f2, t0) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(0.06, t0); g.gain.exponentialRampToValueAtTime(0.0005, t0 + d);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + d + 0.03);
  }
  function noise(a, d, t0, freq) {
    const buf = a.createBuffer(1, Math.floor(a.sampleRate * d), a.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'lowpass'; f.frequency.value = freq || 1400; g.gain.value = 0.2;
    src.buffer = buf; src.connect(f).connect(g).connect(a.destination); src.start(t0);
  }
  const SFX = {
    jump: [[420, 0.09, 'square', 820]],
    lamen: [[988, 0.05], [1319, 0.05], [1568, 0.12]],
    hit: [[220, 0.22, 'sawtooth', 70]],
    save: [[523, 0.08], [659, 0.08], [784, 0.08], [1047, 0.2]],
    dead: [[392, 0.16], [330, 0.16], [262, 0.36]],
    win: [[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.12], [784, 0.1], [1047, 0.35]],
    click: [[660, 0.04]],
    blink: [[1200, 0.05, 'triangle']],
    brilho: [[1568, 0.05, 'triangle'], [2093, 0.12, 'triangle']],
    pose: [[784, 0.08], [1047, 0.08], [1319, 0.08], [1568, 0.25]],
    throw: [[880, 0.05, 'square', 1500]],
    bossthrow: [[420, 0.08, 'sawtooth', 900]],
    tink: [[2200, 0.04, 'square'], [1760, 0.09, 'triangle']],
    toc: [[300, 0.05, 'square', 180], [900, 0.08, 'triangle']],
    bosshit: [[660, 0.06], [330, 0.14, 'sawtooth', 110]],
    risada: [[760, 0.06], [620, 0.06], [760, 0.06], [620, 0.06], [760, 0.06], [560, 0.12]],   // HA HA! da Ginkaze
    triste: [[523, 0.22, 'triangle'], [494, 0.22, 'triangle'], [440, 0.22, 'triangle'], [392, 0.5, 'triangle']],
    // fase 5
    nhac: [[140, 0.08, 'sawtooth', 60], [110, 0.12, 'square', 50]],          // a boca da cobra fechando
    ugh: [[330, 0.07, 'square', 220], [196, 0.12, 'square', 150]],           // tropeço
    zum: [[523, 0.06, 'triangle'], [784, 0.06, 'triangle'], [1047, 0.06, 'triangle'], [1568, 0.18, 'triangle']],   // Rabluegan cheio
    clang: [[1760, 0.05, 'square', 1200], [880, 0.3, 'triangle', 600]],
    feliz: [[784, 0.1, 'triangle'], [988, 0.1, 'triangle'], [1175, 0.1, 'triangle'], [1568, 0.3, 'triangle']],
  };
  function sfx(name) {
    if (muted) return;
    const a = audio(); if (!a) return;
    let t = a.currentTime + 0.01;
    if (name === 'puf') { noise(a, 0.6, t, 900); tone(a, 180, 0.4, 'triangle', 900, t); return; }
    if (name === 'ponte') { noise(a, 0.5, t, 500); return; }
    if (name === 'carga') { tone(a, 160, 2.0, 'sawtooth', 1400, t); tone(a, 240, 2.0, 'square', 2100, t + 0.05); return; }
    if (name === 'sss') { noise(a, 0.5, t, 6000); return; }                                    // chiado da cobra
    if (name === 'vuush') { noise(a, 0.45, t, 2600); tone(a, 300, 0.35, 'sawtooth', 1800, t); tone(a, 900, 0.25, 'triangle', 2400, t + 0.05); return; }
    for (const [f, d, type, f2] of SFX[name]) { tone(a, f, d, type, f2, t); t += d * 0.9; }
  }

  // ---------- trilha 8-bit original (escala japonesa de 5 notas: Ré, Mi♭, Sol, Lá, Si♭) ----------
  // melodia própria, feita para o jogo; colcheias a 150 bpm (0,2 s), 64 passos = 8 compassos
  const MEL = [
    74, 0, 74, 75, 79, 0, 81, 79, 75, 0, 74, 0, 70, 0, 74, 0,
    74, 0, 74, 75, 79, 0, 81, 82, 81, 0, 79, 75, 79, 0, 0, 0,
    82, 0, 81, 79, 81, 0, 79, 75, 74, 0, 75, 79, 81, 0, 0, 0,
    86, 0, 82, 81, 79, 0, 75, 74, 75, 0, 79, 75, 74, 0, 0, 0,
  ];
  const BASS = [38, 38, 46, 45, 38, 38, 46, 45, 43, 45, 38, 38, 43, 45, 38, 38];   // um por meio compasso
  // chefona: mais grave, repetitiva e tensa (mesma escala, outra melodia)
  const MEL_BOSS = [
    62, 0, 62, 63, 62, 0, 67, 0, 62, 0, 62, 63, 69, 0, 67, 0,
    62, 0, 62, 63, 62, 0, 70, 0, 69, 0, 67, 0, 63, 0, 62, 0,
    74, 0, 74, 75, 74, 0, 79, 0, 74, 0, 74, 75, 81, 0, 79, 0,
    82, 0, 81, 0, 79, 0, 75, 0, 74, 75, 74, 0, 70, 0, 69, 0,
  ];
  const BASS_BOSS = [38, 38, 38, 38, 38, 38, 46, 45, 38, 38, 38, 38, 43, 43, 45, 45];
  // fase 4 (tronco): tensa, notas vizinhas repetindo; acelera conforme as rodadas (music.tempo)
  const MEL_TRONCO = [
    62, 0, 63, 0, 62, 0, 63, 0, 67, 0, 63, 0, 62, 0, 0, 0,
    62, 0, 63, 0, 62, 0, 63, 0, 69, 0, 67, 0, 63, 0, 0, 0,
    74, 0, 75, 0, 74, 0, 75, 0, 79, 0, 75, 0, 74, 0, 70, 0,
    69, 0, 70, 0, 69, 0, 67, 0, 63, 0, 62, 0, 63, 0, 62, 0,
  ];
  const BASS_TRONCO = [38, 38, 38, 38, 39, 39, 38, 38, 43, 43, 38, 38, 45, 45, 38, 38];
  // fase 5 (ruínas): fuga, rápida e grave; acelera com a corrida (music.tempo)
  const MEL_FUGA = [
    62, 62, 0, 63, 62, 0, 67, 0, 62, 62, 0, 63, 70, 0, 69, 0,
    62, 62, 0, 63, 62, 0, 67, 0, 69, 0, 70, 0, 69, 67, 63, 0,
    74, 74, 0, 75, 74, 0, 79, 0, 74, 74, 0, 75, 82, 0, 81, 0,
    79, 0, 75, 0, 74, 0, 70, 0, 69, 0, 67, 0, 63, 0, 62, 0,
  ];
  const BASS_FUGA = [38, 38, 38, 38, 39, 39, 38, 38, 38, 38, 38, 38, 43, 43, 45, 45];
  // Hebizō: sinuosa, sobe e desce como uma cobra
  const MEL_HEBI = [
    62, 0, 63, 67, 69, 0, 67, 63, 62, 0, 58, 0, 62, 0, 0, 0,
    62, 0, 63, 67, 70, 0, 69, 67, 63, 0, 62, 0, 58, 0, 0, 0,
    74, 0, 75, 79, 81, 0, 79, 75, 74, 0, 70, 0, 74, 0, 75, 0,
    79, 0, 75, 74, 70, 0, 69, 67, 63, 0, 62, 0, 62, 0, 0, 0,
  ];
  const BASS_HEBI = [38, 38, 46, 46, 38, 38, 45, 45, 43, 43, 46, 46, 38, 38, 39, 39];
  // final feliz (barraca de lamen): calma, na mesma escala
  const MEL_FIM = [
    74, 0, 79, 0, 81, 0, 79, 0, 82, 0, 81, 79, 81, 0, 0, 0,
    74, 0, 79, 0, 81, 0, 82, 0, 86, 0, 82, 81, 79, 0, 0, 0,
    82, 0, 81, 0, 79, 0, 75, 0, 79, 0, 81, 0, 79, 0, 74, 0,
    75, 0, 79, 0, 81, 0, 79, 75, 74, 0, 0, 0, 74, 0, 0, 0,
  ];
  const BASS_FIM = [43, 43, 46, 46, 43, 43, 45, 45, 39, 39, 43, 43, 45, 45, 43, 43];
  const TRACKS = { fase: { mel: MEL, bass: BASS, dur: 0.2 }, boss: { mel: MEL_BOSS, bass: BASS_BOSS, dur: 0.17 },
    tronco: { mel: MEL_TRONCO, bass: BASS_TRONCO, dur: 0.2 }, fuga: { mel: MEL_FUGA, bass: BASS_FUGA, dur: 0.16 },
    hebi: { mel: MEL_HEBI, bass: BASS_HEBI, dur: 0.17 }, fim: { mel: MEL_FIM, bass: BASS_FIM, dur: 0.24, calm: true } };
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  const music = { on: false, step: 0, next: 0, timer: null, fast: false, track: 'fase' };
  function hit(a, t, kind) {
    const len = kind === 'kick' ? 0.12 : kind === 'snare' ? 0.1 : 0.03;
    if (kind === 'kick') { tone(a, 150, len, 'sine', 45, t); return; }
    const buf = a.createBuffer(1, Math.floor(a.sampleRate * len), a.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = kind === 'snare' ? 'bandpass' : 'highpass'; f.frequency.value = kind === 'snare' ? 1800 : 7000;
    g.gain.value = kind === 'snare' ? 0.12 : 0.05;
    src.buffer = buf; src.connect(f).connect(g).connect(a.destination); src.start(t);
  }
  function note(a, f, t, d, type, vol) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0005, t + d);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.02);
  }
  function schedule() {
    const a = actx; if (!a || !music.on) return;
    const tr = TRACKS[music.track], dur = music.fast ? 0.165 : tr.dur * (music.tempo || 1);
    if (music.next < a.currentTime) music.next = a.currentTime + 0.05;   // voltou de segundo plano
    while (music.next < a.currentTime + 0.2) {
      const i = music.step % 64, t = music.next;
      if (!muted) {
        if (tr.mel[i]) note(a, midi(tr.mel[i]), t, dur * 0.9, 'square', 0.03);
        if (i % 4 === 0) note(a, midi(tr.bass[(i / 4) | 0]), t, dur * 1.8, 'triangle', 0.09);
        const b = i % 8;
        if (tr.calm) { if (b === 0) hit(a, t, 'kick'); if (b === 4) hit(a, t, 'hat'); }   // final: só um pulso leve
        else {
          if (b === 0 || b === 4 || (music.track !== 'fase' && b % 2 === 0)) hit(a, t, 'kick');
          if (b === 2 || b === 6) hit(a, t, 'snare');
          if (b % 2 === 1) hit(a, t, 'hat');
        }
      }
      music.step++; music.next += dur;
    }
  }
  function musicStart() {
    const a = audio(); if (!a || music.on) return;
    music.on = true; music.next = a.currentTime + 0.05;
    music.timer = setInterval(schedule, 50); schedule();
  }
  function musicStop() { music.on = false; clearInterval(music.timer); music.timer = null; }
  function musicTrack(name) { music.track = name; music.step = 0; music.tempo = 1; musicStop(); musicStart(); }

  // ---------- modo ----------
  let modeId = 'facil';
  try { const m = localStorage.getItem('jn-modo'); if (Logic.MODES[m]) modeId = m; } catch (_) { /* ok */ }
  const modeBtns = document.querySelectorAll('.modos button[data-modo]');
  function showMode() { modeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.modo === modeId))); }
  modeBtns.forEach(b => b.addEventListener('click', () => {
    modeId = b.dataset.modo; showMode(); sfx('click');
    try { localStorage.setItem('jn-modo', modeId); } catch (_) { /* ok */ }
  }));
  showMode();

  // ---------- fases (destravam ao vencer a anterior; ?liberar abre todas) ----------
  // `saved` = o que a pessoa destravou jogando (gravado); ?liberar só abre nesta visita, sem gravar
  let saved = 1, unlocked = 1, phaseIdx = 0;
  try { saved = Logic.parseUnlocked(localStorage.getItem('jn-fases'), PHASES.length); } catch (_) { /* ok */ }
  // ?liberar também começa cada fase no pergaminho antes do chefe; ?liberar=inicio começa do começo
  const LIBERAR = /[?&]liberar\b/.test(location.search), DO_INICIO = /[?&]liberar=inicio\b/.test(location.search);
  unlocked = LIBERAR ? PHASES.length : saved;
  const startFrom = () => (LIBERAR && !DO_INICIO ? Logic.bossCheckpoint(PHASES[phaseIdx]) : 0);
  try { const f = parseInt(localStorage.getItem('jn-fase'), 10); if (f >= 1 && f <= unlocked) phaseIdx = f - 1; } catch (_) { /* ok */ }
  const faseBtns = document.querySelectorAll('.fases button');
  function showPhases() {
    faseBtns.forEach(b => {
      const n = +b.dataset.fase, open = n <= unlocked;
      b.disabled = !open; b.textContent = open ? `FASE ${n}` : `FASE ${n} 🔒`;
      b.setAttribute('aria-pressed', String(n === phaseIdx + 1));
    });
  }
  function choosePhase(n) { phaseIdx = n - 1; try { localStorage.setItem('jn-fase', String(n)); } catch (_) { /* ok */ } showPhases(); }
  faseBtns.forEach(b => b.addEventListener('click', () => { if (+b.dataset.fase <= unlocked) { choosePhase(+b.dataset.fase); sfx('click'); } }));
  function unlockNext(id) {
    saved = Logic.unlockAfter(saved, id, PHASES.length);
    unlocked = Math.max(unlocked, saved);
    try { localStorage.setItem('jn-fases', String(saved)); } catch (_) { /* ok */ }
    showPhases();
  }
  showPhases();

  // ---------- controles ----------
  const keys = { left: false, right: false, up: false, down: false, duck: false };
  // fase 4: teclas apertadas (uma por toque) e o nome delas na lógica do tronco
  const presses = [], TKEY = { left: 'L', right: 'R', up: 'U', down: 'D', duck: 'A' };
  let jumpBuffer = 0, shootBuffer = 0, duckHold = 0, tapAny = false, pumps = 0;   // pumps: toques no Ctrl (Rabluegan)
  const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down', ControlLeft: 'duck', ControlRight: 'duck', KeyC: 'duck', KeyX: 'duck', KeyZ: 'duck' };
  addEventListener('keydown', e => {
    if (!document.body.classList.contains('jogando')) return;
    if (KEYMAP[e.code] && !e.repeat && W && W.tronco && Tronco.acceptsInput(state, W.sub)) presses.push(TKEY[KEYMAP[e.code]]);   // fase 4: cada toque conta uma vez
    if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; if (KEYMAP[e.code] === 'duck' && !e.repeat) { shootBuffer = 0.15; duckHold = 0.5; if (state === 'play') pumps++; } e.preventDefault(); }
    if (KEYMAP[e.code] && !e.repeat && chaseRun()) {   // fase 5: ela corre sozinha, então ▲ pula e ▼ abaixa
      if (KEYMAP[e.code] === 'up') { jumpBuffer = 0.12; tapAny = true; }
      if (KEYMAP[e.code] === 'down') duckHold = 0.5;
    }
    if (e.code === 'Space') { if (!e.repeat) { jumpBuffer = 0.12; tapAny = true; } e.preventDefault(); }
    if (e.code === 'Enter') tapAny = true;
    if (e.code === 'Escape' && (state === 'dead' || state === 'pause' || state === 'final' || state === 'prologo' || state === 'intro')) {
      fin = null; puffs.length = 0; introPicnic = false; toTitle();   // sair da história e da transformação também
    }
    else if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
    if (e.code === 'KeyM') toggleMute();
  });
  addEventListener('keyup', e => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });
  // Ctrl abaixa/atira: com WASD, Ctrl+W fecharia a aba; durante a partida o navegador pergunta antes
  addEventListener('beforeunload', e => {
    if (state === 'play' || state === 'pause' || state === 'dead') { e.preventDefault(); e.returnValue = ''; }
  });
  function releaseAll() {
    for (const k in keys) keys[k] = false;
    if (stick) stick.release();
    document.querySelectorAll('#controls button.on').forEach(b => b.classList.remove('on'));
    if (state === 'play') togglePause();
  }
  addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });

  if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) document.body.classList.add('touch');
  // direcional (bolinha) do celular: vale como as setas. Na corrida, cima/baixo pede um arrasto mais reto,
  // para não pular ou frear sem querer. Na fase 4 (repetir a sequência) fica a cruz de setas.
  // (a captura do vídeo abre só a pasta do jogo: sem o comum/, o jogo segue pelo teclado)
  const stick = window.Joystick && document.body.classList.contains('touch') ? window.Joystick.create({
    zone: document.getElementById('direcional'),
    vertical: () => (W && W.boss ? 22.5 : 45),
    onDown: k => {
      audio(); keys[k] = true;
      if (chaseRun() && k === 'up') jumpBuffer = 0.12;
      if (chaseRun() && k === 'down') duckHold = 0.5;
    },
    onUp: k => { keys[k] = false; },
  }) : null;
  let sequencia = false;
  function showStick() {
    const seq = !!(W && W.tronco);
    if (seq !== sequencia) {
      sequencia = seq; document.body.classList.toggle('sequencia', seq);
      keys.left = keys.right = keys.up = keys.down = false;   // a cruz some com o dedo em cima: nada fica preso
    }
    if (stick) stick.setActive(state === 'play' && !seq);     // fora da partida o toque é dos botões da tela
  }
  document.querySelectorAll('#controls button').forEach(b => {
    const k = b.dataset.k;
    const down = e => {
      e.preventDefault(); b.classList.add('on'); audio();
      if (k === 'jump') { jumpBuffer = 0.12; tapAny = true; } else keys[k] = true;
      if (k !== 'jump' && W && W.tronco && Tronco.acceptsInput(state, W.sub)) presses.push(TKEY[k]);
      if (k === 'duck') { shootBuffer = 0.15; duckHold = 0.5; if (state === 'play') pumps++; }   // toque rápido: atira (luta) ou fica abaixada 0,5 s; na luta do Hebizō, carrega
    };
    const up = e => { e.preventDefault(); b.classList.remove('on'); if (k !== 'jump') keys[k] = false; };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
  });
  // botões desenhados na tela (queda e pausa): guardados a cada quadro, clicados aqui
  let uiButtons = [];
  canvas.addEventListener('pointerdown', e => {
    audio();
    const r = canvas.getBoundingClientRect();
    const lx = (e.clientX - r.left) * C.W / r.width, ly = (e.clientY - r.top) * C.H / r.height;
    const b = uiButtons.find(b => lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h);
    if (b) { sfx('click'); b.act(); return; }
    tapAny = true;
  });
  function button(label, y, act, main) {
    const w = 220, h = 44, x = C.W / 2 - w / 2;
    rect(x, y + 4, w, h, '#5a2008');
    rect(x, y, w, h, main ? '#ff6b00' : '#fff3b0');
    text(label, C.W / 2, y + 16, 10, main ? '#fff8e7' : '#8a3300');
    uiButtons.push({ x, y, w, h, act });
  }
  // ---------- COMO JOGAR: os botões de cada momento (teclado no PC, botões da tela no celular) ----------
  let helpT = 0;
  function controlsNow() {
    if (W.tronco) {
      const tt = document.body.classList.contains('touch');
      return [[tt ? 'CRUZ' : 'SETAS', 'A SETA PEDIDA'], [tt ? 'ACAO' : 'CTRL', 'A BOLA LARANJA'], ['NA ORDEM', 'ANTES DO TEMPO']];
    }
    const touch = document.body.classList.contains('touch'), b = W.boss && !W.boss.dead ? W.boss : null;
    if (b && b.kind === 'hebi') return [[touch ? 'CARREGA' : 'CTRL', 'APERTE SEM PARAR'], [touch ? 'DIRECIONAL' : 'SETAS', 'ANDA P/ TODO LADO'], ['ENCOSTE', 'NELE COM A ESFERA']];
    if (W.level.chase && !b) return [['<  >', 'DESVIA / VIRA'], [touch ? 'PULA ou ^' : 'ESPACO ou ^', 'PULA'],
      [touch ? 'ABAIXA ou v' : 'CTRL ou v', 'ABAIXA'], ['CUIDADO', 'A COBRA ATRAS!']];
    const kind = b ? (b.kind || 'yoru') : W.level.guard ? 'guard' : 'run';
    const J = touch ? (kind === 'iwa' ? 'SOCO' : 'PULA') : 'ESPACO', D = touch ? ({ yoru: 'ATIRA', guard: 'DEFENDE', iwa: 'DEFENDE' }[kind] || 'ABAIXA') : 'CTRL';
    const S = touch ? 'DIRECIONAL' : 'SETAS';
    if (kind === 'yoru') return [['<  >', 'ANDA'], [D, 'ATIRA']];   // a fonte pixel não tem ◀▶▲▼
    if (kind === 'momo') return [[S, 'ANDA P/ TODO LADO'], [J, 'PULA A ONDA']];
    if (kind === 'iwa') return [[S, 'ANDA P/ TODO LADO'], [D, 'DEFENDE (SEGURE)'], [J, 'SOCO NO TONTO']];
    return [['<  >', 'ANDA'], ['^  v', 'ACELERA / FREIA'], [J, 'PULA'],
      [D, kind === 'guard' ? 'DEFENDE (SEGURE)' : 'ABAIXA']];
  }
  function drawHelp(y, alpha) {
    const rows = controlsNow(), touch = document.body.classList.contains('touch');
    const h = 34 + rows.length * 20 + (touch ? 0 : 16);
    ctx.globalAlpha = alpha;
    rect(30, y, C.W - 60, h, 'rgba(60,20,0,.82)'); rect(30, y, C.W - 60, 2, '#ffd23f');
    text('COMO JOGAR', C.W / 2, y + 10, 8, '#ffd23f');
    rows.forEach(([k, what], i) => {
      const ry = y + 30 + i * 20;
      rect(44, ry - 4, 94, 15, '#fff3b0');
      ctx.font = `7px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = '#8a3300'; ctx.fillText(k, 91, ry);
      text(what, 150, ry, 7, '#fff8e7', 'left');
    });
    if (!touch) text('P PAUSA   M SOM', C.W / 2, y + h - 14, 6, '#f3e2b8');
    ctx.globalAlpha = 1;
  }

  // analytics (Umami): até onde as pessoas chegam em cada fase. Só fase e modo — nunca dado pessoal.
  function conta(acao) {
    const fase = PHASES[phaseIdx].id;
    try { if (window.umami) window.umami.track(`Julia-Naruta F${fase}: ${acao}`, { fase, modo: modeId }); } catch (_) { /* sem analytics, o jogo segue */ }
  }
  function retry() { startPhase(W.checkpoint || 0); }
  function chaseRun() { return !!(W && !W.tronco && W.level && W.level.chase && !W.boss); }
  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem('jn-mudo', muted ? '1' : '0'); } catch (_) { /* ok */ }
    somBtn.textContent = muted ? '🔇' : '🔊';
  }
  const somBtn = document.getElementById('som');
  somBtn.textContent = muted ? '🔇' : '🔊';
  somBtn.addEventListener('pointerdown', e => { e.preventDefault(); toggleMute(); });
  document.getElementById('pausa').addEventListener('pointerdown', e => { e.preventDefault(); togglePause(); });

  // ---------- estado ----------
  let state = 'title';   // title | intro | play | pause | dead | end
  let W = null, introT = 0, banner = null, shake = 0, flash = 0, deadT = 0, endT = 0;
  const leaves = [];
  const puffs = [];

  function startGame() {
    audio(); sfx('click');
    document.body.classList.add('jogando');
    resize();
    tapAny = false; jumpBuffer = 0; puffs.length = 0;
    introPicnic = false;
    if (phaseIdx === 0 && !startFrom()) { state = 'prologo'; proT = 0; introPicnic = true; musicTrack('fim'); }   // a história e a transformação abrem só a fase 1
    else startPhase(startFrom());
  }
  document.getElementById('jogar').addEventListener('click', startGame);

  function startPhase(from) {
    if (state !== 'dead') conta('começou');        // tentar de novo depois de perder não conta como começo
    if (PHASES[phaseIdx].tronco) { startTronco(); return; }   // fase 4: amarrada no tronco
    W = Logic.newWorld(PHASES[phaseIdx], Logic.MODES[modeId], from);
    wakes.length = 0; lastWake = from || 0; arenaWake = null;
    state = 'play'; jumpBuffer = 0; tapAny = false;
    musicTrack(W.level.chase ? 'fuga' : 'fase'); puffs.length = 0; sparks.length = 0; popups.length = 0; shake = 0; flash = 0; shootBuffer = 0; duckHold = 0;
    if (W.level.chase) { W.fx = { turn: null, cobraY: C.H + 40, cobraX: W.p.x, mouth: 0, bite: 0, gone: false }; }
    banner = { text: from ? 'DO PERGAMINHO!' : `FASE ${W.level.id}: ${W.level.name}`, t: 2 };
    helpT = 2;
  }
  function togglePause() {
    presses.length = 0; tapAny = false;          // nada apertado na pausa conta depois
    if (state === 'play') { state = 'pause'; musicStop(); }
    else if (state === 'pause') { state = 'play'; musicStart(); }
  }
  function toTitle() {
    document.body.classList.remove('jogando');
    state = 'title'; W = null; musicStop(); setArenaButtons(null);
  }

  // ---------- desenho do cenário ----------
  const SY = wy => C.PY - (wy - W.p.d);
  const TREE_COLS = ['#ff8a1f', '#ffc93c', '#e8641c', '#ffb02e', '#c8502a'];

  // chão da floresta lá embaixo (anda mais devagar: dá a altura)
  function drawDepth() {
    const g = ctx.createLinearGradient(0, 0, 0, C.H);
    g.addColorStop(0, '#e8892c'); g.addColorStop(1, '#b8561a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, C.W, C.H);
    // silhuetas das copas lá embaixo, apagadas pela névoa (andam mais devagar: dá a altura)
    const d = W.p.d * 0.4, step = 34;
    const top = Math.floor((d - C.PY) / step) - 2, bot = Math.ceil((d + C.H - C.PY) / step) + 2;
    for (let k = top; k <= bot; k++) {
      const y = C.PY - (k * step - d);
      for (let j = 0; j < 2; j++) {
        const h = hash(k * 17 + j * 101), x = h * C.W;
        ctx.fillStyle = j ? 'rgba(150,62,16,.45)' : 'rgba(170,74,20,.4)';
        ctx.beginPath(); ctx.ellipse(x, y, 26 + h * 20, 14 + h * 8, 0, 0, 6.28); ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(255,210,140,.16)'; ctx.fillRect(0, 0, C.W, C.H);   // névoa
  }

  // ---------- fase 3: estrada de terra vermelha entre paredões do cânion ----------
  function drawGround() {
    const g = ctx.createLinearGradient(0, 0, 0, C.H);
    g.addColorStop(0, '#c9703c'); g.addColorStop(1, '#b4552a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, C.W, C.H);
    const d = W.p.d, step = 26;                    // do pé da tela (d - (H - PY)) ao topo (d + PY)
    const top = Math.floor((d - (C.H - C.PY)) / step) - 2, bot = Math.ceil((d + C.PY) / step) + 2;
    for (let k = top; k <= bot; k++) {
      const y = SY(k * step);
      for (let j = 0; j < 3; j++) {                // pedrinhas e marcas na terra, presas no chão
        const h = hash(k * 41 + j * 13), x = C.PATH_L + h * (C.PATH_R - C.PATH_L);
        if (j === 2) rect(x, y + 9, 10 + hash(k + j) * 12, 2, 'rgba(120,48,20,.35)');
        else { rect(x, y + j * 12, 3, 2, j ? '#8a3a1c' : '#e2955e'); rect(x + 1, y + j * 12 + 2, 2, 1, 'rgba(60,20,0,.4)'); }
      }
      // paredões do cânion nas beiradas, em camadas
      for (const side of [0, 1]) {
        const w = 30 + hash(k * 7 + side) * 14, x = side ? C.W - w : 0;
        rect(x, y, w, step + 1, side ? '#8f3e1e' : '#9a4422');
        rect(side ? x : x + w - 4, y, 4, step + 1, '#6e2c12');
        if (hash(k * 3 + side) > .55) rect(side ? x + 6 : x + 4, y + 8, w - 14, 3, '#c0643a');
      }
    }
  }
  function drawCrack(e) {                          // rachadura: abre aos poucos quando ela chega perto
    const len = e.len || Logic.C.RACHA, y0 = SY(e.wy + len), y1 = SY(e.wy);
    if (y1 < -20 || y0 > C.H + 20) return;
    const k = e.open == null ? 0 : e.open;
    const mid = (y0 + y1) / 2, half = Math.max(1, (y1 - y0) / 2 * k);
    ctx.fillStyle = '#2a0e04'; ctx.beginPath();
    for (let x = C.PATH_L - 6; x <= C.PATH_R + 6; x += 12) ctx.lineTo(x, mid - half + (hash(e.wy + x) - .5) * 8 * k);
    for (let x = C.PATH_R + 6; x >= C.PATH_L - 6; x -= 12) ctx.lineTo(x, mid + half + (hash(e.wy * 3 + x) - .5) * 8 * k);
    ctx.closePath(); ctx.fill();
    if (k > 0 && k < 1) for (let i = 0; i < 4; i++) rect(C.PATH_L + hash(i + Math.floor(W.t * 12)) * 280, mid + (hash(i * 5) - .5) * 20, 4, 3, '#8a3a1c');
  }
  function drawMud(e) {
    const yTop = SY(e.wy1), yBot = SY(e.wy);
    if (yBot < -10 || yTop > C.H + 10) return;
    const a = Math.max(-10, yTop), b = Math.min(C.H + 10, yBot);
    rect(C.PATH_L - 8, a, C.PATH_R - C.PATH_L + 16, b - a, '#6a3a1c');
    for (let wy = e.wy + 10; wy < e.wy1; wy += 30) {
      const y = SY(wy); if (y < -10 || y > C.H + 10) continue;
      const x = C.PATH_L + hash(wy) * 260, r = 3 + 3 * Math.abs(Math.sin(W.t * 2 + wy));
      ellipse(x, y, r * 1.6, r, '#8a5430'); ellipse(x - 1, y - 1, r * 0.6, r * 0.4, '#a87048');
      rect(C.PATH_L + hash(wy * 3) * 260, y + 14, 16, 2, '#58301a');
    }
  }
  function drawDust(e) {                           // redemoinho de poeira: espirais andando de lado
    const yTop = SY(e.wy1), yBot = SY(e.wy);
    if (yBot < -10 || yTop > C.H + 10) return;
    ctx.fillStyle = 'rgba(230,190,140,.16)'; ctx.fillRect(0, Math.max(-10, yTop), C.W, Math.min(C.H + 10, yBot) - Math.max(-10, yTop));
    ctx.strokeStyle = 'rgba(250,220,180,.6)'; ctx.lineWidth = 2;
    for (let wy = e.wy + 40; wy < e.wy1; wy += 90) {
      const y = SY(wy); if (y < -40 || y > C.H + 40) continue;
      const x = ((hash(wy) * C.W + W.t * e.vx * 1.2) % (C.W + 60) + C.W + 60) % (C.W + 60) - 30;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.ellipse(x + Math.sin(W.t * 6 + i) * 3, y - i * 9, 14 - i * 2, 4, 0, W.t * 8 + i, W.t * 8 + i + 4); ctx.stroke();
      }
    }
  }
  function drawSpikes(e) {
    const y = SY(e.wy);
    if (y < -30 || y > C.H + 30) return;
    const f = e.hot ? 'estaca2' : e.warn ? (Math.floor(W.t * 10) % 2 ? 'estaca1' : 'estaca0') : 'estaca0';
    for (let x = C.PATH_L + 22; x < C.PATH_R; x += 40) obj3(f, x, y - 4, 1);
  }
  function drawWall(e) {
    const y = SY(e.wy);
    if (y < -40 || y > C.H + 40) return;
    const g0 = e.gx - e.gw / 2, g1 = e.gx + e.gw / 2;
    for (let x = C.PATH_L - 20; x < C.PATH_R + 20; x += 38) if (x + 19 < g0 || x - 19 > g1) { ctx.save(); ctx.translate(x, y - 6); ctx.scale(1, 1.5); obj3('muro', 0, -6, 1); ctx.restore(); }
    sparkle(e.gx, y - 18, 5 + Math.sin(W.t * 6) * 2, '#fff3b0');   // a passagem brilha
  }
  function drawRolling(e) {
    if (!e.on) return;
    const y = SY(e.wy), sc = e.big ? 1.6 : 1;
    if (y < -50) { warn(e.x, 6); return; }
    if (y > C.H + 40) return;
    ellipse(e.x, y + 10 * sc, 18 * sc, 5 * sc, 'rgba(60,20,0,.35)');
    obj3(Math.floor(W.t * 10) % 2 ? 'pedra1' : 'pedra0', e.x, y - 12 * sc, sc);
    if (Math.floor(W.t * 20) % 3 === 0) rect(e.x - 14 * sc + hash(Math.floor(W.t * 20)) * 28 * sc, y - 30 * sc, 4, 3, 'rgba(230,180,130,.7)');
  }
  function drawSwing(e) {
    const y = SY(e.wy);
    if (y < -60 || y > C.H + 40 || !e.on) return;
    const top = y - 70;                            // cordas sobem até a viga (fora da tela, em cima)
    ctx.strokeStyle = '#b4a078'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(e.cx - 20, top - 60); ctx.lineTo(e.x - 21, y - 22); ctx.moveTo(e.cx + 20, top - 60); ctx.lineTo(e.x + 21, y - 22); ctx.stroke();
    ellipse(e.x, y + 8, 34, 5, 'rgba(60,20,0,.3)');
    obj3('tora', e.x, y - 14, 1);
  }
  function drawDummy(e) {
    const y = SY(e.wy);
    if (y < -60 || y > C.H + 60) return;
    const flip = e.side === 'R', x = flip ? C.PATH_R - 6 : C.PATH_L + 6;
    if (e.broken) {                                // quebrado: caído de lado
      ctx.save(); ctx.translate(x, y - 10); ctx.rotate(flip ? 1.3 : -1.3); obj3('boneco', 0, 0, 1, flip); ctx.restore();
      return;
    }
    if (e.warn) {                                  // vai chutar: brilho amarelo
      const r = 30 + Math.sin(W.t * 30) * 4;
      ellipse(x, y - 24, r, r, 'rgba(255,220,60,.35)');
    }
    obj3(e.hot ? 'chute' : 'boneco', x, y - 28, 1, flip);
    if (e.hot) {                                   // o chute varre o caminho
      ctx.fillStyle = 'rgba(255,230,120,.55)';
      ctx.fillRect(C.PATH_L, y - 14, C.PATH_R - C.PATH_L, 10);
    }
  }
  const tallLayer = e => (SY(e.wy) < C.PY ? 0 : 1);   // altos: antes da Julia se estão na frente, depois se já passaram

  function leafCluster(x, y, n, seed, big) {
    for (let i = 0; i < n; i++) {
      const h = hash(seed * 13 + i * 7), h2 = hash(seed * 29 + i * 3);
      const lx = x + (h - .5) * (big ? 34 : 22), ly = y + (h2 - .5) * (big ? 24 : 14);
      ctx.save(); ctx.translate(Math.round(lx), Math.round(ly)); ctx.rotate(h * 6.28);
      ctx.fillStyle = '#6a2e0c'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 3.5, 0, 0, 6.28); ctx.fill();
      ctx.fillStyle = TREE_COLS[Math.floor(h2 * 5)]; ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.5, 0, 0, 6.28); ctx.fill();
      ctx.restore();
    }
  }

  // galhos: plataformas de casca, com sombra no chão lá embaixo e folhas nas pontas
  function drawBranches() {
    const B = W.branches || [];
    for (const b of B) {
      const yTop = SY(b.wy1), yBot = SY(b.wy0);
      if (yBot < -30 || yTop > C.H + 30) continue;
      const w = b.x1 - b.x0;
      rect(b.x0 + 18, yTop + 30, w, yBot - yTop, 'rgba(90,30,0,.35)');                   // sombra lá embaixo
      ctx.fillStyle = '#2e1406'; ctx.beginPath(); ctx.roundRect(b.x0 - 3, yTop - 3, w + 6, yBot - yTop + 6, 26); ctx.fill();
      ctx.fillStyle = '#7a4520'; ctx.beginPath(); ctx.roundRect(b.x0, yTop, w, yBot - yTop, 24); ctx.fill();
      rect(b.x0 + 6, Math.max(yTop + 6, -10), 6, Math.min(yBot, C.H + 10) - Math.max(yTop + 6, -10) - 6, '#a86c36');  // luz
      rect(b.x1 - 10, Math.max(yTop + 6, -10), 5, Math.min(yBot, C.H + 10) - Math.max(yTop + 6, -10) - 6, '#6a3e1c');  // sombra
      // veios da casca, presos ao galho
      for (let wy = b.wy0 + 18; wy < b.wy1 - 10; wy += 26) {
        const y = SY(wy);
        if (y < -20 || y > C.H + 20) continue;
        for (let j = 0; j < 4; j++) {
          const h = hash(Math.floor(wy) * 3 + j);
          rect(b.x0 + 16 + h * (w - 36), y + j * 5, 2, 12, '#6a3e1c');
        }
        if (hash(Math.floor(wy)) > .82) { ellipse(b.x0 + 30 + hash(wy + 1) * (w - 60), y, 6, 4, '#5a3014'); ellipse(b.x0 + 30 + hash(wy + 1) * (w - 60), y, 3, 2, '#3a1c08'); }
      }
      // pontas do galho com folhas (borda do vão)
      leafCluster(b.x0 + 8, yTop + 4, 6, b.wy1, false); leafCluster(b.x1 - 8, yTop + 4, 6, b.wy1 + 5, false);
      leafCluster(b.x0 + 8, yBot - 4, 5, b.wy0, false); leafCluster(b.x1 - 8, yBot - 4, 5, b.wy0 + 5, false);
      // ramos saindo dos lados
      for (let wy = b.wy0 + 60; wy < b.wy1 - 40; wy += 120) {
        const y = SY(wy), left = hash(wy) > .5;
        if (y < -30 || y > C.H + 30) continue;
        const x0 = left ? b.x0 : b.x1, dx = left ? -24 : 24;
        ctx.strokeStyle = '#3a1c08'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + dx, y - 10); ctx.stroke();
        ctx.strokeStyle = '#8a5428'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + dx, y - 10); ctx.stroke();
        leafCluster(x0 + dx, y - 12, 7, wy, true);
      }
    }
  }

  // troncos das árvores nas bordas, com folhagem de outono
  function drawTrunks() {
    const d = W.p.d;
    for (const side of [0, 1]) {
      const x0 = side ? C.W - 22 : 0;
      rect(x0, 0, 22, C.H, '#4a2610');
      rect(side ? x0 : x0 + 16, 0, 6, C.H, '#2e1608');
      const step = 30, top = Math.floor((d - C.PY) / step) - 1, bot = Math.ceil((d + C.H - C.PY) / step) + 1;
      for (let k = top; k <= bot; k++) {
        const y = SY(k * step), h = hash(k * 7 + side * 50);
        rect(x0 + 4 + h * 10, y, 3, 14, '#6a3a18');                                   // casca
        if (h > .55) leafCluster(side ? C.W - 14 : 14, y + 8, 6, k * 3 + side, true);  // folhagem
      }
    }
  }

  function drawFallingLeaves(dt) {
    if (leaves.length < 14 && Math.random() < dt * 4) leaves.push({ x: Math.random() * C.W, y: -10, vx: (Math.random() - .5) * 30, vy: 30 + Math.random() * 30, a: Math.random() * 6, c: Math.random() < .5 ? '#ff7a1a' : '#ffd23f' });
    for (let i = leaves.length - 1; i >= 0; i--) {
      const l = leaves[i];
      l.x += (l.vx + Math.sin(l.a) * 20) * dt; l.y += l.vy * dt; l.a += dt * 3;
      if (l.y > C.H + 10) { leaves.splice(i, 1); continue; }
      rect(l.x, l.y, 4, 3, l.c);
    }
  }

  // ---------- fase 2: mar ao pôr do sol ----------
  const wakes = [];                                  // rastro: ondinhas presas na água atrás dela
  let lastWake = 0, arenaWake = null;
  function drawWater() {
    const g = ctx.createLinearGradient(0, 0, 0, C.H);
    g.addColorStop(0, '#2e7aa0'); g.addColorStop(1, '#4c9eb0');
    ctx.fillStyle = g; ctx.fillRect(0, 0, C.W, C.H);
    // reflexos laranja e amarelos do pôr do sol, presos na água (andam com ela)
    const d = W.p.d, step = 22;
    const top = Math.floor((d - C.PY) / step) - 1, bot = Math.ceil((d + C.H - C.PY) / step) + 1;
    for (let k = top; k <= bot; k++) {
      const y = SY(k * step);
      for (let j = 0; j < 2; j++) {
        const h = hash(k * 31 + j * 7), x = h * C.W, w = 8 + hash(k * 13 + j) * 16;
        const tw = Math.sin(W.t * 3 + k + j * 2) > -0.3;           // cintila
        if (tw) rect(x, y + j * 11, w, 2, j ? 'rgba(255,170,60,.75)' : 'rgba(255,224,120,.8)');
      }
      if (hash(k * 5) > .7) rect(hash(k * 9) * C.W, y + 5, 14, 1, 'rgba(255,255,255,.25)');   // marolinha
    }
  }
  function drawWakes(dt) {
    const p = W.p;
    if (state === 'play' && p.speed > 0 && p.z === 0 && p.fallT === 0 && p.d - lastWake > 18) {
      lastWake = p.d; wakes.push({ wy: p.d, x: p.x, t: 0, big: p.speed > C.SPEED * 1.2 });
    }
    // na arena livre: ondinha a cada 18 px andados, para qualquer lado
    if (state === 'play' && W.boss && W.boss.kind === 'momo' && p.z === 0 && p.hurt <= 0) {
      if (!arenaWake || Math.hypot(p.x - arenaWake.x, p.ay - arenaWake.y) > 18) {
        if (arenaWake) wakes.push({ wy: p.d + p.ay, x: p.x, t: 0, big: false });
        arenaWake = { x: p.x, y: p.ay };
      }
    }
    for (let i = wakes.length - 1; i >= 0; i--) {
      const k = wakes[i]; k.t += dt;
      const life = k.big ? 1.6 : 1.2;
      if (k.t > life) { wakes.splice(i, 1); continue; }
      const y = SY(k.wy) + 4, r = 8 + k.t * 34, a = 0.75 * (1 - k.t / life);
      ctx.strokeStyle = `rgba(236,250,255,${a})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(k.x, y, r, r * 0.32, 0, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke();
    }
  }
  function ripple(x, y, r, a) {
    ctx.strokeStyle = `rgba(236,250,255,${a})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  }
  function drawCurrent(e) {                       // correnteza: riscos andando de lado
    const yTop = SY(e.wy1), yBot = SY(e.wy);
    if (yBot < -10 || yTop > C.H + 10) return;
    ctx.fillStyle = 'rgba(20,70,110,.18)'; ctx.fillRect(0, Math.max(-10, yTop), C.W, Math.min(C.H + 10, yBot) - Math.max(-10, yTop));
    for (let wy = e.wy + 12; wy < e.wy1; wy += 24) {
      const y = SY(wy); if (y < -10 || y > C.H + 10) continue;
      for (let j = 0; j < 3; j++) {
        const x = ((hash(wy + j) * C.W + W.t * e.vx * 1.4) % (C.W + 40) + C.W + 40) % (C.W + 40) - 20;
        rect(x, y + j * 7, 18, 2, 'rgba(236,250,255,.55)');
        const tip = e.vx > 0 ? x + 18 : x - 4;
        rect(tip, y + j * 7 - 2, 4, 2, 'rgba(236,250,255,.55)'); rect(tip, y + j * 7 + 2, 4, 2, 'rgba(236,250,255,.55)');
      }
    }
  }
  function drawFloatLog(e) {
    const y = SY(e.wy) + Math.sin(W.t * 2.4 + e.wy) * 1.5;
    if (y < -30 || y > C.H + 30) return;
    ripple(e.x, y + 8, e.w / 2 + 6, 0.5);
    ctx.save(); ctx.translate(e.x, y); ctx.scale(e.w / 76, 1.1);
    obj2('tronco', 0, 0, 1); ctx.restore();
  }
  function drawCrosser(e, y) {                    // peixe e barbatana atravessando a tela
    const flip = e.from === 'R';
    if (e.type === 'barbatana') {
      obj2('barbatana', e.x, y - 8, 1.4, flip);
      return;
    }
    // peixe: salta em arcos; alto = na altura da cabeça (abaixe), rasante = pula na linha d'água (pule)
    const hop = Math.abs(Math.sin(e.x / 46));
    const lift = e.alt === 'high' ? 34 + hop * 10 : 4 + hop * 8;
    ellipse(e.x, y + 4, 12, 3, 'rgba(10,40,70,.35)');
    if (hop < 0.25) for (let i = 0; i < 3; i++) rect(e.x - 10 + i * 9, y + 1 - i % 2 * 3, 3, 3, '#aae2fa');
    ctx.save(); ctx.translate(e.x, y - lift); ctx.rotate((flip ? -1 : 1) * Math.cos(e.x / 46) * 0.35);
    obj2('peixe', 0, 0, 1.25, flip); ctx.restore();
  }
  function drawShark(e) {
    const y = SY(e.wy);
    if (y < -60 || y > C.H + 60 || !e.on) return;
    const x0 = e.x - e.w / 2;
    if (e.warn && e.k < -Logic.C.SHARK_WARN) {      // de longe: sombra e barbatana rodando dentro da faixa
      ctx.fillStyle = 'rgba(10,40,70,.22)';
      ctx.beginPath(); ctx.ellipse(e.x, y, e.w / 2, 15, 0, 0, Math.PI * 2); ctx.fill();
      const a = W.t * 2.2 + e.wy, fx = e.x + Math.cos(a) * (e.w / 2 - 22), fy = y + Math.sin(a) * 6;
      obj2('barbatana', fx, fy - 8, 1.1, Math.sin(a) > 0);
      return;
    }
    if (e.warn) {                                   // sombra crescendo embaixo d'água
      const k = Math.max(0, 1 + e.k / Logic.C.SHARK_WARN);      // 0 → 1
      ctx.fillStyle = `rgba(10,40,70,${0.2 + 0.35 * k})`;
      ctx.beginPath(); ctx.ellipse(e.x, y, e.w / 2 * (0.5 + 0.5 * k), 15, 0, 0, Math.PI * 2); ctx.fill();
      if (Math.floor(W.t * 8) % 2 && k > 0.4) { ctx.strokeStyle = '#e2231a'; ctx.lineWidth = 2; ctx.strokeRect(x0, y - 15, e.w, 30); }
      return;
    }
    if (e.hot) {                                    // salta de um lado da faixa ao outro
      const k = e.k / Logic.C.SHARK_HOT, flip = e.x > C.W / 2;
      const sx = flip ? x0 + e.w - e.w * k : x0 + e.w * k, lift = Math.sin(k * Math.PI) * 46;
      ellipse(sx, y + 4, 40, 8, 'rgba(10,40,70,.35)');
      ctx.save(); ctx.translate(sx, y - lift); ctx.rotate((flip ? 1 : -1) * (0.5 - k) * 0.8);
      obj2('tubarao', 0, 0, 1.1, flip); ctx.restore();
      if (k < 0.2 || k > 0.8) for (let i = 0; i < 6; i++) rect(sx - 20 + hash(i + Math.floor(W.t * 20)) * 40, y - 6 - hash(i * 3) * 18, 3, 3, '#ecfaff');
      return;
    }
    if (e.k > 0 && e.k < Logic.C.SHARK_HOT + 0.8) {  // espirro e anel depois do mergulho
      const k = (e.k - Logic.C.SHARK_HOT) / 0.8, sx = e.x > C.W / 2 ? x0 : x0 + e.w;
      ripple(sx, y, 10 + k * 40, 0.8 * (1 - k));
    }
  }

  // ---------- desenho dos obstáculos ----------
  function drawLog(e) {
    const y = SY(e.wy), x0 = e.x - e.w / 2;
    if (y < -20 || y > C.H + 20) return;
    rect(x0 + 3, y - 3, e.w, 14, 'rgba(60,30,0,.3)');
    rect(x0, y - 8, e.w, 16, '#4a2408');
    rect(x0 + 2, y - 6, e.w - 4, 12, '#8a4f1c');
    rect(x0 + 2, y - 6, e.w - 4, 3, '#a8662a');
    for (let i = 14; i < e.w - 10; i += 22) rect(x0 + i, y - 2, 10, 2, '#6a3a12');
    for (const ex of [x0 + 1, x0 + e.w - 11]) { rect(ex, y - 7, 10, 14, '#e0b070'); rect(ex + 3, y - 3, 4, 6, '#b88040'); }
  }
  function drawKunai(x, y, ang) {
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(ang || 0);
    ctx.fillStyle = '#2a2a34';
    ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(-5, 0); ctx.lineTo(5, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c8ccd6';
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(-3, 1); ctx.lineTo(3, 1); ctx.closePath(); ctx.fill();
    rect(-2, -10, 4, 10, '#c0302a'); rect(-2, -8, 4, 2, '#7a1a16'); rect(-2, -4, 4, 2, '#7a1a16');
    ctx.strokeStyle = '#2a2a34'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -13, 3, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  function drawStar(x, y, rot, col) {
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(rot);
    ctx.fillStyle = col || '#2a2a34';
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(-4, -3); ctx.lineTo(0, -12); ctx.lineTo(4, -3); ctx.closePath(); ctx.fill(); }
    ellipse(0, 0, 5, 5, '#9aa0ae'); ellipse(0, 0, 2, 2, '#2a2a34');
    ctx.restore();
  }
  function drawBird(x, y, t) {
    const up = Math.sin(t * 14) > 0;
    ctx.fillStyle = '#3a2418';
    ctx.beginPath(); ctx.ellipse(x, y, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 1); ctx.lineTo(x - 14, y + (up ? -8 : 4)); ctx.lineTo(x - 3, y + 3);
    ctx.moveTo(x + 2, y - 1); ctx.lineTo(x + 14, y + (up ? -8 : 4)); ctx.lineTo(x + 3, y + 3);
    ctx.fill();
    rect(x - 1, y + 5, 2, 3, '#ff9f1c');
  }
  function warn(x, y) {
    if (Math.floor(W.t * 8) % 2) return;
    ctx.fillStyle = '#e2231a';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 15); ctx.lineTo(x + 9, y + 15); ctx.closePath(); ctx.fill();
    rect(x - 1, y + 4, 2, 6, '#fff'); rect(x - 1, y + 11, 2, 2, '#fff');
  }
  function drawLamen(e) {
    const y = SY(e.wy) + Math.sin(W.t * 4 + e.wy) * 2;
    if (y < -20 || y > C.H + 20) return;
    ellipse(e.x, y + 8, 12, 4, 'rgba(60,30,0,.3)');
    ellipse(e.x, y, 13, 10, 'rgba(255,230,120,.35)');
    ctx.fillStyle = '#fff4e0'; ctx.beginPath(); ctx.ellipse(e.x, y, 11, 5, 0, 0, Math.PI); ctx.fill();
    rect(e.x - 11, y - 1, 22, 2, '#c0302a');
    ellipse(e.x, y - 2, 9, 3, '#f2a03a');
    rect(e.x - 5, y - 3, 3, 2, '#fff7c0'); rect(e.x + 2, y - 3, 3, 2, '#fff7c0'); rect(e.x - 1, y - 4, 2, 2, '#6ab04a');
    ctx.strokeStyle = '#7a4a1a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(e.x + 3, y - 3); ctx.lineTo(e.x + 12, y - 14); ctx.moveTo(e.x + 6, y - 3); ctx.lineTo(e.x + 14, y - 12); ctx.stroke();
  }
  function drawScroll(e) {
    const y = SY(e.wy);
    if (y < -30 || y > C.H + 30) return;
    ellipse(e.x, y + 10, 20, 5, 'rgba(60,30,0,.3)');
    ellipse(e.x, y, 26, 16, `rgba(255,240,150,${0.3 + 0.2 * Math.sin(W.t * 5)})`);
    rect(e.x - 16, y - 7, 32, 14, '#f3e2b8'); rect(e.x - 16, y - 7, 32, 2, '#fff4d8');
    rect(e.x - 20, y - 9, 5, 18, '#c0302a'); rect(e.x + 15, y - 9, 5, 18, '#c0302a');
    rect(e.x - 8, y - 3, 16, 2, '#8a6a3a'); rect(e.x - 8, y + 1, 10, 2, '#8a6a3a');
  }
  function drawBridge(e) {
    const yTop = SY(e.wy1), yBot = SY(e.wy);
    if (yBot < -10 || yTop > C.H + 10) return;
    const a = Math.max(-10, yTop), b = Math.min(C.H + 10, yBot);
    const cfY = e.cf != null ? SY(e.cf) : yBot;
    for (let wy = e.wy; wy < e.wy1; wy += 10) {
      const y = SY(wy);
      if (y > cfY || y < -10 || y > C.H + 10) continue;
      rect(e.x0 + 10, y + 12, e.x1 - e.x0, 6, 'rgba(0,0,0,.25)');
      rect(e.x0, y - 8, e.x1 - e.x0, 8, '#a8662a'); rect(e.x0, y - 1, e.x1 - e.x0, 1, '#5a2a10');
    }
    rect(e.x0 - 3, Math.max(a, yTop), 3, Math.min(cfY, b) - Math.max(a, yTop), '#e0b070');
    rect(e.x1, Math.max(a, yTop), 3, Math.min(cfY, b) - Math.max(a, yTop), '#e0b070');
    if (e.cf != null && cfY < C.H + 10) for (let i = 0; i < 4; i++) rect(e.x0 + hash(i + Math.floor(W.t * 10)) * (e.x1 - e.x0), cfY + 6 + i * 9, 12, 6, '#8a4f1c');
  }
  function drawCurtain(e) {
    const y = SY(e.wy);
    if (y < -30 || y > C.H + 30) return;
    const b = Logic.branchAt(W, e.wy) || { x0: C.PATH_L, x1: C.PATH_R };
    if (e.warn) for (let x = b.x0 + 14; x < b.x1; x += 28) ellipse(x, y + 4, 8, 3, 'rgba(160,0,0,.6)');
    if (e.hot) for (let x = b.x0 + 14; x < b.x1; x += 28) drawKunai(x, y - 6, 0);
    else for (let x = b.x0 + 14; x < b.x1; x += 28) rect(x - 1, y + 2, 3, 2, '#5a3014');
  }

  function drawEntities(layer) {
    for (const e of W.ents) {
      if (!e.alive && e.type !== 'ponte') continue;
      const y = SY(e.wy);
      if (e.type === 'muro' || e.type === 'pedra' || e.type === 'tora' || e.type === 'boneco') {
        if (tallLayer(e) !== layer) continue;
        if (e.type === 'muro') drawWall(e); else if (e.type === 'pedra') drawRolling(e);
        else if (e.type === 'tora') drawSwing(e); else drawDummy(e);
        continue;
      }
      if (layer === 0) {
        if (e.type === 'ponte') drawBridge(e);
        else if (e.type === 'correnteza') drawCurrent(e);
        else if (e.type === 'tronco') (W.level.water ? drawFloatLog : drawLog)(e);
        else if (e.type === 'cortina') drawCurtain(e);
        else if (e.type === 'racha') drawCrack(e);
        else if (e.type === 'lama') drawMud(e);
        else if (e.type === 'redemoinho') drawDust(e);
        else if (e.type === 'estacas') drawSpikes(e);
        else if (e.type === 'lamen') drawLamen(e);
        else if (e.type === 'pergaminho') drawScroll(e);
      } else {
        if (e.type === 'kunai') {
          if (!e.on) continue;
          if (y < 0) warn(e.x, 6);
          else { ellipse(e.x, y + 10, 5, 2, 'rgba(60,30,0,.3)'); drawKunai(e.x, y - 14, 0); }
        } else if ((e.type === 'peixe' || e.type === 'barbatana') && e.on) {
          drawCrosser(e, y);
        } else if (e.type === 'tubarao') {
          drawShark(e);
        } else if (e.type === 'shuriken' && e.on) {
          const lift = e.alt === 'high' ? 30 : 6;
          ellipse(e.x, y + 4, 9, 3, 'rgba(60,30,0,.3)');
          drawStar(e.x, y - lift, W.t * 18);
        } else if (e.type === 'passaros' && e.on) {
          if (y < 0) { warn(e.x, 6); continue; }
          for (let i = 0; i < 3; i++) {
            const bx = e.x + (i - 1) * (e.w / 3), by = y - 34 + (i === 1 ? -8 : 0);
            ellipse(bx, y + 4, 6, 2, 'rgba(60,30,0,.25)');
            drawBird(bx, by, W.t + i);
          }
        }
      }
    }
  }

  // ---------- fase 5: ruínas (perseguição) ----------
  const STONE = ['#8e9078', '#969a80', '#888a72', '#9c9e88'];
  function ruinFloor(d) {                            // lajes de pedra com musgo, paredões com colunas
    rect(0, 0, C.W, C.H, '#4a5040');
    const step = 32, top = Math.floor((d - (C.H - C.PY)) / step) - 2, bot = Math.ceil((d + C.PY) / step) + 2;
    for (let k = top; k <= bot; k++) {
      const y0 = C.PY - ((k + 1) * step - d), off = (k & 1) * 24;
      for (let x = C.PATH_L - 24 - off; x < C.PATH_R; x += 48) {
        const h = hash(k * 31 + x * 7 + 3);
        rect(Math.max(C.PATH_L, x + 1), y0 + 1, Math.min(x + 47, C.PATH_R) - Math.max(C.PATH_L, x + 1), step - 2, STONE[Math.floor(h * 4)]);
        if (h > .82 && x > C.PATH_L) { rect(x + 8 + h * 18, y0 + 9, 9, 4, '#6e9a48'); rect(x + 12 + h * 18, y0 + 12, 6, 3, '#88b45a'); }
        if (h < .1 && x > C.PATH_L) rect(x + 10, y0 + 15, 18, 2, '#6a6c58');
      }
      for (const side of [0, 1]) {                   // paredões
        const x = side ? C.PATH_R : 0, w = side ? C.W - C.PATH_R : C.PATH_L;
        rect(x, y0, w, step + 1, (k & 1) ? '#565c48' : '#5c624e');
        rect(side ? x : x + w - 3, y0, 3, step + 1, '#3a3e30');
        if (((k % 5) + 5) % 5 === 0) {               // topo de coluna
          const cx = side ? C.PATH_R + 4 : 4;
          rect(cx, y0 - 10, 32, 34, '#a8aa92'); rect(cx, y0 - 10, 32, 4, '#c4c6ae'); rect(cx + 4, y0 - 2, 24, 18, '#94967e');
          rect(cx + (side ? -6 : 32), y0 + 4, 6, 20, 'rgba(0,0,0,.25)');
        }
        if (hash(k * 13 + side) > .7) for (let i = 0; i < 4; i++) rect(side ? x + 4 + i * 2 : x + w - 8 - i * 2, y0 + i * 8, 3, 8, '#5e8c3e');   // cipó
      }
    }
    ctx.fillStyle = 'rgba(190,220,120,.08)'; ctx.fillRect(0, 0, C.W, C.H);   // luz verde-dourada entrando pelas frestas
    for (let i = 0; i < 3; i++) {
      const x = 60 + i * 110 + Math.sin(W.t * 0.4 + i) * 10;
      ctx.fillStyle = 'rgba(255,240,170,.07)'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 40, 0); ctx.lineTo(x + 90, C.H); ctx.lineTo(x + 30, C.H); ctx.fill();
    }
  }
  function drawRuinas() { ruinFloor(W.p.d); }
  // estátua de cobra na lateral; a língua atravessa o caminho rente ao chão: pule ou defenda (Ctrl)
  function drawStatue(e) {
    const y = SY(e.wy);
    if (y < -60 || y > C.H + 60) return;
    const L5 = e.side === 'L', x = L5 ? C.PATH_L + 4 : C.PATH_R - 4;
    obj5(e.warn || e.hot ? 'estatua-acesa' : 'estatua', x, y - 22, 1.5, !L5);
    if (e.warn) bigText('!', x + (L5 ? 30 : -30), y - 70 + Math.sin(W.t * 14) * 2, 12, '#ff5a4a', '#3a0804');
  }
  function drawStatueTongue(e) {
    if (!e.hot) return;
    const y = SY(e.wy) - 6, L5 = e.side === 'L';
    const x0 = L5 ? C.PATH_L + 34 : C.PATH_R - 34, x1 = L5 ? C.PATH_R + 6 : C.PATH_L - 6;
    ellipse((x0 + x1) / 2, SY(e.wy) + 4, Math.abs(x1 - x0) / 2, 4, 'rgba(0,0,0,.2)');
    rect(Math.min(x0, x1), y - 3, Math.abs(x1 - x0), 7, '#e24672'); rect(Math.min(x0, x1), y + 2, Math.abs(x1 - x0), 2, '#aa3656');
    const s = L5 ? 1 : -1;                          // ponta bifurcada
    ctx.fillStyle = '#e24672'; ctx.beginPath(); ctx.moveTo(x1, y - 2); ctx.lineTo(x1 + s * 12, y - 9); ctx.lineTo(x1 + s * 4, y); ctx.lineTo(x1 + s * 12, y + 9); ctx.lineTo(x1, y + 4); ctx.fill();
  }
  function drawCeiling(e, layer) {                   // pedra do teto: sombra que cresce; cai e quebra
    const y = SY(e.wy);
    if (!e.on || y < -60 || y > C.H + 60) return;
    const k = e.k == null ? -9 : e.k;
    if (layer === 0 && k < 0.05) {
      const g = Math.max(0, Math.min(1, 1 + k / Logic.C.TETO_WARN));
      ellipse(e.x, y, 10 + 22 * g, 4 + 9 * g, `rgba(30,20,10,${0.25 + 0.35 * g})`);
      if (e.warn) { ctx.strokeStyle = `rgba(255,70,60,${0.5 + 0.4 * Math.sin(W.t * 16)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, y, 34, 13, 0, 0, 6.29); ctx.stroke(); }
    }
    if (layer === 1 && k > -0.5 && k < 0.05) obj5('pedra-teto', e.x, y - 16 - Math.max(0, -k) * 500, 1.6, false, W.t * 3);
    if (layer === 0 && k >= 0.05 && k < 0.8) for (let i = 0; i < 5; i++) rect(e.x - 20 + i * 9, y - 4 + (i % 2) * 5, 7, 5, '#8a8a74');
  }
  function drawTurnWall(e) {                         // fim do corredor: muro com a seta; a passagem abre de lado
    if (e.turned) return;
    const y = SY(e.wy);
    if (y < -120 || y > C.H + 40) return;
    const L5 = e.side === 'L';
    rect(L5 ? 0 : C.PATH_R, y - 96, L5 ? C.PATH_L : C.W - C.PATH_R, 96, '#8e9078');   // o chão do corredor novo, de lado
    for (let i = 0; i < 3; i++) rect(L5 ? 2 : C.PATH_R + 2, y - 90 + i * 30, (L5 ? C.PATH_L : C.W - C.PATH_R) - 4, 2, '#6a6c58');
    obj5('muro-curva', C.W / 2 + (L5 ? 20 : -20), y - 120, 2.3, !L5);
    if (e.warn && Math.floor(W.t * 8) % 2) bigText(L5 ? '<' : '>', L5 ? 20 : C.W - 20, y - 50, 16, '#ffd23f', '#3a2a08');
  }
  function drawBigTongue(e) {                        // língua da cobra gigante subindo pela faixa dela
    if (!e.on) return;
    const x = e.x;
    if (e.warn) {
      const a = 0.35 + 0.35 * Math.abs(Math.sin(W.t * 10));
      ctx.fillStyle = `rgba(255,40,60,${a * 0.35})`; ctx.fillRect(x - 22, 0, 44, C.H);
      for (let y = (W.t * 300) % 24 - 24; y < C.H; y += 24) rect(x - 1, y, 3, 12, `rgba(255,60,60,${a + 0.2})`);
      bigText('!', x, C.H - 150, 14, '#ff5a4a', '#3a0804');
      const k = Math.floor(W.t * 6) % 2;              // setas: saia para o lado (pular não adianta)
      bigText('<', x - 40 - k * 6, C.PY - 50, 16, '#ffd23f', '#3a0804'); bigText('>', x + 40 + k * 6, C.PY - 50, 16, '#ffd23f', '#3a0804');
    }
    if (e.hot) {
      const top = -10 + (1 - Math.min(1, (W.t - e.t0) / 0.08)) * C.H;
      const yb = W.fx.cobraY + 40;
      rect(x - 6, top, 12, yb - top, '#e24672'); rect(x + 2, top, 3, yb - top, '#aa3656');
      ctx.fillStyle = '#e24672'; ctx.beginPath(); ctx.moveTo(x - 6, top); ctx.lineTo(x - 14, top - 16); ctx.lineTo(x, top - 4); ctx.lineTo(x + 14, top - 16); ctx.lineTo(x + 6, top); ctx.fill();
    }
  }
  function drawRuinObjects(layer) {                  // obstáculos das ruínas (camada 0: chão; 1: por cima da Julia)
    for (const e of W.ents) {
      if (!e.alive && e.type !== 'curva') continue;
      const y = SY(e.wy);
      if (layer === 0) {
        if (y < -80 || y > C.H + 80) { if (e.type !== 'lingua') continue; }
        if (e.type === 'raiz') obj5('raiz', e.x, y, 2);
        else if (e.type === 'coluna') { ellipse(e.x, y + 18, 90, 8, 'rgba(0,0,0,.25)'); obj5('coluna', e.x, y, 1.8); }
        else if (e.type === 'buraco') obj5('buraco', e.x, y, 1.75);
        else if (e.type === 'estatua') drawStatue(e);
        else if (e.type === 'teto') drawCeiling(e, 0);
        else if (e.type === 'curva') drawTurnWall(e);
        else if (e.type === 'arco') rect(C.PATH_L, y + 4, C.PATH_R - C.PATH_L, 10, 'rgba(0,0,0,.25)');
      } else {
        if (e.type === 'arco' && y > -90 && y < C.H + 90) obj5('arco', C.W / 2, y - 34, 2.3);
        else if (e.type === 'estatua') drawStatueTongue(e);
        else if (e.type === 'teto') drawCeiling(e, 1);
      }
    }
  }
  function drawGate(open) {                          // portão de pedra no fim da corrida
    const a = W.level.entities.find(e => e.type === 'arena');
    if (!a) return;
    const y = SY(a.wy) - 70;
    if (y < -160 || y > C.H + 40) return;
    obj5('portao', C.W / 2, y, 2.25);
    if (open) {                                       // portas abertas: o chão continua pela passagem, com sombra em cima
      rect(C.W / 2 - 122, y - 46, 244, 118, '#8e9078');
      for (let i = 0; i < 4; i++) rect(C.W / 2 - 122, y - 40 + i * 30, 244, 2, '#6a6c58');
      const g = ctx.createLinearGradient(0, y - 46, 0, y + 30); g.addColorStop(0, 'rgba(20,20,14,.85)'); g.addColorStop(1, 'rgba(20,20,14,0)');
      ctx.fillStyle = g; ctx.fillRect(C.W / 2 - 122, y - 46, 244, 76);
      rect(C.W / 2 - 134, y - 46, 12, 118, '#6e705c'); rect(C.W / 2 + 122, y - 46, 12, 118, '#6e705c');   // as folhas da porta encostadas
    }
  }
  // cabeça da cobra gigante na parte de baixo: longe (só o focinho), perto, colada (tela treme)
  const COBRA_Y = [C.H - 52, C.H - 128, C.PY - 26];
  function drawCobra(dt) {
    const fx = W.fx; if (!fx || fx.gone) return;
    const caught = state === 'dead';
    const ty = caught ? C.PY - 120 : COBRA_Y[Math.min(COBRA_Y.length - 1, W.cobra)];
    fx.cobraY += (ty - fx.cobraY) * Math.min(1, dt * (caught ? 6 : 3));
    fx.cobraX += (Math.max(110, Math.min(250, W.p.x)) - fx.cobraX) * Math.min(1, dt * 2);
    fx.bite = Math.max(0, fx.bite - dt);
    const tongue = W.ents.some(e => e.type === 'lingua' && e.on && e.alive);
    let f = 0;
    if (caught) f = (deadT < 0.25 ? 2 : 0);
    else if (tongue || fx.bite > 0) f = 2;
    else if (W.cobra >= 2) f = Math.floor(W.t * 5) % 3 === 0 ? 2 : 1;
    else f = Math.floor(W.t * 1.3) % 3 === 0 ? 1 : 0;
    const x = fx.cobraX + Math.sin(W.t * 2.2) * 6, y = fx.cobraY + Math.sin(W.t * 7) * 2;
    if (W.cobra >= 2 && state === 'play' && Math.random() < 0.3) { ctx.translate((Math.random() - .5) * 3, (Math.random() - .5) * 3); }
    ctx.drawImage(SPR.cobra, f * 120, 0, 120, 112, Math.round(x - 120), Math.round(y), 240, 224);
  }

  // ---------- Julia ----------
  function drawJulia() {
    const p = W.p;
    if (p.inv > 0 && p.hurt <= 0 && Math.floor(p.inv * 12) % 2) return;
    const x = Math.round(p.x - SW / 2), PYJ = C.PY - (p.ay || 0);   // na arena livre ela sobe e desce
    if (p.fallT > 0) {                        // caindo no vão: encolhe girando
      const k = p.fallT / Logic.C.FALL;
      ctx.save(); ctx.globalAlpha = Math.max(0.15, k); ctx.translate(p.x, C.PY - 40 + (1 - k) * 30);
      ctx.rotate((1 - k) * 4); ctx.scale(0.3 + 0.7 * k, 0.3 + 0.7 * k);
      ctx.drawImage(SPR.costas, SW * 1, 0, SW, SH, -SW / 2, -SH / 2, SW, SH); ctx.restore();
      return;
    }
    if (W.level.water) { ellipse(p.x, PYJ + 6, 16 - Math.min(8, p.z / 8), 5, 'rgba(10,40,70,.35)'); if (p.z === 0) ripple(p.x, PYJ + 6, 14 + Math.sin(W.t * 8) * 2, 0.6); }
    else ellipse(p.x, PYJ + 6, 16 - Math.min(8, p.z / 8), 5, 'rgba(0,0,0,.35)');
    if (p.hurt > 0) {                         // caída no chão
      ctx.save(); ctx.translate(p.x, PYJ - 6); ctx.rotate(Math.PI / 2 * 0.9);
      ctx.drawImage(SPR.costas, SW, 0, SW, SH, -SW / 2, -SH / 2, SW, SH); ctx.restore();
      for (let i = 0; i < 3; i++) {
        const a = W.t * 6 + i * 2.1;
        rect(p.x + Math.cos(a) * 18 - 2, PYJ - 50 + Math.sin(a) * 6, 4, 4, '#fff3b0');
      }
      return;
    }
    const frame = p.duck ? 4 : p.z > 0 ? 1 : Math.floor(p.step / 20) % 4;
    const y = PYJ + 8 - SH - Math.round(p.z * 0.7);
    if (p.trip > 0) {                         // fase 5: tropeçou (cambaleia para a frente)
      ctx.save(); ctx.translate(Math.round(p.x), y + SH); ctx.rotate(Math.sin(p.trip * 28) * 0.18 - 0.12);
      ctx.drawImage(SPR.costas, SW, 0, SW, SH, -SW / 2, -SH, SW, SH); ctx.restore(); return;
    }
    if (p.punchT > 0) {                       // soco de lado, virada para o chefe
      ctx.save(); ctx.translate(Math.round(p.x), 0); if (p.face === 'left') ctx.scale(-1, 1);
      ctx.drawImage(SPR.lados, 9 * SW, 0, SW, SH, -SW / 2, y, SW, SH); ctx.restore(); return;
    }
    const defStatue = p.duck && W.level.chase && W.ents.some(e => e.type === 'estatua' && (e.warn || e.hot) && Math.abs(e.wy - p.d) < 160);
    if (p.guard || defStatue) {               // defendendo: braços cruzados e um escudo de luz (fase 5: a língua da estátua)
      ellipse(p.x, y + 46, 26, 30, 'rgba(255,230,120,.25)');
      ctx.drawImage(SPR.lados, 8 * SW, 0, SW, SH, x, y, SW, SH); return;
    }
    const face = p.duck ? 'up' : p.face || 'up';
    if (face === 'up') { ctx.drawImage(SPR.costas, frame * SW, 0, SW, SH, x, y, SW, SH); return; }
    const f = face === 'down' ? frame : 4 + frame;               // de frente ou de lado
    ctx.save(); ctx.translate(Math.round(p.x), 0); if (face === 'left') ctx.scale(-1, 1);
    ctx.drawImage(SPR.lados, f * SW, 0, SW, SH, -SW / 2, y, SW, SH); ctx.restore();
  }

  // ---------- HUD ----------
  function heart(x, y, c) {
    const rows = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
    ctx.fillStyle = c;
    rows.forEach((r, j) => { for (let i = 0; i < 7; i++) if (r[i] === 'X') ctx.fillRect(x + i * 2, y + j * 2, 2, 2); });
  }
  function drawHUD() {
    rect(0, 0, C.W, 30, 'rgba(60,20,0,.45)');
    const corrida5 = W.level.chase && !W.boss;      // fase 5: sem vidas na corrida (a posição da cobra mostra)
    if (!corrida5) for (let i = 0; i < Math.max(W.p.lives, 0); i++) heart(8 + i * 18, 8, '#ff4d3a');
    text(Logic.MODES[modeId].name, C.W / 2, 10, 8, '#fff3b0');
    // barra de progresso na direita
    const end = W.level.end, saves = W.level.entities.filter(e => e.type === 'pergaminho').map(e => e.wy);
    const bx = C.W - 10, by0 = 44, by1 = 250;
    rect(bx - 2, by0, 4, by1 - by0, 'rgba(60,20,0,.45)');
    for (const sv of saves) rect(bx - 5, by1 - (by1 - by0) * sv / end - 2, 10, 4, W.checkpoint >= sv ? '#c0302a' : '#f3e2b8');
    const py = by1 - (by1 - by0) * Math.min(1, W.p.d / end);
    ellipse(bx, py, 5, 5, '#ffd23f');
    const ca = corrida5 ? chaseAlert() : null;
    if (ca) bigText(ca[0], C.W / 2, 50, 10, Math.floor(W.t * 8) % 2 ? '#fff8e7' : ca[1], '#3a0804');
    else if (bridgeNow()) text('ACELERE! ▲', C.W / 2, 44, 10, Math.floor(W.t * 6) % 2 ? '#fff3b0' : '#ffd23f');
    else if (birdsNow()) text('ABAIXE! ▼', C.W / 2, 44, 10, Math.floor(W.t * 6) % 2 ? '#fff3b0' : '#ffd23f');
    else if (W.boss && W.boss.kind === 'momo' && !W.boss.dead && W.boss.phase === 'aim') text('FIQUE PERTO DE UMA PEDRA!', C.W / 2, 64, 8, '#ffd6e8');
    else if (W.boss && W.boss.kind === 'momo' && W.boss.waves.length) text('PULE A ONDA!', C.W / 2, 62, 10, Math.floor(W.t * 10) % 2 ? '#fff3b0' : '#aae2fa');
    else if (W.boss && W.boss.kind === 'momo' && !W.boss.dead && W.boss.phase === 'lock') text('SAIA!', C.W / 2, 62, 12, Math.floor(W.t * 10) % 2 ? '#fff3b0' : '#ff8cbe');
    else if (W.boss && W.boss.kind === 'iwa' && !W.boss.dead && W.boss.phase === 'stun') text('SOCO! ●', C.W / 2, 64, 10, Math.floor(W.t * 10) % 2 ? '#fff3b0' : '#ffd23f');
    else if (W.boss && W.boss.kind === 'iwa' && !W.boss.dead && W.boss.color === 'y') bigText('DEFENDA E SOQUE!', C.W / 2, 66, 10, '#ffd23f', '#5a2008');
    else if (W.boss && W.boss.kind === 'iwa' && !W.boss.dead && W.boss.color === 'r') bigText('SO DEFENDA!', C.W / 2, 66, 10, '#ff5a4a', '#3a0804');
    else if (W.ents.some(e => e.type === 'boneco' && e.alive && !e.broken && e.wy - W.p.d < 260 && e.wy - W.p.d > -20)) text('DEFENDA! ▼', C.W / 2, 44, 10, Math.floor(W.t * 6) % 2 ? '#fff3b0' : '#ffd23f');
    else if (W.ents.some(e => e.type === 'lama' && W.p.d >= e.wy && W.p.d <= e.wy1)) text('LAMA!', C.W / 2, 44, 9, '#f3e2b8');
    else if (W.ents.some(e => e.type === 'tubarao' && e.warn && e.wy - W.p.d < 340 && e.wy - W.p.d > -20)) text('SAIA DA SOMBRA!', C.W / 2, 44, 10, Math.floor(W.t * 6) % 2 ? '#fff3b0' : '#ffd23f');
    else { const cur = W.ents.find(e => e.type === 'correnteza' && W.p.d >= e.wy - 120 && W.p.d <= e.wy1); if (cur) text(cur.vx > 0 ? 'CORRENTEZA ▶' : '◀ CORRENTEZA', C.W / 2, 44, 9, '#ecfaff');
      const pó = W.ents.find(e => e.type === 'redemoinho' && W.p.d >= e.wy - 120 && W.p.d <= e.wy1); if (pó) text(pó.vx > 0 ? 'VENTO ▶' : '◀ VENTO', C.W / 2, 44, 9, '#fff3dd'); }
    drawBossBar();
  }
  // fase 5: o aviso mais urgente da corrida [texto, cor]
  function chaseAlert() {
    const d = W.p.d;
    for (const e of W.ents) if (e.type === 'lingua' && e.on && e.alive && e.warn) return ['PRO LADO! < >', '#ff8a8a'];
    for (const e of W.ents) if (e.type === 'curva' && e.warn) return [e.side === 'L' ? '< VIRE!' : 'VIRE! >', '#ffd23f'];
    for (const e of W.ents) if (e.type === 'teto' && e.warn && e.wy - d < 330) return ['SAIA DA SOMBRA!', '#ffd23f'];
    for (const e of W.ents) if (e.type === 'estatua' && e.warn) return ['PULE OU DEFENDA!', '#ff8a8a'];
    for (const e of W.ents) if (e.type === 'arco' && e.alive && e.wy - d < 240 && e.wy - d > -10) return ['ABAIXE! ▼', '#ffd23f'];
    return null;
  }
  // pássaros chegando perto: avisa para abaixar
  function birdsNow() { return W.ents.some(e => e.type === 'passaros' && e.alive && e.on && e.wy - W.p.d < 320 && e.wy - W.p.d > -20); }
  function bridgeNow() { return W.ents.some(e => e.type === 'ponte' && e.cf != null && W.p.d < e.wy1 && W.p.d > e.wy); }

  function drawBanner(dt) {
    if (!banner) return;
    banner.t -= dt;
    if (banner.t <= 0) { banner = null; return; }
    const a = Math.min(1, banner.t * 2);
    ctx.globalAlpha = a;
    rect(0, 200, C.W, 44, 'rgba(60,20,0,.6)');
    text(banner.text, C.W / 2, 216, 12, '#fff3b0');
    ctx.globalAlpha = 1;
  }

  // ---------- transformação ----------
  // ---------- fumaça: nuvens que se espalham, freiam, crescem, sobem e somem ----------
  const ROXO = { c: '#6a3a8a', cs: '#2e1440', cl: '#a874d0' };   // fumaça roxa do Hebizō (as bolas pretas)
  function smokeBurst(x, y, n, power, cor) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, v = (60 + Math.random() * 200) * power;
      const life = 0.9 + Math.random() * 0.9;
      puffs.push({ x: x + Math.cos(a) * 8, y: y + Math.sin(a) * 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 20,
        s: (8 + Math.random() * 10) * (0.6 + power * 0.4), grow: (22 + Math.random() * 26) * power, life, max: life,
        rot: Math.random() * 6.28, cor: cor || null });
    }
  }
  function drawSmoke(dt) {
    for (let i = puffs.length - 1; i >= 0; i--) {
      const f = puffs[i];
      const drag = Math.exp(-2.6 * dt);
      f.vx *= drag; f.vy = f.vy * drag - 14 * dt;            // freia e sobe devagar
      f.x += f.vx * dt; f.y += f.vy * dt; f.s += f.grow * dt; f.grow *= Math.exp(-0.8 * dt);
      f.life -= dt; f.rot += dt * 0.6;
      if (f.life <= 0) puffs.splice(i, 1);
    }
    const alpha = f => { const k = f.life / f.max; return Math.min(1, (1 - k) * 8) * Math.pow(k, 0.7); };
    for (const f of puffs) { ctx.globalAlpha = alpha(f) * 0.55; ellipse(f.x + 3, f.y + 4, f.s * 1.05, f.s * 0.9, f.cor ? f.cor.cs : '#b8926a'); }   // sombra
    for (const f of puffs) { ctx.globalAlpha = alpha(f); ellipse(f.x, f.y, f.s, f.s * 0.86, f.cor ? f.cor.c : '#f1e4cc'); }                  // corpo
    for (const f of puffs) {                                                                                               // luz
      ctx.globalAlpha = alpha(f) * 0.9;
      ellipse(f.x - f.s * 0.28 + Math.cos(f.rot) * 2, f.y - f.s * 0.3, f.s * 0.5, f.s * 0.36, f.cor ? f.cor.cl : '#fffdf6');
    }
    ctx.globalAlpha = 1;
  }

  // silhueta branca de um sprite (para o brilho da transformação), feita uma vez
  function white(imgEl) {
    if (imgEl._white || !imgEl.complete || !imgEl.naturalWidth) return imgEl._white || null;
    const c = document.createElement('canvas'); c.width = imgEl.naturalWidth; c.height = imgEl.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(imgEl, 0, 0);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fffbe8'; g.fillRect(0, 0, c.width, c.height);
    imgEl._white = c; return c;
  }
  function sparkle(x, y, r, c) {                       // brilho de 4 pontas
    ctx.fillStyle = c || '#fffbe8';
    ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * .25, y - r * .25); ctx.lineTo(x + r, y);
    ctx.lineTo(x + r * .25, y + r * .25); ctx.lineTo(x, y + r); ctx.lineTo(x - r * .25, y + r * .25);
    ctx.lineTo(x - r, y); ctx.lineTo(x - r * .25, y - r * .25); ctx.closePath(); ctx.fill();
  }
  function bigText(str, x, y, size, color, edge) {     // título com contorno grosso
    ctx.font = `${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = edge;
    for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 4; dy++) ctx.fillText(str, x + dx, y + dy);
    ctx.fillStyle = color; ctx.fillText(str, x, y);
  }
  const ease = k => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
  const once = (name, t, at, dt) => t >= at && t - dt < at;

  /* Transformação (abertura) e destransformação (final da fase 5): as mesmas etapas, com os sprites
   * trocados. cfg = { from, to: { img, sx, sy } (quadro 64x104), enter: t → topo do sprite antes de 1,3 s }.
   * Chega → "!" → carga (aura, raios, folhas em espiral, pisca) → sobe no feixe → POF! → revela. */
  function transformCore(t, dt, cfg) {
    const cxs = C.W / 2;
    // escurece as bordas durante a carga
    const charge = ease((t - 1.8) / 1.4) * (t < 3.9 ? 1 : Math.max(0, 1 - (t - 3.9) * 2));
    if (charge > 0) {
      const v = ctx.createRadialGradient(cxs, 360, 60, cxs, 360, 420);
      v.addColorStop(0, 'rgba(40,10,0,0)'); v.addColorStop(1, `rgba(40,10,0,${0.7 * charge})`);
      ctx.fillStyle = v; ctx.fillRect(0, 0, C.W, C.H);
    }

    const S = 2, w = SW * S, h = SH * S, x = cxs - w / 2;
    let y = 260;                                                                   // topo do sprite
    if (t < 1.3) y = cfg.enter(t / 1.3);                                            // chega (andando ou pulando)
    if (t >= 3.2 && t < 3.9) y = 260 - 26 * ease((t - 3.2) / 0.5);                  // sobe no feixe
    if (t >= 3.9 && t < 4.5) y = 234;                                               // parada no ar
    if (t >= 4.5) { const k = Math.min(1, (t - 4.5) / 0.35); y = 234 + 26 * k * k; if (t > 4.85) y = 260 - Math.abs(Math.sin((t - 4.85) * 9)) * 8 * Math.max(0, 1 - (t - 4.85) * 3); }
    const midY = y + h * 0.55;
    const bob = t < 1.3 ? -Math.abs(Math.sin(t * 10)) * 4 : 0;

    // raios girando atrás e aura pulsando
    if (charge > 0) {
      ctx.save(); ctx.translate(cxs, midY); ctx.rotate(t * 0.8);
      ctx.fillStyle = `rgba(255,230,120,${0.35 * charge})`;
      for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-14, -420); ctx.lineTo(14, -420); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      const r = 70 + 50 * charge + Math.sin(t * 14) * 6;
      const aura = ctx.createRadialGradient(cxs, midY, 10, cxs, midY, r);
      aura.addColorStop(0, `rgba(255,250,210,${0.9 * charge})`); aura.addColorStop(0.5, `rgba(255,170,40,${0.55 * charge})`); aura.addColorStop(1, 'rgba(255,120,20,0)');
      ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(cxs, midY, r, 0, 6.28); ctx.fill();
    }
    // feixe de luz subindo do chão
    if (t >= 3.0 && t < 4.3) {
      const k = t < 3.9 ? ease((t - 3.0) / 0.6) : 1 - (t - 3.9) / 0.4, bw = 100 * k;
      const beam = ctx.createLinearGradient(cxs - bw / 2, 0, cxs + bw / 2, 0);
      beam.addColorStop(0, 'rgba(255,240,170,0)'); beam.addColorStop(0.5, `rgba(255,252,230,${0.85 * k})`); beam.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = beam; ctx.fillRect(cxs - bw / 2, 0, bw, 520);
    }
    // anéis de energia
    if (t >= 3.0 && t < 3.9) for (let i = 0; i < 3; i++) {
      const k = ((t - 3.0) * 1.6 + i / 3) % 1;
      ctx.strokeStyle = `rgba(255,230,140,${1 - k})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cxs, y + h - 6, 30 + k * 110, 8 + k * 26, 0, 0, 6.28); ctx.stroke();
    }

    // sombra no chão (some quando ela sobe)
    ellipse(cxs, 260 + h - 4, Math.max(4, 40 - (260 - y) * 0.6), 9, 'rgba(60,30,0,.35)');   // igual à abertura; o piso protege a volta (ela vem de cima)

    // a Julia: o "de" até o POF, o "para" depois; branca na carga e na revelação
    const spr = t >= 3.9 ? cfg.to : cfg.from;
    let wa = 0;                                                         // quanto de branco por cima
    if (t >= 1.9 && t < 3.0) wa = (Math.floor((t - 1.9) / 0.18) % 2 === 0 ? 0.85 : 0) * Math.min(1, (t - 1.9) * 2);   // pisca
    if (t >= 3.0 && t < 3.9) wa = ease((t - 3.0) / 0.6);
    if (t >= 3.9) wa = Math.max(0, 1 - (t - 4.1) / 0.6);
    if (!(t >= 3.9 && t < 4.1)) ctx.drawImage(spr.img, spr.sx, spr.sy, SW, SH, x, y + bob, w, h);
    const wh = white(spr.img);
    if (wh && wa > 0) { ctx.globalAlpha = wa; ctx.drawImage(wh, spr.sx, spr.sy, SW, SH, x, y + bob, w, h); ctx.globalAlpha = 1; }
    // reflexo de luz passando pelo corpo
    if (wh && t >= 4.7 && t < 5.2) {
      const k = (t - 4.7) / 0.5, bx = x - 40 + (w + 80) * k;
      ctx.save(); ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx + 26, y); ctx.lineTo(bx - 14, y + h); ctx.lineTo(bx - 40, y + h); ctx.closePath(); ctx.clip();
      ctx.globalAlpha = 0.75; ctx.drawImage(wh, spr.sx, spr.sy, SW, SH, x, y, w, h); ctx.restore(); ctx.globalAlpha = 1;
    }

    // "!" quando ela para
    if (t >= 1.3 && t < 1.9) {
      const k = ease((t - 1.3) / 0.15);
      ctx.save(); ctx.translate(cxs + 54, y + 6); ctx.scale(k, k);
      sparkle(0, 0, 18, '#fff3b0'); bigText('!', 0, 2, 16, '#e2231a', '#fff8e7'); ctx.restore();
    }
    // folhas girando em espiral em volta dela
    if (charge > 0) for (let i = 0; i < 16; i++) {
      const a = t * 5 + i * 0.393, r = (130 - 70 * charge) + (i % 3) * 14;
      const lx = cxs + Math.cos(a) * r, ly = midY + Math.sin(a) * r * 0.55;
      ctx.save(); ctx.globalAlpha = charge; ctx.translate(lx, ly); ctx.rotate(a * 2);
      ctx.fillStyle = i % 2 ? '#ff7a1a' : '#ffd23f'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 3, 0, 0, 6.28); ctx.fill(); ctx.restore();
    }

    // POF!: clarão, tremida e nuvem de fumaça
    if (once('pof', t, 3.9, dt)) {
      sfx('puf'); shake = 0.35;
      smokeBurst(cxs, midY, 46, 1);
    }
    drawSmoke(dt);
    if (t >= 3.9 && t < 4.5) {
      const k = (t - 3.9) / 0.6;
      ctx.globalAlpha = Math.max(0, 1 - k * 1.6); rect(0, 0, C.W, C.H, '#fffbe8'); ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(cxs + 70, 200); ctx.rotate(-0.2); ctx.scale(1 + k * .3, 1 + k * .3); ctx.globalAlpha = Math.max(0, 1 - k);
      bigText('POF!', 0, 0, 20, '#ff6b00', '#fff8e7'); ctx.restore(); ctx.globalAlpha = 1;
    }
    // brilhos piscando em volta da ninja
    if (t >= 4.1 && t < 6.2) for (let i = 0; i < 9; i++) {
      const k = (t * 2.2 + hash(i * 9) * 3) % 1, a = hash(i * 3 + 1) * 6.28, r = 70 + hash(i * 5) * 50;
      sparkle(cxs + Math.cos(a) * r, midY + Math.sin(a) * r * 0.8, 9 * Math.sin(k * Math.PI), i % 2 ? '#fffbe8' : '#ffe066');
    }

    if (once('brilho', t, 1.3, dt)) sfx('brilho');
    if (once('carga', t, 1.8, dt)) sfx('carga');
    return { y: 0 };
  }

  // ---------- abertura da história (2026-11-30, ideia do Helder) ----------
  // piquenique no pôr do sol: a Julia e os 4 amigos conversando → o Hebizō aparece e joga bolas pretas →
  // os amigos viram os ninjas malvados e somem com ele → a Julia fica sozinha e se transforma (a abertura de sempre)
  let proT = 0, introPicnic = false;
  const PIC = { X: [62, 118, 180, 242, 298], WAIST: 466, SC: 1.25, HX: 252, HF: 330, HIT0: 4.4, GAP: 0.35, FLY: 0.45 };
  const NINJA = [() => SPR.yoru, () => SPR.momo, () => SPR.iwa, () => SPR.gin];
  const FALAS = ['HAHA!', 'OBA!', 'LAMEN!', 'HIHI', '...'];
  function sitSpr(im, sx, sy, cx, waist, sc, bob) {   // sentado: aparece da cintura para cima
    const h = 74; ctx.drawImage(im, sx, sy, SW, h, Math.round(cx - SW * sc / 2), Math.round(waist - h * sc - bob), SW * sc, h * sc);
  }
  function balloon(x, y, txt) {
    ctx.font = `7px ${FONT}`; const w = ctx.measureText(txt).width + 12;
    rect(x - w / 2, y - 16, w, 16, '#fff8e7'); rect(x - 3, y, 6, 4, '#fff8e7');
    ctx.fillStyle = '#5a2008'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(txt, x, y - 12);
  }
  function drawPrologo(dt) {
    proT += dt;
    const t = proT;
    if (tapAny && t > 0.4) { tapAny = false; puffs.length = 0; musicStop(); state = 'intro'; introT = 0.6; return; }   // um toque pula para a transformação
    tapAny = false;
    const dark = t < 3.2 ? 0 : Math.min(0.45, (t - 3.2) * 0.6) * (t < 7.2 ? 1 : Math.max(0, 1 - (t - 7.2) * 2));
    forestBg(dark);
    // o Hebizō: aparece rindo na fumaça roxa, lança as bolas e some
    const hebiOn = t >= 3.55 && t < 7.2;
    if (once('x', t, 3.2, dt)) { musicStop(); sfx('sss'); }
    if (once('x', t, 3.5, dt)) { sfx('puf'); smokeBurst(PIC.HX, PIC.HF - 50, 22, 0.7, ROXO); }
    if (hebiOn) {
      const throwing = t >= PIC.HIT0 - 0.15 && t < PIC.HIT0 + 3 * PIC.GAP + 0.2;
      ellipse(PIC.HX, PIC.HF + 4, 18, 5, 'rgba(0,0,0,.3)');
      hebiFrame(throwing ? 4 : t < PIC.HIT0 ? 5 : 0, PIC.HX, PIC.HF, true, 1.1);
      if (t < PIC.HIT0) bigText('HA HA HA!', PIC.HX - 10, PIC.HF - 140 + Math.sin(t * 12) * 2, 10, '#e8d4ff', '#2a0838');
    }
    if (once('x', t, 3.7, dt)) sfx('risada');
    picnicBlanket();
    fim5('cheio', 90, 478, 2); fim5('cheio', 196, 500, 2);
    // os 5 sentados; cada amigo atingido pela bola vira o ninja malvado
    const ami = [0, 1, -1, 2, 3];                        // -1 = a Julia (no meio)
    PIC.X.forEach((cx, k) => {
      const i = ami[k], bob = t < 3.2 ? Math.abs(Math.sin(t * 4 + k * 1.3)) * 2 : 0;
      const medo = t >= 3.2;                            // o céu escureceu: todo mundo com medo
      const tremor = medo ? Math.sin(t * 40 + k) * 1 : 0;
      if (i < 0) { if (medo) sitSpr(SPR.amigos, 11 * SW, 0, cx + tremor, PIC.WAIST, PIC.SC, 0); else sitSpr(SPR.casual, 0, 0, cx, PIC.WAIST, PIC.SC, bob); return; }
      const hit = PIC.HIT0 + i * PIC.GAP + PIC.FLY;
      if (once('x', t, hit, dt)) { sfx('puf'); shake = 0.15; smokeBurst(cx, PIC.WAIST - 80, 6, 0.3, ROXO); }   // fumaça pequena: dá para ver ele virar ninja
      if (once('x', t, 7.2, dt)) smokeBurst(cx, PIC.WAIST - 60, 10, 0.45, ROXO);
      if (t >= 7.2) return;                             // sumiram com ele
      if (t < hit) sitSpr(SPR.amigos, (medo ? 7 + i : i) * SW, 0, cx + tremor, PIC.WAIST, PIC.SC, bob);   // 7-10: com medo
      else sitSpr(NINJA[i](), 0, 0, cx, PIC.WAIST, PIC.SC, Math.abs(Math.sin(t * 10)) * 1.5);
      // a bola preta voando até ele
      const t0 = PIC.HIT0 + i * PIC.GAP;
      if (t >= t0 && t < hit) {
        const k2 = (t - t0) / PIC.FLY, x0 = PIC.HX - 30, y0 = PIC.HF - 64, x1 = cx, y1 = PIC.WAIST - 70;
        const bx = x0 + (x1 - x0) * k2, by = y0 + (y1 - y0) * k2 - Math.sin(k2 * Math.PI) * 50;
        ellipse(bx, by, 13, 13, 'rgba(120,60,170,.35)'); ellipse(bx, by, 8, 8, '#160a1e'); ellipse(bx - 2, by - 3, 2.5, 2.5, '#7a4aa0');
        if (once('x', t, t0, dt)) sfx('bossthrow');
      }
    });
    if (once('x', t, 7.2, dt)) { sfx('puf'); smokeBurst(PIC.HX, PIC.HF - 50, 14, 0.55, ROXO); }
    if (t >= 6.1 && t < 7.2) bigText('HA HA!', PIC.HX - 10, PIC.HF - 140, 10, '#e8d4ff', '#2a0838');   // ri dos amigos virados
    // conversa no piquenique
    if (t < 3.0) {
      const k = Math.floor(t / 0.75) % 5, ph = (t % 0.75) / 0.75;
      if (ph < 0.8) balloon(PIC.X[k], PIC.WAIST - 98, FALAS[k]);
    }
    if (t >= 7.5) { bigText('!', C.W / 2 + 34, PIC.WAIST - 112 + Math.sin(t * 20) * 2, 16, '#e2231a', '#fff8e7'); if (once('x', t, 7.5, dt)) sfx('blink'); }
    drawSmoke(dt);
    if (t < 7.2) text('toque para pular', C.W / 2, 60, 7, '#fff3b0');
    if (t >= 8.2) { puffs.length = 0; state = 'intro'; introT = 0.6; }   // ela se levanta e começa a transformação
  }

  // céu de fim de tarde na floresta, com o sol atrás (abertura e piquenique)
  function forestBg(dark) {
    const cxs = C.W / 2, g = ctx.createLinearGradient(0, 0, 0, C.H);
    g.addColorStop(0, '#ff7a1a'); g.addColorStop(0.5, '#ffc23c'); g.addColorStop(0.62, '#ffd86a');
    g.addColorStop(0.63, '#8a6a32'); g.addColorStop(1, '#5e4520');
    ctx.fillStyle = g; ctx.fillRect(0, 0, C.W, C.H);
    ellipse(cxs, 330, 120, 120, 'rgba(255,243,176,.35)'); ellipse(cxs, 330, 86, 86, '#fff3b0');
    for (const tx of [26, 334]) { rect(tx - 14, 110, 28, 300, '#4a2610'); rect(tx + 6, 110, 6, 300, '#2e1608'); }
    for (let i = 0; i < 26; i++) leafCluster(hash(i * 5) * C.W, 118 + hash(i * 11) * 40, 5, i, true);
    for (let i = 0; i < 18; i++) leafCluster(hash(i * 7 + 3) * C.W, 402 + hash(i * 3) * 14, 4, i + 40, false);
    if (dark) { ctx.fillStyle = `rgba(40,10,60,${dark})`; ctx.fillRect(0, 0, C.W, C.H); }   // o Hebizō chegando escurece o céu
  }
  function picnicBlanket() {                        // toalha xadrez do piquenique, com a cesta
    ctx.save(); ctx.beginPath(); ctx.moveTo(62, 452); ctx.lineTo(298, 452); ctx.lineTo(330, 540); ctx.lineTo(30, 540); ctx.closePath(); ctx.clip();
    rect(30, 452, 300, 88, '#fff4e6');
    for (let x = 30; x < 330; x += 20) rect(x, 452, 10, 88, 'rgba(214,52,40,.75)');
    for (let y = 452; y < 540; y += 16) rect(30, y, 300, 8, 'rgba(214,52,40,.55)');
    ctx.restore();
    rect(250, 496, 30, 18, '#b07838'); rect(250, 496, 30, 4, '#d8a058'); ctx.strokeStyle = '#8a5a28'; ctx.lineWidth = 3;   // cesta
    ctx.beginPath(); ctx.arc(265, 496, 12, Math.PI, 0); ctx.stroke();
  }

  // ---------- transformação (~7 s; um toque pula) ----------
  // chega → "!" → carga (aura, raios, folhas em espiral, pisca) → sobe no feixe de luz →
  // POF! (clarão, fumaça) → revela a ninja (silhueta branca vira cor, brilhos) → pose e título
  function drawIntro(dt) {
    introT += dt;
    if (tapAny && introT > 0.3) { tapAny = false; startPhase(0); return; }
    tapAny = false;
    const t = introT, cxs = C.W / 2;
    forestBg();
    if (introPicnic) picnicBlanket();                 // veio do piquenique: a toalha continua lá, vazia
    transformCore(t, dt, { from: introPicnic ? { img: SPR.amigos, sx: 12 * SW, sy: 0 } : { img: SPR.casual, sx: 0, sy: 0 },   // depois do piquenique: com cara de coragem
      to: { img: SPR.ninja, sx: 0, sy: 0 },
      enter: introPicnic ? () => 260 : k => C.H + 10 - (C.H + 10 - 260) * ease(k) });

    // título batendo na tela e o nome da fase
    if (t >= 4.9) {
      const k = Math.min(1, (t - 4.9) / 0.22), sc = 2.4 - 1.4 * ease(k);
      if (once('slam', t, 5.12, dt)) { shake = 0.2; sfx('pose'); }
      ctx.save(); ctx.translate(cxs, 120); ctx.scale(sc, sc); ctx.globalAlpha = k;
      bigText('JULIA-NARUTA!', 0, 0, 18, '#fff8e7', '#8a3300'); ctx.restore(); ctx.globalAlpha = 1;
    }
    if (t >= 5.6) {
      const k = ease((t - 5.6) / 0.35);
      ctx.save(); ctx.globalAlpha = k;
      rect(0, 152, C.W, 30, 'rgba(60,20,0,.55)');
      text('FASE 1: FLORESTA', cxs - (1 - k) * 200, 161, 10, '#ffd23f'); ctx.restore(); ctx.globalAlpha = 1;
    }
    if (t < 4.9) text('toque para pular', cxs, 60, 7, '#fff3b0');
    if (t > 7.0) startPhase(0);
  }


  // ---------- telas de fim ----------
  function drawDead(dt) {
    deadT += dt;
    rect(0, 0, C.W, C.H, 'rgba(60,20,0,.7)');
    if (W.level && W.level.chase && !W.boss) {
      text('A COBRA', C.W / 2, 200, 14, '#fff8e7');
      text('TE PEGOU!', C.W / 2, 226, 14, '#fff8e7');
      text(W.checkpoint ? 'volta do pergaminho' : 'volta para a largada', C.W / 2, 262, 8, '#fff3b0');
    } else if (W.tronco) {
      text('NAO CONSEGUIU', C.W / 2, 196, 14, '#fff8e7');
      text('SE SOLTAR A TEMPO!', C.W / 2, 222, 14, '#fff8e7');
      text('3 erros: a Ginkaze venceu', C.W / 2, 256, 8, '#fff3b0');
    } else {
      text('A JULIA CAIU!', C.W / 2, 220, 14, '#fff8e7');
      text(W.checkpoint ? 'volta do pergaminho' : 'volta para a largada', C.W / 2, 256, 8, '#fff3b0');
    }
    if (deadT > 0.6) {
      button('TENTAR DE NOVO', 300, retry, true);
      button('MENU', 360, toTitle);
      if (tapAny && jumpBuffer > 0) retry();          // espaço/enter também tenta de novo
    }
    tapAny = false;
  }
  function drawEnd(dt) {
    endT += dt;
    rect(0, 0, C.W, C.H, 'rgba(30,20,60,.78)');
    text('PERGAMINHO SELADO!', C.W / 2, 120, 12, '#ffd23f');
    const momo = W.level.id === 2;
    text(momo ? 'MAS A MOMOHANA' : 'MAS A YORUKAGE', C.W / 2, 160, 10, '#fff8e7');
    text('TE ESPERA...', C.W / 2, 180, 10, '#fff8e7');
    if (momo) ctx.drawImage(SPR.momo, 0, 0, SW, SH, C.W / 2 - SW, 220 + Math.sin(endT * 2) * 3, SW * 2, SH * 2);
    else ctx.drawImage(SPR.yoru, C.W / 2 - SW, 220 + Math.sin(endT * 2) * 3, SW * 2, SH * 2);
    text('CONTINUA EM BREVE', C.W / 2, 460, 10, '#fff3b0');
    if (Math.floor(endT * 2) % 2) text('toque para voltar', C.W / 2, 500, 7, '#ffd23f');
    if (tapAny && endT > 1) { tapAny = false; toTitle(); }
    tapAny = false;
  }

  // ---------- chefona ----------
  const BOSS_Y = C.PY - Logic.C.BOSS_AY;           // linha da Yorukage na tela
  const sparks = [], popups = [];
  let vicT = 0;
  const duckBtn = document.querySelector('#controls [data-k="duck"]');
  const jumpBtn = document.querySelector('#controls [data-k="jump"]');
  let arenaUI = null;
  // Yorukage: ABAIXA vira ATIRA e o PULA some; Momohana: só PULA (o ABAIXA some); fase 3: ABAIXA vira DEFENDE
  // e, na luta com o Iwaashi, o PULA vira SOCO; fora da luta: normal
  function setArenaButtons(kind) {
    kind = kind || null;
    if (kind === arenaUI) return;
    arenaUI = kind;
    duckBtn.textContent = kind === 'tronco' ? 'ACAO' : kind === 'yoru' ? 'ATIRA' : kind === 'guard' || kind === 'iwa' ? 'DEFENDE' : kind === 'hebi' ? 'CARREGA' : 'ABAIXA';
    jumpBtn.textContent = kind === 'iwa' ? 'SOCO' : 'PULA';
    duckBtn.style.visibility = kind === 'momo' || kind === 'final' ? 'hidden' : '';   // Hebizō: o ABAIXA vira CARREGA (apertar sem parar)
    jumpBtn.style.visibility = kind === 'yoru' || kind === 'tronco' || kind === 'hebi' || kind === 'final' ? 'hidden' : '';
  }
  // ---------- chefona Momohana ----------
  function momoFrame(f, x, y, sc) { ctx.drawImage(SPR.momo, f * SW, 0, SW, SH, Math.round(x - SW * sc / 2), Math.round(y), SW * sc, SH * sc); }
  const AY = ay => C.PY - ay;                       // altura na arena → y na tela (pé)
  function drawRock(r) {
    const y = AY(r.y);
    if (r.alive) { ripple(r.x, y + 8, 26 + Math.sin(W.t * 3 + r.x) * 2, 0.6); obj2('pedra', r.x, y - 6, 1); }
    else if (r.broke > 0) { ctx.globalAlpha = r.broke / 0.6; obj2('quebrada', r.x, y - 6 + (0.6 - r.broke) * 20, 1); ctx.globalAlpha = 1; }
  }
  function drawWaves() {                           // onda em anel saindo do soco
    for (const w of W.boss.waves) {
      const a = Math.max(0, 1 - w.r / 520);
      ctx.strokeStyle = `rgba(236,250,255,${0.9 * a})`; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(w.x, AY(w.y), w.r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = `rgba(120,200,240,${0.7 * a})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(w.x, AY(w.y), w.r + 5, 0, Math.PI * 2); ctx.stroke();
    }
  }
  function drawTarget() {                          // alvo rosa: segue a Julia (mirando) e fica vermelho quando trava
    const b = W.boss;
    if (b.dead || (b.phase !== 'aim' && b.phase !== 'lock')) return;
    const lock = b.phase === 'lock', r = Logic.C.SLAM_R + (lock ? 0 : Math.sin(W.t * 12) * 3), y = AY(b.ty) + 4;
    const c = lock ? '#e2231a' : 'rgba(255,120,180,.95)';
    ctx.strokeStyle = c; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(b.tx, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = lock ? 'rgba(226,35,26,.2)' : 'rgba(255,120,180,.16)'; ctx.fill();
    rect(b.tx - 1, y - 7, 2, 14, c); rect(b.tx - 7, y - 1, 14, 2, c);
  }
  // onde a Momohana está desenhada: pé na tela, quadro e se está no ar (salto)
  function momoPose() {
    const b = W.boss, H = Logic.MOMO_HOME;
    let x = b.x, foot = AY(b.y), f = 0, air = 0;
    if (b.phase === 'aim') f = 1;
    else if (b.phase === 'lock') {                  // salta em arco do meio até o alvo
      const k = 1 - Math.max(0, b.pt) / W.mode.lock;
      x = b.fromX + (b.tx - b.fromX) * k; foot = AY(b.fromY + (b.ty - b.fromY) * k); air = Math.sin(k * Math.PI) * 70; f = 1;
    } else if (b.phase === 'back') {                 // no lugar do soco; machucada; no fim salta de volta ao meio
      f = b.hurtT > 0 ? 2 : 1;
      if (b.pt < 0.3 && b.hurtT <= 0.3) {
        const k = 1 - b.pt / 0.3;
        x = b.x + (H.x - b.x) * k; foot = AY(b.y + (H.y - b.y) * k); air = Math.sin(k * Math.PI) * 60; f = 0;
      }
    } else if (b.hurtT > 0) f = 2;
    return { x, foot, f, air };
  }
  function drawMomo() {
    const b = W.boss;
    const { x, foot, f, air } = momoPose();
    if (b.dead) {
      const k = Math.min(1, b.deadT / 0.9);
      ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(x, foot - 50); ctx.rotate(k * 3); ctx.scale(1 - k * 0.6, 1 - k * 0.6);
      ctx.drawImage(SPR.momo, 2 * SW, 0, SW, SH, -SW / 2, -SH / 2, SW, SH); ctx.restore(); ctx.globalAlpha = 1;
      return;
    }
    ellipse(x, foot + 4, 18 - Math.min(8, air / 10), 5, 'rgba(10,40,70,.35)');
    if (!air) ripple(x, foot + 4, 20, 0.5);
    const y = foot - SH + 6 - air;
    if (b.phase === 'aim') { const r = 10 + Math.sin(W.t * 30) * 3; ellipse(x + 22, y + 22, r, r, 'rgba(255,120,180,.45)'); sparkle(x + 22, y + 22, 8, '#ffe0ef'); }
    momoFrame(f, x, y, 1);
    if (b.hurtT > 0 && Math.floor(b.hurtT * 14) % 2) { const wh = white(SPR.momo); if (wh) ctx.drawImage(wh, f * SW, 0, SW, SH, Math.round(x - SW / 2), Math.round(y), SW, SH); }
  }
  // ---------- chefe Iwaashi ----------
  const IW = { parado: 0, chute: 1, rasteira: 2, salto: 3, tonto: 4 };
  function iwaFrame(f, x, foot, flip, pesos) {
    ctx.save(); ctx.translate(Math.round(x), Math.round(foot - SH + 6)); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(SPR.iwa, IW[f] * SW, pesos ? 0 : SH, SW, SH, -SW / 2, 0, SW, SH); ctx.restore();
  }
  function glow(x, y, r, color) {                  // brilho do golpe: amarelo = defende, vermelho = foge
    const rr = r + Math.sin(W.t * 30) * 3;
    ellipse(x, y, rr, rr, color === 'r' ? 'rgba(255,50,40,.45)' : 'rgba(255,220,60,.5)');
  }
  function iwaPose() {
    const b = W.boss, L = Logic.C;
    let x = b.x, foot = AY(b.y), f = 'parado', air = 0;
    if (b.phase === 'idle' || b.phase === 'rest') air = Math.abs(Math.sin(W.t * 7)) * 5;   // saltitando
    else if (b.phase === 'dash') f = 'chute';
    else if (b.phase === 'stun') f = 'tonto';
    else if (b.phase === 'back' || b.phase === 'pesos') {
      const dur = b.phase === 'back' ? L.IWA_BACK : L.IWA_PESOS, k = Math.max(0, Math.min(1, (dur - b.pt) / Math.min(dur, 0.5)));
      f = k < 1 ? 'salto' : 'parado'; air = Math.sin(k * Math.PI) * 50;
    } else if (b.phase === 'hop') { const k = 1 - Math.max(0, b.pt) / L.IWA_HOP; f = 'salto'; air = Math.sin(k * Math.PI) * 50; }
    else if (b.phase === 'swind' || b.phase === 'sweep') f = 'rasteira';
    else if (b.phase === 'air') { x = b.tx; foot = AY(b.ty); air = 999; }
    else if (b.phase === 'lock') { x = b.tx; foot = AY(b.ty); f = 'salto'; air = 400 * Math.max(0, b.pt) / W.mode.lock; }
    return { x, foot, f, air };
  }
  function drawIwaGround() {                        // no chão: círculo da rasteira e sombra do calcanhar
    const b = W.boss;
    if (b.dead) return;
    if (b.phase === 'swind' || b.phase === 'sweep') {
      const r = Logic.C.IWA_SWEEP_R, y = AY(b.y);
      ctx.fillStyle = b.phase === 'sweep' ? 'rgba(255,60,40,.45)' : `rgba(255,60,40,${0.15 + 0.15 * Math.abs(Math.sin(W.t * 12))})`;
      ctx.beginPath(); ctx.ellipse(b.x, y, r, r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ff3a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(b.x, y, r, r * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (b.phase === 'air' || b.phase === 'lock') {
      const y = AY(b.ty), red = b.phase === 'lock', k = b.phase === 'air' ? 1 - Math.max(0, b.pt) / Logic.C.IWA_AIR : 1;
      ellipse(b.tx, y, 14 + 14 * k, 5 + 5 * k, red ? 'rgba(200,20,20,.6)' : 'rgba(150,20,10,.4)');   // vermelha desde que ele sobe
      if (b.phase === 'air') bigText('!', b.tx, y - 40 + Math.sin(W.t * 12) * 2, 14, '#ff5a4a', '#3a0804');
      if (red) { ctx.strokeStyle = '#ff3a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(b.tx, y, 40, 16, 0, 0, Math.PI * 2); ctx.stroke(); }
    }
  }
  function drawIwa() {
    const b = W.boss, { x, foot, f, air } = iwaPose(), flip = b.face < 0;
    if (b.dead) {
      const k = Math.min(1, b.deadT / 0.9);
      ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(x, foot - 50); ctx.rotate(k * 3); ctx.scale(1 - k * 0.6, 1 - k * 0.6);
      ctx.drawImage(SPR.iwa, IW.tonto * SW, b.pesos ? 0 : SH, SW, SH, -SW / 2, -SH / 2, SW, SH); ctx.restore(); ctx.globalAlpha = 1;
      return;
    }
    if (air >= 999) return;                         // lá em cima, fora da tela: só a sombra
    if (air < 300) ellipse(x, foot + 4, 18 - Math.min(8, air / 10), 5, 'rgba(40,10,0,.35)');
    const y = foot - air;
    if (b.color && b.phase !== 'stun') {             // aviso desde o começo do golpe: amarelo = dá soco, vermelho = só defende
      glow(x, y - 44, 34, b.color);
      bigText('!', x, y - 118 + Math.sin(W.t * 12) * 2, 14, b.color === 'r' ? '#ff5a4a' : '#ffd23f', '#3a0804');
    }
    // na rasteira gira: espelha rápido
    const spin = b.phase === 'sweep' ? Math.floor(W.t * 20) % 2 === 0 : flip;
    iwaFrame(f, x, y, spin, b.pesos);
    if (b.hurtT > 0 && Math.floor(b.hurtT * 14) % 2) { const wh = white(SPR.iwa); if (wh) { ctx.save(); ctx.translate(Math.round(x), Math.round(y - SH + 6)); if (flip) ctx.scale(-1, 1); ctx.drawImage(wh, IW[f] * SW, b.pesos ? 0 : SH, SW, SH, -SW / 2, 0, SW, SH); ctx.restore(); } }
    if (b.phase === 'stun') {                       // tonto: estrelinhas e a hora do soco
      for (let i = 0; i < 3; i++) { const a = W.t * 6 + i * 2.1; rect(x + Math.cos(a) * 18 - 2, y - 100 + Math.sin(a) * 6, 4, 4, '#fff3b0'); }
      if (Math.floor(W.t * 8) % 2) bigText('AGORA!', x, y - 124, 10, '#fff8e7', '#c0302a');
    }
  }
  function drawIwaScene() {
    drawIwaGround();
    const pose = iwaPose();
    const items = [{ y: pose.air > 0 ? 1e4 : pose.foot, draw: drawIwa }, { y: AY(W.p.ay || 0), draw: drawJulia }];
    items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
  }
  function mountain(x, y, full) {
    ctx.fillStyle = full ? '#8fbf5a' : 'rgba(255,255,255,.25)';
    ctx.beginPath(); ctx.moveTo(x - 9, y + 6); ctx.lineTo(x, y - 7); ctx.lineTo(x + 9, y + 6); ctx.closePath(); ctx.fill();
  }

  // arena livre: pedras, Momohana e Julia na ordem da tela (quem está mais embaixo fica na frente)
  function drawMomoScene() {
    drawTarget();
    drawWaves();
    const pose = momoPose();
    const items = W.boss.rocks.map(r => ({ y: AY(r.y), draw: () => drawRock(r) }));
    items.push({ y: pose.air ? 1e4 : pose.foot, draw: drawMomo });           // no ar, por cima de tudo
    items.push({ y: AY(W.p.ay || 0), draw: drawJulia });
    items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
  }

  function drawBoss(dt) {
    const b = W.boss;
    if (b.kind === 'momo') return drawMomo();
    if (b.tele > 0) return;                         // sumiu na fumaça
    const x = Math.round(b.x - SW / 2), y = BOSS_Y - 70;
    if (b.dead) {                                   // derrotada: cai girando e some
      const k = Math.min(1, b.deadT / 0.9);
      ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(b.x, BOSS_Y); ctx.rotate(k * 3); ctx.scale(1 - k * 0.6, 1 - k * 0.6);
      ctx.drawImage(SPR.yoru, -SW / 2, -SH / 2, SW, SH); ctx.restore(); ctx.globalAlpha = 1;
      return;
    }
    ellipse(b.x, BOSS_Y + 36, 18, 5, 'rgba(0,0,0,.35)');
    if (b.windup) {                                 // vai atirar: brilho roxo na mão
      const r = 10 + Math.sin(W.t * 30) * 3;
      ellipse(b.x + 26, y + 58, r, r, 'rgba(170,90,230,.45)');
      sparkle(b.x + 26, y + 58, 8, '#e8d4ff');
    }
    ctx.drawImage(SPR.yoru, x, y, SW, SH);
    if (b.hurtT > 0 && Math.floor(b.hurtT * 14) % 2) { const wh = white(SPR.yoru); if (wh) ctx.drawImage(wh, x, y, SW, SH); }
    if (b.block > 0) {                              // defende com a kunai na frente
      ctx.save(); ctx.translate(b.x, y + 62); ctx.rotate(Math.PI / 2); drawKunai(0, 0, 0); ctx.restore();
      sparkle(b.x, y + 64, 12, '#fff8c0');
    }
  }
  function drawShots() {
    for (const s of W.shots) {
      const y = C.PY - s.ay - 30;
      if (s.own === 'j') drawStar(s.x, y, W.t * 22);
      else {
        ellipse(s.x, y, 10, 10, 'rgba(150,80,220,.35)');
        drawStar(s.x, y, -W.t * 18, '#3a1a5a');
      }
    }
  }
  function drawSparks(dt) {
    for (let i = sparks.length - 1; i >= 0; i--) {
      const f = sparks[i]; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 500 * dt; f.life -= dt;
      if (f.life <= 0) { sparks.splice(i, 1); continue; }
      rect(f.x, f.y, 3, 3, f.c || '#fff3b0');
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const f = popups[i]; f.t -= dt; f.y -= 30 * dt;
      if (f.t <= 0) { popups.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, f.t * 2); bigText(f.text, f.x, f.y, 10, '#fff8e7', '#5a2008'); ctx.globalAlpha = 1;
    }
  }
  function moon(x, y, full) {
    ellipse(x, y, 7, 7, full ? '#fff0aa' : 'rgba(255,255,255,.18)');
    if (full) ellipse(x + 3, y - 2, 5.5, 5.5, '#3a1a5a');
  }
  function flower(x, y, full) {
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; ellipse(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.4, 3.4, full ? '#ff8cbe' : 'rgba(255,255,255,.18)'); }
    ellipse(x, y, 2.2, 2.2, full ? '#f0be3c' : 'rgba(255,255,255,.18)');
  }
  // ---------- chefe Hebizō (fase 5) ----------
  function drawHebiArena() {                        // pátio redondo das ruínas; o portão fechado embaixo
    ruinFloor(W.arena || 0);
    ctx.fillStyle = 'rgba(120,124,100,.55)'; ctx.beginPath(); ctx.ellipse(C.W / 2, 390, 168, 236, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#6a6c58'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(C.W / 2, 390, 168, 236, 0, 0, 6.29); ctx.stroke();
    for (let i = 0; i < 6; i++) { ctx.strokeStyle = 'rgba(80,80,66,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(C.W / 2, 390, 30 + i * 24, 42 + i * 34, 0, 0, 6.29); ctx.stroke(); }
    obj5('portao', C.W / 2, C.H - 28, 2.25);
  }
  function snakeIcon(x, y, full) {
    ctx.strokeStyle = full ? '#7cd07c' : 'rgba(255,255,255,.18)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 8, y + 4); ctx.quadraticCurveTo(x - 4, y - 6, x, y); ctx.quadraticCurveTo(x + 4, y + 6, x + 8, y - 2); ctx.stroke();
    ellipse(x + 9, y - 3, 3, 2.5, full ? '#7cd07c' : 'rgba(255,255,255,.18)');
  }
  function rabluegan(x, y, k, full) {                // a esfera azul na mão da Julia
    const r = 3 + 6 * k + (full ? 2 + Math.sin(W.t * 18) * 1.5 : 0);
    const g = ctx.createRadialGradient(x, y, 1, x, y, r * (full ? 3.2 : 2.2));
    g.addColorStop(0, 'rgba(160,220,255,.9)'); g.addColorStop(0.4, 'rgba(70,150,255,.45)'); g.addColorStop(1, 'rgba(60,140,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * (full ? 3.2 : 2.2), 0, 6.29); ctx.fill();
    ellipse(x, y, r, r, '#3c8cff'); ellipse(x, y, r * 0.7, r * 0.7, '#8cc8ff'); ellipse(x, y, r * 0.35, r * 0.35, '#f0faff');
    ctx.strokeStyle = '#e6f6ff'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) { const a = W.t * 9 + i * 2.1; ctx.beginPath(); ctx.arc(x, y, r * 0.85, a, a + 0.9); ctx.stroke(); }
    if (full) for (let i = 0; i < 4; i++) { const a = hash(Math.floor(W.t * 20) + i * 7) * 6.28, d = r + 4 + hash(i + Math.floor(W.t * 20)) * 10; rect(x + Math.cos(a) * d, y + Math.sin(a) * d, 2, 2, '#e6f6ff'); }
  }
  function juliaHand() {                            // onde fica a mão da Julia (para a esfera)
    const p = W.p, foot = AY(p.ay || 0) + 8, f = p.face || 'up';
    if (f === 'right') return [p.x + 22, foot - 50];
    if (f === 'left') return [p.x - 22, foot - 50];
    if (f === 'down') return [p.x + 19, foot - 34];
    return [p.x + 16, foot - 40];
  }
  function hebiPose() {
    const b = W.boss;
    let f = Math.floor(W.t * 2) % 2, air = 0;
    if (b.phase === 'wind' || b.phase === 'cast') f = 4;
    else if (b.phase === 'back') { f = 6; air = Math.sin(Math.min(1, 1 - b.pt / Logic.C.HEBI_BACK) * Math.PI) * 30; }
    else if (b.phase === 'pele') f = 7;
    else if (b.laughT > 0) f = 5;
    else if (b.moving) f = 2 + Math.floor(W.t * 6) % 2;
    return { f, air, foot: AY(b.y) };
  }
  function drawHebi() {
    const b = W.boss, { f, air, foot } = hebiPose(), flip = b.face < 0;
    if (b.dead) { hebiFrame(6, b.x, foot, flip); return; }
    ellipse(b.x, foot + 4, 20, 6, 'rgba(0,0,0,.3)');
    if (b.phase === 'bote' || b.phase === 'bite') {   // a cobra da cintura vai dar o bote: saia de perto
      const hot = b.phase === 'bite', rr = Logic.C.BOTE_R;
      ctx.fillStyle = hot ? 'rgba(255,50,40,.45)' : `rgba(255,50,40,${0.12 + 0.12 * Math.abs(Math.sin(W.t * 14))})`;
      ctx.beginPath(); ctx.ellipse(b.x, foot, rr, rr * 0.6, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#ff3a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(b.x, foot, rr, rr * 0.6, 0, 0, 6.29); ctx.stroke();
    }
    if (b.phase === 'wind') {                        // brilho roxo na mão: vai lançar
      const hx = b.x + (flip ? -28 : 28), hy = foot - 62 - air, r = 10 + Math.sin(W.t * 30) * 3;
      ellipse(hx, hy, r + 4, r + 4, 'rgba(190,120,255,.45)'); sparkle(hx, hy, 9, '#f0dcff');
      bigText('!', b.x, foot - 122 + Math.sin(W.t * 12) * 2, 14, '#c88cff', '#2a0838');
    }
    if (b.phase === 'pele') {                        // troca de pele: lascas brancas voando
      for (let i = 0; i < 6; i++) { const a = W.t * 4 + i, d = 30 + ((W.t * 40 + i * 13) % 30); rect(b.x + Math.cos(a) * d, foot - 50 + Math.sin(a) * d * 0.7, 4, 3, '#f6f4e8'); }
    }
    hebiFrame(f, b.x, foot - air, flip);
    if (b.hurtT > 0 && Math.floor(b.hurtT * 14) % 2) { const wh = white(SPR.hebi); if (wh) { ctx.save(); ctx.translate(Math.round(b.x), Math.round(foot - air - SH + 6)); if (flip) ctx.scale(-1, 1); ctx.drawImage(wh, f * SW, 0, SW, SH, -SW / 2, 0, SW, SH); ctx.restore(); } }
    if (b.phase === 'bite') {                        // o bote: a cabeça da cobra estica até ela
      const p = W.p, dx = p.x - b.x, dy = AY(p.ay) - foot, d = Math.hypot(dx, dy) || 1, L5 = Math.min(Logic.C.BOTE_R, d);
      const hx = b.x + 20 * (flip ? -1 : 1) + dx / d * L5 * 0.8, hy = foot - 40 + dy / d * L5 * 0.8;
      ctx.strokeStyle = '#52a054'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(b.x + (flip ? -20 : 20), foot - 40); ctx.lineTo(hx, hy); ctx.stroke();
      ellipse(hx, hy, 7, 6, '#52a054'); rect(hx - 3, hy - 2, 2, 2, '#ffd628'); rect(hx + 2, hy - 2, 2, 2, '#ffd628');
    }
  }
  function drawHebiScene() {
    const b = W.boss;
    for (const pl of b.peles) obj5('pele-velha', pl.x, AY(pl.y) - 20, 1.1);
    for (const sn of b.snakes) obj5(Math.floor(W.t * 8) % 2 ? 'cobrinha1' : 'cobrinha0', sn.x, AY(sn.y) - 6, 1.4, false, Math.atan2(-sn.vy, sn.vx));
    const items = [{ y: hebiPose().foot, draw: drawHebi }, { y: AY(W.p.ay || 0), draw: () => {
      drawJulia();
      const p = W.p;
      if (p.fallT === 0 && !(p.inv > 0 && p.hurt <= 0 && Math.floor(p.inv * 12) % 2)) { const [hx, hy] = juliaHand(); rabluegan(hx, hy, p.charge, p.full); }
    } }];
    for (const sn of Logic.ringSnakes(b)) items.push({ y: AY(sn.y), draw: () => obj5(Math.floor(W.t * 8) % 2 ? 'cobrinha1' : 'cobrinha0', sn.x, AY(sn.y) - 6, 1.4, false, -(sn.a + Math.PI / 2)) });
    items.sort((a, c) => a.y - c.y).forEach(i => i.draw());
  }
  function drawBossBar() {
    const b = W.boss; if (!b) return;
    if (b.kind === 'hebi') {
      rect(0, 30, C.W, 26, 'rgba(50,30,70,.72)');
      text('HEBIZO', 62, 39, 8, '#e8d4ff');
      for (let i = 0; i < Logic.C.BOSS_HP; i++) snakeIcon(140 + i * 28, 44, i < b.hp);
      if (b.dead) return;
      const p = W.p;                                  // o Rabluegan enchendo
      rect(20, 60, C.W - 40, 16, 'rgba(10,20,50,.7)');
      rect(24, 64, (C.W - 48) * p.charge, 8, p.full ? (Math.floor(W.t * 10) % 2 ? '#bfe4ff' : '#3c8cff') : '#3c8cff');
      text('RABLUEGAN', C.W / 2, 65, 6, '#e6f6ff');
      if (p.full) bigText('ENCOSTE NELE!', C.W / 2, 92, 10, Math.floor(W.t * 8) % 2 ? '#bfe4ff' : '#ffffff', '#0a2a6a');
      else if (b.t > 1 && p.hurt <= 0 && b.phase !== 'back' && b.phase !== 'pele') bigText(document.body.classList.contains('touch') ? 'APERTE CARREGA SEM PARAR!' : 'APERTE CTRL SEM PARAR!', C.W / 2, 92, 8, Math.floor(W.t * 4) % 2 ? '#bfe4ff' : '#ffffff', '#0a2a6a');
      return;
    }
    if (b.kind === 'iwa') {
      rect(0, 30, C.W, 26, 'rgba(40,60,20,.7)');
      text('IWAASHI', 70, 39, 8, '#d8f0b0');
      for (let i = 0; i < Logic.C.BOSS_HP; i++) mountain(150 + i * 26, 43, i < b.hp);
      return;
    }
    if (b.kind === 'momo') {
      rect(0, 30, C.W, 26, 'rgba(110,30,70,.65)');
      text('MOMOHANA', 70, 39, 8, '#ffd6e8');
      for (let i = 0; i < Logic.C.BOSS_HP; i++) flower(150 + i * 26, 43, i < b.hp);
      return;
    }
    rect(0, 30, C.W, 26, 'rgba(30,20,60,.65)');
    text('YORUKAGE', 70, 39, 8, '#e8d4ff');
    for (let i = 0; i < Logic.C.BOSS_HP; i++) moon(150 + i * 26, 43, i < b.hp);
  }
  // medalha por modo, guardada no navegador
  const MEDAL = { facil: ['BRONZE', '#cd7f32'], normal: ['PRATA', '#d8d8e0'], impossivel: ['OURO', '#ffd23f'] };
  function saveMedal() {             // chamado em toda vitória de fase
    conta('venceu');
    try { const m = JSON.parse(localStorage.getItem('jn-medalhas') || '{}'); m[W.level.id === 1 ? modeId : `${modeId}-fase${W.level.id}`] = true; localStorage.setItem('jn-medalhas', JSON.stringify(m)); } catch (_) { /* ok */ }
  }
  function drawVictory(dt) {
    vicT += dt;
    if (vicT < 1.2) return;
    const k = ease((vicT - 1.2) / 0.5);
    ctx.globalAlpha = k;
    const g = ctx.createLinearGradient(0, 0, 0, C.H);
    g.addColorStop(0, 'rgba(255,122,26,.92)'); g.addColorStop(1, 'rgba(120,40,0,.95)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, C.W, C.H);
    ctx.save(); ctx.translate(C.W / 2, 300); ctx.rotate(vicT * 0.4);
    ctx.fillStyle = 'rgba(255,240,170,.18)';
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-18, -420); ctx.lineTo(18, -420); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    const sc = 2.2 - 1.2 * ease((vicT - 1.2) / 0.3);
    ctx.save(); ctx.translate(C.W / 2, 80); ctx.scale(sc, sc); bigText('VITORIA!', 0, 0, 22, '#fff8e7', '#8a3300'); ctx.restore();
    const id = W.level.id, next = PHASES[id];
    text(`FASE ${id} COMPLETA!`, C.W / 2, 112, 10, '#fff3b0');
    ctx.drawImage(SPR.ninja, C.W / 2 - SW - 50, 160 - Math.abs(Math.sin(vicT * 4)) * 6, SW * 2, SH * 2);
    // medalha
    const [nome, cor] = MEDAL[modeId], mx = C.W / 2 + 80, my = 250;
    rect(mx - 8, my - 52, 6, 30, '#c0302a'); rect(mx + 2, my - 52, 6, 30, '#1a4a9a');
    ellipse(mx, my, 30, 30, '#5a2008'); ellipse(mx, my, 27, 27, cor); ellipse(mx - 8, my - 9, 9, 6, 'rgba(255,255,255,.5)');
    sparkle(mx, my + 2, 14, '#fffbe8');
    text(nome, mx, my + 38, 8, '#fff8e7');
    for (let i = 0; i < 7; i++) { const a = hash(i * 7) * 6.28, r = 90 + hash(i) * 70, kk = (vicT * 1.5 + hash(i * 3)) % 1; sparkle(C.W / 2 + Math.cos(a) * r, 260 + Math.sin(a) * r * 0.7, 8 * Math.sin(kk * Math.PI), '#fffbe8'); }
    text(id === 1 ? 'A YORUKAGE FOI VENCIDA!' : id === 2 ? 'A MOMOHANA FOI VENCIDA!' : id === 3 ? 'O IWAASHI FOI VENCIDO!' : id === 4 ? 'A GINKAZE FOI VENCIDA!' : 'O HEBIZO FOI VENCIDO!', C.W / 2, 378, 8, '#fff8e7');
    text(next ? `FASE ${next.id} LIBERADA!` : `FASE ${id + 1} EM BREVE`, C.W / 2, 394, 7, '#ffd23f');
    ctx.globalAlpha = 1;
    if (vicT > 1.8) {
      if (next) button(`FASE ${next.id}`, 418, () => { choosePhase(next.id); startPhase(startFrom()); }, true);
      button('JOGAR DE NOVO', next ? 470 : 424, () => startPhase(startFrom()), !next);
      button('MENU', next ? 522 : 478, toTitle);
    }
    tapAny = false;
  }

  // ---------- fase 4: amarrada no tronco (lógica em src/tronco.js) ----------
  // recortes de arte/fase4-objetos.png (gerado por arte/sprite_fase4.py; folha alinhada embaixo, 172 de altura)
  const OBJ4 = { tronco: [0, 56, 172], corda: [56, 64, 9], rompida: [120, 64, 20], lamen: [184, 32, 26] };
  function obj4(name, x, y, sc, alpha) {           // desenha pelo canto de cima
    const [sx, w, h] = OBJ4[name], k = sc || 1;
    if (alpha != null) ctx.globalAlpha = alpha;
    ctx.drawImage(SPR.obj4, sx, 172 - h, w, h, Math.round(x), Math.round(y), w * k, h * k);
    ctx.globalAlpha = 1;
  }
  // Ginkaze: 0 parada, 1-2 torcendo, 3 rindo, 4 nervosa, 5 triste, 6 entrega o lamen; caída à parte (104x64)
  function ginFrame(f, cx, foot) { ctx.drawImage(SPR.gin, f * SW, 0, SW, SH, Math.round(cx - SW / 2), Math.round(foot - 100), SW, SH); }
  function ginCaida(cx, foot) { ctx.drawImage(SPR.gin, 7 * SW, 40, 104, 64, Math.round(cx - 52), Math.round(foot - 58), 104, 64); }
  // Julia: 0 amarrada (séria), 1 força, 2 aflita, 3 solta
  function julFrame(f, x, y) { ctx.drawImage(SPR.amarrada, f * SW, 0, SW, SH, Math.round(x), Math.round(y), SW, SH); }
  const TR = { JX: C.W / 2 - SW / 2, JY: 364, GX: 292, GF: 332, ROPE: [58, 68, 80, 90], INTRO: 6.4, OUTRO: 5.0 };
  const TNOTE = [62, 63, 67, 69, 70, 74, 75, 79, 81];

  function startTronco() {
    const g = Tronco.newGame(modeId, (Math.random() * 1e9) >>> 0);
    W = { tronco: true, level: PHASES[phaseIdx], checkpoint: 0, t: 0, g, sub: 'intro', st: 0,
      okT: 0, errT: 0, laughT: 0, laughSfx: 0, fly: [], gx: TR.GX };
    state = 'play'; tapAny = false; presses.length = 0; jumpBuffer = 0;
    puffs.length = 0; sparks.length = 0; popups.length = 0; shake = 0; flash = 0; banner = null; helpT = 0;
    musicTrack('boss');
  }
  function troncoBegin() {                          // fim da captura: começa a sequência
    W.sub = 'play'; W.st = 0; presses.length = 0;
    banner = { text: 'FASE 4: SOLTE-SE!', t: 1.6 }; helpT = 2;
    musicTrack('tronco');
  }
  function troncoWin() {                            // depois da Ginkaze cair: VITÓRIA
    musicStop(); sfx('win'); state = 'victory'; vicT = 0; tapAny = false; saveMedal(); unlockNext(W.level.id);
  }
  function okNote(pos) {
    if (muted) return;
    const a = audio(); if (!a) return;
    tone(a, midi(TNOTE[Math.min(pos - 1, TNOTE.length - 1)] + 12), 0.09, 'square', null, a.currentTime + 0.01);
  }
  function snapSound() {
    if (muted) return;
    const a = audio(); if (!a) return;
    const t = a.currentTime + 0.01; noise(a, 0.18, t, 3200); tone(a, 900, 0.12, 'square', 260, t);
  }
  function troncoEvents(evs) {
    const g = W.g;
    for (const e of evs) {
      if (e.kind === 'ok') { okNote(e.pos); W.okT = 0.16; }
      else if (e.kind === 'round') {
        if (g.phase !== 'win') popups.push({ text: 'BOA!', x: C.W / 2, y: 160, t: 0.7 });
        sfx('brilho');
      } else if (e.kind === 'rope') {
        snapSound(); shake = 0.15;
        W.fly.push({ dy: TR.ROPE[e.left], t: 0 });
        popups.push({ text: 'TEC!', x: C.W / 2 + 54, y: TR.JY + TR.ROPE[e.left] - 10, t: 0.8 });
      } else if (e.kind === 'error') {
        sfx('hit'); W.laughSfx = 0.22; shake = 0.25;   // a risada vem logo depois (pelo relógio do jogo)
        W.errT = 0.9; W.laughT = 1.1;
        banner = { text: e.reason === 'time' ? 'O TEMPO ACABOU!' : 'TECLA ERRADA!', t: 1 };
        popups.push({ text: 'HA HA!', x: W.gx, y: TR.GF - 120, t: 1 });
      } else if (e.kind === 'lose') {
        sfx('dead'); musicStop(); state = 'dead'; deadT = 0; tapAny = false; conta('perdeu');
        W.laughSfx = 0; popups.length = 0; jumpBuffer = 0; presses.length = 0;
      } else if (e.kind === 'free') {
        W.sub = 'outro'; W.st = 0; musicStop(); sfx('puf'); flash = 0.4; shake = 0.3;
        smokeBurst(C.W / 2, TR.JY + 60, 34, 0.9);
        for (let i = 0; i < g.ropes; i++) W.fly.push({ dy: TR.ROPE[i], t: 0 });
      }
    }
  }
  function troncoUpdate(dt) {
    const w = W, g = w.g;
    w.t += dt; w.st += dt;
    w.okT = Math.max(0, w.okT - dt); w.errT = Math.max(0, w.errT - dt); w.laughT = Math.max(0, w.laughT - dt);
    if (w.laughSfx > 0) { w.laughSfx -= dt; if (w.laughSfx <= 0) sfx('risada'); }
    for (const f of w.fly) f.t += dt;
    w.fly = w.fly.filter(f => f.t < 0.8);
    if (w.sub === 'intro') {
      const t = w.st;
      if (once('x', t, 1.45, dt)) sfx('blink');
      if (once('x', t, 2.0, dt)) { sfx('puf'); smokeBurst(TR.GX, TR.GF - 50, 18, 0.6); }
      if (once('x', t, 2.25, dt)) sfx('throw');
      if (once('x', t, 2.75, dt)) { sfx('puf'); smokeBurst(C.W / 2, TR.JY + 60, 16, 0.5); shake = 0.15; }
      for (let i = 0; i < 4; i++) if (once('x', t, 2.95 + i * 0.3, dt)) sfx('toc');
      if (once('x', t, 4.3, dt)) sfx('risada');
      if ((tapAny && t > 0.3) || t >= TR.INTRO) troncoBegin();
      presses.length = 0;
    } else if (w.sub === 'play') {
      for (const k of presses.splice(0)) { troncoEvents(Tronco.press(g, k)); if (state !== 'play' || w.sub !== 'play') break; }
      if (state === 'play' && w.sub === 'play') troncoEvents(Tronco.step(g, dt));
      music.tempo = 1 - 0.28 * g.round / g.mode.rounds;   // a música acelera junto
    } else if (w.sub === 'outro') {
      const t = w.st;
      presses.length = 0;
      if (once('x', t, 0.15, dt)) { popups.push({ text: 'NAO!', x: w.gx, y: TR.GF - 120, t: 1.1 }); }
      if (once('x', t, 0.4, dt)) sfx('triste');
      if (once('x', t, 2.4, dt)) { sfx('lamen'); for (let i = 0; i < 10; i++) sparks.push({ x: 222, y: 340, vx: (Math.random() - .5) * 200, vy: -Math.random() * 220, life: 0.6 }); }
      if (once('x', t, 3.3, dt)) { sfx('ponte'); shake = 0.3; smokeBurst(w.gx, TR.GF - 10, 14, 0.5); }
      if (t > 1.3 && t < 2.3) w.gx = TR.GX + (246 - TR.GX) * ease((t - 1.3) / 1.0);   // vai até a Julia com o prato
      if ((tapAny && t > 1.2) || t >= TR.OUTRO) troncoWin();
    }
    tapAny = false;
  }

  // clareira no fim da tarde, neblina prateada
  function drawClearing() {
    let g = ctx.createLinearGradient(0, 0, 0, 230);
    g.addColorStop(0, '#6a5aa0'); g.addColorStop(1, '#ffae5e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, C.W, 230);
    g = ctx.createLinearGradient(0, 230, 0, C.H);
    g.addColorStop(0, '#78a860'); g.addColorStop(1, '#4e8040');
    ctx.fillStyle = g; ctx.fillRect(0, 230, C.W, C.H - 230);
    for (let i = 0; i < 9; i++) {                    // pinheiros ao fundo
      const x = i * 46 - 10, top = 120 + (i % 3) * 22;
      ctx.fillStyle = '#2e4a46'; ctx.beginPath(); ctx.moveTo(x, 240); ctx.lineTo(x + 30, top); ctx.lineTo(x + 60, 240); ctx.fill();
      ctx.fillStyle = '#3a5c52'; ctx.beginPath(); ctx.moveTo(x + 10, 240); ctx.lineTo(x + 30, top + 30); ctx.lineTo(x + 50, 240); ctx.fill();
    }
    for (let i = 0; i < 70; i++) {                   // tufos de grama
      const x = hash(i * 13) * C.W, y = 250 + hash(i * 7 + 3) * 380;
      rect(x, y - 6, 2, 6, '#467c3c'); rect(x + 3, y - 4, 1, 4, '#96c864');
    }
    const t = W.t;
    for (const [y, a, v] of [[244, 0.35, 6], [300, 0.22, -4], [520, 0.2, 5]]) {   // neblina andando devagar
      ctx.globalAlpha = a; ellipse(C.W / 2 + Math.sin(t * 0.3) * v * 4, y, 300, 18, '#e2e8f4'); ctx.globalAlpha = 1;
    }
  }
  function keyIcon(k, cx, cy, r, col) {
    ctx.fillStyle = col; ctx.beginPath();
    if (k === 'A') { ctx.arc(cx, cy, r, 0, 6.29); ctx.fill(); return; }
    const P = { R: [[-1, -1], [1, 0], [-1, 1]], L: [[1, -1], [-1, 0], [1, 1]], U: [[-1, 1], [0, -1], [1, 1]], D: [[-1, -1], [0, 1], [1, -1]] }[k];
    ctx.moveTo(cx + P[0][0] * r, cy + P[0][1] * r); ctx.lineTo(cx + P[1][0] * r, cy + P[1][1] * r); ctx.lineTo(cx + P[2][0] * r, cy + P[2][1] * r);
    ctx.closePath(); ctx.fill();
  }
  function ropeIcon(x, y, full) {
    rect(x - 10, y - 3, 20, 6, full ? '#b4a078' : 'rgba(255,255,255,.18)');
    if (full) for (let i = 0; i < 5; i++) rect(x - 9 + i * 4, y - 3, 2, 6, '#82704e');
  }
  function drawTroncoHUD() {
    const g = W.g, touch = document.body.classList.contains('touch');
    rect(0, 0, C.W, 30, 'rgba(60,20,0,.45)');
    for (let i = 0; i < Math.max(g.lives, 0); i++) heart(8 + i * 18, 8, '#ff4d3a');
    text(Logic.MODES[modeId].name, C.W / 2, 10, 8, '#fff3b0');
    rect(0, 30, C.W, 26, 'rgba(30,50,70,.72)');
    text('GINKAZE', 70, 39, 8, '#d6f2ef');
    for (let i = 0; i < Tronco.C.ROPES; i++) ropeIcon(150 + i * 28, 43, i < g.ropes);
    text(`${Math.min(g.round + 1, g.mode.rounds)}/${g.mode.rounds}`, C.W - 12, 39, 8, '#fff3b0', 'right');   // rodada (embaixo dos botões de som/pausa não dá)
    if (W.sub !== 'play') return;
    // a sequência pedida: feitas em amarelo, a da vez com borda branca, o erro em vermelho
    const n = g.seq.length, gap = 6, s = Math.min(44, Math.floor((300 - (n - 1) * gap) / n));
    const tot = n * s + (n - 1) * gap, x0 = C.W / 2 - tot / 2, y = 74;
    rect(16, 64, C.W - 32, s + 34, 'rgba(20,22,40,.78)');
    for (let i = 0; i < n; i++) {
      const x = x0 + i * (s + gap), done = i < g.pos, cur = i === g.pos && g.phase === 'play', bad = W.errT > 0 && i === g.pos;
      if (cur) rect(x - 3, y - 3, s + 6, s + 6, Math.floor(W.t * 8) % 2 ? '#fff8e7' : '#ffd23f');
      rect(x, y, s, s, bad ? '#ff4d3a' : done ? '#ffd23f' : '#3c4060');
      const k = g.seq[i];
      keyIcon(k, x + s / 2, y + s / 2, s * 0.3, k === 'A' ? (done ? '#c84a00' : '#ff8c1e') : done ? '#5a2008' : '#fff8e7');
    }
    const frac = g.phase === 'play' ? g.left / g.limit : g.phase === 'gap' && W.errT > 0 ? 0 : 1;
    rect(30, y + s + 10, 300, 6, '#3c4060');
    rect(30, y + s + 10, 300 * frac, 6, frac < 0.3 ? '#ff4d3a' : '#ff8c1e');
    if (g.round === 0 && g.seq.includes('A') && W.errT <= 0) text(touch ? 'BOLA = BOTAO ACAO' : 'BOLA = CTRL', C.W / 2, y + s + 24, 7, '#ffd9a8');
  }
  function drawTroncoScene() {
    const w = W, g = w.g, t = w.st, JX = TR.JX, JY = TR.JY, foot = JY + 102;
    const intro = w.sub === 'intro', outro = w.sub === 'outro';
    ellipse(C.W / 2, foot + 2, 38, 8, 'rgba(0,0,0,.25)');
    obj4('tronco', C.W / 2 - 28, foot - 166);
    // ---- Julia ----
    if (intro && t < 2.75) {                          // chega correndo de lado e para no tronco
      const x = t < 1.3 ? -30 + (C.W / 2 + 30) * (t / 1.3) : C.W / 2;
      const f = t < 1.3 ? 4 + Math.floor(t * 12) % 4 : 4;
      ellipse(x, foot + 2, 16, 5, 'rgba(0,0,0,.3)');
      ctx.drawImage(SPR.lados, f * SW, 0, SW, SH, Math.round(x - SW / 2), foot - 100, SW, SH);
      if (t > 1.45) bigText('!', x + 4, JY - 14 + Math.sin(t * 20) * 2, 16, '#ff4d3a', '#fff8e7');
    } else if (outro) {                               // solta: pula de alegria
      const hop = Math.abs(Math.sin(t * 6)) * (t < 2 ? 16 : 6);
      julFrame(3, JX, JY - hop);
    } else {
      let f = 0, dx = 0;
      if (intro) f = 2;
      else if (w.errT > 0) { f = 2; dx = Math.sin(w.t * 50) * 2; }
      else if (w.okT > 0) { f = 1; dx = (Math.floor(w.t * 40) % 2 ? 2 : -2); }
      julFrame(f, JX + dx, JY);
      const n = intro ? Math.max(0, Math.min(4, Math.floor((t - 2.95) / 0.3) + 1)) : g.ropes;
      for (let i = 0; i < n; i++) obj4('corda', JX + dx, JY + TR.ROPE[i]);
      if (w.errT > 0 && !intro) {                     // a corda aperta (vermelho piscando)
        ctx.globalAlpha = 0.35 * (Math.floor(w.t * 12) % 2);
        for (let i = 0; i < n; i++) rect(JX + 2, JY + TR.ROPE[i] + 1, 60, 7, '#ff4d3a');
        ctx.globalAlpha = 1;
      }
    }
    for (const f of w.fly) obj4('rompida', JX + (f.t * 30), JY + f.dy + f.t * 60, 1, Math.max(0, 1 - f.t / 0.8));
    // ---- Ginkaze ----
    const GX = w.gx, GF = TR.GF;
    if (intro) {
      if (t > 1.5 && t < 2.2) {                      // redemoinho de vento: ela chega nele
        const k = (t - 1.5) / 0.7;
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = `rgba(200,240,236,${0.7 - i * 0.15})`; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(GX, GF - 50, 14 + i * 12 + k * 10, t * 9 + i, t * 9 + i + 4); ctx.stroke();
        }
      }
      if (t >= 2.0) {
        ellipse(GX, GF + 2, 18, 5, 'rgba(0,0,0,.3)');
        ginFrame(t > 4.2 ? 3 : t > 2.2 && t < 2.8 ? 6 : 0, GX, GF);
      }
      if (t > 2.2 && t < 2.8) {                      // joga a corda
        const k = Math.min(1, (t - 2.2) / 0.5), x0 = GX - 24, y0 = GF - 66, x1 = C.W / 2, y1 = JY + 70;
        ctx.strokeStyle = '#b4a078'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo((x0 + x1) / 2, y0 - 40, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); ctx.stroke();
      }
      if (t > 4.2) {
        bigText('SOLTE-SE', C.W / 2, 168, 14, '#fff8e7', '#2a3a52');
        bigText('SE PUDER!', C.W / 2, 194, 14, '#fff8e7', '#2a3a52');
      }
      if (t > 0.5 && Math.floor(t * 2) % 2) text('toque para pular', C.W / 2, 500, 7, '#fff3b0');
      return;
    }
    if (outro) {
      if (t >= 3.3) {                                 // caída no chão, com estrelinhas
        ginCaida(GX, GF);
        for (let i = 0; i < 3; i++) { const a = w.t * 6 + i * 2.1; rect(GX - 30 + Math.cos(a) * 16, GF - 40 + Math.sin(a) * 5, 4, 4, '#fff3b0'); }
      } else {
        ellipse(GX, GF + 2, 18, 5, 'rgba(0,0,0,.3)');
        ginFrame(t < 1.3 ? 5 : 6, GX, GF);
      }
      if (t > 2.3) {                                  // o lamen: sai da mão dela e para na frente da Julia
        const k = ease((t - 2.3) / 0.6), lx = GX - 30 + (C.W / 2 + 22 - (GX - 30)) * k, ly = GF - 70 + (JY + 54 - (GF - 70)) * k;
        ctx.globalAlpha = 0.25 + 0.15 * Math.sin(w.t * 6); ellipse(lx + 32, ly + 24, 34, 26, '#fff3b0'); ctx.globalAlpha = 1;
        obj4('lamen', lx, ly, 2);
        for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.5; rect(lx + 18 + i * 12, ly - 8 - ((w.t * 20 + i * 7) % 16), 2, 6, '#ffffff'); ctx.globalAlpha = 1; }
        if (t > 2.6) bigText('LAMEN!', C.W / 2, 150, 14, '#ffd23f', '#5a2008');
      }
      return;
    }
    let f = 0, bob = Math.sin(w.t * 3) * 1.5;
    if (w.laughT > 0) { f = 3; bob = Math.abs(Math.sin(w.t * 18)) * -3; }
    else if (Tronco.nearEnd(g) && g.round < g.mode.rounds) { f = 4; bob = Math.sin(w.t * 30) * 1; }
    else if (g.phase === 'play' && g.left / g.limit < 0.45) { f = Math.floor(w.t * 4) % 2 ? 1 : 2; bob = -Math.abs(Math.sin(w.t * 8)) * 4; }
    ellipse(GX, GF + 2, 18, 5, 'rgba(0,0,0,.3)');
    ginFrame(f, GX, GF + bob);
  }
  function troncoFrame(dt) {
    if (state === 'play') troncoUpdate(dt);
    else W.t += dt;
    jumpBuffer = Math.max(0, jumpBuffer - dt);
    drawClearing();
    drawTroncoScene();
    drawSmoke(state === 'play' || state === 'victory' ? dt : 0);
    drawSparks(state === 'play' ? dt : 0);
    if (flash > 0) { flash -= dt; ctx.globalAlpha = Math.max(0, flash * 2); rect(0, 0, C.W, C.H, '#fff3b0'); ctx.globalAlpha = 1; }
    if (W.sub !== 'intro') drawTroncoHUD();
    if (state === 'play') { drawBanner(dt); if (helpT > 0 && W.sub === 'play') {   // COMO JOGAR: 2 s; apertou qualquer coisa, some na hora (regra do Helder)
      if (keys.left || keys.right || keys.up || keys.down || keys.duck || jumpBuffer > 0) helpT = Math.min(helpT, 0.2);
      helpT -= dt; drawHelp(250, Math.min(1, helpT * 4));
    } }
    if (state === 'pause') {
      rect(0, 0, C.W, C.H, 'rgba(60,20,0,.55)'); text('PAUSA', C.W / 2, 240, 16, '#fff8e7');
      button('CONTINUAR', 290, togglePause, true);
      button('MENU', 350, toTitle);
      drawHelp(420, 1);
    }
    if (state === 'dead') drawDead(dt);
    if (state === 'victory') drawVictory(dt);
    setArenaButtons('tronco');
  }

  // ---------- fase 5: o fim do jogo (um toque avança) ----------
  // 1) os ex-chefes aparecem e prendem o Hebizō na jaula → 2) as bolas pretas saem deles e voltam para o
  // Hebizō: viram os amigos de novo → 3) a Julia volta a ser ela mesma ali (a transformação do começo, ao
  // contrário) → 4) os 5 comendo lamen, como no começo → 5) FIM e o recado (história nova, 2026-11-30)
  const FIN = { jaula: 6.2, cura: 5.0, volta: 8.4, lamen: 7.0 };
  const FX = 180, FF = 330;                          // a jaula no meio da arena (pé)
  let fin = null;
  function startFinal() {
    const b = W.boss;
    musicStop(); sfx('win'); shake = 0.4; flash = 0.6;
    popups.length = 0; sparks.length = 0;
    smokeBurst(b.x, AY(b.y) - 50, 30, 0.8);
    fin = { part: 'jaula', t: 0, bx: b.x, bfoot: AY(b.y) };
    state = 'final'; tapAny = false; jumpBuffer = 0; saveMedal(); unlockNext(W.level.id);
  }
  function finNext() {
    const order = ['jaula', 'cura', 'volta', 'lamen', 'fim'];
    fin.part = order[order.indexOf(fin.part) + 1]; fin.t = 0; tapAny = false; puffs.length = 0; popups.length = 0; flash = 0.35;
    if (fin.part === 'lamen') musicTrack('fim');
    if (fin.part === 'cura' || fin.part === 'volta') musicStop();
    if (fin.part === 'fim') {
      sfx('win'); musicTrack('fim');
      if (window.Convite) window.Convite.mostra(() => state === 'final' && !!fin && fin.part === 'fim');
    }
  }
  const EX = [                                       // os ex-chefes: sprite, quadro e lugar em volta da jaula
    { img: () => SPR.yoru, f: 0, dx: -112, dy: 34, at: 0.8 }, { img: () => SPR.momo, f: 0, dx: 112, dy: 34, at: 1.3 },
    { img: () => SPR.iwa, f: 0, dx: -78, dy: -58, at: 1.8 }, { img: () => SPR.gin, f: 0, dx: 78, dy: -58, at: 2.3 }];
  function finJaula(t, dt) {
    drawHebiArena();
    const cx = C.W / 2, foot = 330, k0 = ease(t / 0.6);
    const bx = fin.bx + (cx - fin.bx) * k0, bf = fin.bfoot + (foot - fin.bfoot) * k0;
    const caged = t >= 3.7, sc = 1.3;
    const landY = bf - 116 * sc / 2 + 8, cageY = t < 3.2 ? -200 : t < 3.7 ? landY - (1 - ease((t - 3.2) / 0.5)) * 520 : landY;
    const items = [];
    for (const e of EX) {
      if (once('ex', t, e.at, dt)) { sfx('puf'); smokeBurst(cx + e.dx, bf + e.dy - 50, 16, 0.6); }
      if (t < e.at) continue;
      const ex = cx + e.dx, ef = bf + e.dy, hop = t > 3.0 && t < 3.8 ? Math.abs(Math.sin((t - 3.0) * 8)) * 6 : Math.abs(Math.sin(t * 3 + e.at)) * 2;
      items.push({ y: ef, draw: () => {
        ellipse(ex, ef + 2, 16, 5, 'rgba(0,0,0,.3)');
        ctx.drawImage(e.img(), e.f * SW, 0, SW, SH, Math.round(ex - SW / 2), Math.round(ef - SH + 6 - hop), SW, SH);
        if (t >= 3.0 && t < 3.9) {                   // seguram a corda que baixa a jaula
          ctx.strokeStyle = '#b4a078'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ex, ef - 70 - hop); ctx.lineTo(bx + (e.dx > 0 ? 40 : -40), cageY - 50); ctx.stroke();
        }
      } });
    }
    items.push({ y: bf, draw: () => {
      ellipse(bx, bf + 4, 20, 6, 'rgba(0,0,0,.3)');
      hebiFrame(caged ? 8 : 6, bx + (caged ? Math.sin(t * 28) * 1.5 : 0), bf, false);
      obj5('jaula', bx, cageY, sc);
    } });
    items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
    if (once('clang', t, 3.7, dt)) { sfx('clang'); shake = 0.4; smokeBurst(bx, bf, 14, 0.5); popups.push({ text: 'CLANG!', x: bx, y: bf - 170, t: 1 }); }
    // a Julia na frente, comemorando
    const jh = Math.abs(Math.sin(t * 5)) * 8;
    ellipse(cx, 590, 18, 5, 'rgba(0,0,0,.3)');
    ctx.drawImage(SPR.ninja, Math.round(cx - SW / 2), Math.round(590 - SH + 6 - jh), SW, SH);
    if (t > 4.1) {
      const k = Math.min(1, (t - 4.1) / 0.25);
      ctx.save(); ctx.translate(cx, 120); ctx.scale(2 - k, 2 - k); ctx.globalAlpha = k; bigText('PRESO!', 0, 0, 20, '#fff8e7', '#3a1a5a'); ctx.restore(); ctx.globalAlpha = 1;
      for (let i = 0; i < 6; i++) { const a = hash(i * 5) * 6.28, r = 80 + hash(i) * 60, kk = (t * 1.6 + hash(i * 3)) % 1; sparkle(cx + Math.cos(a) * r, 300 + Math.sin(a) * r * 0.7, 8 * Math.sin(kk * Math.PI)); }
    }
    drawSmoke(dt);
  }
  // barraca de lamen à noite; julia = quadro da Julia sentada (null = cadeira vazia)
  function lamenScene(t, julia) {
    let g = ctx.createLinearGradient(0, 0, 0, C.H);
    g.addColorStop(0, '#1e1c46'); g.addColorStop(1, '#3c2c5a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, C.W, C.H);
    for (let i = 0; i < 34; i++) { const x = hash(i * 97) * C.W, y = hash(i * 53) * 190; rect(x, y, 2, 2, Math.floor(t * 2 + i) % 5 ? '#fff6c8' : '#9a96c8'); }
    ellipse(300, 70, 20, 20, '#fff3c8'); ellipse(308, 64, 18, 18, '#1e1c46');                      // lua
    rect(0, 560, C.W, 80, '#463628');
    for (const lx of [9, 350]) { const gg = ctx.createRadialGradient(lx, 270, 2, lx, 270, 70); gg.addColorStop(0, 'rgba(255,170,80,.45)'); gg.addColorStop(1, 'rgba(255,170,80,0)'); ctx.fillStyle = gg; ctx.fillRect(lx - 70, 200, 140, 140); }
    const by = 200, balc = by + 180;
    fim5('barraca', 0, by, 1.5);
    const sit = (img, sx, sy, cx, sc, bob) => {        // sentado: só da cintura para cima aparece
      const h = 74; ctx.drawImage(img, sx, sy, SW, h, Math.round(cx - SW * sc / 2), Math.round(balc - h * sc + 6 - bob), SW * sc, h * sc);
    };
    // os amigos, de volta: de boca aberta (susto) vendo quanto lamen a Julia come (pedido do Helder)
    [46, 104, 270, 324].forEach((cx, i) => {
      sit(SPR.amigos, (7 + i) * SW, 0, cx, 1.2, Math.abs(Math.sin(t * 3 + i)) * 1.5);
      const k = (t * 0.7 + i * 0.37) % 1;              // um "!" de espanto de vez em quando
      if (k < 0.35) bigText('!', cx + 12, 284 - Math.sin(k / 0.35 * Math.PI) * 8, 10, '#ff5a4a', '#fff8e7');
    });
    if (julia != null) sit(SPR.amigos, (4 + julia) * SW, 0, 182, 1.5, 0);   // a Julia normal comendo (0..2)
    ctx.drawImage(SPR.fim5, 0, 120, 240, 60, 0, balc, 360, 90);                                // o balcão por cima
    for (const [cx, n] of [[80, 3], [140, 2], [300, 3]]) for (let k = 0; k < n; k++) fim5('vazio', cx - 18, balc - 22 - k * 9, 2);   // potes dos outros
    return balc;
  }
  function finLamen(t, dt) {
    const loop = 1.4, ph = t % loop, n = Math.floor(t / loop);
    const frame = ph < 0.6 ? 0 : ph < 1.0 ? 1 : 2;
    const balc = lamenScene(t, frame);
    const bowls = 6 + n;                              // a pilha da Julia cresce a cada pote
    for (let k = 0; k < bowls; k++) fim5('vazio', 214 + (k >= 9 ? 16 : 0), balc - 22 - (k % 9) * 9, 2);
    if (frame !== 0) {                                // o pote cheio na frente dela, com vapor
      fim5('cheio', 164, balc - 22, 2);
      for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.5; rect(170 + i * 10, balc - 36 - ((t * 24 + i * 7) % 18), 2, 6, '#ffffff'); ctx.globalAlpha = 1; }
    }
    if (t > dt && Math.floor(t / loop) !== Math.floor((t - dt) / loop)) sfx('lamen');   // mais um pote vazio
    if (frame === 2) for (let i = 0; i < 3; i++) {   // coraçõezinhos subindo
      const k = (ph - 1.0) / 0.4, x = 150 + i * 30, y = balc - 150 - k * 40 - i * 6;
      ctx.globalAlpha = Math.max(0, 1 - k); heart(x, y, '#ff6a8a'); ctx.globalAlpha = 1;
    }
  }
  function cageScene(t, amigo) {                    // a arena com o Hebizō preso e os 4 em volta (ninjas ou já amigos)
    drawHebiArena();
    const items = [{ y: FF, draw: () => { ellipse(FX, FF + 4, 20, 6, 'rgba(0,0,0,.3)'); hebiFrame(8, FX + Math.sin(t * 28) * 1.5, FF, false); obj5('jaula', FX, FF - 116 * 1.3 / 2 + 8, 1.3); } }];
    EX.forEach((e, i) => {
      const ex = FX + e.dx, ef = FF + e.dy, ok = amigo(i), hop = ok ? Math.abs(Math.sin(t * 6 + i)) * 5 : 0;
      items.push({ y: ef, draw: () => {
        ellipse(ex, ef + 2, 16, 5, 'rgba(0,0,0,.3)');
        if (ok) ctx.drawImage(SPR.amigos, i * SW, 0, SW, SH, Math.round(ex - SW / 2), Math.round(ef - SH + 6 - hop), SW, SH);
        else ctx.drawImage(e.img(), e.f * SW, 0, SW, SH, Math.round(ex - SW / 2), Math.round(ef - SH + 6), SW, SH);
      } });
    });
    items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
  }
  function finCura(t, dt) {                          // as bolas pretas saem deles e voltam para o Hebizō
    const T0 = 0.6, GAP = 0.55, FLY = 0.5;
    cageScene(t, i => t >= T0 + i * GAP);
    EX.forEach((e, i) => {
      const ts = T0 + i * GAP, ex = FX + e.dx, ey = FF + e.dy - 70;
      if (once('x', t, ts, dt)) { sfx('puf'); smokeBurst(ex, ey + 20, 16, 0.55); flash = 0.15; }
      if (t >= ts && t < ts + FLY) {                 // a bola preta voando de volta para a jaula
        const k = (t - ts) / FLY, bx = ex + (FX - ex) * k, by = ey + (FF - 70 - ey) * k - Math.sin(k * Math.PI) * 60;
        ellipse(bx, by, 13, 13, 'rgba(120,60,170,.35)'); ellipse(bx, by, 8, 8, '#160a1e'); ellipse(bx - 2, by - 3, 2.5, 2.5, '#7a4aa0');
      }
      if (once('x', t, ts + FLY, dt)) { sfx('nhac'); shake = 0.15; smokeBurst(FX, FF - 70, 8, 0.4, ROXO); if (i === 0) popups.push({ text: 'NAAAO!', x: FX, y: FF - 180, t: 1.2 }); }
    });
    const cx = C.W / 2, jh = Math.abs(Math.sin(t * 5)) * 8;   // a Julia na frente, comemorando
    ellipse(cx, 590, 18, 5, 'rgba(0,0,0,.3)');
    ctx.drawImage(SPR.ninja, Math.round(cx - SW / 2), Math.round(590 - SH + 6 - jh), SW, SH);
    if (t > T0 + 3 * GAP + FLY + 0.2) {
      if (once('x', t, T0 + 3 * GAP + FLY + 0.2, dt)) sfx('feliz');
      const k = Math.min(1, (t - (T0 + 3 * GAP + FLY + 0.2)) / 0.25);
      ctx.save(); ctx.translate(cx, 120); ctx.scale(2 - k, 2 - k); ctx.globalAlpha = k; bigText('AMIGOS DE VOLTA!', 0, 0, 14, '#fff8e7', '#8a3300'); ctx.restore(); ctx.globalAlpha = 1;
    }
    drawSmoke(dt);
  }
  function finVolta(t, dt) {
    cageScene(t + 9, () => true);                      // nas ruínas, com os amigos olhando; escurece em volta
    ctx.fillStyle = `rgba(14,10,30,${Math.min(0.75, t * 1.4)})`; ctx.fillRect(0, 0, C.W, C.H);
    transformCore(t, dt, { from: { img: SPR.ninja, sx: 0, sy: 0 }, to: { img: SPR.fim5, sx: FIM5.sorri[0], sy: 76 },
      enter: k => 382 - 122 * ease(k) });             // anda até o meio
    if (t >= 4.1 && t < 4.9) {                         // a bandana some num brilho
      const k = (t - 4.1) / 0.8; sparkle(C.W / 2, 300 - k * 30, 26 * Math.sin(k * Math.PI), '#bfe4ff');
    }
    if (t >= 5.2) {                                    // a Julia normal sorri para a tela
      if (once('sorri', t, 5.2, dt)) sfx('feliz');
      for (let i = 0; i < 5; i++) { const kk = (t * 1.3 + i * 0.2) % 1; ctx.globalAlpha = 1 - kk; heart(C.W / 2 - 70 + i * 32, 250 - kk * 60, i % 2 ? '#ff6a8a' : '#ffd23f'); ctx.globalAlpha = 1; }
    }
  }
  function finFim(t, dt) {
    const g = ctx.createLinearGradient(0, 0, 0, C.H);
    g.addColorStop(0, '#ff7a1a'); g.addColorStop(1, '#7a2c00');
    ctx.fillStyle = g; ctx.fillRect(0, 0, C.W, C.H);
    ctx.save(); ctx.translate(C.W / 2, 260); ctx.rotate(t * 0.3); ctx.fillStyle = 'rgba(255,240,170,.16)';
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-18, -460); ctx.lineTo(18, -460); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    const sc = 2.4 - 1.4 * ease(t / 0.35);
    ctx.save(); ctx.translate(C.W / 2, 70); ctx.scale(sc, sc); bigText('FIM', 0, 0, 30, '#fff8e7', '#8a3300'); ctx.restore();
    const hop = Math.abs(Math.sin(t * 3)) * 6;
    [36, 88, 272, 324].forEach((x, i) => {            // os 4 amigos junto com ela
      const h = Math.abs(Math.sin(t * 3 + i * 0.8)) * 5;
      ctx.drawImage(SPR.amigos, i * SW, 0, SW, SH, Math.round(x - SW / 2), Math.round(222 - h), SW, SH);
    });
    ctx.drawImage(SPR.fim5, FIM5.sorri[0], 76, SW, SH, C.W / 2 - SW, 112 - hop, SW * 2, SH * 2);
    for (let i = 0; i < 7; i++) { const a = hash(i * 7) * 6.28, r = 100 + hash(i) * 50, kk = (t * 1.5 + hash(i * 3)) % 1; sparkle(C.W / 2 + Math.cos(a) * r, 220 + Math.sin(a) * r * 0.7, 8 * Math.sin(kk * Math.PI)); }
    const k = ease((t - 0.5) / 0.5);
    ctx.globalAlpha = Math.max(0, k);
    rect(0, 336, C.W, 62, 'rgba(60,20,0,.55)');
    text('OBRIGADO POR AJUDAR A JULIA', C.W / 2, 346, 9, '#fff8e7');
    text('EM SUA JORNADA!', C.W / 2, 370, 9, '#ffd23f');
    const [nome, cor] = MEDAL[modeId];
    ellipse(70, 430, 18, 18, '#5a2008'); ellipse(70, 430, 16, 16, cor); sparkle(70, 431, 9, '#fffbe8');
    text(`MEDALHA DE ${nome}`, 200, 426, 7, '#fff8e7');
    ctx.globalAlpha = 1;
    if (t > 1.4) {
      button('JOGAR DE NOVO', 470, () => { fin = null; startPhase(0); }, true);
      button('MENU', 524, () => { fin = null; toTitle(); });
    }
  }
  function drawFinal(dt) {
    if (!fin) { toTitle(); return; }
    fin.t += dt;
    const t = fin.t;
    if (fin.part === 'jaula') finJaula(t, dt);
    else if (fin.part === 'cura') finCura(t, dt);
    else if (fin.part === 'lamen') finLamen(t, dt);
    else if (fin.part === 'volta') finVolta(t, dt);
    else finFim(t, dt);
    drawSparks(dt);
    if (flash > 0) { flash -= dt; ctx.globalAlpha = Math.max(0, flash * 2); rect(0, 0, C.W, C.H, '#fff3b0'); ctx.globalAlpha = 1; }
    if (fin.part !== 'fim') {
      if (Math.floor(t * 2) % 2 && t > 1) text('toque para continuar', C.W / 2, 618, 7, '#fff3b0');
      if ((tapAny && t > 0.4) || t >= FIN[fin.part]) finNext();
    }
    tapAny = false;
    setArenaButtons('final');
  }

  // ---------- fase 5: eventos da corrida e do Hebizō (true = já tratado) ----------
  function ruinEvent(o) {
    const fx = W.fx, b = W.boss;
    if (o.kind === 'damage' && o.chase) {
      sfx('ugh'); sfx('nhac'); shake = 0.3; if (fx) fx.bite = 0.6;
      popups.push({ text: 'UGH!', x: W.p.x, y: C.PY - 120, t: 0.8 });
      if (o.result === 'dead') { musicStop(); sfx('dead'); state = 'dead'; deadT = 0; tapAny = false; jumpBuffer = 0; conta('perdeu'); }
      return true;
    }
    if (o.kind === 'lamen' && o.chase) { sfx('lamen'); banner = { text: 'A COBRA RECUOU!', t: 1.4 }; return true; }
    if (o.kind === 'curva') {
      if (fx) fx.turn = { t: 0, side: o.side };
      if (o.bump) { sfx('ponte'); popups.push({ text: 'BAM!', x: C.W / 2, y: C.PY - 150, t: 0.8 }); } else sfx('throw');
      return true;
    }
    if (o.kind === 'estatua') { sfx('sss'); return true; }
    if (o.kind === 'lingua') { sfx('sss'); if (fx) fx.bite = 1.3; return true; }
    if (o.kind === 'boss-start' && o.boss === 'hebi') {   // o portão fecha atrás dela; a cobra bate e vira fumaça: era o Hebizō
      if (fx) fx.gone = true;
      sfx('clang'); sfx('puf'); shake = 0.45; flash = 0.3;
      smokeBurst(C.W / 2, C.H - 60, 34, 1); smokeBurst(b.x, AY(b.y) - 50, 22, 0.7);
      popups.push({ text: 'BAM!', x: C.W / 2, y: C.H - 120, t: 1 });
      banner = { text: 'HEBIZO APARECEU!', t: 2.2 }; musicTrack('hebi'); helpT = 2.4;
      return true;
    }
    if (!b || b.kind !== 'hebi') return false;
    if (o.kind === 'charged') { sfx('zum'); popups.push({ text: 'RABLUEGAN!', x: W.p.x, y: AY(W.p.ay) - 120, t: 0.9 }); return true; }
    if (o.kind === 'hebi-wind') { sfx('brilho'); return true; }
    if (o.kind === 'hebi-cast') { sfx(o.att === 'anel' ? 'sss' : 'bossthrow'); return true; }
    if (o.kind === 'hebi-bote') { sfx('sss'); return true; }
    if (o.kind === 'hebi-bite') { sfx('nhac'); popups.push({ text: 'NHAC!', x: b.x + 30, y: AY(b.y) - 90, t: 0.7 }); return true; }
    if (o.kind === 'hebi-pele') { sfx('sss'); sfx('puf'); shake = 0.3; smokeBurst(b.x, AY(b.y) - 40, 16, 0.6); banner = { text: 'ELE TROCOU DE PELE!', t: 1.8 }; return true; }
    if (o.kind === 'boss-hit') {
      sfx('vuush'); sfx('bosshit'); shake = 0.35; flash = 0.15;
      for (let i = 0; i < 16; i++) sparks.push({ x: o.x, y: AY(o.y) - 50, vx: (Math.random() - .5) * 340, vy: -Math.random() * 280, life: 0.6, c: i % 2 ? '#8cc8ff' : '#e6f6ff' });
      popups.push({ text: 'VUUUSH!', x: Math.min(C.W - 50, Math.max(50, o.x)), y: Math.max(110, AY(o.y) - 130), t: 1 });
      return true;
    }
    if (o.kind === 'boss-win') { startFinal(); return true; }
    if (o.kind === 'damage') { popups.push({ text: 'HA HA!', x: b.x, y: AY(b.y) - 120, t: 0.8 }); return false; }
    return false;
  }

  // ---------- laço ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    showStick();
    if (state === 'title') { requestAnimationFrame(frame); return; }
    uiButtons = [];
    ctx.save();
    if (shake > 0) { shake -= dt; ctx.translate((Math.random() - .5) * 6, (Math.random() - .5) * 6); }

    if (state === 'intro') drawIntro(dt);
    else if (state === 'prologo') drawPrologo(dt);   // a história: o piquenique e o Hebizō
    else if (state === 'final') drawFinal(dt);   // fase 5: fim do jogo (jaula, lamen, volta ao normal, FIM)
    else if (W && W.tronco) troncoFrame(dt);   // fase 4: outro tipo de fase
    else {
      if (state === 'play') {
        const input = { dir: (keys.right ? 1 : 0) - (keys.left ? 1 : 0), spd: (keys.up ? 1 : 0) - (keys.down ? 1 : 0),
          jumpPressed: jumpBuffer > 0, duck: (!W.boss || W.boss.kind === 'iwa') && (keys.duck || duckHold > 0 || (chaseRun() && keys.down)),
          shoot: !!W.boss && W.boss.kind !== 'iwa' && W.boss.kind !== 'hebi' && (keys.duck || shootBuffer > 0), pump: pumps };
        pumps = 0;
        const { out } = Logic.stepWorld(W, input, dt);
        if (out.some(o => o.kind === 'jump')) jumpBuffer = 0;
        for (const o of out) {
          if (W.level.chase && ruinEvent(o)) { if (state !== 'play') break; continue; }   // fase 5
          if (o.kind === 'jump') sfx('jump');
          else if (o.kind === 'lamen') { sfx('lamen'); banner = { text: '+1 VIDA! LAMEN!', t: 1.2 }; }
          else if (o.kind === 'save') { sfx('save'); banner = { text: 'PROGRESSO SELADO!', t: 2 }; flash = 0.4; }
          else if (o.kind === 'respawn') { jumpBuffer = 0; banner = { text: o.from ? 'DE VOLTA AO PERGAMINHO' : 'DE VOLTA AO INICIO', t: 1.6 }; }
          else if (o.kind === 'reset-ponte') { sfx('ponte'); banner = { text: 'A PONTE CAIU!', t: 1.5 }; }
          else if (o.kind === 'fall' && o.type === 'vao') { sfx('ponte'); banner = { text: 'PULE OS VAOS!', t: 1.3 }; }
          else if (o.kind === 'fall' && o.type === 'racha') { sfx('ponte'); banner = { text: 'PULE AS RACHADURAS!', t: 1.3 }; }
          else if (o.kind === 'block') {
            sfx('toc'); shake = 0.1;
            const by = o.y != null ? C.PY - o.y - 40 : C.PY - 40;
            for (let i = 0; i < 8; i++) sparks.push({ x: o.x, y: by, vx: (Math.random() - .5) * 240, vy: -Math.random() * 200, life: 0.4 });
            popups.push({ text: 'TOC!', x: o.x, y: by - 50, t: 0.8 });
          }
          else if (o.kind === 'iwa-wind') sfx(o.color === 'r' ? 'bossthrow' : 'brilho');
          else if (o.kind === 'iwa-dash' || o.kind === 'soco') sfx('throw');
          else if (o.kind === 'iwa-jump') sfx('jump');
          else if (o.kind === 'iwa-sweep') { sfx('ponte'); shake = 0.15; }
          else if (o.kind === 'iwa-land') { sfx('ponte'); shake = 0.3; smokeBurst(o.x, C.PY - o.y, 12, 0.5); }
          else if (o.kind === 'pesos') { sfx('ponte'); shake = 0.4; banner = { text: 'ELE TIROU OS PESOS!', t: 1.8 }; smokeBurst(W.boss.x, C.PY - W.boss.y, 16, 0.6); }
          else if (o.kind === 'damage') {
            sfx('hit'); shake = 0.25;
            if (o.result === 'dead' && !out.some(x => x.kind === 'boss-win')) { sfx('dead'); musicStop(); state = 'dead'; deadT = 0; tapAny = false; conta('perdeu'); break; }
          } else if (o.kind === 'end') { musicStop(); sfx('win'); state = 'end'; endT = 0; tapAny = false; conta('venceu'); }
          else if (o.kind === 'boss-start') { banner = { text: o.boss === 'momo' ? 'MOMOHANA APARECEU!' : o.boss === 'iwa' ? 'IWAASHI APARECEU!' : 'YORUKAGE APARECEU!', t: 2.2 }; musicTrack('boss'); helpT = 2; }
          else if (o.kind === 'momo-aim') sfx('brilho');
          else if (o.kind === 'momo-lock') sfx('jump');
          else if (o.kind === 'momo-slam') { sfx('ponte'); shake = 0.2; for (let i = 0; i < 10; i++) sparks.push({ x: o.x, y: C.PY - o.y, vx: (Math.random() - .5) * 200, vy: -Math.random() * 260, life: 0.5 }); }
          else if (o.kind === 'rock-back') smokeBurst(o.x, C.PY - o.y, 8, 0.35);
          else if (o.kind === 'throw') { sfx('throw'); shootBuffer = 0; }
          else if (o.kind === 'boss-throw') sfx('bossthrow');
          else if (o.kind === 'boss-tele') { sfx('puf'); smokeBurst(o.from, BOSS_Y, 14, 0.5); smokeBurst(o.to, BOSS_Y, 14, 0.5); }
          else if (o.kind === 'boss-block') { sfx('tink'); for (let i = 0; i < 8; i++) sparks.push({ x: o.x, y: BOSS_Y + 20, vx: (Math.random() - .5) * 240, vy: -Math.random() * 200, life: 0.4 }); popups.push({ text: 'TINK!', x: o.x, y: BOSS_Y - 40, t: 0.8 }); }
          else if (o.kind === 'boss-hit' && W.boss.kind === 'iwa') {
            sfx('bosshit'); shake = 0.3;
            for (let i = 0; i < 12; i++) sparks.push({ x: o.x, y: C.PY - o.y - 50, vx: (Math.random() - .5) * 300, vy: -Math.random() * 260, life: 0.5 });
            popups.push({ text: 'POW!', x: Math.min(C.W - 40, o.x + 30), y: Math.max(80, C.PY - o.y - 120), t: 1 });
          }
          else if (o.kind === 'boss-hit' && W.boss.kind === 'momo') {
            sfx('bosshit'); sfx('ponte'); shake = 0.3;
            for (let i = 0; i < 14; i++) sparks.push({ x: o.x, y: C.PY - o.y - 10, vx: (Math.random() - .5) * 300, vy: -Math.random() * 280, life: 0.6 });
            popups.push({ text: 'AI!', x: Math.min(C.W - 30, o.x + 30), y: Math.max(70, C.PY - o.y - 120), t: 1 });
          }
          else if (o.kind === 'boss-hit') { sfx('bosshit'); shake = 0.15; popups.push({ text: 'AI!', x: W.boss.x + 30, y: BOSS_Y - 50, t: 0.8 }); }
          else if (o.kind === 'boss-win') { musicStop(); sfx('win'); shake = 0.4; smokeBurst(W.boss.x, W.boss.kind === 'momo' || W.boss.kind === 'iwa' ? C.PY - W.boss.y - 50 : BOSS_Y, 40, 0.9); state = 'victory'; vicT = 0; tapAny = false; saveMedal(); unlockNext(W.level.id); }
        }
        tapAny = false;
      }
      jumpBuffer = Math.max(0, jumpBuffer - dt); shootBuffer = Math.max(0, shootBuffer - dt); duckHold = Math.max(0, duckHold - dt);
      music.fast = state === 'play' && bridgeNow();
      const ruinas = !!W.level.chase;
      ctx.save();
      if (ruinas && W.fx && W.fx.turn) {             // curva: a câmera gira 90° em volta da Julia
        const tf = W.fx.turn; if (state === 'play') tf.t += dt;
        const k = Math.min(1, tf.t / 0.45), ang = (tf.side === 'L' ? -1 : 1) * Math.PI / 2 * (1 - ease(k));
        rect(0, 0, C.W, C.H, '#3a3e30');
        ctx.translate(W.p.x, C.PY - 40); ctx.rotate(ang); ctx.translate(-W.p.x, -(C.PY - 40));
        if (k >= 1) W.fx.turn = null;
      }
      if (ruinas) { if (W.boss) drawHebiArena(); else { drawRuinas(); drawGate(true); } }
      else if (W.level.water) { drawWater(); drawWakes(state === 'play' ? dt : 0); }
      else if (W.level.guard) drawGround();
      else { drawDepth(); drawBranches(); }
      drawEntities(0);
      if (ruinas && !W.boss) drawRuinObjects(0);
      if (W.boss && W.boss.kind === 'hebi') drawHebiScene();
      else if (W.boss && W.boss.kind === 'momo') drawMomoScene();
      else if (W.boss && W.boss.kind === 'iwa') drawIwaScene();
      else { if (W.boss) drawBoss(dt); drawJulia(); }
      if (ruinas && !W.boss) { drawRuinObjects(1); drawCobra(dt); for (const e of W.ents) if (e.type === 'lingua' && e.alive) drawBigTongue(e); }
      drawEntities(1);
      if (W.boss) drawShots();
      drawSmoke(state === 'play' || state === 'victory' ? dt : 0);
      drawSparks(state === 'play' ? dt : 0);
      ctx.restore();
      if (W.level.branches) { drawTrunks(); drawFallingLeaves(state === 'play' ? dt : 0); }
      if (flash > 0) { flash -= dt; ctx.globalAlpha = Math.max(0, flash * 2); rect(0, 0, C.W, C.H, '#fff3b0'); ctx.globalAlpha = 1; }
      drawHUD();
      if (state === 'play') {
        drawBanner(dt);
        // COMO JOGAR: 2 s e some; apertou qualquer coisa, some na hora (Helder: "demorou muito, atrapalhou")
        if (helpT > 0 && (keys.left || keys.right || keys.up || keys.down || keys.duck || jumpBuffer > 0)) helpT = Math.min(helpT, 0.2);
        if (helpT > 0) { helpT -= dt; drawHelp(300, Math.min(1, helpT * 4)); }
      }
      if (state === 'pause') {
        rect(0, 0, C.W, C.H, 'rgba(60,20,0,.55)'); text('PAUSA', C.W / 2, 240, 16, '#fff8e7');
        button('CONTINUAR', 290, togglePause, true);
        button('MENU', 350, toTitle);
        drawHelp(420, 1);
      }
      if (state === 'dead') drawDead(dt);
      if (state === 'end') drawEnd(dt);
      if (state === 'victory') drawVictory(dt);
      setArenaButtons(W && W.boss && !W.boss.dead ? (W.boss.kind === 'yoru' || !W.boss.kind ? 'yoru' : W.boss.kind) : W && W.level.guard ? 'guard' : null);
    }
    ctx.restore();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  if (/[?&]debug\b/.test(location.search)) window.__jn = { presses, get W() { return W; }, get state() { return state; }, keys, startGame, startPhase, choosePhase };
})();
