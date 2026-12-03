/* Direcional de celular (bolinha) usado por todos os jogos: encoste o dedo em qualquer lugar da
 * área, arraste e mantenha. A base nasce onde o dedo encostou e o acompanha se ele for longe.
 *
 *   const stick = Joystick.create({ zone, onDown: k => ..., onUp: k => ..., vertical: () => 45 });
 *   stick.setActive(true)  // só recebe toque (e aparece) quando ativo
 *   stick.release()        // solta tudo (pausa, aba escondida)
 *
 * onDown/onUp recebem 'left' | 'right' | 'up' | 'down', uma vez por mudança, como uma tecla. */
(function (root) {
  'use strict';
  const DIRS = ['left', 'right', 'up', 'down'];
  const RADIUS = 46, DEAD = 12, LATERAL = 67.5, SLACK = 8;   // px, px, graus, graus

  /* Direções para um arrasto (dx, dy). vertical: inclinação mínima, em graus a partir da
   * horizontal, para valer cima/baixo (22.5 = 8 direções iguais; maior = menos cima/baixo sem querer).
   * prev dá uma folga, para o dedo parado na divisa não ficar ligando e desligando. */
  function directions(dx, dy, prev, vertical = 22.5) {
    const was = k => !!(prev && prev[k]);
    const on = { left: false, right: false, up: false, down: false };
    if (Math.hypot(dx, dy) < (DIRS.some(was) ? DEAD * 0.7 : DEAD)) return on;
    const ang = Math.atan2(Math.abs(dy), Math.abs(dx)) * 180 / Math.PI;
    const h = dx < 0 ? 'left' : 'right', v = dy < 0 ? 'up' : 'down';
    on[h] = ang <= LATERAL + (was(h) ? SLACK : 0);
    on[v] = ang >= vertical - (was(v) ? SLACK : 0);
    return on;
  }

  /* Dedo além do raio puxa a base junto: virar para o outro lado responde na hora. */
  function follow(base, x, y, radius = RADIUS) {
    const dx = x - base.x, dy = y - base.y, d = Math.hypot(dx, dy);
    if (d <= radius) return base;
    return { x: x - dx / d * radius, y: y - dy / d * radius };
  }

  const CSS = `
.joy-zone { touch-action: none; -webkit-tap-highlight-color: transparent; }
.joy-zone:not(.joy-on) { display: none; }
.joy-base { position: fixed; left: calc(env(safe-area-inset-left) + 84px); top: calc(100% - env(safe-area-inset-bottom) - 92px);
  width: ${RADIUS * 2 + 24}px; height: ${RADIUS * 2 + 24}px; margin: -${RADIUS + 12}px 0 0 -${RADIUS + 12}px;
  box-sizing: border-box; border-radius: 50%; border: 2px solid rgba(255,255,255,.6); background: rgba(20,20,30,.25);
  pointer-events: none; opacity: .65; }
.joy-knob { position: absolute; left: 50%; top: 50%; width: 52px; height: 52px; margin: -26px 0 0 -26px; border-radius: 50%;
  background: rgba(255,255,255,.75); box-shadow: 0 2px 6px rgba(0,0,0,.35); }
.joy-held .joy-base { opacity: 1; }
.joy-held .joy-knob { background: #ffd23f; }`;

  function create({ zone, onDown, onUp, vertical }) {
    const doc = zone.ownerDocument;
    const style = doc.createElement('style'); style.textContent = CSS; doc.head.appendChild(style);
    const baseEl = doc.createElement('div'), knob = doc.createElement('div');
    baseEl.className = 'joy-base'; knob.className = 'joy-knob';
    baseEl.appendChild(knob); zone.appendChild(baseEl);
    zone.classList.add('joy-zone');
    let id = null, base = null, held = directions(0, 0), active = false;

    function apply(next) {
      const prev = held; held = next;
      for (const k of DIRS) if (prev[k] && !next[k]) onUp(k);
      for (const k of DIRS) if (!prev[k] && next[k]) onDown(k);
    }
    function move(x, y) {
      base = follow(base, x, y);
      baseEl.style.left = base.x + 'px'; baseEl.style.top = base.y + 'px';
      knob.style.transform = `translate(${x - base.x}px, ${y - base.y}px)`;
      apply(directions(x - base.x, y - base.y, held, vertical ? vertical() : undefined));
    }
    function release() {
      id = null; base = null;
      baseEl.style.left = baseEl.style.top = knob.style.transform = '';   // volta ao lugar de descanso (CSS)
      zone.classList.remove('joy-held');
      apply(directions(0, 0));
    }
    zone.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (id !== null) return;                    // segundo dedo na área não atrapalha o primeiro
      id = e.pointerId; base = { x: e.clientX, y: e.clientY };
      try { zone.setPointerCapture(id); } catch (_) { /* ok */ }
      zone.classList.add('joy-held');
      move(e.clientX, e.clientY);
    });
    zone.addEventListener('pointermove', e => { if (e.pointerId === id) move(e.clientX, e.clientY); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
      zone.addEventListener(ev, e => { if (e.pointerId === id) release(); });

    return {
      release,
      setActive(v) {
        if (v === active) return;
        active = v; zone.classList.toggle('joy-on', v);
        if (!v) release();
      },
    };
  }

  const api = { create, directions, follow, RADIUS, DEAD };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Joystick = api;
})(typeof window !== 'undefined' ? window : this);
