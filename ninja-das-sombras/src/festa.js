/* A festa de quem termina uma fase bônus, desenhada por cima da tela. Para sozinha quando a tela some.
   galinha: confete, ovos-foguete, galinhas de chapéu dançando em fila e a Galinhona no meio. aya: fogos no céu e lanternas subindo. */
(function (g) {
  const T2 = Math.PI * 2, CORES = { galinha: ['#e0281f', '#fbf6ec', '#ffb52e', '#ff7a3c'], aya: ['#ffd27a', '#ff8fb0', '#8fd0ff', '#ff6a50'] };
  const sorte = l => l[Math.random() * l.length | 0], entre = (a, b) => a + Math.random() * (b - a);
  function ova(c, cor, x, y, a, b, r = 0) { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, a, b, r, 0, T2); c.fill(); }
  function forma(c, cor, ...p) { c.fillStyle = cor; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); }
  // uma galinha branca de chapéu de festa; b = batida da dança, de -1 a 1
  function galinha(c, x, y, u, b, cor) {
    c.save(); c.translate(x, y); c.scale(u, u); c.strokeStyle = '#eda628'; c.lineWidth = .1; c.lineCap = 'round'; for (const s of [-.14, .2]) { c.beginPath(); c.moveTo(s, -.5); c.lineTo(s + b * .1, -.03); c.lineTo(s + b * .1 + .22, 0); c.stroke(); } c.rotate(b * .1);
    const corpo = (k, B, S) => { forma(c, S, -.5, -.95, -1.2 - k, -1.75 - k, -1, -1.3, -1.45 - k, -1.25, -1, -1, -1.2, -.65, -.45, -.5); ova(c, B, -.1, -.85, .74 + k, .52 + k); forma(c, B, .05 - k, -.95, .26 - k, -1.75, .8 + k, -1.75, .74 + k, -1.2, .5 + k, -.6); ova(c, B, .53, -1.68, .33 + k, .32 + k); };
    corpo(.07, '#3a1c14', '#3a1c14'); corpo(0, '#fffaf0', '#dccfbd'); c.save(); c.translate(-.05, -1); c.rotate(-.35 - b * .75); ova(c, '#cdbda8', -.34, .06, .5, .27); ova(c, '#efe4d3', -.32, .02, .44, .21); c.restore();
    forma(c, '#eda628', .8, -1.76, 1.24, -1.56, .8, -1.44); forma(c, '#e0281f', .7, -1.42, .84, -1.08, .56, -1.28); ova(c, '#2a1410', .58, -1.74, .19, .19); ova(c, '#fff', .58, -1.74, .15, .15); ova(c, '#1a0a0a', .62 + b * .04, -1.72, .06, .06);
    forma(c, '#3a1c14', .14, -1.9, .5, -2.78, .88, -1.94); forma(c, cor, .22, -1.95, .5, -2.66, .8, -1.98); ova(c, '#fffaf0', .5, -2.7, .12, .12); c.restore();
  }
  function ovo(c, x, y, u, r) { c.save(); c.translate(x, y); c.rotate(r); ova(c, '#3a1c14', 0, 0, u * .8, u * 1.04); ova(c, '#fff3dc', 0, 0, u * .7, u * .94); ova(c, '#e0281f', u * .2, u * .1, u * .15, u * .15); ova(c, '#ffb52e', -u * .25, -u * .3, u * .14, u * .14); c.restore(); }
  // a Galinhona vem da mesma folha de imagens da luta: só as páginas das poses usadas
  async function poses() { const A = (g.CHEFES || {}).galinha; if (!A) return null; const l = ['4_e', '4_E', '3_e', '5_e'].map(n => A.q[n]).filter(Boolean), pg = {}; for (const q of l) pg[q[0]] ||= new Promise((r, e) => { const i = new Image(); i.onload = () => r(i); i.onerror = e; i.src = 'data:image/webp;base64,' + A.pag[q[0]]; }); const im = {}; for (const k in pg) im[k] = await pg[k]; return l.map(q => ({ img: im[q[0]], q, px: A.px })); }
  // dentro: onde a festa entra (fica atrás do texto); palco: o elemento que marca o lugar da Galinhona
  function abre(dentro, tipo, palco) {
    const tela = document.createElement('canvas'), c = tela.getContext('2d'), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, cores = CORES[tipo]; tela.className = 'festa-tela'; tela.setAttribute('aria-hidden', 'true'); tela.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1'; dentro.prepend(tela);
    let w = 0, h = 0, t = 0, antes = 0, prox = .2, parou = false, arte = null, papel = [], tiros = [], luz = [], sobe = []; const musica = g.Som && g.Som.festa ? g.Som.festa(tipo) : () => {};
    const para = () => { if (parou) return; parou = true; musica(); tela.remove(); }; if (tipo === 'galinha') poses().then(l => { arte = l; if (calmo) pinta(); }, () => {});
    const solta = (x, y, n, f, a = -Math.PI / 2, abreA = Math.PI) => { for (let i = 0; i < n && papel.length < 420; i++) { const q = a + entre(-abreA, abreA), v = entre(.25, 1) * f; papel.push({ x, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, r: Math.random() * T2, vr: entre(-7, 7), s: entre(.6, 1.2), cor: sorte(cores), f: Math.random() * T2 }); } };
    function mede() { const q = Math.min(2, devicePixelRatio || 1); w = tela.clientWidth; h = tela.clientHeight; if (tela.width !== Math.round(w * q) || tela.height !== Math.round(h * q)) { tela.width = Math.round(w * q); tela.height = Math.round(h * q); } c.setTransform(q, 0, 0, q, 0, 0); }
    // um foguete sobe até a altura marcada e estoura
    const foguete = () => { const y0 = h + 20, y1 = h * entre(.1, tipo === 'aya' ? .36 : .34), dur = entre(.8, 1.1); tiros.push({ x: w * entre(.1, .9), y0, y1, t: 0, dur, cor: sorte(cores), r: entre(-6, 6) }); };
    function estoura(o) {
      if (g.Som && g.Som.nota) g.Som.nota(sorte(['bum1', 'bum2', 'bum3']), .07, entre(1.3, 1.8), .25); if (tipo === 'galinha') return solta(o.x, o.y1, 34, Math.min(w, h) * .62);
      const n = 46, f = Math.min(w, h) * entre(.42, .62), cor2 = sorte(cores); for (let i = 0; i < n; i++) { const a = i / n * T2 + entre(-.05, .05), v = f * (i % 3 ? entre(.85, 1) : .5); luz.push({ x: o.x, y: o.y1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, dur: entre(1.1, 1.7), cor: i % 3 ? o.cor : cor2 }); }
    }
    function anda(dt) {
      t += dt; if ((prox -= dt) <= 0) { foguete(); if (t < 5 || Math.random() < .5) foguete(); prox = t < 6 ? entre(.35, .7) : entre(.9, 1.7); }
      if (Math.random() < dt * 16) solta(Math.random() * w, -12, 1, 30, Math.PI / 2, .6); if (tipo === 'aya' && sobe.length < 16 && Math.random() < dt * 2.2) sobe.push({ x: Math.random() * w, y: h + 30, s: entre(.5, 1.25), f: Math.random() * T2 });
      for (const o of tiros) if ((o.t += dt) >= o.dur) estoura(o); tiros = tiros.filter(o => o.t < o.dur); const fr = Math.exp(-dt * 1.9);
      for (const p of papel) { p.vx *= fr; p.vy = p.vy * fr + 260 * dt; p.x += (p.vx + Math.sin(t * 3 + p.f) * 26) * dt; p.y += p.vy * dt; p.r += p.vr * dt; } papel = papel.filter(p => p.y < h + 20);
      const fl = Math.exp(-dt * 1.7); for (const p of luz) { p.t += dt; p.vx *= fl; p.vy = p.vy * fl + 34 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } luz = luz.filter(p => p.t < p.dur); for (const l of sobe) l.y -= dt * 34 * l.s; sobe = sobe.filter(l => l.y > -50);
    }
    function pinta() {
      mede(); c.clearRect(0, 0, w, h); const u = Math.max(17, Math.min(34, Math.min(w, h) * .05));
      for (const l of sobe) { const x = l.x + Math.sin(t * .8 + l.f) * 14, s = 15 * l.s, q = c.createRadialGradient(x, l.y, 0, x, l.y, s * 3); q.addColorStop(0, 'rgba(255,170,70,.5)'); q.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = q; c.fillRect(x - s * 3, l.y - s * 3, s * 6, s * 6); forma(c, '#ffb45a', x - s * .7, l.y - s, x + s * .7, l.y - s, x + s * .5, l.y + s, x - s * .5, l.y + s); forma(c, '#fff0b8', x - s * .32, l.y, x + s * .32, l.y, x + s * .42, l.y + s, x - s * .42, l.y + s); }
      for (const o of tiros) { const k = 1 - (1 - o.t / o.dur) ** 2, y = o.y0 + (o.y1 - o.y0) * k; if (tipo === 'galinha') ovo(c, o.x, y, u * .6, o.r * o.t); else { c.strokeStyle = o.cor; c.lineWidth = 2.5; c.globalAlpha = .8; c.beginPath(); c.moveTo(o.x, y); c.lineTo(o.x, y + 34 * (1 - k) + 6); c.stroke(); c.globalAlpha = 1; } }
      if (luz.length) { c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (const p of luz) { const k = 1 - p.t / p.dur; c.globalAlpha = Math.min(1, k * 1.8); c.strokeStyle = p.cor; c.lineWidth = 1 + 2.4 * k; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .09, p.y - p.vy * .09); c.stroke(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      if (tipo === 'galinha') {
        const lugar = palco && palco.getBoundingClientRect(); if (arte && arte.length && lugar && lugar.height > 60) { const passo = Math.floor(t / .42) % 8, a = arte[[0, 1, 0, 1, 2, 3, 2, 3][passo] % arte.length], q = a.q, k = (t % .42) / .42, pula = Math.sin(k * Math.PI), maior = Math.max(...arte.map(o => o.q[4])), z = Math.min(lugar.height * .95 / maior, w * .8 / Math.max(...arte.map(o => o.q[3]))), am = 1 + (pula - .5) * .05, L = q[3] * z / am, A = q[4] * z * am, cx = lugar.left + lugar.width / 2 + Math.sin(t * 1.9) * w * .03, pe = lugar.bottom - pula * lugar.height * .05; ova(c, 'rgba(20,6,10,.4)', cx, lugar.bottom - 4, L * .36, 9); c.save(); c.translate(cx, pe); c.rotate(Math.sin(t * 7.5) * .035); c.drawImage(a.img, q[1], q[2], q[3], q[4], -L / 2, -A, L, A); c.restore(); }
        const vao = u * 3.5, n = Math.ceil(w / vao) + 1; for (let i = 0; i < n; i++) { const x = ((i * vao + t * u * 1.5) % (n * vao)) - vao / 2, b = Math.sin(t * 7.5 + i * Math.PI); galinha(c, x, h - 8 - Math.abs(b) * u * .5, u, b, cores[[0, 2, 3][i % 3]]); }
      }
      for (const p of papel) { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.cor; c.scale(1, Math.cos(t * 6 + p.f)); c.fillRect(-5 * p.s, -3 * p.s, 10 * p.s, 6 * p.s); c.restore(); }
    }
    if (calmo) { mede(); solta(w / 2, h * .2, 60, Math.min(w, h) * .3); for (const p of papel) { p.x = Math.random() * w; p.y = Math.random() * h; } pinta(); return para; }
    mede(); for (const x of [0, w]) solta(x, h, 70, Math.hypot(w, h) * 1.1, x ? -Math.PI * .66 : -Math.PI * .34, .3);
    requestAnimationFrame(function quadro(ms) { if (parou) return; if (!tela.isConnected || !tela.getClientRects().length) return para(); const dt = Math.min(.05, (ms - (antes || ms)) / 1000); antes = ms; anda(dt); pinta(); requestAnimationFrame(quadro); }); return para;
  }
  g.Festa = { abre };
})(window);
