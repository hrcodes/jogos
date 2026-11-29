/* Julia-Naruta — navegador: transformação, fase vertical, controles, sons e telas. */
(function () {
  'use strict';
  const { C } = Logic;
  const PHASES = Levels.PHASES;
  const FONT = '"Press Start 2P", monospace';
  const SW = 64, SH = 104;               // quadro do sprite

  const img = src => { const i = new Image(); i.src = src; return i; };
  const SPR = { costas: img('arte/julia-costas.png'), casual: img('arte/julia-frente.png'),
    ninja: img('arte/julia-ninja.png'), yoru: img('arte/yorukage.png') };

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
  };
  function sfx(name) {
    if (muted) return;
    const a = audio(); if (!a) return;
    let t = a.currentTime + 0.01;
    if (name === 'puf') { noise(a, 0.6, t, 900); tone(a, 180, 0.4, 'triangle', 900, t); return; }
    if (name === 'ponte') { noise(a, 0.5, t, 500); return; }
    for (const [f, d, type, f2] of SFX[name]) { tone(a, f, d, type, f2, t); t += d * 0.9; }
  }

  // ---------- modo ----------
  let modeId = 'facil';
  try { const m = localStorage.getItem('jn-modo'); if (Logic.MODES[m]) modeId = m; } catch (_) { /* ok */ }
  const modeBtns = document.querySelectorAll('.modos button');
  function showMode() { modeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.modo === modeId))); }
  modeBtns.forEach(b => b.addEventListener('click', () => {
    modeId = b.dataset.modo; showMode(); sfx('click');
    try { localStorage.setItem('jn-modo', modeId); } catch (_) { /* ok */ }
  }));
  showMode();

  // ---------- controles ----------
  const keys = { left: false, right: false, up: false, down: false, duck: false };
  let jumpBuffer = 0, tapAny = false;
  const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down', ShiftLeft: 'duck', ShiftRight: 'duck', KeyC: 'duck' };
  addEventListener('keydown', e => {
    if (!document.body.classList.contains('jogando')) return;
    if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
    if (e.code === 'Space') { if (!e.repeat) { jumpBuffer = 0.12; tapAny = true; } e.preventDefault(); }
    if (e.code === 'Enter') tapAny = true;
    if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
    if (e.code === 'KeyM') { muted = !muted; try { localStorage.setItem('jn-mudo', muted ? '1' : '0'); } catch (_) { /* ok */ } }
  });
  addEventListener('keyup', e => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });
  function releaseAll() {
    for (const k in keys) keys[k] = false;
    document.querySelectorAll('#controls button.on').forEach(b => b.classList.remove('on'));
    if (state === 'play') togglePause();
  }
  addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });

  if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) document.body.classList.add('touch');
  document.querySelectorAll('#controls button').forEach(b => {
    const k = b.dataset.k;
    const down = e => {
      e.preventDefault(); b.classList.add('on'); audio();
      if (k === 'jump') { jumpBuffer = 0.12; tapAny = true; } else keys[k] = true;
    };
    const up = e => { e.preventDefault(); b.classList.remove('on'); if (k !== 'jump') keys[k] = false; };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
  });
  canvas.addEventListener('pointerdown', () => { tapAny = true; audio(); });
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
    state = 'intro'; introT = 0; tapAny = false; jumpBuffer = 0; drawIntro.puf = false;
  }
  document.getElementById('jogar').addEventListener('click', startGame);

  function startPhase(from) {
    W = Logic.newWorld(PHASES[0], Logic.MODES[modeId], from);
    state = 'play'; jumpBuffer = 0; tapAny = false;
    banner = { text: from ? 'DO PERGAMINHO!' : 'FASE 1: FLORESTA', t: 2 };
  }
  function togglePause() {
    if (state === 'play') state = 'pause';
    else if (state === 'pause') state = 'play';
  }
  function toTitle() {
    document.body.classList.remove('jogando');
    state = 'title'; W = null;
  }

  // ---------- desenho do cenário ----------
  const SY = wy => C.PY - (wy - W.p.d);
  const TREE_COLS = ['#ff8a1f', '#ffc93c', '#e8641c', '#ffb02e', '#c8502a'];

  function drawGround() {
    rect(0, 0, C.W, C.H, '#9a7b3c');                      // chão da floresta
    // caminho de terra
    rect(C.PATH_L, 0, C.PATH_R - C.PATH_L, C.H, '#d9a35b');
    rect(C.PATH_L, 0, 4, C.H, '#b8823f'); rect(C.PATH_R - 4, 0, 4, C.H, '#b8823f');
    // pedrinhas e folhas no chão, presas ao mundo
    const d = W.p.d, top = Math.floor((d - C.PY) / 24) - 1, bot = Math.ceil((d + C.H - C.PY) / 24) + 1;
    for (let k = top; k <= bot; k++) {
      const wy = k * 24, h1 = hash(k * 7 + 3), h2 = hash(k * 13 + 1);
      const y = SY(wy);
      rect(C.PATH_L + 10 + h1 * (C.PATH_R - C.PATH_L - 20), y, 3, 2, '#b98747');
      rect(C.PATH_L + 10 + h2 * (C.PATH_R - C.PATH_L - 20), y + 9, 4, 3, h2 > .5 ? '#ff9f3a' : '#f0c04a');
    }
  }

  function drawTrees() {
    const d = W.p.d, step = 46;
    const top = Math.floor((d - C.PY - 80) / step), bot = Math.ceil((d + C.H - C.PY + 80) / step);
    for (const side of [0, 1]) {
      for (let k = bot; k >= top; k--) {
        const h = hash(k * 31 + side * 977);
        const wy = k * step + h * 20;
        const x = side ? C.PATH_R + 4 + h * 30 : C.PATH_L - 4 - h * 30;
        const y = SY(wy), r = 30 + h * 14;
        if (y < -r || y > C.H + r) continue;
        ellipse(x + 4, y + 6, r, r * 0.9, 'rgba(60,30,0,.25)');
        ellipse(x, y, r, r * 0.92, '#5a2a10');
        ellipse(x, y, r - 3, r * 0.92 - 3, TREE_COLS[Math.floor(h * 5)]);
        ellipse(x - r * 0.3, y - r * 0.3, r * 0.45, r * 0.4, 'rgba(255,240,170,.35)');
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
  function drawStar(x, y, rot) {
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(rot);
    ctx.fillStyle = '#2a2a34';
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
    rect(C.PATH_L - 40, a, C.PATH_R - C.PATH_L + 80, b - a, '#2a1408');   // abismo
    for (let y = Math.ceil(a / 12) * 12; y < b; y += 12) rect(C.PATH_L - 40 + hash(y) * 300, y, 2, 2, '#4a2a14');
    const cfY = e.cf != null ? SY(e.cf) : yBot;
    for (let wy = e.wy; wy < e.wy1; wy += 10) {
      const y = SY(wy);
      if (y > cfY || y < -10 || y > C.H + 10) continue;
      rect(e.x0, y - 8, e.x1 - e.x0, 8, '#a8662a'); rect(e.x0, y - 1, e.x1 - e.x0, 1, '#5a2a10');
    }
    rect(e.x0 - 3, Math.max(a, yTop), 3, Math.min(cfY, b) - Math.max(a, yTop), '#e0b070');
    rect(e.x1, Math.max(a, yTop), 3, Math.min(cfY, b) - Math.max(a, yTop), '#e0b070');
    if (e.cf != null && cfY < C.H + 10) for (let i = 0; i < 4; i++) rect(e.x0 + hash(i + Math.floor(W.t * 10)) * (e.x1 - e.x0), cfY + 6 + i * 9, 12, 6, '#8a4f1c');
  }
  function drawCurtain(e) {
    const y = SY(e.wy);
    if (y < -30 || y > C.H + 30) return;
    if (e.warn) for (let x = C.PATH_L + 14; x < C.PATH_R; x += 28) ellipse(x, y + 4, 8, 3, 'rgba(120,0,0,.45)');
    if (e.hot) for (let x = C.PATH_L + 14; x < C.PATH_R; x += 28) drawKunai(x, y - 6, 0);
    else for (let x = C.PATH_L + 14; x < C.PATH_R; x += 28) rect(x - 1, y + 2, 3, 2, '#8a5a2a');
  }

  function drawEntities(layer) {
    for (const e of W.ents) {
      if (!e.alive && e.type !== 'ponte') continue;
      const y = SY(e.wy);
      if (layer === 0) {
        if (e.type === 'ponte') drawBridge(e);
        else if (e.type === 'tronco') drawLog(e);
        else if (e.type === 'cortina') drawCurtain(e);
        else if (e.type === 'lamen') drawLamen(e);
        else if (e.type === 'pergaminho') drawScroll(e);
      } else {
        if (e.type === 'kunai') {
          if (!e.on) continue;
          if (y < 0) warn(e.x, 6);
          else { ellipse(e.x, y + 10, 5, 2, 'rgba(60,30,0,.3)'); drawKunai(e.x, y - 14, 0); }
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

  // ---------- Julia ----------
  function drawJulia() {
    const p = W.p;
    if (p.inv > 0 && p.hurt <= 0 && Math.floor(p.inv * 12) % 2) return;
    const x = Math.round(p.x - SW / 2);
    ellipse(p.x, C.PY + 6, 16 - Math.min(8, p.z / 8), 5, 'rgba(60,30,0,.35)');
    if (p.hurt > 0) {                         // caída no chão
      ctx.save(); ctx.translate(p.x, C.PY - 6); ctx.rotate(Math.PI / 2 * 0.9);
      ctx.drawImage(SPR.costas, SW, 0, SW, SH, -SW / 2, -SH / 2, SW, SH); ctx.restore();
      for (let i = 0; i < 3; i++) {
        const a = W.t * 6 + i * 2.1;
        rect(p.x + Math.cos(a) * 18 - 2, C.PY - 50 + Math.sin(a) * 6, 4, 4, '#fff3b0');
      }
      return;
    }
    const frame = p.duck ? 4 : p.z > 0 ? 1 : Math.floor(p.step / 20) % 4;
    const y = C.PY + 8 - SH - Math.round(p.z * 0.7);
    ctx.drawImage(SPR.costas, frame * SW, 0, SW, SH, x, y, SW, SH);
  }

  // ---------- HUD ----------
  function heart(x, y, c) {
    const rows = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
    ctx.fillStyle = c;
    rows.forEach((r, j) => { for (let i = 0; i < 7; i++) if (r[i] === 'X') ctx.fillRect(x + i * 2, y + j * 2, 2, 2); });
  }
  function drawHUD() {
    rect(0, 0, C.W, 30, 'rgba(60,20,0,.45)');
    for (let i = 0; i < Math.max(W.p.lives, 0); i++) heart(8 + i * 18, 8, '#ff4d3a');
    text(Logic.MODES[modeId].name, C.W / 2, 10, 8, '#fff3b0');
    // barra de progresso na direita
    const end = W.level.end, save = (W.level.entities.find(e => e.type === 'pergaminho') || {}).wy;
    const bx = C.W - 10, by0 = 44, by1 = 250;
    rect(bx - 2, by0, 4, by1 - by0, 'rgba(60,20,0,.45)');
    if (save) rect(bx - 5, by1 - (by1 - by0) * save / end - 2, 10, 4, W.checkpoint ? '#c0302a' : '#f3e2b8');
    const py = by1 - (by1 - by0) * Math.min(1, W.p.d / end);
    ellipse(bx, py, 5, 5, '#ffd23f');
    if (bridgeNow()) text('ACELERE! ▲', C.W / 2, 44, 10, Math.floor(W.t * 6) % 2 ? '#fff3b0' : '#ffd23f');
  }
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
  function drawIntro(dt) {
    introT += dt;
    if (tapAny && introT > 0.3) { tapAny = false; startPhase(0); return; }
    tapAny = false;
    // clareira na floresta
    const g = ctx.createLinearGradient(0, 0, 0, C.H);
    g.addColorStop(0, '#ff8a1f'); g.addColorStop(0.55, '#ffc23c'); g.addColorStop(0.56, '#9a7b3c'); g.addColorStop(1, '#7a5f2c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, C.W, C.H);
    for (let i = 0; i < 7; i++) { const x = i * 60 - 10 + (i % 2) * 20; ellipse(x, 340, 46, 40, '#5a2a10'); ellipse(x, 338, 43, 37, TREE_COLS[i % 5]); }
    drawFallingLeaves(dt);

    const S = 2, w = SW * S, h = SH * S, cx = C.W / 2 - w / 2;
    const t = introT;
    let y = 260;
    if (t < 1.2) y = C.H + 10 - (C.H + 10 - 260) * Math.min(1, t / 1.2);       // vem andando para o centro
    const bob = t < 1.2 ? Math.abs(Math.sin(t * 10)) * -4 : 0;
    ellipse(C.W / 2, y + h - 4, 40, 9, 'rgba(60,30,0,.35)');
    let spr = SPR.casual;
    if (t >= 1.3 && t < 2.5) {                                                   // pisca três vezes
      const k = Math.floor((t - 1.3) / 0.2);
      if (k % 2 === 0) { ctx.save(); ctx.filter = 'brightness(3)'; }
      if (k !== Math.floor((t - 1.3 - dt) / 0.2) && k % 2 === 0) sfx('blink');
      ctx.drawImage(spr, cx, y + bob, w, h);
      if (k % 2 === 0) ctx.restore();
    } else if (t >= 2.5 && t < 3.1) {                                            // clarão e fumaça
      if (!drawIntro.puf) { drawIntro.puf = true; sfx('puf'); for (let i = 0; i < 18; i++) puffs.push({ a: i / 18 * Math.PI * 2, r: 10, life: 1 }); }
      const k = (t - 2.5) / 0.6;
      ctx.globalAlpha = 1 - k; rect(0, 0, C.W, C.H, '#fff3b0'); ctx.globalAlpha = 1;
    } else {
      if (t >= 3.1) spr = SPR.ninja;
      ctx.drawImage(spr, cx, y + bob, w, h);
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const f = puffs[i]; f.r += dt * 90; f.life -= dt * 0.9;
      if (f.life <= 0) { puffs.splice(i, 1); continue; }
      ctx.globalAlpha = f.life; ellipse(C.W / 2 + Math.cos(f.a) * f.r, y + h / 2 + Math.sin(f.a) * f.r * 0.7, 18, 14, '#fff8e7'); ctx.globalAlpha = 1;
    }
    if (t >= 3.3) text('JULIA-NARUTA!', C.W / 2, 110, 16, '#fff8e7');
    if (t >= 4.2) text('FASE 1: FLORESTA', C.W / 2, 150, 10, '#8a3300');
    if (t < 4.2) text('toque para pular', C.W / 2, 80, 7, '#fff3b0');
    if (t > 5.2) { drawIntro.puf = false; startPhase(0); }
  }

  // ---------- telas de fim ----------
  function drawDead(dt) {
    deadT += dt;
    rect(0, 0, C.W, C.H, 'rgba(60,20,0,.7)');
    text('A JULIA CAIU!', C.W / 2, 220, 14, '#fff8e7');
    text(W.checkpoint ? 'volta do pergaminho' : 'volta para a largada', C.W / 2, 256, 8, '#fff3b0');
    if (Math.floor(deadT * 2) % 2) text('toque para tentar de novo', C.W / 2, 300, 7, '#ffd23f');
    if (tapAny && deadT > 0.8) { tapAny = false; const cp = W.checkpoint; startPhase(cp || 0); }
    tapAny = false;
  }
  function drawEnd(dt) {
    endT += dt;
    rect(0, 0, C.W, C.H, 'rgba(30,20,60,.78)');
    text('PERGAMINHO SELADO!', C.W / 2, 120, 12, '#ffd23f');
    text('MAS A YORUKAGE', C.W / 2, 160, 10, '#fff8e7');
    text('TE ESPERA...', C.W / 2, 180, 10, '#fff8e7');
    ctx.drawImage(SPR.yoru, C.W / 2 - SW, 220 + Math.sin(endT * 2) * 3, SW * 2, SH * 2);
    text('CONTINUA EM BREVE', C.W / 2, 460, 10, '#fff3b0');
    if (Math.floor(endT * 2) % 2) text('toque para voltar', C.W / 2, 500, 7, '#ffd23f');
    if (tapAny && endT > 1) { tapAny = false; toTitle(); }
    tapAny = false;
  }

  // ---------- laço ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (state === 'title') { requestAnimationFrame(frame); return; }
    ctx.save();
    if (shake > 0) { shake -= dt; ctx.translate((Math.random() - .5) * 6, (Math.random() - .5) * 6); }

    if (state === 'intro') drawIntro(dt);
    else {
      if (state === 'play') {
        const input = { dir: (keys.right ? 1 : 0) - (keys.left ? 1 : 0), spd: (keys.up ? 1 : 0) - (keys.down ? 1 : 0),
          jumpPressed: jumpBuffer > 0, duck: keys.duck };
        const { out } = Logic.stepWorld(W, input, dt);
        if (out.some(o => o.kind === 'jump')) jumpBuffer = 0;
        for (const o of out) {
          if (o.kind === 'jump') sfx('jump');
          else if (o.kind === 'lamen') { sfx('lamen'); banner = { text: '+1 VIDA! LAMEN!', t: 1.2 }; }
          else if (o.kind === 'save') { sfx('save'); banner = { text: 'PROGRESSO SELADO!', t: 2 }; flash = 0.4; }
          else if (o.kind === 'reset-ponte') { sfx('ponte'); banner = { text: 'A PONTE CAIU!', t: 1.5 }; }
          else if (o.kind === 'damage') {
            sfx('hit'); shake = 0.25;
            if (o.result === 'dead') { sfx('dead'); state = 'dead'; deadT = 0; tapAny = false; break; }
          } else if (o.kind === 'end') { sfx('win'); state = 'end'; endT = 0; tapAny = false; }
        }
        tapAny = false;
      }
      jumpBuffer = Math.max(0, jumpBuffer - dt);
      drawGround();
      drawEntities(0);
      drawJulia();
      drawEntities(1);
      drawTrees();
      drawFallingLeaves(state === 'play' ? dt : 0);
      if (flash > 0) { flash -= dt; ctx.globalAlpha = Math.max(0, flash * 2); rect(0, 0, C.W, C.H, '#fff3b0'); ctx.globalAlpha = 1; }
      drawHUD();
      if (state === 'play' || state === 'pause') drawBanner(state === 'play' ? dt : 0);
      if (state === 'pause') { rect(0, 0, C.W, C.H, 'rgba(60,20,0,.55)'); text('PAUSA', C.W / 2, 280, 16, '#fff8e7'); text('toque em pausa ou P', C.W / 2, 316, 7, '#fff3b0'); }
      if (state === 'dead') drawDead(dt);
      if (state === 'end') drawEnd(dt);
    }
    ctx.restore();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  if (/[?&]debug\b/.test(location.search)) window.__jn = { get W() { return W; }, get state() { return state; }, keys, startGame, startPhase };
})();
