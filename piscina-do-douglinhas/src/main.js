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
  // música tema (src/musica.js): gerada uma vez e tocada em loop; some com volume, não para
  let music = null, musicPcm = null;
  const MUSIC_VOL = 0.45, MUSIC_SR = 22050;
  // gera as amostras fora do laço (~80 ms no PC), logo depois de carregar, antes do 1º toque
  function prepareMusic() { if (!musicPcm) musicPcm = Musica.render(Musica.TEMA, MUSIC_SR); }
  function musicTick() {
    if (!actx) return;                                   // só depois do primeiro toque/tecla
    const want = Musica.deveTocar(S.mode, muted);
    if (!music) {
      if (!want) return;
      prepareMusic();
      const buf = actx.createBuffer(1, musicPcm.length, MUSIC_SR);
      buf.getChannelData(0).set(musicPcm);
      const src = actx.createBufferSource(), g = actx.createGain();
      src.buffer = buf; src.loop = true; g.gain.value = 0;
      src.connect(g).connect(actx.destination); src.start();
      music = { g, want: false };
    }
    if (music.want !== want) { music.want = want; music.g.gain.setTargetAtTime(want ? MUSIC_VOL : 0, actx.currentTime, 0.08); }
  }
  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem('pdd-mudo', muted ? '1' : '0'); } catch (_) { /* ok */ }
    if (!muted) sfx('click');
  }

  // ---------- modo de dificuldade ----------
  let modeId = 'facil';
  try { const m = localStorage.getItem('pdd-modo'); if (Logic.MODES[m]) modeId = m; } catch (_) { /* sem storage */ }
  const MODE = () => Logic.MODES[modeId];
  function setMode(id) { modeId = id; try { localStorage.setItem('pdd-modo', id); } catch (_) { /* ok */ } }
  const bestKey = id => modeId === 'facil' ? id : `${modeId}-${id}`;   // fácil mantém o recorde antigo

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
    if (stick) stick.release();
    document.querySelectorAll('[data-k].on').forEach(b => b.classList.remove('on'));
  }
  addEventListener('keydown', e => {
    audio();
    const k = KEYMAP[e.code];
    if (k) { e.preventDefault(); if (!e.repeat) press(k); else keys[k] = true; }
    if (e.repeat) return;
    if (e.code === 'Enter') confirm();
    else if (S.mode === 'title' && !S.photo && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
      const ids = Object.keys(Logic.MODES), i = ids.indexOf(modeId) + (e.code === 'ArrowRight' ? 1 : -1);
      setMode(ids[(i + ids.length) % ids.length]); sfx('click');
    }
    else if (S.photo && e.code === 'Escape') S.photo = false;
    else if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
    else if (e.code === 'KeyM') toggleMute();
  });
  addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });
  // aba escondida para o laço (e o musicTick dele): cala a música aqui mesmo
  addEventListener('blur', () => { releaseAll(); if (S.mode === 'play') S.mode = 'pause'; musicTick(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { releaseAll(); if (S.mode === 'play') S.mode = 'pause'; }
    if (actx) { if (document.hidden) actx.suspend(); else actx.resume(); }
    musicTick();
  });

  const isTouch = ('ontouchstart' in window) || matchMedia('(pointer: coarse)').matches;
  if (isTouch) document.body.classList.add('touch');
  // direcional (bolinha) do celular: anda para os lados e, puxando para baixo, abaixa. Pular fica só no botão ▲.
  // (a captura do vídeo abre só a pasta do jogo: sem o comum/, o jogo segue pelo teclado)
  const stick = window.Joystick && isTouch ? window.Joystick.create({
    zone: document.getElementById('direcional'),
    vertical: () => 55,
    onDown: k => { audio(); if (k !== 'up') press(k); },
    onUp: k => {
      if (k === 'down' && document.querySelector('[data-k="down"].on')) return;   // o botão ▼ ainda está apertado
      if (k !== 'up') keys[k] = false;
    },
  }) : null;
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

  // analytics (Umami): até onde as pessoas chegam em cada fase. Só fase e modo — nunca dado pessoal.
  function conta(acao, ph = phase()) {
    try { if (window.umami) window.umami.track(`Douglinhas F${ph.id}: ${acao}`, { fase: ph.id, modo: modeId }); } catch (_) { /* sem analytics, o jogo segue */ }
  }

  function startPhase(idx, fromCheckpoint) {
    const ph = PHASES[idx];
    if (!(S.mode === 'gameover' && idx === S.phaseIdx)) conta('começou', ph);   // tentar de novo depois de perder não conta como começo
    const cp = fromCheckpoint ? S.st.checkpoint : null;
    S.phaseIdx = idx;
    S.stage = Logic.stageForPhase(ph.id);
    S.ents = Logic.buildLevel(ph, cp ? cp.x + 1 : 0, MODE());
    S.cam = cp ? cp.x - 140 : 0;
    S.p = Logic.createPlayer(S.cam + 130, ph.speed, MODE());
    S.finale = null;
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
    pit: ['Cuidado com o buraco!', '#ffd166'],
    pacote: ['Pacote quebrado: não fique parado!', '#ffd166'],
    fortify: ['Fortify: passe com o laser desligado', '#ff7aa2'],
    hml: ['Homologação fora do ar!', '#ff7aa2'],
    gate: ['Homologação demorada... espere!', '#ffd166'],
    card: ['Bloqueio do card: não encoste!', '#ff7aa2'],
    merge: ['Merge conflict!', '#ff7aa2'],
    agenda: ['Erro de agendamento!', '#ffd166'],
    poc: ['POC que virou produção! Pise nela.', '#7CFC9A'],
    boss: ['BUG EM PRODUÇÃO! Pegue os hotfix!', '#ff5d5d'],
  };
  function updatePlay(dt) {
    const p = S.p, ph = phase();
    const input = S.inputOverride || {                    // inputOverride: só a captura do vídeo (?debug)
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
      else if (o.kind === 'giant') {
        sfx('splash'); sfx('hit'); S.shake = 0.7;
        burst(o.e.x + o.e.w / 2, C.GROUND - 10, ['#ffffff', '#ff3b3b', '#ffd166', '#2b2d42'], 50, 260, 120);
        toast('PISÃO GIGANTE!', '#ffd166');
      }
      else if (o.kind === 'block') { sfx('hit'); toast('Card bloqueado! Travou...', '#ff7aa2'); }
      else if (o.kind === 'boss') {
        S.shake = 0.35; burst(cx, cy, ['#ffffff', '#7CFC9A', '#ff5d5d'], 30, 180);
        if (o.result === 'dead') { sfx('power'); toast('Bug em produção corrigido!', '#7CFC9A'); }
        else { sfx('power'); toast(`Hotfix! Faltam ${o.e.hp}`, '#7CFC9A'); }
      }
      else if (o.kind === 'item') {
        if (o.type === 'sp') { sfx('coin'); burst(cx, cy, ['#ffd166', '#fff'], 8, 80); }
        else if (o.type === 'hotfix') { /* o aviso vem do kind 'boss' */ }
        else { sfx('power'); burst(cx, cy, ['#ffd166', '#4fd1ff', '#ff7aa2', '#7CFC9A'], 16, 120); toast(PRIZE_TEXT[o.type]); }
      } else if (o.kind === 'checkpoint') {
        sfx('checkpoint'); toast('Commit salvo!', '#7CFC9A');
      } else if (o.kind === 'damage') {
        if (o.type === 'buraco') toast('Caiu no buraco!', '#ff7aa2');
        if (o.result === 'shield') { sfx('shield'); toast('O Gartic segurou!', '#ffd166'); burst(p.x + 15, p.y + 30, ['#ff5d5d', '#ffd166', '#4fd1ff', '#7CFC9A'], 14, 140); }
        else { sfx(o.result === 'dead' ? 'dead' : 'hit'); S.shake = 0.25; burst(p.x + 15, p.y + 30, ['#ffffff', '#ff7aa2'], 10, 100); }
        if (o.result === 'dead') { S.mode = 'gameover'; conta('perdeu'); return; }
      }
    }
    if (p.x >= ph.end) startCutscene();
  }

  // Cena final: salva-vidas barra, entrega a peça do traje, (fase 5) pulo na piscina.
  function startCutscene() {
    S.mode = 'cut';
    const p = S.p;                        // pousa: pode ter cruzado a linha no ar
    p.h = C.PH; p.y = C.GROUND - C.PH; p.vy = 0; p.onGround = true; p.ducking = false; p.hurtT = 0; p.inv = 0;
    for (const e of S.ents) if (['deploy', 'bug', 'comment', 'agenda', 'poc', 'hotfix'].includes(e.type)) e.alive = false;
    p.blocked = 0; p.lock = false;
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
      if (c.t >= 4.6 && c.t < 5.8) c.dive = (c.t - 4.6) / 1.2;
      if (c.t >= 5.8) {                      // nadando na piscina
        c.dive = undefined; c.swim = c.t - 5.8;
        if (Math.random() < 0.12) burst(swimX(c.swim), C.GROUND + 6, ['#ffffff', '#9de6fa'], 3, 50, 60);
      }
      if (c.t >= 5.6 && !c.splash) {
        c.splash = true; sfx('splash');
        burst(end + 200, C.GROUND + 6, ['#ffffff', '#9de6fa', '#56c8ee'], 40, 160, 120);
      }
      if (c.t >= 6.0 && !c.party) { c.party = true; sfx('win'); }
      if (c.party && Math.random() < 0.5) burst(S.cam + Math.random() * C.W, -5, ['#ff5d5d', '#ffd166', '#4fd1ff', '#7CFC9A', '#ff7aa2'], 2, 40, -60);
      if (c.t >= 10.5) finishPhase();
    } else if (c.t >= 4.6) finishPhase();
  }
  // posição do Douglinhas nadando de um lado para o outro da piscina
  function swimX(t) {
    const x0 = phase().end + 90, pw = 240;
    return x0 + 40 + (Math.sin(t * 0.9 - Math.PI / 2) * 0.5 + 0.5) * (pw - 80);
  }

  function finishPhase() {
    const ph = phase();
    S.prevBest = progress.best[bestKey(ph.id)] || 0;
    progress = Logic.completePhase(progress, ph.id, S.st.sp, PHASES.length, bestKey(ph.id));
    saveProgress(); conta('venceu');
    if (!S.cut.final) sfx('win');
    S.mode = 'done';
    if (S.cut.final && window.Convite) window.Convite.mostra(() => S.mode === 'done' && !!S.cut && S.cut.final);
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
    SCENES.pipeline = buildPipeline();
    SCENES.sexta = buildSexta();
    SCENES.quintal = buildQuintal();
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

  function drawGrate(cam) {
    rect(0, C.GROUND, C.W, C.H - C.GROUND, '#3a4150');
    rect(0, C.GROUND, C.W, 3, '#5a6478');
    ctx.fillStyle = '#2c3240';
    for (let x = -((cam % 12) + 12) % 12; x < C.W; x += 12) ctx.fillRect(Math.round(x), C.GROUND + 3, 2, C.H);
    rect(0, C.GROUND + 24, C.W, 2, '#2c3240');
  }
  function drawWarmCarpet(cam) {
    rect(0, C.GROUND, C.W, C.H - C.GROUND, '#7a5f6e');
    rect(0, C.GROUND, C.W, 2, '#9a7d8c');
    ctx.fillStyle = '#6a5060';
    for (let x = -((cam % 32) + 32) % 32; x < C.W; x += 32) ctx.fillRect(Math.round(x), C.GROUND + 2, 2, C.H);
  }
  function drawGrass(cam) {
    rect(0, C.GROUND, C.W, C.H - C.GROUND, '#4caf50');
    rect(0, C.GROUND, C.W, 4, '#7bd17f');
    ctx.fillStyle = '#c9b89a';                     // caminho de pedras
    for (let x = -((cam % 40) + 40) % 40; x < C.W; x += 40) ctx.fillRect(Math.round(x) + 4, C.GROUND + 18, 26, 12);
    ctx.fillStyle = '#3e9a43';
    for (let x = -((cam % 16) + 16) % 16; x < C.W; x += 16) ctx.fillRect(Math.round(x), C.GROUND + 4, 2, 4);
  }

  // Pipeline: sala de servidores, racks piscando e o quadro do CI/CD.
  function buildPipeline() {
    const far = layer(360, C.GROUND, g => {
      g.fillStyle = '#1e2433'; g.fillRect(0, 0, 360, C.GROUND);
      g.fillStyle = '#272f42'; g.fillRect(0, 0, 360, 18);
      g.fillStyle = '#9de6fa'; g.fillRect(40, 6, 80, 4); g.fillRect(220, 6, 80, 4);
      // quadro do pipeline
      g.fillStyle = '#0d1220'; g.fillRect(30, 40, 300, 70);
      const st = [['BUILD', '#2ec4b6'], ['TEST', '#2ec4b6'], ['SCAN', '#e63946'], ['DEPLOY', '#5b6478']];
      st.forEach(([n, c], i) => {
        const x = 40 + i * 72;
        g.fillStyle = c; g.fillRect(x, 60, 60, 30);
        text(n, x + 30, 70, 6, '#ffffff', 'center', g);
        if (i < 3) { g.fillStyle = '#5b6478'; g.fillRect(x + 60, 74, 12, 2); }
      });
      text('PIPELINE #4721', 180, 46, 6, '#9de6fa', 'center', g);
    });
    const mid = layer(800, C.GROUND, g => {
      const G = C.GROUND;
      const rack = x => {
        g.fillStyle = '#111521'; g.fillRect(x, G - 190, 70, 190);
        g.fillStyle = '#2a3245'; g.fillRect(x + 4, G - 186, 62, 182);
        for (let i = 0; i < 9; i++) {
          const y = G - 180 + i * 20;
          g.fillStyle = '#161b28'; g.fillRect(x + 8, y, 54, 14);
          const cs = ['#7CFC9A', '#4fd1ff', '#ffd166', '#7CFC9A', '#ff5d5d'];
          for (let k = 0; k < 4; k++) { g.fillStyle = cs[(i + k) % 5]; g.fillRect(x + 12 + k * 6, y + 5, 3, 3); }
        }
      };
      rack(40); rack(120); rack(440); rack(520); rack(600);
      // bandeja de cabos
      g.fillStyle = '#3a4252'; g.fillRect(0, 40, 800, 8);
      g.strokeStyle = '#4fd1ff'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, 48); g.quadraticCurveTo(200, 80, 400, 48); g.quadraticCurveTo(600, 80, 800, 48); g.stroke();
      // placa
      g.fillStyle = '#e63946'; g.fillRect(260, G - 150, 120, 40);
      text('NAO MEXA', 320, G - 142, 8, '#ffffff', 'center', g);
      text('EM PROD', 320, G - 126, 8, '#ffd166', 'center', g);
    });
    return { far, mid, floor: drawGrate };
  }

  // Sexta, 17h59: escritório vazio no pôr do sol.
  function buildSexta() {
    const far = layer(360, C.GROUND, g => {
      g.fillStyle = '#f1d9c4'; g.fillRect(0, 0, 360, C.GROUND);
      g.fillStyle = '#e2c3a8'; g.fillRect(0, 0, 360, 22);
      g.fillStyle = '#7d6a5e'; g.fillRect(30, 40, 200, 130);
      const sky = g.createLinearGradient(0, 44, 0, 166);
      sky.addColorStop(0, '#ff8c5a'); sky.addColorStop(0.6, '#ffb36b'); sky.addColorStop(1, '#ffd89b');
      g.fillStyle = sky; g.fillRect(34, 44, 192, 122);
      g.fillStyle = '#fff1b8'; g.beginPath(); g.arc(130, 150, 22, 0, 7); g.fill();
      for (const [x, y, w] of [[38, 110, 26], [70, 96, 22], [96, 120, 30], [150, 90, 24], [180, 108, 30]]) { g.fillStyle = '#7a4e5e'; g.fillRect(x, y, w, 166 - y); }
      g.fillStyle = '#7d6a5e'; g.fillRect(128, 44, 4, 122);
      // relógio digital
      g.fillStyle = '#1b1b24'; g.fillRect(260, 60, 80, 34);
      text('17:59', 300, 70, 10, '#ff3b3b', 'center', g);
    });
    const mid = layer(860, C.GROUND, g => {
      const G = C.GROUND;
      const desk = x => {
        g.fillStyle = '#9b6f45'; g.fillRect(x, G - 58, 130, 8);
        g.fillStyle = '#7a5434'; g.fillRect(x + 6, G - 50, 6, 50); g.fillRect(x + 118, G - 50, 6, 50);
        g.fillStyle = '#23262e'; g.fillRect(x + 20, G - 96, 46, 34);
        g.fillStyle = '#ff3b3b'; g.fillRect(x + 23, G - 93, 40, 27);
        text('ALERTA', x + 43, G - 84, 6, '#ffffff', 'center', g);
        g.fillStyle = '#3f6fb5'; g.fillRect(x + 84, G - 80, 24, 22); g.fillRect(x + 88, G - 86, 16, 6);   // mochila pronta
      };
      desk(30); desk(470);
      // faixa
      g.fillStyle = '#ffd166'; g.fillRect(220, G - 230, 180, 30);
      text('SEXTOU!', 310, G - 222, 12, '#e63946', 'center', g);
      // caixa de pizza
      g.fillStyle = '#c8955a'; g.fillRect(260, G - 18, 60, 18); g.fillStyle = '#a8763f'; g.fillRect(260, G - 18, 60, 3);
      // planta e porta de saída
      g.fillStyle = '#c96b3c'; g.fillRect(680, G - 24, 22, 24);
      g.fillStyle = '#3fa34d'; g.fillRect(674, G - 62, 12, 40); g.fillRect(690, G - 54, 12, 32);
      g.fillStyle = '#5b5f6b'; g.fillRect(760, G - 150, 70, 150); g.fillStyle = '#2ec4b6'; g.fillRect(770, G - 170, 50, 14);
      text('SAIDA', 795, G - 167, 6, '#ffffff', 'center', g);
    });
    return { far, mid, floor: drawWarmCarpet };
  }

  // Quintal do Douglas: céu, casa, cerca e churrasqueira.
  function buildQuintal() {
    const far = layer(480, C.GROUND, g => {
      const sky = g.createLinearGradient(0, 0, 0, C.GROUND);
      sky.addColorStop(0, '#5ec2ff'); sky.addColorStop(1, '#cdefff');
      g.fillStyle = sky; g.fillRect(0, 0, 480, C.GROUND);
      g.fillStyle = '#ffffff';
      for (const [x, y] of [[40, 40], [250, 70], [380, 30]]) { g.fillRect(x, y, 60, 14); g.fillRect(x + 12, y - 8, 34, 10); }
      g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(420, 70, 22, 0, 7); g.fill();
      // casa
      g.fillStyle = '#f4e1c1'; g.fillRect(60, 120, 200, 184);
      g.fillStyle = '#c0583c'; g.beginPath(); g.moveTo(40, 124); g.lineTo(160, 70); g.lineTo(280, 124); g.fill();
      g.fillStyle = '#7fd3ff'; g.fillRect(90, 160, 40, 34); g.fillRect(190, 160, 40, 34);
      g.fillStyle = '#9b6f45'; g.fillRect(140, 220, 36, 84);
    });
    const mid = layer(900, C.GROUND, g => {
      const G = C.GROUND;
      // cerca
      g.fillStyle = '#d9b382';
      for (let x = 0; x < 900; x += 22) { g.fillRect(x, G - 70, 16, 70); g.fillRect(x + 4, G - 76, 8, 6); }
      g.fillStyle = '#b98a52'; g.fillRect(0, G - 56, 900, 6); g.fillRect(0, G - 26, 900, 6);
      // churrasqueira
      g.fillStyle = '#8a8f99'; g.fillRect(200, G - 120, 70, 120); g.fillStyle = '#5b5f6b'; g.fillRect(210, G - 100, 50, 30);
      g.fillStyle = '#ff7a3d'; g.fillRect(214, G - 80, 42, 6);
      text('CHURRAS', 235, G - 116, 6, '#ffffff', 'center', g);
      // coqueiro
      g.fillStyle = '#a0703f'; g.fillRect(520, G - 170, 10, 170);
      g.fillStyle = '#2f8f3e';
      for (const [dx, dy, w] of [[-40, -180, 44], [6, -184, 44], [-22, -192, 48], [-12, -172, 34]]) g.fillRect(520 + dx, G + dy, w, 8);
      // arbusto
      g.fillStyle = '#2f8f3e'; g.fillRect(700, G - 40, 80, 40); g.fillStyle = '#3fa34d'; g.fillRect(708, G - 50, 60, 20);
    });
    return { far, mid, floor: drawGrass };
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

  // ---------- buracos no chão (pit) e homologação que sai do ar (hml) ----------
  function drawHole(e) {
    const x = Math.round(e.x - S.cam), w = e.w;
    if (x > C.W || x + w < 0) return;
    const up = e.type === 'hml' && Logic.hmlUp(e);
    if (up) {
      const warn = !Logic.hmlUp({ t: e.t + 0.45, phase: e.phase, on: e.on, off: e.off }) && (S.t * 12 | 0) % 2;
      rect(x, C.GROUND, w, C.H - C.GROUND, '#4a5568');
      rect(x, C.GROUND, w, 4, warn ? '#ff3b3b' : '#7CFC9A');
      ctx.fillStyle = '#3a4252';
      for (let i = 8; i < w; i += 16) ctx.fillRect(x + i, C.GROUND + 8, 8, C.H - C.GROUND - 12);
      text('HML', x + w / 2, C.GROUND + 18, 8, warn ? '#ff3b3b' : '#c7ccd6', 'center');
      return;
    }
    rect(x, C.GROUND, w, C.H - C.GROUND, '#05070d');
    rect(x, C.GROUND, 3, C.H - C.GROUND, '#2a2f3a'); rect(x + w - 3, C.GROUND, 3, C.H - C.GROUND, '#2a2f3a');
    ctx.strokeStyle = '#1f2633'; ctx.lineWidth = 2;               // cabos pendurados
    for (let i = 14; i < w - 10; i += 26) { ctx.beginPath(); ctx.moveTo(x + i, C.GROUND); ctx.quadraticCurveTo(x + i + 8, C.GROUND + 30, x + i + 16, C.GROUND); ctx.stroke(); }
    if (e.type === 'hml') {
      const bx = x + w / 2 - 40, by = C.GROUND - 34;
      rect(bx, by, 80, 18, '#e63946');
      text('FORA DO AR', bx + 40, by + 6, 6, '#ffffff', 'center');
    }
  }

  // ---------- Bug em produção (chefão) ----------
  function drawBoss(e, x, y) {
    const hurt = e.hurt > 0 && (S.t * 20 | 0) % 2;
    const W = e.w, H = e.h;
    const step = (S.t * 6 | 0) % 2;
    // patas
    ctx.fillStyle = '#1b1b24';
    for (let i = 0; i < 3; i++) {
      const lx = x + 22 + i * 26, up = (i + step) % 2 ? 4 : 0;
      ctx.fillRect(lx, y + H - 26 + up, 6, 26 - up); ctx.fillRect(lx - 6, y + H - 6, 10, 6);
    }
    // casco
    rect(x + 10, y + 30, W - 10, H - 52, '#1b1b24');
    rect(x + 14, y + 34, W - 18, H - 60, hurt ? '#ffffff' : '#d62839');
    rect(x + 14 + (W - 18) / 2 - 2, y + 34, 4, H - 60, '#1b1b24');
    rect(x + 20, y + 38, 26, 8, hurt ? '#ffffff' : '#ff6b6b');
    for (const [dx, dy] of [[24, 54], [40, 72], [70, 48], [84, 70], [58, 86]]) rect(x + dx, y + dy, 8, 8, '#1b1b24');
    // cabeça com cara de bravo
    rect(x - 10, y + 40, 34, 40, '#1b1b24');
    rect(x - 6, y + 48, 12, 10, '#ffffff'); rect(x - 4, y + 52, 5, 5, '#ff3b3b');
    rect(x + 10, y + 48, 10, 10, '#ffffff'); rect(x + 12, y + 52, 5, 5, '#ff3b3b');
    rect(x - 8, y + 44, 14, 3, '#ff3b3b'); rect(x + 8, y + 44, 14, 3, '#ff3b3b');
    rect(x - 4, y + 68, 22, 4, '#ffffff');
    for (let i = 0; i < 4; i++) rect(x - 2 + i * 6, y + 72, 3, 4, '#ffffff');
    // antenas e sirene
    rect(x + 2, y + 22, 3, 18, '#1b1b24'); rect(x + 16, y + 22, 3, 18, '#1b1b24');
    const siren = (S.t * 6 | 0) % 2;
    rect(x - 2, y + 10, 26, 14, siren ? '#ff3b3b' : '#4fd1ff'); rect(x + 4, y + 6, 14, 4, '#ffffff');
    text('PROD', x + W / 2 + 10, y + 52, 8, '#ffffff', 'center');
    text('500', x + W / 2 + 10, y + 66, 8, '#ffd166', 'center');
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
        text(e.label || 'nit:', x + e.w / 2, y + 5, 6, '#e63946', 'center');
        break;
      }
      case 'pacote': {
        // pacote npm de papelão; treme antes de cair
        const sh = e.state === 'crack' ? Math.round(Math.sin(S.t * 60) * 2) : 0;
        const px = x + sh;
        rect(px, y, e.w, e.h, '#5a3a1e'); rect(px + 2, y + 2, e.w - 4, e.h - 4, '#b98a52');
        rect(px + 2, y + 2, e.w - 4, 4, '#d0a56b');
        rect(px + e.w / 2 - 3, y + 2, 6, e.h - 4, '#e0c48e');
        text('npm', px + 12, y + 9, 6, '#5a3a1e', 'center');
        // rachaduras
        ctx.strokeStyle = '#3b2412'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(px + 30, y + 3); ctx.lineTo(px + 34, y + 10); ctx.lineTo(px + 31, y + 16); ctx.lineTo(px + 36, y + e.h - 3); ctx.stroke();
        break;
      }
      case 'fortify': {
        const on = Logic.fortifyOn(e), soon = !on && Logic.fortifyOn({ t: e.t + 0.35, phase: e.phase, on: e.on, off: e.off });
        // emissores no teto do arco e no chão
        rect(x - 6, y - 16, e.w + 12, 16, '#2b2f3a'); rect(x - 4, y - 14, e.w + 8, 12, '#3d4352');
        rect(x - 6, C.GROUND - 6, e.w + 12, 6, '#2b2f3a');
        rect(x + e.w / 2 - 3, y - 4, 6, 4, on ? '#ff3b3b' : soon ? '#ffd166' : '#5b2a2a');
        text('FORTIFY', x + e.w / 2, y - 28, 6, '#ff7aa2', 'center');
        if (on) {
          const fl = (S.t * 30 | 0) % 2;
          ctx.fillStyle = 'rgba(255,59,59,.35)'; ctx.fillRect(x, y, e.w, e.h - 6);
          rect(x + e.w / 2 - 2 - fl, y, 4 + fl * 2, e.h - 6, '#ff3b3b');
          rect(x + e.w / 2 - 1, y, 2, e.h - 6, '#ffd0d0');
        } else if (soon) {
          ctx.fillStyle = '#ffd166';
          for (let yy = y; yy < C.GROUND - 6; yy += 10) ctx.fillRect(x + e.w / 2 - 1, yy, 2, 5);
        }
        break;
      }
      case 'gate': {
        // homologação demorada: cancela listrada com barra de carregamento
        rect(x, y, e.w, e.h, '#1d1d1d');
        for (let yy = 0; yy < e.h - 4; yy += 20) { rect(x + 2, y + 2 + yy, e.w - 4, 10, '#ffd166'); rect(x + 2, y + 12 + yy, e.w - 4, 10, '#2b2b2b'); }
        if (e.state !== 'open') {
          const bw = 92, bx = x + e.w / 2 - bw / 2, by = C.GROUND - 128;
          rect(bx - 2, by - 14, bw + 4, 34, '#1d3557');
          text('HOMOLOGANDO', bx + bw / 2, by - 10, 6, '#ffffff', 'center');
          rect(bx + 2, by + 2, bw - 4, 10, '#0b1a2b');
          rect(bx + 2, by + 2, (bw - 4) * e.load, 10, e.load > 0.85 ? '#7CFC9A' : '#4fd1ff');
          text(`${Math.floor(e.load * 100)}%`, bx + bw / 2, by + 4, 6, '#ffffff', 'center');
        }
        break;
      }
      case 'card': {
        // card do quadro com a etiqueta BLOQUEADO, pendurado no teto
        ctx.strokeStyle = '#9aa0ab'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x + e.w / 2, 0); ctx.lineTo(x + e.w / 2, y); ctx.stroke();
        const sw = Math.round(Math.sin(S.t * 2.2 + e.x) * 2);
        rect(x + sw, y, e.w, e.h, '#1d3557'); rect(x + sw + 2, y + 2, e.w - 4, e.h - 4, '#fff7d6');
        rect(x + sw + 2, y + 2, e.w - 4, 10, '#e63946');
        text('BLOQ.', x + sw + e.w / 2, y + 4, 6, '#ffffff', 'center');
        rect(x + sw + 6, y + 17, e.w - 14, 2, '#c6cbd4'); rect(x + sw + 6, y + 22, e.w - 20, 2, '#c6cbd4');
        // cadeado
        rect(x + sw + e.w - 13, y + 22, 8, 7, '#e63946'); rect(x + sw + e.w - 11, y + 18, 4, 4, '#e63946'); rect(x + sw + e.w - 10, y + 19, 2, 3, '#fff7d6');
        break;
      }
      case 'merge': {
        // bloco do merge conflict; corrente até o teto e sombra de aviso
        if (e.state === 'up' || e.state === 'rise') {
          ctx.fillStyle = `rgba(0,0,0,${e.state === 'up' && e.wait < 0.5 ? 0.35 : 0.18})`;
          ctx.beginPath(); ctx.ellipse(x + e.w / 2, C.GROUND + 3, 28, 4, 0, 0, 7); ctx.fill();
        }
        ctx.fillStyle = '#6b7280';
        for (let yy = y - 8; yy > -10; yy -= 10) ctx.fillRect(x + e.w / 2 - 2, yy, 4, 6);
        rect(x, y, e.w, e.h, '#1b1d24'); rect(x + 2, y + 2, e.w - 4, e.h - 4, '#3b4050');
        text('<<<<<<<', x + e.w / 2, y + 6, 6, '#7CFC9A', 'center');
        text('=======', x + e.w / 2, y + 20, 6, '#c7ccd6', 'center');
        text('>>>>>>>', x + e.w / 2, y + 34, 6, '#ff7aa2', 'center');
        if (e.state === 'down') S.shake = Math.max(S.shake, 0.06);
        break;
      }
      case 'agenda': {
        // folha de calendário com data impossível
        rect(x, y, e.w, e.h, '#1d3557'); rect(x + 2, y + 2, e.w - 4, e.h - 4, '#ffffff');
        rect(x + 2, y + 2, e.w - 4, 9, '#e63946');
        rect(x + 7, y - 2, 3, 6, '#5b5f6b'); rect(x + e.w - 10, y - 2, 3, 6, '#5b5f6b');
        text('ERRO', x + e.w / 2, y + 3, 6, '#ffffff', 'center');
        text('31/2', x + e.w / 2, y + 15, 6, '#1d3557', 'center');
        break;
      }
      case 'poc': {
        // caixinha de POC com fita, olhos e pernas
        if (e.state === 'squashed') { ctx.globalAlpha = Math.max(0, 1 - e.t / 0.4); rect(x - 2, y + e.h - 8, e.w + 4, 8, '#a8763f'); ctx.globalAlpha = 1; break; }
        const leg = e.state === 'air' ? 4 : 0;
        rect(x + 6, y + e.h - 4, 4, 4 + leg, '#3b2a1a'); rect(x + e.w - 10, y + e.h - 4, 4, 4 + leg, '#3b2a1a');
        rect(x, y, e.w, e.h - 4, '#3b2a1a'); rect(x + 2, y + 2, e.w - 4, e.h - 8, '#d8a865');
        rect(x + 2, y + 10, e.w - 4, 5, '#7fb3ff');
        text('POC', x + e.w / 2, y + 18, 6, '#3b2a1a', 'center');
        rect(x + 8, y + 4, 5, 5, '#ffffff'); rect(x + 9, y + 6, 2, 2, '#1b1b24');
        rect(x + 22, y + 4, 5, 5, '#ffffff'); rect(x + 23, y + 6, 2, 2, '#1b1b24');
        break;
      }
      case 'hotfix': {
        const yy = y + bob, glow = 0.5 + 0.5 * Math.sin(S.t * 8);
        ctx.fillStyle = `rgba(124,252,154,${0.25 + 0.3 * glow})`; ctx.beginPath(); ctx.arc(x + 13, yy + 13, 18, 0, 7); ctx.fill();
        ctx.save(); ctx.translate(x + 13, yy + 13); ctx.rotate(-0.5);
        ctx.fillStyle = '#e7c49a'; rr(ctx, -16, -6, 32, 12, 5); ctx.fill();
        ctx.fillStyle = '#f5dcc0'; ctx.fillRect(-6, -5, 12, 10);
        ctx.restore();
        text('HOTFIX', x + 13, yy - 12, 6, '#7CFC9A', 'center');
        break;
      }
      case 'boss':
        if (e.state === 'stomp' && S.finale && S.finale.squashed) {     // achatado pelo pisão
          ctx.save(); ctx.translate(x - 8, C.GROUND); ctx.scale(1.15, 0.25); drawBoss(e, 0, -e.h); ctx.restore();
          text('FIXED', x + e.w / 2, C.GROUND - 46, 8, '#7CFC9A', 'center');
        } else drawBoss(e, x, y);
        break;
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
    if (S.mode === 'cut' && S.cut.swim !== undefined) return 'correr' + (1 + (Math.floor(S.t * 8) % 6));
    if (S.mode === 'cut' && S.cut.dive !== undefined) return 'mergulho';
    if (S.mode === 'cut' && S.cut.t >= 1.0) return (S.t * 2 | 0) % 2 ? 'parado2' : 'parado1';
    if (p.hurtT > 0) return 'dano';
    if (!p.onGround) return p.vy < 0 ? 'pulo' : 'queda';
    if (p.ducking) return 'abaixar';
    return 'correr' + (1 + (Math.floor(S.runT * 11) % 6));
  }
  // Pisão gigante no chefão (tempo em S.finale.t; ver Logic.FINALE)
  function drawGiant() {
    const F = S.finale, b = F.boss, t = F.t, FIN = Logic.FINALE, p = S.p;
    const px0 = p.x + p.w / 2, bx = b.x + b.w / 2, top = C.GROUND - 30;
    let sc, cx, by, f = 'parado1';
    if (t < FIN.grow) { const u = t / FIN.grow; sc = 1 + 1.6 * u; cx = px0; by = C.GROUND; }
    else if (t < FIN.land) {
      const u = (t - FIN.grow) / (FIN.land - FIN.grow);
      sc = 2.6; cx = px0 + (bx - px0) * u; by = C.GROUND + (top - C.GROUND) * u - Math.sin(u * Math.PI) * 45;
      f = u < 0.5 ? 'pulo' : 'queda';
    } else if (t < 1.4) { sc = 2.6; cx = bx; by = top; }
    else { const u = Math.min(1, (t - 1.4) / (FIN.end - 1.4)); sc = 2.6 - 1.6 * u; cx = bx + (px0 - bx) * u; by = top + (C.GROUND - top) * u; }
    ctx.save(); ctx.translate(Math.round(cx - S.cam), Math.round(by)); ctx.scale(sc, sc);
    ctx.drawImage(sheet, FR[f] * CELL_W, S.stage * CELL_H, CELL_W, CELL_H, -CELL_AXIS, -CELL_GROUND, CELL_W, CELL_H);
    ctx.restore();
  }

  function drawPlayer() {
    const p = S.p;
    if (S.finale) { drawGiant(); return; }
    if (S.mode === 'play' && p.inv > 0 && p.hurtT <= 0 && Math.floor(p.inv * 14) % 2 === 0) return;
    const f = playerFrame();
    let cx = p.x + p.w / 2 - S.cam, by = p.y + p.h + (f === 'abaixar' ? 3 : 0);
    // café: rastro de velocidade
    if (p.coffee > 0 && S.mode === 'play') {
      ctx.fillStyle = 'rgba(255,255,255,.6)';
      for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(cx - 40 - ((S.t * 300 + i * 23) % 30)), Math.round(by - 20 - i * 16), 18, 2);
    }
    const swim = S.mode === 'cut' ? S.cut.swim : undefined;
    if (swim !== undefined) {
      // nadando: cabeça (com touca e óculos) fora d'água, braçadas alternadas e espuma
      const sx = Math.round(swimX(swim) - S.cam), sy = Math.round(C.GROUND + 16 + Math.sin(S.t * 5) * 2);
      const arm = Math.sin(S.t * 7);
      const reach = Math.round(arm * 14);
      rect(sx - 26, sy - 6 - Math.max(0, reach), 8, 10 + Math.max(0, reach), '#e9b48f');     // braço esquerdo
      rect(sx + 18, sy - 6 - Math.max(0, -reach), 8, 10 + Math.max(0, -reach), '#e9b48f');   // braço direito
      ctx.drawImage(front, C.STAGES * FRONT_W, 0, FRONT_W, 52, sx - 32, sy - 48, FRONT_W, 52);
      ctx.fillStyle = 'rgba(86,200,238,.85)'; ctx.fillRect(sx - 40, sy + 2, 80, C.H - sy);
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 5; i++) ctx.fillRect(sx - 34 + i * 15 + Math.round(Math.sin(S.t * 9 + i) * 2), sy + 1, 7, 2);
      return;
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
    if (p.blocked > 0 && S.mode === 'play') {
      const lx = Math.round(cx - 8), ly = Math.round(by - p.h - 26);
      rect(lx, ly + 7, 16, 12, '#e63946'); rect(lx + 3, ly, 10, 9, '#e63946');
      rect(lx + 5, ly + 3, 6, 5, '#06263d'); rect(lx + 7, ly + 11, 2, 4, '#ffffff');
    }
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
    if (modeId !== 'facil') text(MODE().name, C.W - 10, 30, 6, modeId === 'impossivel' ? '#ff5d7a' : '#7CFC9A', 'right');
    const boss = S.ents.find(e => e.alive && e.type === 'boss' && e.state === 'fight');
    if (boss) {
      const max = boss.maxHp || boss.hp;
      text('BUG EM PRODUÇÃO', C.W / 2, 34, 8, '#ff5d5d', 'center');
      const bw = Math.min(28, Math.floor(300 / max));
      for (let i = 0; i < max; i++) rect(C.W / 2 - max * bw / 2 + i * bw + 2, 46, bw - 6, 8, i < boss.hp ? '#ff3b3b' : 'rgba(0,0,0,.35)');
    }
    if (S.banner > 0) {
      ctx.globalAlpha = Math.min(1, S.banner);
      text(`FASE ${ph.id}`, C.W / 2, 110, 10, '#ffd166', 'center');
      text(ph.name, C.W / 2, 128, 16, '#ffffff', 'center');
      ctx.globalAlpha = 1;
    }
    S.toasts.slice(-3).forEach((t, i) => {
      ctx.globalAlpha = Math.min(1, t.t * 2);
      ctx.font = `8px ${FONT}`;
      const tw = ctx.measureText(t.msg).width + 16;
      ctx.fillStyle = 'rgba(6,24,40,.72)'; rr(ctx, Math.round(C.W / 2 - tw / 2), 60 + i * 18, Math.round(tw), 15, 4); ctx.fill();
      text(t.msg, C.W / 2, 64 + i * 18, 8, t.color, 'center');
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
    ctx.fillStyle = !enabled ? 'rgba(80,90,110,.8)' : opt.primary ? '#ffd166'
      : opt.sel ? (opt.danger ? '#ff5d7a' : '#7CFC9A') : 'rgba(255,255,255,.55)';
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
    S.ui.push({ x: 58, y: 20, w: 152, h: 246, action: () => { S.photo = true; } });   // clicar nele mostra a foto
    if (!S.photo) {                       // balão convidando a ver a foto
      const by = 22 + bob;
      ctx.fillStyle = '#fff8e7'; rr(ctx, 58, by, 152, 34, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(126, by + 33); ctx.lineTo(142, by + 33); ctx.lineTo(134, by + 42); ctx.fill();
      text('Clique no avatar', 134, by + 7, 8, '#1d3557', 'center');
      text('para ver a foto!', 134, by + 20, 8, '#1d3557', 'center');
    }
    text('Atravesse a sprint e', 380, 122, 8, '#ffffff', 'center');
    text('chegue na piscina!', 380, 136, 8, '#ffffff', 'center');
    // fases
    PHASES.forEach((ph, i) => {
      const x = 236 + i * 58, y = 164;
      const unlocked = ph.id <= progress.unlocked && !ph.soon;
      button(x, y, 50, 40, ph.soon ? 'breve' : unlocked ? `${ph.id}` : '?', () => startPhase(i), { enabled: unlocked, primary: false });
      text(`FASE ${ph.id}`, x + 25, y + 46, 6, unlocked ? '#ffffff' : '#9aa0ab', 'center');
      const best = progress.best[bestKey(ph.id)];
      if (best) text(`${best} SP`, x + 25, y + 56, 6, '#ffd166', 'center');
    });
    const last = Math.max(0, Math.min(progress.unlocked, PHASES.length) - 1);
    const playIdx = PHASES[last].soon ? PHASES.findIndex(p => !p.soon) : last;
    // modo de dificuldade
    ['facil', 'normal', 'impossivel'].forEach((id, i) => {
      const m = Logic.MODES[id];
      button(266 + i * 76, 230, 70, 20, m.name, () => setMode(id), { small: true, sel: id === modeId, danger: id === 'impossivel' });
    });
    button(300, 258, 160, 28, isTouch ? 'TOQUE PARA JOGAR' : 'ENTER PARA JOGAR', () => startPhase(playIdx), { primary: true });
    if (!isTouch) text('SETAS: andar, pular e abaixar   ESPACO: pular   P: pausa   < >: modo', C.W / 2, 304, 6, '#d6e2f0', 'center');
    text(MODE().items ? 'Café: corre  ·  Gartic: escudo  ·  Rollback: +1 vida  ·  Pise nos bugs'
      : 'Impossível: sem café, sem Gartic, sem Rollback. Boa sorte!', C.W / 2, 320, 6, MODE().items ? '#d6e2f0' : '#ff9ab0', 'center');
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
    for (const e of S.ents) if ((e.type === 'pit' || e.type === 'hml') && e.alive) drawHole(e);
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
    if (c.final && c.t > 7.0) text('Relaxando na piscina limpinha...', C.W / 2, 96, 8, '#ffffff', 'center');
  }

  const TROPHY = {
    facil: ['#d9894a', '#a35a26', 'Troféu de bronze'],
    normal: ['#e3e7ec', '#9aa3ad', 'Troféu de prata'],
    impossivel: ['#ffd166', '#d4a017', 'Troféu de ouro'],
  };
  function drawTrophy(x, y, s, id) {
    const [c, d] = TROPHY[id];
    const R = (a, b, w, h, col) => rect(x + a * s, y + b * s, w * s, h * s, col);
    ctx.strokeStyle = d; ctx.lineWidth = 3 * s;                      // alças
    ctx.beginPath(); ctx.arc(x - 14 * s, y + 10 * s, 7 * s, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 14 * s, y + 10 * s, 7 * s, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
    ctx.fillStyle = c; ctx.beginPath();                               // taça
    ctx.moveTo(x - 16 * s, y); ctx.lineTo(x + 16 * s, y); ctx.quadraticCurveTo(x + 15 * s, y + 24 * s, x, y + 26 * s);
    ctx.quadraticCurveTo(x - 15 * s, y + 24 * s, x - 16 * s, y); ctx.fill();
    R(-3, 25, 6, 8, d); R(-10, 33, 20, 4, c); R(-13, 37, 26, 5, d);
    R(-11, 3, 3, 14, 'rgba(255,255,255,.55)');                       // brilho
    text('★', x, y + 6 * s, 10 * s, '#ffffff', 'center');
  }

  function drawDone() {
    dim(0.6);
    const ph = phase(), final = S.cut && S.cut.final;
    if (final) { drawFinalDone(); return; }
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
    else text('Novo recorde!', tx, by + 164, 8, '#7CFC9A');
    const next = PHASES[S.phaseIdx + 1];
    if (next && !next.soon) button(tx, by + 190, 200, 28, `FASE ${next.id} >`, () => startPhase(S.phaseIdx + 1), { primary: true });
    else if (next) text(`Fase ${next.id} chega em breve!`, tx, by + 196, 8, '#ffffff');
    button(tx, by + 228, 96, 26, 'DE NOVO', () => startPhase(S.phaseIdx), { primary: !next || !!next.soon });
    button(tx + 104, by + 228, 96, 26, 'MENU', goTitle);
  }

  // Tela do fim do jogo: troféu do modo + parabéns
  function drawFinalDone() {
    const bx = 70, by = 24, bw = 500, bh = 312;
    ctx.fillStyle = '#0d3a5a'; rr(ctx, bx, by, bw, bh, 12); ctx.fill();
    ctx.strokeStyle = TROPHY[modeId][0]; ctx.lineWidth = 3; ctx.stroke();
    for (let i = 0; i < 3; i++) {                                     // confete
      const k = (S.t * 0.7 + i / 3) % 1;
      rect(bx + 30 + ((i * 173 + S.t * 40) % (bw - 60)), by + 10 + k * (bh - 20), 4, 4, ['#ff5d5d', '#4fd1ff', '#7CFC9A'][i]);
    }
    text('Parabéns por ter ajudado', C.W / 2, by + 18, 12, '#ffd166', 'center');
    text('o Douglinhas!', C.W / 2, by + 38, 12, '#ffd166', 'center');
    const bob = Math.round(Math.sin(S.t * 2.5) * 3);
    drawTrophy(bx + 110, by + 92 + bob, 2.4, modeId);
    ctx.drawImage(front, C.STAGES * FRONT_W, 0, FRONT_W, FRONT_H, bx + 200, by + 76, FRONT_W * 1.3, FRONT_H * 1.3);
    const tx = bx + 310;
    text(TROPHY[modeId][2], tx, by + 86, 8, '#ffffff');
    text(`Modo ${MODE().name}`, tx, by + 102, 6, '#9de6fa');
    text('Fase 5 zerada', tx, by + 126, 8, '#9de6fa');
    text(`${S.st.sp} SP`, tx, by + 142, 12, '#ffd166');
    if (S.prevBest && S.prevBest >= S.st.sp) text(`Recorde: ${S.prevBest} SP`, tx, by + 164, 6, '#d6e2f0');
    else text('Novo recorde!', tx, by + 164, 8, '#7CFC9A');
    if (modeId !== 'impossivel') text(modeId === 'facil' ? 'Tente no NORMAL!' : 'Agora o IMPOSSIVEL...', tx, by + 186, 6, '#ff9ab0');
    button(bx + 110, by + 262, 130, 28, 'DE NOVO', () => startPhase(S.phaseIdx), { primary: true });
    button(bx + 260, by + 262, 130, 28, 'MENU', goTitle);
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
    if (stick) stick.setActive(S.mode === 'play');   // fora da partida o toque é dos botões da tela
    draw();
    musicTick();
    requestAnimationFrame(frame);
  }

  const loaded = Promise.all([sheet, front, photo].map(img => img.decode ? img.decode().catch(() => null) : null));
  const fontReady = document.fonts && document.fonts.load ? Promise.race([
    document.fonts.load(`8px ${FONT}`), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();
  Promise.all([loaded, fontReady]).then(() => { buildOffice(); S.mode = 'title'; setTimeout(prepareMusic, 50); });
  requestAnimationFrame(frame);
  if (/[?&]debug\b/.test(location.search)) window.__pdd = { S, startPhase, startCutscene, keys, update, draw, setMode };
})();
