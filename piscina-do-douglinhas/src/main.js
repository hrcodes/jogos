/* Piscina do Douglinhas — navegador: tela, desenho, controles, sons e telas do jogo. */
(function () {
  'use strict';
  const { C } = Logic;
  const PHASES = Levels.PHASES;

  // ---------- sprites ----------
  const FRAMES = ['parado1', 'parado2', 'correr1', 'correr2', 'correr3', 'correr4', 'correr5', 'correr6',
    'pulo', 'queda', 'abaixar', 'mergulho', 'dano'];
  const FR = Object.fromEntries(FRAMES.map((n, i) => [n, i]));
  const CELL_W = 96, CELL_H = 104, CELL_GROUND = 101, CELL_AXIS = 49;
  const FRONT_W = 64, FRONT_H = 100;
  const FONT = '"Press Start 2P", monospace';

  const sheet = new Image(); sheet.src = 'arte/douglinhas-sheet.png';
  const front = new Image(); front.src = 'arte/douglinhas-frente.png';
  const photo = new Image(); photo.src = 'arte/douglas-pixel.png';   // a foto dele, pixelizada

  // ---------- tela ----------
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  function resize() {
    const s = Math.min(innerWidth / C.W, innerHeight / C.H);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);   // teto: tela 3x pesa no celular
    canvas.style.width = Math.floor(C.W * s) + 'px';
    canvas.style.height = Math.floor(C.H * s) + 'px';
    canvas.width = Math.round(C.W * s * dpr);
    canvas.height = Math.round(C.H * s * dpr);
    ctx.setTransform(canvas.width / C.W, 0, 0, canvas.height / C.H, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }
  addEventListener('resize', resize);
  resize();

  // ---------- desenho básico ----------
  function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function text(str, x, y, size, color, align, g) {
    g = g || ctx;
    g.font = `${size}px ${FONT}`;
    g.textAlign = align || 'left'; g.textBaseline = 'top';
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillText(str, Math.round(x) + 1, Math.round(y) + 1);
    g.fillStyle = color; g.fillText(str, Math.round(x), Math.round(y));
  }
  function pattern(rows, x, y, s, color) {
    ctx.fillStyle = color;
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === 'X') ctx.fillRect(x + i * s, y + j * s, s, s); });
  }
  const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];

  // ---------- som (8-bit gerado na hora) ----------
  let actx = null, muted = false;
  try { muted = localStorage.getItem('pdd-mudo') === '1'; } catch (_) { /* sem storage */ }
  function audio() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return null; } }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  function tone(a, f, d, type, f2, t0, vol) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(vol || 0.06, t0);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + d);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + d + 0.03);
  }
  function noise(a, d, t0) {
    const buf = a.createBuffer(1, Math.floor(a.sampleRate * d), a.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'lowpass'; f.frequency.value = 1400; g.gain.value = 0.18;
    src.buffer = buf; src.connect(f).connect(g).connect(a.destination); src.start(t0);
  }
  const SFX = {
    jump: [[420, 0.09, 'square', 820]],
    coin: [[988, 0.05], [1319, 0.1]],
    power: [[523, 0.07], [659, 0.07], [784, 0.07], [1047, 0.14]],
    hit: [[220, 0.2, 'sawtooth', 70]],
    shield: [[700, 0.08, 'triangle', 300], [500, 0.1, 'triangle', 900]],
    checkpoint: [[660, 0.08], [880, 0.08], [1320, 0.16]],
    whistle: [[2300, 0.12, 'square', 2200], [2300, 0.28, 'square', 2150]],
    dead: [[392, 0.16], [330, 0.16], [262, 0.34]],
    win: [[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.12], [784, 0.1], [1047, 0.35]],
    click: [[660, 0.04]],
    stomp: [[300, 0.06, 'square', 120], [880, 0.08]],
  };
  function sfx(name) {
    if (muted) return;
    const a = audio(); if (!a) return;
    let t = a.currentTime + 0.01;
    if (name === 'splash') { noise(a, 0.7, t); return; }
    for (const [f, d, type, f2] of SFX[name]) { tone(a, f, d, type, f2, t); t += d * 0.9; }
  }
  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem('pdd-mudo', muted ? '1' : '0'); } catch (_) { /* ok */ }
    if (!muted) sfx('click');
  }

  // ---------- progresso ----------
  let progress;
  try { progress = Logic.parseProgress(localStorage.getItem('pdd-progresso'), PHASES.length); } catch (_) { progress = Logic.newProgress(); }
  function saveProgress() { try { localStorage.setItem('pdd-progresso', JSON.stringify(progress)); } catch (_) { /* ok */ } }

  // ---------- controles ----------
  const keys = { left: false, right: false, jump: false, down: false };
  let jumpBuffer = 0;
  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'down', KeyS: 'down',
  };
  function press(k) { if (k === 'jump' && !keys.jump && S.mode === 'play') jumpBuffer = 0.12; keys[k] = true; }
  function releaseAll() {
    for (const k in keys) keys[k] = false;
    jumpBuffer = 0;
    document.querySelectorAll('[data-k].on').forEach(b => b.classList.remove('on'));
  }
  addEventListener('keydown', e => {
    audio();
    const k = KEYMAP[e.code];
    if (k) { e.preventDefault(); if (!e.repeat) press(k); else keys[k] = true; }
    if (e.repeat) return;
    if (e.code === 'Enter') confirm();
    else if (S.photo && e.code === 'Escape') S.photo = false;
    else if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
    else if (e.code === 'KeyM') toggleMute();
  });
  addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });
  addEventListener('blur', () => { releaseAll(); if (S.mode === 'play') S.mode = 'pause'; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { releaseAll(); if (S.mode === 'play') S.mode = 'pause'; } });

  const isTouch = ('ontouchstart' in window) || matchMedia('(pointer: coarse)').matches;
  if (isTouch) document.body.classList.add('touch');
  document.querySelectorAll('[data-k]').forEach(btn => {
    const k = btn.dataset.k;
    const up = () => { keys[k] = false; btn.classList.remove('on'); };
    btn.addEventListener('pointerdown', e => {
      e.preventDefault(); audio(); press(k); btn.classList.add('on');
      try { btn.setPointerCapture(e.pointerId); } catch (_) { /* ok */ }
    });
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
  });
  addEventListener('contextmenu', e => e.preventDefault());

  canvas.addEventListener('pointerdown', e => {
    audio();
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * C.W, y = (e.clientY - r.top) / r.height * C.H;
    for (const b of S.ui) {
      if (b.enabled !== false && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        sfx('click'); b.action(); return;
      }
    }
  });

  // ---------- estado ----------
  const S = {
    mode: 'loading', phaseIdx: 0, cam: 0, p: null, ents: [], st: { sp: 0, checkpoint: null },
    stage: 0, runT: 0, t: 0, cut: null, parts: [], toasts: [], shake: 0, ui: [], banner: 0, titleCam: 0,
  };
  const phase = () => PHASES[S.phaseIdx];

  function startPhase(idx, fromCheckpoint) {
    const ph = PHASES[idx];
    const cp = fromCheckpoint ? S.st.checkpoint : null;
    S.phaseIdx = idx;
    S.stage = Logic.stageForPhase(ph.id);
    S.ents = Logic.buildLevel(ph, cp ? cp.x + 1 : 0);
    S.cam = cp ? cp.x - 140 : 0;
    S.p = Logic.createPlayer(S.cam + 130, ph.speed);
    if (!cp || !S.tips) S.tips = new Set();   // avisos não repetem ao voltar do commit
    S.st = { sp: cp ? cp.sp : 0, checkpoint: cp };
    if (cp) S.p.inv = 1.2;               // fôlego para reagir ao voltar do commit
    S.mode = 'play'; S.cut = null; S.parts = []; S.toasts = []; S.banner = 2.2;
    releaseAll();
  }
  function goTitle() { S.mode = 'title'; S.cut = null; S.photo = false; }
  function togglePause() {
    if (S.mode === 'play') S.mode = 'pause';
    else if (S.mode === 'pause') S.mode = 'play';
  }
  function confirm() {
    const b = S.ui.find(u => u.primary && u.enabled !== false);
    if (b) { sfx('click'); b.action(); }
  }
  function toast(msg, color) { S.toasts.push({ msg, color: color || '#fff', t: 1.6 }); }
  function burst(x, y, colors, n, spread, up) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.3 + Math.random()) * (spread || 120);
      S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (up || 0), life: 0.6 + Math.random() * 0.5,
        c: colors[i % colors.length], s: 2 + (Math.random() * 2 | 0) });
    }
  }

  // ---------- atualização ----------
  const PRIZE_TEXT = { cafe: 'Café! Corre!', gartic: 'Gartic: escudo!', rollback: 'Rollback: +1 vida' };
  // aviso na primeira vez que cada coisa aparece na tela
  const TIPS = {
    bug: ['Bug caindo do céu! Pise nele.', '#7CFC9A'],
    email: ['Reunião que podia ser um e-mail!', '#ffd166'],
    review: ['Code review: 47 comentários!', '#ff7aa2'],
    daily: ['Daily de 1 hora... que sono', '#c9b6ff'],
  };
  function updatePlay(dt) {
    const p = S.p, ph = phase();
    const input = {
      dir: (keys.right ? 1 : 0) - (keys.left ? 1 : 0),
      jump: keys.jump, jumpPressed: jumpBuffer > 0, down: keys.down,
    };
    const { ev, out } = Logic.stepWorld(S, input, dt);   // mexe em S.p, S.ents, S.st e S.cam
    if (ev.includes('jump')) { jumpBuffer = 0; sfx('jump'); }
    jumpBuffer = Math.max(0, jumpBuffer - dt);
    S.runT += dt * Math.max(0, p.vx) / C.SCROLL;
    if ((S.t * 120 | 0) % 8 === 0) for (const e of S.ents) {
      const tip = TIPS[e.type];
      if (tip && e.alive && !S.tips.has(e.type) && e.x - S.cam < C.W - 60) { S.tips.add(e.type); toast(tip[0], tip[1]); }
    }
    for (const o of out) {
      const cx = o.e.x + o.e.w / 2, cy = o.e.y + o.e.h / 2;
      if (o.kind === 'stomp') { sfx('stomp'); burst(cx, cy, ['#7CFC9A', '#ffffff', '#2b2d42'], 12, 110); }
      else if (o.kind === 'item') {
        if (o.type === 'sp') { sfx('coin'); burst(cx, cy, ['#ffd166', '#fff'], 8, 80); }
        else { sfx('power'); burst(cx, cy, ['#ffd166', '#4fd1ff', '#ff7aa2', '#7CFC9A'], 16, 120); toast(PRIZE_TEXT[o.type]); }
      } else if (o.kind === 'checkpoint') {
        sfx('checkpoint'); toast('Commit salvo!', '#7CFC9A');
      } else if (o.kind === 'damage') {
        if (o.result === 'shield') { sfx('shield'); toast('O Gartic segurou!', '#ffd166'); burst(p.x + 15, p.y + 30, ['#ff5d5d', '#ffd166', '#4fd1ff', '#7CFC9A'], 14, 140); }
        else { sfx(o.result === 'dead' ? 'dead' : 'hit'); S.shake = 0.25; burst(p.x + 15, p.y + 30, ['#ffffff', '#ff7aa2'], 10, 100); }
        if (o.result === 'dead') { S.mode = 'gameover'; return; }
      }
    }
    if (p.x >= ph.end) startCutscene();
  }

  // Cena final: salva-vidas barra, entrega a peça do traje, (fase 5) pulo na piscina.
  function startCutscene() {
    S.mode = 'cut';
    const p = S.p;                        // pousa: pode ter cruzado a linha no ar
    p.h = C.PH; p.y = C.GROUND - C.PH; p.vy = 0; p.onGround = true; p.ducking = false; p.hurtT = 0; p.inv = 0;
    for (const e of S.ents) if (e.type === 'deploy' || e.type === 'bug' || e.type === 'comment') e.alive = false;
    p.sleepy = false; p.pull = 0;
    S.cut = { t: 0, from: p.x, cam0: S.cam, gave: false, splash: false, final: phase().id === PHASES.length };
    releaseAll();
  }
  function updateCut(dt) {
    const c = S.cut, p = S.p, end = phase().end;
    c.t += dt;
    const k = Math.min(1, c.t / 1.0);
    S.cam = c.cam0 + (end - 140 - c.cam0) * (1 - (1 - k) * (1 - k));
    if (c.t < 1.0) { p.x = c.from + (end + 40 - c.from) * k; S.runT += dt; }
    if (c.t >= 1.0 && !c.whistle) { c.whistle = true; sfx('whistle'); }
    if (c.t >= 3.4 && !c.gave) {
      c.gave = true; S.stage = Math.min(C.STAGES - 1, S.stage + 1); sfx('power');
      burst(p.x + 15, p.y + 10, ['#ffd166', '#4fd1ff', '#ffffff'], 24, 150);
      toast('Ganhou: ' + phase().prize + '!', '#ffd166');
    }
    if (c.final) {
      if (c.t >= 4.6 && c.t < 5.8) {
        const u = (c.t - 4.6) / 1.2;
        c.dive = u;
      }
      if (c.t >= 5.6 && !c.splash) {
        c.splash = true; sfx('splash');
        burst(end + 200, C.GROUND + 6, ['#ffffff', '#9de6fa', '#56c8ee'], 40, 160, 120);
      }
      if (c.t >= 6.0 && !c.party) { c.party = true; sfx('win'); }
      if (c.party && Math.random() < 0.5) burst(S.cam + Math.random() * C.W, -5, ['#ff5d5d', '#ffd166', '#4fd1ff', '#7CFC9A', '#ff7aa2'], 2, 40, -60);
      if (c.t >= 7.5) finishPhase();
    } else if (c.t >= 4.6) finishPhase();
  }
  function finishPhase() {
    const ph = phase();
    S.prevBest = progress.best[ph.id] || 0;
    progress = Logic.completePhase(progress, ph.id, S.st.sp, PHASES.length);
    saveProgress();
    if (!S.cut.final) sfx('win');
    S.mode = 'done';
  }

  function update(dt) {
    S.t += dt;
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt);
    if (S.banner > 0 && S.mode === 'play') S.banner -= dt;
    for (const t of S.toasts) t.t -= dt;
    S.toasts = S.toasts.filter(t => t.t > 0);
    for (const q of S.parts) { q.vy += 400 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; }
    S.parts = S.parts.filter(q => q.life > 0);
    if (S.mode === 'play') updatePlay(dt);
    else if (S.mode === 'cut') updateCut(dt);
    else if (S.mode === 'title') S.titleCam += dt * 30;
  }

  // ---------- cenário do escritório (pré-desenhado) ----------
  let OFFICE = null;
  function layer(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; draw(g); return c;
  }
  function buildOffice() {
    const far = layer(320, C.GROUND, g => {
      g.fillStyle = '#efe6d8'; g.fillRect(0, 0, 320, C.GROUND);
      g.fillStyle = '#ddd2c0'; g.fillRect(0, 0, 320, 22);
      g.fillStyle = '#fffbe3'; g.fillRect(40, 8, 60, 6); g.fillRect(200, 8, 60, 6);
      // janela com a cidade
      g.fillStyle = '#7d8592'; g.fillRect(36, 44, 168, 124);
      const sky = g.createLinearGradient(0, 48, 0, 164); sky.addColorStop(0, '#8fd0ff'); sky.addColorStop(1, '#d8f1ff');
      g.fillStyle = sky; g.fillRect(40, 48, 160, 116);
      const b = [[44, 100, 22], [70, 82, 18], [92, 112, 26], [122, 74, 20], [146, 96, 24], [174, 88, 22]];
      for (const [x, y, w] of b) {
        g.fillStyle = '#7ea3c4'; g.fillRect(x, y, w, 164 - y);
        g.fillStyle = '#b9d4ea';
        for (let yy = y + 6; yy < 160; yy += 9) for (let xx = x + 4; xx < x + w - 3; xx += 6) g.fillRect(xx, yy, 2, 3);
      }
      g.fillStyle = '#7d8592'; g.fillRect(118, 48, 4, 116); g.fillRect(40, 104, 160, 3);
      // relógio
      g.fillStyle = '#fff'; g.beginPath(); g.arc(262, 80, 16, 0, 7); g.fill();
      g.strokeStyle = '#5b5f6b'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#5b5f6b'; g.fillRect(261, 68, 2, 13); g.fillRect(261, 79, 9, 2);
    });
    const mid = layer(960, C.GROUND, g => {
      const G = C.GROUND;
      const desk = (x, mon) => {
        g.fillStyle = '#9b6f45'; g.fillRect(x, G - 58, 130, 8);
        g.fillStyle = '#7a5434'; g.fillRect(x + 6, G - 50, 6, 50); g.fillRect(x + 118, G - 50, 6, 50);
        for (let i = 0; i < mon; i++) {
          const mx = x + 14 + i * 52;
          g.fillStyle = '#23262e'; g.fillRect(mx, G - 96, 46, 34); g.fillRect(mx + 20, G - 62, 6, 4);
          g.fillStyle = '#25344d'; g.fillRect(mx + 3, G - 93, 40, 27);
          const cols = ['#7CFC9A', '#ffd166', '#ff7aa2', '#4fd1ff'];
          for (let l = 0; l < 5; l++) { g.fillStyle = cols[(l + i) % 4]; g.fillRect(mx + 6 + (l % 2) * 6, G - 89 + l * 5, 14 + ((l * 7 + i * 5) % 16), 2); }
        }
        g.fillStyle = '#d9d9d9'; g.fillRect(x + 40, G - 62, 40, 4);
        // cadeira
        g.fillStyle = '#3c4258'; g.fillRect(x + 50, G - 44, 34, 6); g.fillRect(x + 78, G - 80, 8, 40);
        g.fillRect(x + 64, G - 38, 4, 30); g.fillRect(x + 50, G - 8, 34, 4);
      };
      const plant = x => {
        g.fillStyle = '#c96b3c'; g.fillRect(x, G - 24, 22, 24); g.fillStyle = '#a95730'; g.fillRect(x, G - 24, 22, 4);
        g.fillStyle = '#3fa34d';
        for (const [dx, dy, w, h] of [[-6, -50, 12, 28], [6, -62, 12, 40], [16, -48, 12, 26], [2, -40, 18, 18]]) g.fillRect(x + dx, G + dy, w, h);
        g.fillStyle = '#5cc46a'; g.fillRect(x + 9, G - 58, 4, 30);
      };
      desk(30, 2);
      plant(196);
      // quadro da daily
      g.fillStyle = '#9aa0ab'; g.fillRect(262, G - 214, 156, 96);
      g.fillStyle = '#ffffff'; g.fillRect(266, G - 210, 148, 88);
      text('DAILY 10H30', 272, G - 200, 10, '#2563eb', 'left', g);
      const post = ['#ffd166', '#ff9ec4', '#9be7ff', '#b6f5a8'];
      for (let i = 0; i < 6; i++) { g.fillStyle = post[i % 4]; g.fillRect(278 + (i % 3) * 42, G - 182 + Math.floor(i / 3) * 28, 28, 22); }
      g.fillStyle = '#9aa0ab'; g.fillRect(262, G - 118, 156, 4);
      // máquina de café
      g.fillStyle = '#3a3d46'; g.fillRect(470, G - 64, 40, 64); g.fillStyle = '#23262e'; g.fillRect(476, G - 40, 28, 18);
      g.fillStyle = '#ff5d5d'; g.fillRect(500, G - 58, 4, 4); g.fillStyle = '#fff'; g.fillRect(484, G - 32, 10, 10);
      g.fillStyle = '#7a5434'; g.fillRect(462, G - 70, 56, 6);
      text('CAFE', 474, G - 84, 8, '#5b3a22', 'left', g);
      desk(560, 1);
      plant(700);
      // cartaz
      g.fillStyle = '#ffffff'; g.fillRect(752, G - 206, 116, 70); g.fillStyle = '#e63946'; g.fillRect(752, G - 206, 116, 16);
      text('DEPLOY', 772, G - 202, 8, '#ffffff', 'left', g);
      text('NA SEXTA?', 774, G - 182, 8, '#1d3557', 'left', g);
      text('NÃO.', 790, G - 162, 10, '#e63946', 'left', g);
      // bebedouro
      g.fillStyle = '#d7dde5'; g.fillRect(900, G - 70, 30, 70); g.fillStyle = '#7fd3ff'; g.fillRect(902, G - 100, 26, 30);
      g.fillStyle = '#b9c2cf'; g.fillRect(906, G - 44, 18, 4);
    });
    OFFICE = { far, mid, floor: drawCarpet };
    SCENES.office = OFFICE;
    SCENES.meeting = buildMeeting();
  }
  const SCENES = {};

  function drawCarpet(cam) {
    rect(0, C.GROUND, C.W, C.H - C.GROUND, '#66758f');
    rect(0, C.GROUND, C.W, 2, '#8796b0');
    ctx.fillStyle = '#5a6882';
    for (let x = -((cam % 32) + 32) % 32; x < C.W; x += 32) ctx.fillRect(Math.round(x), C.GROUND + 2, 2, C.H);
  }
  function drawWood(cam) {
    rect(0, C.GROUND, C.W, C.H - C.GROUND, '#b07c4f');
    rect(0, C.GROUND, C.W, 2, '#d09a68');
    ctx.fillStyle = '#946540';
    for (let x = -((cam % 48) + 48) % 48; x < C.W; x += 48) ctx.fillRect(Math.round(x), C.GROUND + 2, 2, C.H);
    rect(0, C.GROUND + 28, C.W, 1, '#946540');
  }

  // Sala de reunião: TV com a call cheia de câmeras desligadas, mesa comprida, pauta vazia.
  function buildMeeting() {
    const far = layer(400, C.GROUND, g => {
      g.fillStyle = '#dfe7ef'; g.fillRect(0, 0, 400, C.GROUND);
      g.fillStyle = '#cbd6e2'; g.fillRect(0, 0, 400, 22);
      g.fillStyle = '#fffbe3'; g.fillRect(60, 8, 70, 6); g.fillRect(260, 8, 70, 6);
      // TV com a call
      g.fillStyle = '#1b1d24'; g.fillRect(40, 40, 200, 120);
      g.fillStyle = '#2c3040'; g.fillRect(46, 46, 188, 98);
      const tiles = ['#3b4256', '#3b4256', '#4a5a7a', '#3b4256', '#3b4256', '#3b4256'];
      for (let i = 0; i < 6; i++) {
        const tx = 52 + (i % 3) * 61, ty = 50 + Math.floor(i / 3) * 46;
        g.fillStyle = tiles[i]; g.fillRect(tx, ty, 56, 40);
        if (i === 2) {                       // a única câmera ligada
          g.fillStyle = '#c98b62'; g.fillRect(tx + 20, ty + 8, 16, 16);
          g.fillStyle = '#3a2a20'; g.fillRect(tx + 18, ty + 6, 20, 5);
          g.fillStyle = '#2563eb'; g.fillRect(tx + 14, ty + 26, 28, 14);
        } else {
          g.fillStyle = '#5d6782'; g.beginPath(); g.arc(tx + 28, ty + 20, 10, 0, 7); g.fill();
          g.fillStyle = '#ff5d5d'; g.fillRect(tx + 44, ty + 30, 8, 6);   // microfone mudo
        }
      }
      g.fillStyle = '#ff5d5d'; g.fillRect(118, 148, 44, 10);
      text('SAIR', 140, 149, 6, '#ffffff', 'center', g);
      g.fillStyle = '#1b1d24'; g.fillRect(132, 160, 16, 14); g.fillRect(118, 172, 44, 4);
      // relógio parado
      g.fillStyle = '#fff'; g.beginPath(); g.arc(320, 80, 16, 0, 7); g.fill();
      g.strokeStyle = '#5b5f6b'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#5b5f6b'; g.fillRect(319, 68, 2, 13); g.fillRect(312, 79, 9, 2);
    });
    const mid = layer(900, C.GROUND, g => {
      const G = C.GROUND;
      // mesa comprida com cadeiras
      const table = x => {
        for (let i = 0; i < 4; i++) {
          const cx = x + 14 + i * 56;
          g.fillStyle = '#2f3448'; g.fillRect(cx, G - 86, 30, 40); g.fillRect(cx + 12, G - 46, 6, 40); g.fillRect(cx, G - 8, 30, 4);
        }
        g.fillStyle = '#6e4a2e'; g.fillRect(x, G - 56, 240, 10);
        g.fillStyle = '#563821'; g.fillRect(x + 10, G - 46, 8, 46); g.fillRect(x + 222, G - 46, 8, 46);
        // notebooks e copos
        for (const dx of [30, 110, 170]) { g.fillStyle = '#c7ccd6'; g.fillRect(x + dx, G - 60, 26, 4); g.fillStyle = '#9aa0ab'; g.fillRect(x + dx + 4, G - 76, 20, 16); }
        g.fillStyle = '#ffffff'; g.fillRect(x + 80, G - 66, 6, 10); g.fillRect(x + 150, G - 66, 6, 10);
      };
      table(20);
      // quadro com a pauta vazia
      g.fillStyle = '#9aa0ab'; g.fillRect(300, G - 220, 150, 100);
      g.fillStyle = '#ffffff'; g.fillRect(304, G - 216, 142, 92);
      text('PAUTA:', 314, G - 206, 8, '#1d3557', 'left', g);
      text('???', 340, G - 178, 16, '#e63946', 'left', g);
      text('(alinhar)', 314, G - 146, 6, '#5b5f6b', 'left', g);
      // planta
      g.fillStyle = '#c96b3c'; g.fillRect(490, G - 24, 22, 24);
      g.fillStyle = '#3fa34d';
      for (const [dx, dy, w, h] of [[-6, -50, 12, 28], [6, -62, 12, 40], [16, -48, 12, 26]]) g.fillRect(490 + dx, G + dy, w, h);
      table(560);
      // placa da sala
      g.fillStyle = '#1d3557'; g.fillRect(830, G - 210, 60, 26);
      text('SALA', 860, G - 205, 6, '#ffffff', 'center', g);
      text('AQUARIO', 860, G - 195, 6, '#9de6fa', 'center', g);
    });
    return { far, mid, floor: drawWood };
  }

  function drawTiled(img, factor, cam, y) {
    const w = img.width;
    let x = -((cam * factor) % w + w) % w;
    for (; x < C.W; x += w) ctx.drawImage(img, Math.round(x), y);
  }

  function drawBackground(cam, endX, scene) {
    const sc = SCENES[scene] || OFFICE;
    drawTiled(sc.far, 0.25, cam, 0);
    drawTiled(sc.mid, 0.6, cam, 0);
    sc.floor(cam);
    if (endX !== undefined) drawPoolArea(cam, endX);
  }

  // ---------- área da piscina (fim de toda fase) ----------
  function drawPoolArea(cam, end) {
    const sx = end - 240 - cam;
    if (sx > C.W) return;
    // céu e jardim
    const sky = ctx.createLinearGradient(0, 0, 0, C.GROUND);
    sky.addColorStop(0, '#6cc9ff'); sky.addColorStop(1, '#d6f3ff');
    ctx.fillStyle = sky; ctx.fillRect(Math.round(sx), 0, C.W + 900, C.GROUND);
    ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(sx + 520, 60, 26, 0, 7); ctx.fill();
    rect(sx, C.GROUND - 46, 1200, 46, '#3fa34d');
    ctx.fillStyle = '#58bf63';
    for (let x = 0; x < 1200; x += 18) ctx.fillRect(Math.round(sx + x), C.GROUND - 52 + (x % 36 ? 0 : 4), 14, 10);
    // palmeiras
    for (const px of [60, 470, 700]) {
      rect(sx + px, C.GROUND - 150, 8, 104, '#a0703f');
      ctx.fillStyle = '#2f8f3e';
      for (const [dx, dy, w] of [[-34, -158, 40], [2, -162, 40], [-20, -170, 44], [-10, -150, 30]]) ctx.fillRect(Math.round(sx + px + dx), C.GROUND + dy, w, 8);
    }
    // porta de vidro na transição
    rect(sx - 14, C.GROUND - 120, 14, 120, '#7d8592');
    // piso da piscina
    rect(sx, C.GROUND, 1200, C.H - C.GROUND, '#f2e9d8');
    ctx.fillStyle = '#ddd0b8';
    for (let x = 0; x < 1200; x += 24) ctx.fillRect(Math.round(sx + x), C.GROUND, 1, C.H - C.GROUND);
    rect(sx, C.GROUND + 26, 1200, 1, '#ddd0b8');
    // placa
    rect(sx + 20, C.GROUND - 92, 4, 92, '#7a5434');
    rect(sx - 6, C.GROUND - 116, 92, 26, '#ffffff'); rect(sx - 6, C.GROUND - 116, 92, 4, '#2c8fc9');
    text('PISCINA >', sx + 2, C.GROUND - 108, 8, '#1d3557');
    // piscina: água limpa e cristalina
    const px0 = end + 90 - cam, pw = 240;
    rect(px0 - 4, C.GROUND, pw + 8, C.H - C.GROUND, '#ffffff');
    const wat = ctx.createLinearGradient(0, C.GROUND + 4, 0, C.H);
    wat.addColorStop(0, '#9de6fa'); wat.addColorStop(0.25, '#56c8ee'); wat.addColorStop(1, '#2aa6d9');
    ctx.fillStyle = wat; ctx.fillRect(Math.round(px0), C.GROUND + 4, pw, C.H - C.GROUND);
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 9; i++) {
      const x = px0 + ((i * 53 + S.t * 18) % (pw - 24)), y = C.GROUND + 12 + (i * 13) % 40;
      ctx.fillRect(Math.round(x), Math.round(y + Math.sin(S.t * 2 + i) * 2), 14, 2);
    }
    rect(px0, C.GROUND + 4, pw, 2, '#d8f7ff');
    // escada
    rect(px0 + pw - 30, C.GROUND - 26, 3, 50, '#c9ced6'); rect(px0 + pw - 16, C.GROUND - 26, 3, 50, '#c9ced6');
    for (let y = C.GROUND - 10; y < C.GROUND + 24; y += 10) rect(px0 + pw - 30, y, 17, 2, '#c9ced6');
    drawGuard(end + 350 - cam, C.GROUND);
  }

  function drawGuard(x, g) {
    // cadeira alta
    rect(x - 2, g - 84, 4, 84, '#ffffff'); rect(x + 34, g - 84, 4, 84, '#ffffff');
    for (let y = g - 70; y < g; y += 16) rect(x - 2, y, 40, 3, '#ffffff');
    rect(x - 4, g - 88, 44, 6, '#e63946');
    // salva-vidas sentado
    rect(x + 8, g - 104, 24, 18, '#e63946');             // camiseta
    text('SV', x + 12, g - 100, 8, '#ffffff');
    rect(x + 10, g - 88, 22, 6, '#1d3557');              // short
    rect(x + 30, g - 86, 12, 5, '#c98b62');              // perna
    rect(x + 4, g - 100, 5, 14, '#c98b62');              // braço
    rect(x + 10, g - 124, 20, 20, '#c98b62');            // cabeça
    rect(x + 8, g - 128, 24, 7, '#ffffff');              // boné
    rect(x + 28, g - 124, 8, 3, '#ffffff');
    rect(x + 13, g - 116, 15, 4, '#1b1b1b');             // óculos escuros
    rect(x + 17, g - 108, 8, 2, '#7a2f2a');              // boca
    rect(x + 14, g - 102, 3, 6, '#ffd166');              // apito
  }

  function bubble(x, y, msg) {
    ctx.font = `8px ${FONT}`;
    const w = ctx.measureText(msg).width + 16, h = 22;
    const bx = Math.round(Math.max(6, Math.min(C.W - w - 6, x - w))), by = Math.round(y);
    ctx.fillStyle = '#ffffff'; rr(ctx, bx, by, w, h, 6); ctx.fill();
    ctx.strokeStyle = '#1d3557'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(bx + w - 18, by + h - 1); ctx.lineTo(bx + w - 4, by + h + 10); ctx.lineTo(bx + w - 30, by + h - 1); ctx.fill();
    ctx.fillStyle = '#1d3557'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(msg, bx + 8, by + 7);
  }

  // ---------- Daily de 1 hora: zona de sono ----------
  function drawDaily(e) {
    const x0 = Math.max(-10, e.x - S.cam), x1 = Math.min(C.W + 10, e.x + e.w - S.cam);
    if (x1 < 0 || x0 > C.W) return;
    ctx.fillStyle = 'rgba(52,32,110,.28)'; ctx.fillRect(Math.round(x0), 0, Math.round(x1 - x0), C.GROUND);
    ctx.fillStyle = 'rgba(52,32,110,.18)'; ctx.fillRect(Math.round(x0), C.GROUND, Math.round(x1 - x0), C.H - C.GROUND);
    // relógio na entrada e na saída
    for (const [wx, label] of [[e.x, 'DAILY'], [e.x + e.w, 'FIM']]) {
      const cx = Math.round(wx - S.cam);
      if (cx < -40 || cx > C.W + 40) continue;
      rect(cx - 1, 40, 2, C.GROUND - 40, 'rgba(201,182,255,.6)');
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx, 60, 16, 0, 7); ctx.fill();
      ctx.strokeStyle = '#6b4fd1'; ctx.lineWidth = 3; ctx.stroke();
      const a = S.t * 0.8;                    // ponteiro que não anda nunca
      ctx.strokeStyle = '#1d3557'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, 60); ctx.lineTo(cx + Math.sin(a) * 11, 60 - Math.cos(a) * 11); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, 60); ctx.lineTo(cx, 52); ctx.stroke();
      text(label === 'DAILY' ? 'DAILY 1H' : 'FIM', cx, 82, 6, '#e6dcff', 'center');
    }
    // zzz boiando
    for (let i = 0; i < 6; i++) {
      const zx = e.x + ((i * 137) % Math.max(1, e.w)) - S.cam, zy = 240 - ((i * 53 + S.t * 14) % 130);
      if (zx > x0 && zx < x1) text('z', zx, zy, 8 + (i % 2) * 2, 'rgba(230,220,255,.55)');
    }
  }

  // ---------- obstáculos e itens ----------
  function drawEntity(e) {
    const x = Math.round(e.x - S.cam), y = Math.round(e.y);
    if (x > C.W + 20 || x + e.w < -20) return;
    const bob = Math.round(Math.sin(S.t * 4 + e.x) * 2);
    switch (e.type) {
      case 'pr': {
        rect(x, y, e.w, e.h, '#3b2a1a');
        rect(x + 2, y + 2, e.w - 4, e.h - 4, '#c8955a');
        rect(x + 2, y + 2, e.w - 4, 6, '#dcae73');
        rect(x + e.w / 2 - 4, y + 2, 8, e.h - 4, '#e6cf9a');
        rect(x + 2, y + e.h - 6, e.w - 4, 4, '#a8763f');
        text('PR', x + e.w / 2, y + 16, 10, '#3b2a1a', 'center');
        break;
      }
      case 'bug': {
        // besouro vermelho de 6 patas; cai se debatendo, anda no chão, achata quando pisado
        const sq = e.state === 'squashed';
        if (e.state === 'fall') {
          const k = Math.max(0.2, Math.min(1, (e.y + e.h) / C.GROUND));
          ctx.fillStyle = `rgba(0,0,0,${0.28 * k})`;
          ctx.beginPath(); ctx.ellipse(x + e.w / 2, C.GROUND + 3, 20 * k, 4 * k, 0, 0, 7); ctx.fill();
        }
        if (sq) { ctx.globalAlpha = Math.max(0, 1 - e.t / 0.4); rect(x - 2, y + e.h - 8, e.w + 4, 8, '#2b2d42'); rect(x + 2, y + e.h - 7, e.w - 4, 5, '#e63946'); ctx.globalAlpha = 1; break; }
        const face = (e.dir || -1) < 0;          // cabeça para onde anda
        const step = e.state === 'walk' ? ((S.t * 14 | 0) % 2) : ((S.t * 24 | 0) % 2);
        const bx = x + 4, by = y + 6;
        // patas
        ctx.fillStyle = '#1b1b24';
        for (let i = 0; i < 3; i++) {
          const lx = bx + 6 + i * 10, up = (i + step) % 2 ? 2 : 0;
          ctx.fillRect(lx, by + 16 + up, 2, 8 - up); ctx.fillRect(lx + (face ? -2 : 2), by + 22, 3, 2);
        }
        // corpo e casco
        rect(bx, by, 32, 18, '#1b1b24');
        rect(bx + 1, by + 1, 30, 15, '#e63946');
        rect(bx + 15, by + 1, 2, 15, '#1b1b24');
        rect(bx + 3, by + 2, 10, 3, '#ff8a8f');
        for (const [dx, dy] of [[5, 7], [10, 11], [21, 5], [25, 10]]) rect(bx + dx, by + dy, 3, 3, '#1b1b24');
        // cabeça, olhos e antenas
        const hx = face ? bx - 8 : bx + 30;
        rect(hx, by + 4, 10, 11, '#1b1b24');
        rect(hx + (face ? 1 : 5), by + 6, 4, 4, '#ffffff'); rect(hx + (face ? 1 : 7), by + 7, 2, 2, '#1b1b24');
        rect(hx + (face ? 2 : 6), by - 2, 2, 6, '#1b1b24'); rect(hx + (face ? -1 : 8), by - 4, 3, 2, '#1b1b24');
        text('BUG', bx + 16, by + 6, 6, '#ffffff', 'center');
        break;
      }
      case 'email': {
        // envelope de convite que flutua e puxa: linhas de ímã quando o jogador está perto
        const p = S.p, pull = Math.abs(p.pull || 0);
        if (pull > 25) {
          ctx.strokeStyle = `rgba(255,209,102,${Math.min(0.8, pull / 200)})`; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
          ctx.lineDashOffset = -S.t * 40 * Math.sign(p.pull);
          ctx.beginPath(); ctx.moveTo(x + e.w / 2, y + e.h / 2); ctx.lineTo(p.x + p.w / 2 - S.cam, p.y + p.h / 2); ctx.stroke();
          ctx.setLineDash([]);
        }
        rect(x, y, e.w, e.h, '#1d3557');
        rect(x + 2, y + 2, e.w - 4, e.h - 4, '#ffffff');
        ctx.strokeStyle = '#9aa0ab'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x + 3, y + 3); ctx.lineTo(x + e.w / 2, y + e.h / 2 + 2); ctx.lineTo(x + e.w - 3, y + 3); ctx.stroke();
        ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(x + e.w / 2, y + e.h / 2 + 2, 5, 0, 7); ctx.fill();
        text('@', x + e.w / 2, y + e.h / 2 - 1, 6, '#ffffff', 'center');
        // etiqueta "1h" de reunião
        rect(x + e.w - 12, y - 8, 18, 12, '#ffd166'); text('1h', x + e.w - 3, y - 5, 6, '#1d3557', 'center');
        break;
      }
      case 'review': {
        // monitor do code review com o contador de comentários
        rect(x + 20, y + 40, 8, 10, '#3a3d46'); rect(x + 8, y + 50, 32, 6, '#3a3d46');
        rect(x, y, e.w, 42, '#23262e'); rect(x + 3, y + 3, e.w - 6, 30, '#2b1f3a');
        text('REVIEW', x + e.w / 2, y + 6, 6, '#ff7aa2', 'center');
        text(String(e.shots), x + e.w / 2, y + 17, 10, '#ffd166', 'center');
        const blink = (S.t * 3 | 0) % 2;
        rect(x + e.w - 8, y + 36, 4, 3, blink ? '#ff5d5d' : '#7a2f2a');
        break;
      }
      case 'comment': {
        ctx.fillStyle = '#ffffff'; rr(ctx, x, y, e.w, e.h, 4); ctx.fill();
        ctx.strokeStyle = '#1d3557'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x + e.w - 8, y + e.h - 1); ctx.lineTo(x + e.w, y + e.h + 5); ctx.lineTo(x + e.w - 14, y + e.h - 1); ctx.fill();
        text('nit:', x + e.w / 2, y + 5, 6, '#e63946', 'center');
        break;
      }
      case 'deploy': {
        const fl = (S.t * 20 | 0) % 2;
        rect(x + e.w - 4, y + 5, 10 + fl * 5, 12, '#ff9f1c'); rect(x + e.w - 2, y + 8, 6 + fl * 3, 6, '#ffe066');
        rect(x + 8, y, e.w - 12, e.h, '#1d3557');
        rect(x + 10, y + 2, e.w - 16, e.h - 4, '#e9eef5');
        ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(x, y + e.h / 2); ctx.lineTo(x + 12, y); ctx.lineTo(x + 12, y + e.h); ctx.fill();
        rect(x + e.w - 14, y - 6, 10, 6, '#e63946'); rect(x + e.w - 14, y + e.h, 10, 6, '#e63946');
        text('DEPLOY', x + 15, y + 8, 6, '#1d3557');
        break;
      }
      case 'checkpoint': {
        rect(x, y, 4, e.h, '#5b5f6b');
        const c = e.reached ? '#2ec4b6' : '#9aa0ab';
        const wave = e.reached ? Math.round(Math.sin(S.t * 8) * 2) : 0;
        rect(x + 4, y + 2 + wave, 42, 20, c);
        text('COMMIT', x + 7, y + 9 + wave, 6, '#ffffff');
        break;
      }
      case 'cafe': {
        const yy = y + bob;
        rect(x + 2, yy + 8, 16, 16, '#ffffff'); rect(x + 4, yy + 10, 12, 4, '#6b3e26');
        rect(x + 18, yy + 12, 4, 8, '#ffffff');
        ctx.fillStyle = 'rgba(255,255,255,.8)';
        for (let i = 0; i < 3; i++) ctx.fillRect(x + 5 + i * 4, yy + 2 - ((S.t * 10 + i * 3) % 6), 2, 4);
        break;
      }
      case 'gartic': {
        const yy = y + bob;
        const cs = ['#ff5d5d', '#ffd166', '#7CFC9A', '#4fd1ff'];
        ctx.fillStyle = '#1d3557'; rr(ctx, x, yy, e.w, e.h, 6); ctx.fill();
        cs.forEach((c, i) => rect(x + 3, yy + 3 + i * 4.5, e.w - 6, 4, c));
        text('G', x + e.w / 2, yy + 7, 10, '#1d3557', 'center');
        break;
      }
      case 'rollback': {
        const yy = y + bob;
        ctx.fillStyle = '#2ec4b6'; ctx.beginPath(); ctx.arc(x + 12, yy + 12, 12, 0, 7); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 12, yy + 12, 6, -2.4, 2.2); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x + 3, yy + 5); ctx.lineTo(x + 10, yy + 6); ctx.lineTo(x + 5, yy + 12); ctx.fill();
        text('+1', x + 12, yy - 10, 6, '#ffffff', 'center');
        break;
      }
      case 'sp': {
        const yy = y + bob;
        rect(x, yy, e.w, e.h, '#b7791f'); rect(x + 2, yy + 2, e.w - 4, e.h - 4, '#ffd166');
        text(String(e.value), x + e.w / 2, yy + 9, 10, '#7a4b00', 'center');
        break;
      }
    }
  }

  function drawPrize(id, x, y) {
    // ícone da peça do traje ganha na fase `id`
    x = Math.round(x); y = Math.round(y);
    if (id === 1) { ctx.fillStyle = '#ffce2e'; ctx.beginPath(); ctx.arc(x, y + 6, 12, Math.PI, 0); ctx.fill(); rect(x - 12, y + 6, 24, 3, '#e2a014'); }
    else if (id === 2) { rect(x - 14, y, 28, 2, '#2a1a14'); rect(x - 12, y - 4, 10, 10, '#2a1a14'); rect(x + 2, y - 4, 10, 10, '#2a1a14'); rect(x - 10, y - 2, 6, 6, '#5ac8f0'); rect(x + 4, y - 2, 6, 6, '#5ac8f0'); }
    else if (id === 3) { for (const dx of [-8, 8]) { ctx.fillStyle = '#f06234'; ctx.beginPath(); ctx.arc(x + dx, y, 7, 0, 7); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + dx - 3, y - 3, 2, 2); } }
    else if (id === 4) { for (const dx of [-10, 4]) { rect(x + dx, y - 6, 8, 6, '#28aa78'); rect(x + dx - 2, y, 12, 6, '#187a56'); } }
    else { ctx.fillStyle = '#ffce2e'; ctx.beginPath(); ctx.ellipse(x, y + 4, 14, 6, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x + 10, y - 4, 5, 0, 7); ctx.fill(); rect(x + 14, y - 4, 5, 2, '#f06234'); }
  }

  // ---------- Douglinhas ----------
  function playerFrame() {
    const p = S.p;
    if (S.mode === 'cut' && S.cut.dive !== undefined) return 'mergulho';
    if (S.mode === 'cut' && S.cut.t >= 1.0) return (S.t * 2 | 0) % 2 ? 'parado2' : 'parado1';
    if (p.hurtT > 0) return 'dano';
    if (!p.onGround) return p.vy < 0 ? 'pulo' : 'queda';
    if (p.ducking) return 'abaixar';
    return 'correr' + (1 + (Math.floor(S.runT * 11) % 6));
  }
  function drawPlayer() {
    const p = S.p;
    if (S.mode === 'play' && p.inv > 0 && p.hurtT <= 0 && Math.floor(p.inv * 14) % 2 === 0) return;
    const f = playerFrame();
    let cx = p.x + p.w / 2 - S.cam, by = p.y + p.h + (f === 'abaixar' ? 3 : 0);
    // café: rastro de velocidade
    if (p.coffee > 0 && S.mode === 'play') {
      ctx.fillStyle = 'rgba(255,255,255,.6)';
      for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(cx - 40 - ((S.t * 300 + i * 23) % 30)), Math.round(by - 20 - i * 16), 18, 2);
    }
    const dive = S.mode === 'cut' ? S.cut.dive : undefined;
    if (dive !== undefined) {
      // arco do pulo na piscina, girando
      const u = Math.min(1, dive), end = phase().end;
      const x0 = end + 55, x1 = end + 200;
      cx = x0 + (x1 - x0) * u - S.cam;
      by = C.GROUND - Math.sin(u * Math.PI) * 120 + u * 40;
      if (u >= 0.92) return;
      ctx.save(); ctx.translate(Math.round(cx), Math.round(by - 45)); ctx.rotate(u * 2.2);
      ctx.drawImage(sheet, FR[f] * CELL_W, S.stage * CELL_H, CELL_W, CELL_H, -CELL_AXIS, -CELL_GROUND + 45, CELL_W, CELL_H);
      ctx.restore();
      return;
    }
    ctx.drawImage(sheet, FR[f] * CELL_W, S.stage * CELL_H, CELL_W, CELL_H,
      Math.round(cx - CELL_AXIS), Math.round(by - CELL_GROUND), CELL_W, CELL_H);
    if (p.sleepy && S.mode === 'play') {
      for (let i = 0; i < 3; i++) {
        const u = (S.t * 0.9 + i / 3) % 1;
        ctx.globalAlpha = 1 - u;
        text('z', cx + 10 + u * 18 + i * 2, by - p.h - 8 - u * 26, 6 + i * 2, '#e6dcff');
      }
      ctx.globalAlpha = 1;
    }
    if (p.shield) {
      const cs = ['#ff5d5d', '#ffd166', '#7CFC9A', '#4fd1ff'];
      ctx.lineWidth = 2; ctx.strokeStyle = cs[(S.t * 8 | 0) % 4]; ctx.globalAlpha = 0.8;
      ctx.beginPath(); ctx.ellipse(Math.round(cx), Math.round(by - p.h / 2 - 4), 34, p.h / 2 + 10, 0, 0, 7); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // ---------- HUD ----------
  function drawHUD() {
    const p = S.p, ph = phase();
    for (let i = 0; i < Math.max(p.lives, 0); i++) pattern(HEART, 10 + i * 18, 10, 2, '#ff4d6d');
    let hx = 12 + Math.max(p.lives, 0) * 18;
    if (p.shield) { ctx.fillStyle = '#1d3557'; rr(ctx, hx, 8, 16, 16, 4); ctx.fill(); text('G', hx + 8, 12, 8, '#ffd166', 'center'); hx += 20; }
    if (p.coffee > 0) {
      rect(10, 28, 60, 5, 'rgba(0,0,0,.35)'); rect(10, 28, 60 * p.coffee / C.COFFEE_TIME, 5, '#c08552');
      text('CAFE', 74, 27, 6, '#fff');
    }
    // progresso até a piscina
    const bx = 220, bw = 200, k = Math.max(0, Math.min(1, p.x / ph.end));
    rect(bx, 15, bw, 4, 'rgba(0,0,0,.35)'); rect(bx, 15, bw * k, 4, '#4fd1ff');
    if (S.st.checkpoint) rect(bx + bw * S.st.checkpoint.x / ph.end, 12, 2, 10, '#2ec4b6');
    rect(bx + bw - 2, 11, 10, 12, '#56c8ee');
    ctx.drawImage(front, (S.stage + 1) * FRONT_W + 12, 0, 40, 30, Math.round(bx + bw * k - 8), 3, 20, 15);
    // story points
    rect(C.W - 92, 8, 14, 18, '#b7791f'); rect(C.W - 91, 9, 12, 16, '#ffd166');
    text(`${S.st.sp} SP`, C.W - 72, 12, 8, '#ffffff');
    if (S.banner > 0) {
      ctx.globalAlpha = Math.min(1, S.banner);
      text(`FASE ${ph.id}`, C.W / 2, 110, 10, '#ffd166', 'center');
      text(ph.name, C.W / 2, 128, 16, '#ffffff', 'center');
      ctx.globalAlpha = 1;
    }
    S.toasts.forEach((t, i) => {
      ctx.globalAlpha = Math.min(1, t.t * 2);
      text(t.msg, C.W / 2, 64 + i * 16, 8, t.color, 'center');
      ctx.globalAlpha = 1;
    });
    if (isTouch && S.mode === 'play') {
      button(C.W - 34, 32, 24, 20, 'II', togglePause, { small: true });
    }
  }

  // ---------- botões desenhados no canvas ----------
  function button(x, y, w, h, label, action, opt) {
    opt = opt || {};
    const enabled = opt.enabled !== false;
    S.ui.push({ x, y, w, h, action, enabled, primary: opt.primary });
    ctx.fillStyle = !enabled ? 'rgba(80,90,110,.8)' : opt.primary ? '#ffd166' : 'rgba(255,255,255,.92)';
    rr(ctx, x, y, w, h, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = `${opt.small ? 6 : 8}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = enabled ? '#1d3557' : '#c7cdd8';
    ctx.fillText(label, Math.round(x + w / 2), Math.round(y + h / 2 + 1));
  }
  function dim(a) { ctx.fillStyle = `rgba(6,24,40,${a})`; ctx.fillRect(0, 0, C.W, C.H); }

  // ---------- telas ----------
  function drawTitle() {
    drawBackground(S.titleCam);
    dim(0.45);
    const wave = i => Math.round(Math.sin(S.t * 3 + i * 0.5) * 3);
    const t1 = 'PISCINA DO', t2 = 'DOUGLINHAS';
    ctx.font = `14px ${FONT}`;
    [...t1].forEach((ch, i) => text(ch, 250 + i * 15, 52 + wave(i), 14, '#9de6fa'));
    [...t2].forEach((ch, i) => text(ch, 236 + i * 26, 76 + wave(i + 3), 24, '#ffd166'));
    // Douglinhas de frente, joinha de dono do time
    const bob = Math.round(Math.sin(S.t * 2.5) * 3);
    ctx.drawImage(front, 0, 0, FRONT_W, FRONT_H, 70, 70 + bob, FRONT_W * 2, FRONT_H * 2);
    S.ui.push({ x: 76, y: 70, w: 116, h: 196, action: () => { S.photo = true; } });   // clicar nele mostra a foto
    if (!S.photo) {                       // "clique aqui" na camiseta, piscando de leve
      ctx.globalAlpha = 0.65 + 0.35 * Math.sin(S.t * 4);
      text('CLIQUE', 134, 190 + bob, 6, '#ad1457', 'center');
      text('AQUI', 134, 200 + bob, 6, '#ad1457', 'center');
      ctx.globalAlpha = 1;
    }
    text('Atravesse a sprint e', 380, 122, 8, '#ffffff', 'center');
    text('chegue na piscina!', 380, 136, 8, '#ffffff', 'center');
    // fases
    PHASES.forEach((ph, i) => {
      const x = 236 + i * 58, y = 164;
      const unlocked = ph.id <= progress.unlocked && !ph.soon;
      button(x, y, 50, 40, ph.soon ? 'breve' : unlocked ? `${ph.id}` : '?', () => startPhase(i), { enabled: unlocked, primary: false });
      text(`FASE ${ph.id}`, x + 25, y + 46, 6, unlocked ? '#ffffff' : '#9aa0ab', 'center');
      if (progress.best[ph.id]) text(`${progress.best[ph.id]} SP`, x + 25, y + 56, 6, '#ffd166', 'center');
    });
    const last = Math.max(0, Math.min(progress.unlocked, PHASES.length) - 1);
    const playIdx = PHASES[last].soon ? PHASES.findIndex(p => !p.soon) : last;
    button(300, 244, 160, 30, isTouch ? 'TOQUE PARA JOGAR' : 'ENTER PARA JOGAR', () => startPhase(playIdx), { primary: true });
    if (!isTouch) text('SETAS: andar, pular e abaixar   ESPACO: pular   P: pausa', C.W / 2, 300, 6, '#d6e2f0', 'center');
    text('Café: corre  ·  Gartic: escudo  ·  Rollback: +1 vida  ·  Pise nos bugs', C.W / 2, 316, 6, '#d6e2f0', 'center');
    button(C.W - 70, 10, 60, 20, muted ? 'SOM: NÃO' : 'SOM: SIM', toggleMute, { small: true });
  }

  // O Douglinhas de verdade (foto pixelizada), aberta ao clicar nele no título.
  function drawPhoto() {
    S.ui = [];
    dim(0.75);
    const pw = photo.width || 96, ph = photo.height || 246;
    const bw = pw + 24, bh = ph + 52, bx = Math.round((C.W - bw) / 2), by = Math.round((C.H - bh) / 2);
    ctx.fillStyle = '#ffffff'; rr(ctx, bx, by, bw, bh, 8); ctx.fill();
    ctx.drawImage(photo, bx + 12, by + 12);
    text('O DOUGLINHAS', C.W / 2, by + ph + 22, 8, '#1d3557', 'center');
    text('DE VERDADE', C.W / 2, by + ph + 34, 6, '#5b5f6b', 'center');
    S.ui.push({ x: 0, y: 0, w: C.W, h: C.H, action: () => { S.photo = false; }, primary: true });
  }

  function drawWorld() {
    const ox = S.shake > 0 ? Math.round((Math.random() - 0.5) * 6) : 0;
    ctx.save(); ctx.translate(ox, 0);
    drawBackground(S.cam, phase().end, phase().scene);
    for (const e of S.ents) if (e.type === 'daily' && e.alive) drawDaily(e);
    for (const e of S.ents) if (e.alive || e.type === 'checkpoint') drawEntity(e);
    drawPlayer();
    for (const q of S.parts) rect(q.x - S.cam, q.y, q.s, q.s, q.c);
    ctx.restore();
  }

  function drawCut() {
    const c = S.cut, end = phase().end, gx = end + 350 - S.cam;
    if (c.t > 1.1 && c.t < 3.4) bubble(gx + 10, C.GROUND - 160, phase().guard);
    if (c.t >= 2.6 && c.t < 3.4) {
      const u = (c.t - 2.6) / 0.8, p = S.p;
      const x0 = gx + 20, y0 = C.GROUND - 120, x1 = p.x + 15 - S.cam, y1 = p.y + 4;
      drawPrize(phase().id, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 60);
    }
    if (c.final && c.t > 3.6 && c.t < 4.7) bubble(gx + 10, C.GROUND - 160, 'Agora sim! Pode pular!');
    if (c.final && c.t > 6.0) text('ELE CONSEGUIU!', C.W / 2, 70, 16, '#ffd166', 'center');
  }

  function drawDone() {
    dim(0.6);
    const ph = phase(), final = S.cut && S.cut.final;
    const bx = 120, by = 40, bw = 400, bh = 280;
    ctx.fillStyle = '#0d3a5a'; rr(ctx, bx, by, bw, bh, 12); ctx.fill();
    ctx.strokeStyle = '#4fd1ff'; ctx.lineWidth = 3; ctx.stroke();
    text(final ? 'ZEROU!' : 'SPRINT ENTREGUE!', C.W / 2, by + 18, 14, '#ffd166', 'center');
    ctx.drawImage(front, (S.stage + 1) * FRONT_W, 0, FRONT_W, FRONT_H, bx + 26, by + 60, FRONT_W * 1.5, FRONT_H * 1.5);
    const tx = bx + 150;
    text(`Fase ${ph.id}: ${ph.name}`, tx, by + 64, 8, '#ffffff');
    text('Ganhou:', tx, by + 88, 8, '#9de6fa');
    text(ph.prize, tx, by + 102, 10, '#ffffff');
    text('Story points:', tx, by + 128, 8, '#9de6fa');
    text(`${S.st.sp} SP`, tx, by + 142, 12, '#ffd166');
    if (S.prevBest && S.prevBest >= S.st.sp) text(`Recorde: ${S.prevBest} SP`, tx, by + 164, 6, '#d6e2f0');
    else if (S.prevBest) text('Novo recorde!', tx, by + 164, 8, '#7CFC9A');
    const next = PHASES[S.phaseIdx + 1];
    if (next && !next.soon) button(tx, by + 190, 200, 28, `FASE ${next.id} >`, () => startPhase(S.phaseIdx + 1), { primary: true });
    else if (next) text(`Fase ${next.id} chega em breve!`, tx, by + 196, 8, '#ffffff');
    button(tx, by + 228, 96, 26, 'DE NOVO', () => startPhase(S.phaseIdx), { primary: !next || !!next.soon });
    button(tx + 104, by + 228, 96, 26, 'MENU', goTitle);
  }

  function drawPause() {
    dim(0.55);
    text('PAUSADO', C.W / 2, 110, 16, '#ffffff', 'center');
    button(C.W / 2 - 80, 150, 160, 30, 'CONTINUAR', togglePause, { primary: true });
    button(C.W / 2 - 80, 190, 160, 30, 'MENU', goTitle);
    button(C.W / 2 - 80, 230, 160, 24, muted ? 'SOM: NÃO' : 'SOM: SIM', toggleMute, { small: true });
  }

  function drawGameOver() {
    dim(0.6);
    text('SPRINT CANCELADA!', C.W / 2, 100, 14, '#ff7aa2', 'center');
    text('O Douglinhas ficou sem vidas.', C.W / 2, 128, 8, '#ffffff', 'center');
    const cp = S.st.checkpoint;
    button(C.W / 2 - 120, 160, 240, 30, cp ? 'VOLTAR DO ÚLTIMO COMMIT' : 'RECOMEÇAR A FASE', () => startPhase(S.phaseIdx, !!cp), { primary: true });
    button(C.W / 2 - 120, 200, 240, 26, 'MENU', goTitle);
  }

  function draw() {
    S.ui = [];
    ctx.imageSmoothingEnabled = false;
    if (S.mode === 'loading') { rect(0, 0, C.W, C.H, '#06263d'); text('Carregando...', C.W / 2, C.H / 2, 8, '#fff', 'center'); return; }
    if (S.mode === 'title') { drawTitle(); if (S.photo) drawPhoto(); return; }
    drawWorld();
    if (S.mode === 'cut') drawCut();
    if (S.mode === 'play' || S.mode === 'pause' || S.mode === 'gameover') drawHUD();
    if (S.mode === 'pause') drawPause();
    else if (S.mode === 'gameover') drawGameOver();
    else if (S.mode === 'done') drawDone();
  }

  // ---------- laço ----------
  const STEP = 1 / 120;
  let last = 0, acc = 0;
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0);
    last = ts; acc += dt;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
    draw();
    requestAnimationFrame(frame);
  }

  const loaded = Promise.all([sheet, front, photo].map(img => img.decode ? img.decode().catch(() => null) : null));
  const fontReady = document.fonts && document.fonts.load ? Promise.race([
    document.fonts.load(`8px ${FONT}`), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();
  Promise.all([loaded, fontReady]).then(() => { buildOffice(); S.mode = 'title'; });
  requestAnimationFrame(frame);
  if (/[?&]debug\b/.test(location.search)) window.__pdd = { S, startPhase, startCutscene, keys };
})();
