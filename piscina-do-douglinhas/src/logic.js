/* Piscina do Douglinhas — lógica pura (sem DOM): física, colisão, entidades, progresso.
 * Funciona no navegador (window.Logic) e no Node (module.exports) para os testes. */
(function (root) {
  'use strict';

  const C = {
    W: 640, H: 360, GROUND: 304,      // tela lógica e linha do chão
    GRAV: 2300, JUMP_V: 860, JUMP_CUT: 0.42, MAX_FALL: 1100,
    SCROLL: 178, MOVE: 150,            // rolagem e quanto o jogador anda além dela
    COFFEE_MULT: 1.45, COFFEE_TIME: 5,
    INVULN: 1.05, LIVES: 3, MAX_LIVES: 5,
    PW: 30, PH: 86, PH_DUCK: 60,       // caixa de colisão do Douglinhas
    LEFT_MARGIN: 8, RIGHT_MARGIN: 150,
    STAGES: 6,                          // estágios do traje (0 = só sunga)
    COYOTE: 0.09,                       // pulo tolerante após sair da borda
    SLEEPY_JUMP: 0.78, SLEEPY_MOVE: 0.5,  // Daily de 1 hora: pulo fraco e passo lento
    PULL: 200, PULL_R: 280, PULL_BACK: 0.6, STOMP_V: 520,             // Reunião-e-mail: força e alcance do ímã
  };

  const EDGE = 6;                       // tolerância de quina: pousa se o pé estava até 6 px abaixo do topo

  const overlap = (a, b) =>
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  function createPlayer(x, speed) {
    return {
      x, y: C.GROUND - C.PH, w: C.PW, h: C.PH, vx: 0, vy: 0, speed: speed || 1,
      onGround: true, ducking: false, coyote: 0, sleepy: false, pull: 0,
      lives: C.LIVES, shield: false, coffee: 0, inv: 0, hurtT: 0,
    };
  }

  function scrollSpeed(p) {
    return C.SCROLL * (p.speed || 1) * (p.coffee > 0 ? C.COFFEE_MULT : 1);
  }

  /* Plataformas: topo das caixas sólidas e o chão. */
  function supportBelow(p, solids) {
    const bottom = p.y + p.h;
    if (bottom >= C.GROUND - 0.5) return C.GROUND;
    for (const s of solids) {
      if (p.x + p.w > s.x + 2 && p.x < s.x + s.w - 2 && Math.abs(bottom - s.y) < 1) return s.y;
    }
    return null;
  }

  /* Avança o jogador. input = { dir: -1|0|1, jump: bool (segurando), jumpPressed: bool, down: bool }
   * env = { pull: px/s extra na horizontal, sleepy: bool } (ver envFor) */
  function stepPlayer(p, input, dt, solids, camX, env) {
    env = env || {};
    p.sleepy = !!env.sleepy; p.pull = env.pull || 0;
    const jv = C.JUMP_V * (p.sleepy ? C.SLEEPY_JUMP : 1);
    const events = [];
    // abaixar (só no chão); mantém o pé no lugar
    const wantDuck = !!input.down && p.onGround;
    const newH = wantDuck ? C.PH_DUCK : C.PH;
    if (newH !== p.h) { p.y += p.h - newH; p.h = newH; }
    p.ducking = wantDuck;

    const move = input.dir * C.MOVE * (p.ducking ? 0.5 : 1) * (p.sleepy ? C.SLEEPY_MOVE : 1);
    p.vx = scrollSpeed(p) + move + p.pull;

    if (input.jumpPressed && (p.onGround || p.coyote > 0) && !p.ducking) {
      p.vy = -jv; p.onGround = false; p.coyote = 0; events.push('jump');
    }
    if (!input.jump && p.vy < 0) p.vy = Math.max(p.vy, -jv * C.JUMP_CUT);

    p.vy = Math.min(p.vy + C.GRAV * dt, C.MAX_FALL);

    p.x += p.vx * dt;
    const minX = camX + C.LEFT_MARGIN, maxX = camX + C.W - C.RIGHT_MARGIN;
    if (p.x < minX) p.x = minX;
    if (p.x > maxX) p.x = maxX;

    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    let bottom = p.y + p.h;
    let landed = false;
    if (p.vy >= 0) {
      for (const s of solids) {
        const horiz = p.x + p.w > s.x + 2 && p.x < s.x + s.w - 2;
        if (horiz && prevBottom <= s.y + EDGE && bottom >= s.y) {
          p.y = s.y - p.h; landed = true; break;
        }
      }
      if (!landed && bottom >= C.GROUND) { p.y = C.GROUND - p.h; landed = true; }
    }
    if (landed) {
      if (!p.onGround) events.push('land');
      p.vy = 0; p.onGround = true;
    } else {
      p.onGround = supportBelow(p, solids) !== null && p.vy >= 0;
    }

    p.coyote = p.onGround ? C.COYOTE : Math.max(0, p.coyote - dt);
    if (p.inv > 0) p.inv = Math.max(0, p.inv - dt);
    if (p.hurtT > 0) p.hurtT = Math.max(0, p.hurtT - dt);
    if (p.coffee > 0) p.coffee = Math.max(0, p.coffee - dt);
    return events;
  }

  /* Leva dano: escudo do Gartic segura uma; invencível ignora. Retorna o que aconteceu. */
  function damage(p) {
    if (p.inv > 0) return 'ignored';
    if (p.shield) { p.shield = false; p.inv = C.INVULN * 0.6; return 'shield'; }
    p.lives -= 1; p.inv = C.INVULN; p.hurtT = 0.35;
    return p.lives <= 0 ? 'dead' : 'hurt';
  }

  function collect(p, item, state) {
    switch (item.type) {
      case 'cafe': p.coffee = C.COFFEE_TIME; break;
      case 'gartic': p.shield = true; break;
      case 'rollback': p.lives = Math.min(C.MAX_LIVES, p.lives + 1); break;
      case 'sp': state.sp += item.value * (p.coffee > 0 ? 2 : 1); break;
      default: return false;
    }
    return true;
  }

  /* ---------- Entidades ---------- */
  const SOLID = new Set(['pr', 'review']);
  const SIZES = {
    pr: [44, 44], bug: [40, 30], deploy: [70, 22],
    email: [40, 30], review: [48, 56], comment: [30, 16], daily: [0, 0],
    cafe: [22, 24], gartic: [24, 24], rollback: [24, 24], sp: [22, 28],
    checkpoint: [20, 70],
  };
  const ITEMS = new Set(['cafe', 'gartic', 'rollback', 'sp']);

  function spawn(def) {
    const [w, h] = SIZES[def.type];
    const e = Object.assign({ w, h, vx: 0, vy: 0, alive: true, state: 'idle', t: 0 }, def);
    if (def.type === 'pr') e.y = C.GROUND - h * ((def.stack || 0) + 1);
    else if (def.type === 'bug') e.y = -h - 10;              // escondido acima da tela
    else if (def.type === 'deploy') e.y = def.low ? C.GROUND - 28 : C.GROUND - 96;  // alto: abaixe; baixo: pule
    else if (def.type === 'email') { e.baseY = C.GROUND - 88 - e.h / 2; e.y = e.baseY; }
    else if (def.type === 'review') { e.y = C.GROUND - h; e.cd = def.delay !== undefined ? def.delay : 0.5; e.shots = 47; e.shot = 0; }
    else if (def.type === 'daily') { e.w = def.len; e.h = 0; e.y = 0; }
    else if (def.type === 'comment') { /* x, y, vx vêm do review */ }
    else if (def.type === 'checkpoint') e.y = C.GROUND - h;
    else e.y = C.GROUND - h - (def.alt || 0);
    return e;
  }

  function buildLevel(level, fromX) {
    return level.entities.filter(d => d.x >= (fromX || 0)).map(spawn);
  }

  /* Altura dos comentários do code review: L = rente ao chão (pule), H = na cabeça (abaixe). */
  const COMMENT_Y = { L: C.GROUND - 22, H: C.GROUND - 84 };

  /* Atualiza as entidades que se mexem. Ativação depende da câmera/jogador. */
  function stepEntities(ents, dt, camX, p) {
    const n = ents.length;               // comentários novos só andam no próximo quadro
    for (let i = 0; i < n; i++) {
      const e = ents[i];
      if (!e.alive) continue;
      e.t += dt;
      if (e.type === 'email') {
        // flutua subindo e descendo: às vezes dá para passar em pé, às vezes abaixado, às vezes pulando
        e.y = e.baseY + Math.sin(e.t * (e.bob || 3.4) + (e.phase || 0)) * (e.amp || 48);
      } else if (e.type === 'review') {
        const onScreen = e.x < camX + C.W - 20;
        if (onScreen && e.x > p.x + 70 && e.shots > 0) {
          e.cd -= dt;
          if (e.cd <= 0) {
            const pat = e.pattern || 'LH';
            const k = pat[e.shot % pat.length];
            ents.push(spawn({ type: 'comment', x: e.x - 26, y: COMMENT_Y[k], vx: -(e.cspeed || 230), state: 'fly' }));
            e.shot++; e.shots--; e.cd = e.every || 0.95;
          }
        }
      } else if (e.type === 'comment') {
        e.x += e.vx * dt;
        if (e.x + e.w < camX - 20) e.alive = false;
        continue;
      }
      if (e.type === 'bug') {
        // cai do céu quando você chega perto; no chão, sai andando na sua direção
        const reach = (e.trigger || 200) * Math.max(1, ((p.vx || C.SCROLL) - (p.pull || 0)) / C.SCROLL);
        if (e.state === 'idle' && p.x + p.w > e.x - reach) e.state = 'fall';
        if (e.state === 'fall') {
          e.vy = Math.min(e.vy + 1500 * dt, 900);
          const floor = floorUnder(ents, e.x + e.w / 2, e.y + e.h);
          e.y += e.vy * dt;
          if (e.y + e.h >= floor) { e.y = floor - e.h; e.vy = 0; e.state = 'walk'; e.t = 0; }
        } else if (e.state === 'walk') {
          const dir = e.dir || -1, nx = e.x + dir * (e.walk || 70) * dt;
          // parede = caixa à frente na direção em que anda (não a que acabou de deixar ao cair da beirada)
          const ec = nx + e.w / 2;
          let wall = false;
          for (const s of ents) {
            if (s.alive && SOLID.has(s.type) && nx < s.x + s.w && nx + e.w > s.x && e.y + e.h > s.y + 1 &&
                e.y < s.y + s.h && (s.x + s.w / 2 - ec) * dir > 0) { wall = true; break; }
          }
          if (wall) e.dir = -dir; else e.x = nx;
          if (floorUnder(ents, e.x + e.w / 2, e.y + e.h) > e.y + e.h + 1) e.state = 'fall';  // saiu da beirada
        } else if (e.state === 'squashed' && e.t > 0.4) e.alive = false;
      } else if (e.type === 'deploy') {
        if (e.state === 'idle' && e.x < camX + C.W + 40) { e.state = 'fly'; e.x = Math.max(e.x, camX + C.W + 10); }
        if (e.state === 'fly') e.x -= (e.speed || 285) * dt;
        if (e.x + e.w < camX - 60) e.alive = false;
      }
      if (e.x + e.w < camX - 200 && e.type !== 'deploy') e.alive = false;
    }
  }

  /* Chão sob o ponto x para quem está com o pé em `bottom`: topo de caixa ou o chão. */
  function floorUnder(ents, x, bottom) {
    let f = C.GROUND;
    for (const s of ents) {
      if (s.alive && SOLID.has(s.type) && x > s.x && x < s.x + s.w && s.y >= bottom - 1 && s.y < f) f = s.y;
    }
    return f;
  }

  function solidsOf(ents) {
    return ents.filter(e => e.alive && SOLID.has(e.type));
  }

  /* Efeitos de campo sobre o jogador: ímã do e-mail e zona da Daily de 1 hora. */
  function envFor(p, ents) {
    let pull = 0, sleepy = false;
    const pc = p.x + p.w / 2;
    for (const e of ents) {
      if (!e.alive) continue;
      if (e.type === 'email') {
        const dx = e.x + e.w / 2 - pc, d = Math.abs(dx);
        // para trás puxa menos que a rolagem: segura, mas não prende quem está parado
        if (d < C.PULL_R && d > 1) pull += Math.sign(dx) * C.PULL * (dx < 0 ? C.PULL_BACK : 1) * (1 - d / C.PULL_R);
      } else if (e.type === 'daily' && p.x + p.w > e.x && p.x < e.x + e.w) sleepy = true;
    }
    return { pull, sleepy };
  }

  /* Encostar no lado de uma caixa (não em cima) machuca. */
  function hits(p, e) {
    if (!e.alive) return false;
    if (e.type === 'pr' || e.type === 'review') {
      const body = { x: e.x + 3, y: e.y + 8, w: e.w - 6, h: e.h - 8 };
      return overlap(p, body) && p.y + p.h > e.y + EDGE + 2;
    }
    if (e.type === 'bug') return (e.state === 'fall' || e.state === 'walk') && overlap(p, { x: e.x + 4, y: e.y + 4, w: e.w - 8, h: e.h - 4 });
    if (e.type === 'deploy') return e.state === 'fly' && overlap(p, { x: e.x + 6, y: e.y + 3, w: e.w - 10, h: e.h - 6 });
    if (e.type === 'comment') return overlap(p, { x: e.x + 2, y: e.y + 2, w: e.w - 4, h: e.h - 4 });
    if (e.type === 'email') return overlap(p, { x: e.x + 4, y: e.y + 4, w: e.w - 8, h: e.h - 8 });
    return false;
  }

  /* Resolve um quadro de interação jogador × entidades. */
  function interact(p, ents, state) {
    const out = [];
    // primeiro os pisões: quem pisou num bug não toma dano de nada nesse quadro
    for (const e of ents) {
      if (e.alive && e.type === 'bug' && e.state === 'walk' && p.vy > 0 && !p.onGround &&
          p.y + p.h <= e.y + 14 && overlap(p, e)) {
        e.state = 'squashed'; e.t = 0; state.sp += 1;
        out.push({ kind: 'stomp', e });
      }
    }
    if (out.length) { p.vy = -C.STOMP_V; p.inv = Math.max(p.inv, 0.1); }
    for (const e of ents) {
      if (!e.alive) continue;
      if (ITEMS.has(e.type) && overlap(p, e)) {
        collect(p, e, state); e.alive = false; out.push({ kind: 'item', type: e.type, e });
      } else if (e.type === 'checkpoint' && !e.reached && p.x > e.x) {
        e.reached = true; state.checkpoint = { x: e.x, sp: state.sp }; out.push({ kind: 'checkpoint', e });
      } else if (hits(p, e)) {
        const r = damage(p);
        if (r !== 'ignored') out.push({ kind: 'damage', result: r, type: e.type, e });
        if (r === 'dead') break;
      }
    }
    return out;
  }

  /* Um quadro do mundo: jogador (com ímã/sono), entidades, interações e câmera.
   * W = { p, ents, st, cam }. Retorna { ev, out } para sons e efeitos. */
  function stepWorld(W, input, dt) {
    const env = envFor(W.p, W.ents);
    const ev = stepPlayer(W.p, input, dt, solidsOf(W.ents), W.cam, env);
    stepEntities(W.ents, dt, W.cam, W.p);
    const out = interact(W.p, W.ents, W.st);
    W.cam += scrollSpeed(W.p) * dt;
    W.tick = (W.tick || 0) + 1;
    if (W.tick % 120 === 0) W.ents = W.ents.filter(e => e.alive);   // limpa o que já morreu
    return { ev, out };
  }

  /* ---------- Progresso (salvo no navegador) ---------- */
  function newProgress() { return { unlocked: 1, best: {} }; }

  function completePhase(progress, phase, sp, totalPhases) {
    const pr = { unlocked: progress.unlocked, best: Object.assign({}, progress.best) };
    pr.unlocked = Math.min(totalPhases, Math.max(pr.unlocked, phase + 1));
    if (!(pr.best[phase] >= sp)) pr.best[phase] = sp;
    return pr;
  }

  function parseProgress(raw, totalPhases) {
    try {
      const o = JSON.parse(raw);
      if (o && Number.isInteger(o.unlocked) && o.unlocked >= 1) {
        const best = {};
        if (o.best && typeof o.best === 'object' && !Array.isArray(o.best)) {
          for (const [k, v] of Object.entries(o.best)) if (Number.isFinite(v) && v >= 0) best[k] = v;
        }
        return { unlocked: Math.min(o.unlocked, totalPhases || o.unlocked), best };
      }
    } catch (_) { /* vazio ou corrompido */ }
    return newProgress();
  }

  /* Fase N (1..5) começa com o estágio N-1 do traje. */
  const stageForPhase = phase => Math.max(0, Math.min(C.STAGES - 1, phase - 1));

  const api = {
    C, overlap, createPlayer, stepPlayer, damage, collect, spawn, buildLevel, stepEntities,
    solidsOf, envFor, stepWorld, hits, interact, newProgress, completePhase, parseProgress, stageForPhase, scrollSpeed,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Logic = api;
})(this);
