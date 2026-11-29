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
    PULL: 200, PULL_R: 280, PULL_BACK: 0.6, BLOCK_TIME: 1.2, STOMP_V: 520,             // Reunião-e-mail: força e alcance do ímã
  };

  /* Modos de dificuldade. speed = rolagem; foe = velocidade dos inimigos; inv = tempo piscando
   * depois de um hit; items = ajudas (café, Gartic, Rollback); boss = vidas do chefão. */
  const MODES = {
    facil: { id: 'facil', name: 'FACIL', speed: 1, foe: 1, inv: 1, lives: 3, items: true, boss: 6, fixEvery: 2.4 },
    normal: { id: 'normal', name: 'NORMAL', speed: 1.12, foe: 1.2, inv: 0.8, lives: 3, items: true, boss: 8, fixEvery: 2.6 },
    impossivel: { id: 'impossivel', name: 'IMPOSSIVEL', speed: 1.3, foe: 1.45, inv: 0.5, lives: 3, items: false, boss: 10, fixEvery: 2.8 },
  };
  const HELPERS = new Set(['cafe', 'gartic', 'rollback']);

  const EDGE = 6;                       // tolerância de quina: pousa se o pé estava até 6 px abaixo do topo

  const overlap = (a, b) =>
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  function createPlayer(x, speed, mode) {
    const m = mode || MODES.facil;
    return {
      x, y: C.GROUND - C.PH, w: C.PW, h: C.PH, vx: 0, vy: 0, speed: (speed || 1) * m.speed, invTime: C.INVULN * m.inv,
      onGround: true, ducking: false, coyote: 0, sleepy: false, pull: 0,
      lives: m.lives, shield: false, coffee: 0, inv: 0, hurtT: 0,
    };
  }

  function scrollSpeed(p) {
    if (p.lock) return 0;                // chefão na tela: a rolagem para
    return C.SCROLL * (p.speed || 1) * (p.coffee > 0 ? C.COFFEE_MULT : 1);
  }

  /* Buraco no chão sob o jogador? Só cai se o corpo inteiro estiver sobre o buraco. */
  function overHole(p, holes) {
    if (!holes) return false;
    for (const h of holes) if (p.x >= h[0] - 2 && p.x + p.w <= h[1] + 2) return true;
    return false;
  }

  /* Plataformas: topo das caixas sólidas e o chão. */
  function supportBelow(p, solids, holes) {
    const bottom = p.y + p.h;
    if (bottom >= C.GROUND - 0.5 && bottom <= C.GROUND + 0.5 && !overHole(p, holes)) return C.GROUND;
    for (const s of solids) {
      if (p.x + p.w > s.x + 2 && p.x < s.x + s.w - 2 && Math.abs(bottom - s.y) < 1) return s.y;
    }
    return null;
  }

  /* Avança o jogador. input = { dir: -1|0|1, jump: bool (segurando), jumpPressed: bool, down: bool }
   * env = { pull: px/s extra na horizontal, sleepy: bool } (ver envFor) */
  function stepPlayer(p, input, dt, solids, camX, env) {
    env = env || {};
    if (p.blocked > 0) {                 // card bloqueado: sem comando até liberar
      p.blocked = Math.max(0, p.blocked - dt);
      input = { dir: 0, jump: false, jumpPressed: false, down: !!input.down };   // agachado continua agachado
    }
    p.sleepy = !!env.sleepy; p.pull = env.pull || 0; p.lock = !!env.lock;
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
    const minX = camX + C.LEFT_MARGIN, maxX = camX + C.W - C.RIGHT_MARGIN - (p.lock ? 130 : 0);   // no chefão, distância dele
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
      if (!landed && bottom >= C.GROUND && prevBottom <= C.GROUND + EDGE && !overHole(p, env.holes)) {
        p.y = C.GROUND - p.h; landed = true;
      }
    }
    // dentro do buraco: as paredes seguram dos lados
    if (p.y + p.h > C.GROUND + EDGE && env.holes) {
      for (const h of env.holes) {
        if (p.x + p.w > h[0] - 4 && p.x < h[1] + 4) { p.x = Math.max(h[0] - 2, Math.min(h[1] + 2 - p.w, p.x)); break; }
      }
    }
    if (landed) {
      if (!p.onGround) events.push('land');
      p.vy = 0; p.onGround = true;
    } else {
      p.onGround = supportBelow(p, solids, env.holes) !== null && p.vy >= 0;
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
    const inv = p.invTime || C.INVULN;
    if (p.shield) { p.shield = false; p.inv = inv * 0.6; return 'shield'; }
    p.lives -= 1; p.inv = inv; p.hurtT = 0.35;
    return p.lives <= 0 ? 'dead' : 'hurt';
  }

  function collect(p, item, state) {
    switch (item.type) {
      case 'cafe': p.coffee = C.COFFEE_TIME; break;
      case 'gartic': p.shield = true; break;
      case 'rollback': p.lives = Math.min(C.MAX_LIVES, p.lives + 1); break;
      case 'sp': state.sp += item.value * (p.coffee > 0 ? 2 : 1); break;
      case 'hotfix': state.bossHit = (state.bossHit || 0) + 1; state.sp += 5; break;
      default: return false;
    }
    return true;
  }

  /* ---------- Entidades ---------- */
  const SOLID = new Set(['pr', 'review', 'pacote']);
  const SIZES = {
    pr: [44, 44], bug: [40, 30], deploy: [70, 22],
    email: [40, 30], review: [48, 56], comment: [30, 16], daily: [0, 0],
    pit: [0, 0], hml: [0, 0], pacote: [44, 22], fortify: [16, 0],
    merge: [60, 52], agenda: [34, 30], poc: [36, 32], boss: [110, 124], hotfix: [26, 26], gate: [28, 230], card: [46, 34],
    cafe: [22, 24], gartic: [24, 24], rollback: [24, 24], sp: [22, 28],
    checkpoint: [20, 70],
  };
  const ITEMS = new Set(['cafe', 'gartic', 'rollback', 'sp', 'hotfix']);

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
    else if (def.type === 'pit' || def.type === 'hml') { e.w = def.len; e.h = 0; e.y = C.GROUND; }
    else if (def.type === 'pacote') e.y = C.GROUND - (def.alt || 60);
    else if (def.type === 'fortify') { e.y = C.GROUND - 130; e.h = 130; }
    else if (def.type === 'merge') { e.top = C.GROUND - 250; e.y = e.top; e.state = 'up'; e.wait = def.delay || 0.6; }
    else if (def.type === 'agenda') { e.baseY = C.GROUND - (def.alt || 70); e.y = e.baseY; }
    else if (def.type === 'boss') { e.y = C.GROUND - h; e.hp = e.maxHp = def.hp || 3; e.cd = 1.2; e.fix = 2.2; e.n = 0; e.nf = 0; e.hurt = 0; }
    else if (def.type === 'gate') { e.y = C.GROUND - h; e.load = 0; }
    else if (def.type === 'card') { e.baseY = C.GROUND - (def.alt || 100); e.y = e.baseY; }
    else if (def.type === 'hotfix') { e.y = C.GROUND - h - (def.alt || 0); e.life = 4.5; }
    else if (def.type === 'poc') { e.y = C.GROUND - h; e.hop = def.delay || 0.5; }
    else if (def.type === 'checkpoint') e.y = C.GROUND - h;
    else e.y = C.GROUND - h - (def.alt || 0);
    return e;
  }

  /* Monta as entidades da fase a partir de fromX, já ajustadas ao modo de dificuldade. */
  function buildLevel(level, fromX, mode) {
    const m = mode || MODES.facil, f = m.foe;
    return level.entities
      .filter(d => d.x >= (fromX || 0) && (m.items || !HELPERS.has(d.type)))
      .map(d => {
        const e = spawn(d);
        if (d.type === 'deploy') e.speed = (d.speed || 285) * f;
        else if (d.type === 'agenda') e.speed = (d.speed || 210) * f;
        else if (d.type === 'bug') e.walk = (d.walk || 70) * f;
        else if (d.type === 'poc') { e.walk = (d.walk || 150) * f; e.every = (d.every || 0.55) / f; }
        else if (d.type === 'review') { e.cspeed = (d.cspeed || 230) * f; e.every = (d.every || 0.95) / f; }
        else if (d.type === 'merge') e.every = (d.every || 0.9) / f;
        else if (d.type === 'gate') e.time = (d.time || 2.4) / m.speed;   // a fila anda no mesmo ritmo da tela
        else if (d.type === 'boss') { e.hp = e.maxHp = m.boss; e.foe = f; e.fixEvery = m.fixEvery; }
        return e;
      });
  }

  /* Liga/desliga por tempo: Fortify (laser) e Homologação (chão). */
  const cycleOn = (e, on, off) => ((e.t + (e.phase || 0)) % (on + off)) < on;
  const fortifyOn = e => cycleOn(e, e.on || 1.0, e.off || 1.2);
  const hmlUp = e => cycleOn(e, e.on || 1.8, e.off || 1.2);        // true = chão no lugar

  /* Chefão "Bug em produção": quando aparece, a tela para. Ataca alternando chuva de bugs
   * e erros 500 (baixo: pule; alto: abaixe). Hotfix aparece pela tela; cada um pego tira 1 de vida dele. */
  const BOSS_ATTACKS = ['bug', 'L', 'H', 'bug', 'H', 'L', 'L', 'bug', 'H'];
  const FIX_SPOTS = [[150, 20], [330, 120], [230, 60], [110, 140], [380, 30]];
  function stepBoss(e, ents, dt, camX, p) {
    if (e.state === 'idle' && e.x < camX + C.W - 100) { e.state = 'fight'; }
    if (e.state === 'stomp') return;      // a cena do pisão gigante cuida dele
    if (e.state !== 'fight') return;
    e.x = camX + C.W - 120;
    if (e.hurt > 0) e.hurt -= dt;
    e.cd -= dt; e.fix -= dt;
    if (e.cd <= 0) {
      const k = BOSS_ATTACKS[e.n++ % BOSS_ATTACKS.length];
      if (k === 'bug') {
        const bx = Math.max(camX + 60, Math.min(camX + 380, p.x + 70));
        ents.push(Object.assign(spawn({ type: 'bug', x: bx }), { state: 'fall', y: -40, walk: 70 * (e.foe || 1) }));
      } else if (e.x - 30 > p.x + p.w + 90) {   // não nasce colado no jogador
        ents.push(spawn({ type: 'comment', label: '500', x: e.x - 30, y: COMMENT_Y[k], vx: -(e.shot || 270) * (e.foe || 1), state: 'fly' }));
      }
      const rage = 1 - e.hp / (e.maxHp || 3);                    // mais bravo a cada hotfix
      e.cd = (1.15 - 0.35 * rage) / (e.foe || 1);
    }
    if (e.fix <= 0 && !ents.some(x => x.alive && x.type === 'hotfix')) {
      const [dx, alt] = FIX_SPOTS[e.nf++ % FIX_SPOTS.length];
      ents.push(spawn({ type: 'hotfix', x: camX + dx, alt }));
      e.fix = e.fixEvery || 1.6;
    }
  }

  /* Altura dos comentários do code review: L = rente ao chão (pule), H = na cabeça (abaixe). */
  const COMMENT_Y = { L: C.GROUND - 22, H: C.GROUND - 84 };

  /* Atualiza as entidades que se mexem. Ativação depende da câmera/jogador. */
  /* Inimigo de chão em cima de buraco cai nele. */
  function holesNow(ents) {
    let hs = null;
    for (const e of ents) if (e.alive && (e.type === 'pit' || (e.type === 'hml' && !hmlUp(e)))) (hs || (hs = [])).push(e);
    return hs;
  }
  function overHoleE(e, hs) {
    if (!hs || e.y + e.h < C.GROUND - 1) return false;
    const c = e.x + e.w / 2;
    return hs.some(h => c > h.x + 6 && c < h.x + h.w - 6);
  }

  function stepEntities(ents, dt, camX, p) {
    const n = ents.length;
    const hs = holesNow(ents);               // comentários novos só andam no próximo quadro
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
        if (e.state === 'walk' && overHoleE(e, hs)) e.state = 'drop';
        if (e.state === 'drop') { e.y += 400 * dt; if (e.y > C.H) e.alive = false; continue; }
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
      } else if (e.type === 'pacote') {
        // pisou: treme e cai
        if (e.state === 'crack') { e.crack -= dt; if (e.crack <= 0) { e.state = 'fall'; e.vy = 0; } }
        if (e.state === 'fall') { e.vy = Math.min(e.vy + 1500 * dt, 900); e.y += e.vy * dt; if (e.y > C.H + 40) e.alive = false; }
      } else if (e.type === 'merge') {
        // fica em cima; quando entra na tela, bate no chão, segura, sobe devagar e repete
        if (e.x < camX + C.W - 40) {
          if (e.state === 'up') { e.wait -= dt; if (e.wait <= 0) e.state = 'slam'; }
          else if (e.state === 'slam') { e.y += 950 * dt; if (e.y + e.h >= C.GROUND) { e.y = C.GROUND - e.h; e.state = 'down'; e.wait = 0.45; } }
          else if (e.state === 'down') { e.wait -= dt; if (e.wait <= 0) e.state = 'rise'; }
          else if (e.state === 'rise') { e.y -= 220 * dt; if (e.y <= e.top) { e.y = e.top; e.state = 'up'; e.wait = e.every || 0.9; } }
        }
      } else if (e.type === 'agenda') {
        if (e.state === 'idle' && e.x < camX + C.W + 40) { e.state = 'fly'; e.x = Math.max(e.x, camX + C.W + 10); e.t = 0; }
        if (e.state === 'fly') {
          e.x -= (e.speed || 210) * dt;
          e.y = e.baseY + Math.sin(e.t * (e.bob || 4.2)) * (e.amp || 42);
        }
        if (e.x + e.w < camX - 60) e.alive = false;
      } else if (e.type === 'poc') {
        // vem pulando na sua direção
        if (e.state === 'squashed') { if (e.t > 0.4) e.alive = false; continue; }
        if (e.state === 'ground' && overHoleE(e, hs)) e.state = 'drop';
        if (e.state === 'drop') { e.y += 400 * dt; if (e.y > C.H) e.alive = false; continue; }
        if (e.state === 'idle' && e.x < camX + C.W - 10) e.state = 'ground';
        if (e.state === 'ground') { e.hop -= dt; if (e.hop <= 0) { e.state = 'air'; e.vy = -(e.jump || 620); } }
        else if (e.state === 'air') {
          e.vy += C.GRAV * dt; e.y += e.vy * dt; e.x -= (e.walk || 150) * dt;
          if (e.y + e.h >= C.GROUND) { e.y = C.GROUND - e.h; e.state = 'ground'; e.hop = e.every || 0.55; }
        }
      } else if (e.type === 'gate') {
        // homologação demorada: carrega quando entra na tela; só abre quando chega a 100%
        if (e.state === 'idle' && e.x < camX + C.W) e.state = 'load';
        if (e.state === 'load') { e.load = Math.min(1, e.load + dt / (e.time || 2.4)); if (e.load >= 1) e.state = 'open'; }
        else if (e.state === 'open' && e.y > -e.h) e.y -= 500 * dt;
      } else if (e.type === 'card') {
        e.y = e.baseY + Math.sin(e.t * 2.2 + (e.phase || 0)) * (e.amp || 14);
      } else if (e.type === 'boss') {
        stepBoss(e, ents, dt, camX, p);
      } else if (e.type === 'hotfix') {
        e.life -= dt; if (e.life <= 0) e.alive = false;
        continue;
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
      if (s.alive && SOLID.has(s.type) && s.state !== 'fall' && x > s.x && x < s.x + s.w && s.y >= bottom - 1 && s.y < f) f = s.y;
    }
    return f;
  }

  function solidsOf(ents) {
    return ents.filter(e => e.alive && SOLID.has(e.type) && e.state !== 'fall');
  }

  /* Efeitos de campo sobre o jogador: ímã do e-mail e zona da Daily de 1 hora. */
  function envFor(p, ents) {
    let pull = 0, sleepy = false, holes = null, lock = false;
    const pc = p.x + p.w / 2;
    for (const e of ents) {
      if (!e.alive) continue;
      if (e.type === 'email') {
        const dx = e.x + e.w / 2 - pc, d = Math.abs(dx);
        // para trás puxa menos que a rolagem: segura, mas não prende quem está parado
        if (d < C.PULL_R && d > 1) pull += Math.sign(dx) * C.PULL * (dx < 0 ? C.PULL_BACK : 1) * (1 - d / C.PULL_R);
      } else if (e.type === 'daily' && p.x + p.w > e.x && p.x < e.x + e.w) sleepy = true;
      else if (e.type === 'pit' || (e.type === 'hml' && !hmlUp(e))) (holes || (holes = [])).push([e.x, e.x + e.w]);
      else if (e.type === 'boss' && e.state === 'fight') lock = true;
    }
    return { pull, sleepy, holes, lock };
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
    if (e.type === 'fortify') return fortifyOn(e) && overlap(p, { x: e.x + 4, y: e.y, w: e.w - 8, h: e.h });
    if (e.type === 'merge') return overlap(p, { x: e.x + 3, y: e.y + 3, w: e.w - 6, h: e.h - 3 });
    if (e.type === 'agenda') return e.state === 'fly' && overlap(p, { x: e.x + 3, y: e.y + 3, w: e.w - 6, h: e.h - 6 });
    if (e.type === 'gate') return e.state !== 'open' && overlap(p, { x: e.x + 2, y: e.y, w: e.w - 4, h: e.h });
    if (e.type === 'boss') return e.state === 'fight' && overlap(p, { x: e.x + 14, y: e.y + 16, w: e.w - 20, h: e.h - 16 });
    if (e.type === 'poc') return e.state !== 'squashed' && overlap(p, { x: e.x + 3, y: e.y + 4, w: e.w - 6, h: e.h - 4 });
    return false;
  }

  /* Resolve um quadro de interação jogador × entidades. */
  function interact(p, ents, state) {
    const out = [];
    // primeiro os pisões: quem pisou num bug não toma dano de nada nesse quadro
    for (const e of ents) {
      const stompable = (e.type === 'bug' && e.state === 'walk') || (e.type === 'poc' && e.state !== 'idle' && e.state !== 'squashed');
      if (e.alive && stompable && p.vy > 0 && !p.onGround && p.y + p.h <= e.y + 14 && overlap(p, e)) {
        e.state = 'squashed'; e.t = 0; state.sp += 1;
        out.push({ kind: 'stomp', e });
      }
    }
    if (out.length) { p.vy = -C.STOMP_V; p.inv = Math.max(p.inv, 0.1); }
    for (const e of ents) {
      if (!e.alive) continue;
      if (e.type === 'card') {
        if (overlap(p, { x: e.x + 4, y: e.y + 4, w: e.w - 8, h: e.h - 8 })) {
          e.alive = false; p.blocked = C.BLOCK_TIME; out.push({ kind: 'block', e });
        }
      } else if (ITEMS.has(e.type) && overlap(p, e)) {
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

  /* Pisão gigante: cresce (0–0,5 s), pula até o chefão (0,5–1,1 s), esmaga (1,1 s),
   * volta ao tamanho normal (1,4–1,9 s). O mundo fica parado; quem desenha usa W.finale.t. */
  const FINALE = { grow: 0.5, land: 1.1, end: 1.9 };
  function stepFinale(W, dt) {
    const F = W.finale, out = [];
    const before = F.t;
    F.t += dt;
    if (before < FINALE.land && F.t >= FINALE.land) { F.squashed = true; out.push({ kind: 'giant', e: F.boss }); }
    if (F.t >= FINALE.end) { F.boss.alive = false; W.finale = null; W.p.inv = 0.5; }
    return { ev: [], out };
  }

  /* Caiu no buraco: perde 1 vida (escudo e invencibilidade não salvam) e volta do outro lado. */
  function fellInHole(W, holes) {
    const p = W.p;
    p.lives -= 1; p.shield = false; p.hurtT = 0.35; p.inv = p.invTime || C.INVULN;
    const h = (holes || []).find(h => p.x + p.w > h[0] - 4 && p.x < h[1] + 4) || [p.x, p.x];
    p.x = h[1] + 6; p.y = C.GROUND - C.PH; p.h = C.PH; p.vy = 0; p.onGround = true; p.ducking = false;
    W.cam = Math.max(W.cam, p.x - (C.W - C.RIGHT_MARGIN));
    return { kind: 'damage', result: p.lives <= 0 ? 'dead' : 'hurt', type: 'buraco', e: { x: h[0], y: C.GROUND, w: h[1] - h[0], h: 0 } };
  }

  /* Um quadro do mundo: jogador (com ímã/sono), entidades, interações e câmera.
   * W = { p, ents, st, cam }. Retorna { ev, out } para sons e efeitos. */
  function stepWorld(W, input, dt) {
    if (W.finale) return stepFinale(W, dt);
    const p = W.p, env = envFor(p, W.ents);
    const ev = stepPlayer(p, input, dt, solidsOf(W.ents), W.cam, env);
    stepEntities(W.ents, dt, W.cam, p);
    const out = interact(p, W.ents, W.st);
    if (p.onGround) {                     // pisou num pacote quebrado: começa a desmontar
      for (const e of W.ents) {
        if (e.alive && e.type === 'pacote' && e.state !== 'crack' && e.state !== 'fall' &&
            Math.abs(p.y + p.h - e.y) < 1 && p.x + p.w > e.x + 2 && p.x < e.x + e.w - 2) { e.state = 'crack'; e.crack = e.hold || 0.42; }
      }
    }
    if (p.y > C.H + 20 && !out.some(o => o.result === 'dead')) out.push(fellInHole(W, env.holes));
    if (W.st.bossHit) {
      const boss = W.ents.find(e => e.alive && e.type === 'boss' && e.state === 'fight');
      if (boss) {
        boss.hp -= W.st.bossHit; boss.hurt = 0.6;
        if (boss.hp <= 0) {
          // derrotado: o Douglinhas vira gigante e esmaga o chefão (ver stepFinale)
          boss.state = 'stomp';
          for (const e of W.ents) if (e.type === 'comment' || e.type === 'hotfix' || (e.type === 'bug' && e.state !== 'idle')) e.alive = false;
          W.finale = { t: 0, boss, from: p.x, squashed: false };
          p.vy = 0; p.blocked = 0; p.ducking = false; p.h = C.PH; p.y = C.GROUND - C.PH; p.onGround = true;
          out.push({ kind: 'boss', result: 'dead', e: boss });
        } else out.push({ kind: 'boss', result: 'hit', e: boss });
      }
      W.st.bossHit = 0;
    }
    W.cam += scrollSpeed(W.p) * dt;
    W.tick = (W.tick || 0) + 1;
    if (W.tick % 120 === 0) W.ents = W.ents.filter(e => e.alive);   // limpa o que já morreu
    return { ev, out };
  }

  /* ---------- Progresso (salvo no navegador) ---------- */
  function newProgress() { return { unlocked: 1, best: {} }; }

  /* key = onde guardar o recorde (ex.: 'normal-3'); sem key, o número da fase. */
  function completePhase(progress, phase, sp, totalPhases, key) {
    const pr = { unlocked: progress.unlocked, best: Object.assign({}, progress.best) };
    const k = key || phase;
    pr.unlocked = Math.min(totalPhases, Math.max(pr.unlocked, phase + 1));
    if (!(pr.best[k] >= sp)) pr.best[k] = sp;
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
    C, MODES, FINALE, overlap, createPlayer, stepPlayer, damage, collect, spawn, buildLevel, stepEntities,
    solidsOf, envFor, stepWorld, fortifyOn, hmlUp, hits, interact, newProgress, completePhase, parseProgress, stageForPhase, scrollSpeed,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Logic = api;
})(this);
