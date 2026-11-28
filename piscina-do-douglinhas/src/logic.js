/* Piscina do Douglinhas — lógica pura (sem DOM): física, colisão, entidades, progresso.
 * Funciona no navegador (window.Logic) e no Node (module.exports) para os testes. */
(function (root) {
  'use strict';

  const C = {
    W: 640, H: 360, GROUND: 304,      // tela lógica e linha do chão
    GRAV: 2300, JUMP_V: 860, JUMP_CUT: 0.42, MAX_FALL: 1100,
    SCROLL: 165, MOVE: 150,            // rolagem e quanto o jogador anda além dela
    COFFEE_MULT: 1.45, COFFEE_TIME: 5,
    INVULN: 1.4, LIVES: 3, MAX_LIVES: 5,
    PW: 30, PH: 86, PH_DUCK: 60,       // caixa de colisão do Douglinhas
    LEFT_MARGIN: 8, RIGHT_MARGIN: 150,
    STAGES: 6,                          // estágios do traje (0 = só sunga)
    COYOTE: 0.09,                       // pulo tolerante após sair da borda
  };

  const EDGE = 6;                       // tolerância de quina: pousa se o pé estava até 6 px abaixo do topo

  const overlap = (a, b) =>
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  function createPlayer(x) {
    return {
      x, y: C.GROUND - C.PH, w: C.PW, h: C.PH, vx: 0, vy: 0,
      onGround: true, ducking: false, coyote: 0,
      lives: C.LIVES, shield: false, coffee: 0, inv: 0, hurtT: 0,
    };
  }

  function scrollSpeed(p) {
    return C.SCROLL * (p.coffee > 0 ? C.COFFEE_MULT : 1);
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

  /* Avança o jogador. input = { dir: -1|0|1, jump: bool (segurando), jumpPressed: bool, down: bool } */
  function stepPlayer(p, input, dt, solids, camX) {
    const events = [];
    // abaixar (só no chão); mantém o pé no lugar
    const wantDuck = !!input.down && p.onGround;
    const newH = wantDuck ? C.PH_DUCK : C.PH;
    if (newH !== p.h) { p.y += p.h - newH; p.h = newH; }
    p.ducking = wantDuck;

    const move = input.dir * C.MOVE * (p.ducking ? 0.5 : 1);
    p.vx = scrollSpeed(p) + move;

    if (input.jumpPressed && (p.onGround || p.coyote > 0) && !p.ducking) {
      p.vy = -C.JUMP_V; p.onGround = false; p.coyote = 0; events.push('jump');
    }
    if (!input.jump && p.vy < 0) p.vy = Math.max(p.vy, -C.JUMP_V * C.JUMP_CUT);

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
  const SIZES = {
    pr: [44, 44], chamado: [50, 42], deploy: [70, 22],
    cafe: [22, 24], gartic: [24, 24], rollback: [24, 24], sp: [22, 28],
    checkpoint: [20, 70],
  };
  const ITEMS = new Set(['cafe', 'gartic', 'rollback', 'sp']);

  function spawn(def) {
    const [w, h] = SIZES[def.type];
    const e = Object.assign({ w, h, vx: 0, vy: 0, alive: true, state: 'idle', t: 0 }, def);
    if (def.type === 'pr') e.y = C.GROUND - h * ((def.stack || 0) + 1);
    else if (def.type === 'chamado') e.y = -h - 10;          // escondido acima da tela
    else if (def.type === 'deploy') e.y = C.GROUND - 96;       // altura da cabeça: abaixar passa
    else if (def.type === 'checkpoint') e.y = C.GROUND - h;
    else e.y = C.GROUND - h - (def.alt || 0);
    return e;
  }

  function buildLevel(level, fromX) {
    return level.entities.filter(d => d.x >= (fromX || 0)).map(spawn);
  }

  /* Atualiza as entidades que se mexem. Ativação depende da câmera/jogador. */
  function stepEntities(ents, dt, camX, p) {
    for (const e of ents) {
      if (!e.alive) continue;
      e.t += dt;
      if (e.type === 'chamado') {
        const reach = (e.trigger || 210) * Math.max(1, (p.vx || C.SCROLL) / C.SCROLL);
        if (e.state === 'idle' && p.x + p.w > e.x - reach) e.state = 'fall';
        if (e.state === 'fall') {
          e.vy = Math.min(e.vy + 1500 * dt, 900); e.y += e.vy * dt;
          if (e.y + e.h >= C.GROUND) { e.y = C.GROUND - e.h; e.state = 'landed'; e.t = 0; }
        } else if (e.state === 'landed' && e.t > 0.45) e.alive = false;
      } else if (e.type === 'deploy') {
        if (e.state === 'idle' && e.x < camX + C.W + 40) { e.state = 'fly'; e.x = Math.max(e.x, camX + C.W + 10); }
        if (e.state === 'fly') e.x -= (e.speed || 250) * dt;
        if (e.x + e.w < camX - 60) e.alive = false;
      }
      if (e.x + e.w < camX - 200 && e.type !== 'deploy') e.alive = false;
    }
  }

  function solidsOf(ents) {
    return ents.filter(e => e.alive && e.type === 'pr');
  }

  /* Encostar no lado de uma caixa (não em cima) machuca. */
  function hits(p, e) {
    if (!e.alive) return false;
    if (e.type === 'pr') {
      const body = { x: e.x + 3, y: e.y + 8, w: e.w - 6, h: e.h - 8 };
      return overlap(p, body) && p.y + p.h > e.y + EDGE + 2;
    }
    if (e.type === 'chamado') return e.state === 'fall' && overlap(p, { x: e.x + 3, y: e.y + 3, w: e.w - 6, h: e.h - 6 });
    if (e.type === 'deploy') return e.state === 'fly' && overlap(p, { x: e.x + 6, y: e.y + 3, w: e.w - 10, h: e.h - 6 });
    return false;
  }

  /* Resolve um quadro de interação jogador × entidades. */
  function interact(p, ents, state) {
    const out = [];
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
    solidsOf, hits, interact, newProgress, completePhase, parseProgress, stageForPhase, scrollSpeed,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Logic = api;
})(this);
