/* Julia-Naruta — lógica pura (sem DOM) da corrida vertical: movimento, pulo, abaixar,
 * velocidade, obstáculos, vidas, pergaminho (save). Roda no navegador (window.Logic) e no
 * Node (module.exports) para os testes.
 *
 * Coordenadas: x = lateral (0..W); d = distância percorrida no caminho (cresce para cima da
 * tela). Cada obstáculo tem wy = distância onde está. Na tela: y = PY - (wy - d). */
(function (root) {
  'use strict';

  const C = {
    W: 360, H: 640, PY: 470,             // tela lógica (em pé) e linha da Julia
    PATH_L: 40, PATH_R: 320,              // bordas do caminho entre as árvores
    SPEED: 150, FAST: 1.6, SLOW: 0.45,    // velocidade base e multiplicadores (▲ / ▼)
    MOVE: 190,                            // lateral
    JUMP_V: 330, GRAV: 1000, JUMP_CLEAR: 6,
    PW: 22, PD: 16,                       // caixa da Julia no chão (largura, profundidade)
    HURT: 0.8, INV: 1.1, MAX_LIVES: 5, FALL: 0.7,   // FALL = tempo caindo no vão
    BODY_W: 34, BODY_H: 78,               // corpo em pé com os braços (o que a kunai acerta), na tela
    COLLAPSE: 1.3,                        // ponte desaba a 1,3× a velocidade base (▲ escapa)
    KUNAI_V: 260, BIRD_V: 110, STAR_V: 250,
    // fase 2 (mar): o que cruza a tela e o salto do tubarão
    CROSS_V: { shuriken: 250, peixe: 230, barbatana: 200 },
    SHARK_HOT: 0.5, SHARK_WARN: 1.1,      // tubarão: sombra avisa por 1,1 s, salto pega por 0,5 s
    // chefona Yorukage (arena: a tela para; distâncias em "ay" = quanto à frente da Julia)
    BOSS_AY: 300, BOSS_HP: 6, BOSS_INTRO: 1.6, BOSS_MOVE: 115, BOSS_INV: 1.3,   // BOSS_INV: piscando, acerto não conta
    SHOT_V: 330, SHOT_CD: 0.6, SHOT_MAX: 2,          // shuriken da Julia
    YSHOT_V: 255,                                      // shuriken da Yorukage
    // chefona Momohana (fase 2): soca onde a Julia está; quem fica ao lado de uma pedra e sai na hora
    // faz ela socar a pedra e se machucar. Pedras na linha da Julia; a onda do soco na água se pula.
    MOMO_AIM: 1.2, SLAM_R: 34, ROCK_W: 40, ROCK_RESP: 1.2, WAVE_V: 170, MOMO_HURT: 1.1, MOMO_BACK: 0.6,
    MOMO_TRACK: 260,
    // fase 3 (terra): pedra rolando, rachadura, lama, tora balançando, boneco que chuta (DEFENDE)
    ROLL_V: 140, RACHA: 40, MUD: 0.55, TORA_W: 70, KICK_WARN: 0.6, KICK_HOT: 0.3, KICK_BAND: 48,
    // chefe Iwaashi (fase 3): chute amarelo (defende), rasteira e calcanhar vermelhos (foge)
    IWA_R: 22, IWA_DIST: 120, IWA_MOVE: 120, IWA_DASH: 480, IWA_REACH: 58, IWA_SWEEP_R: 72, IWA_HOP: 0.35,
    IWA_SWEEP_HOT: 0.3, IWA_AIR: 1.0, IWA_TRACK: 200, IWA_LAND_R: 38, IWA_BACK: 0.7, IWA_PESOS: 1.4,
    IWA_FAST: 1.3, PUNCH_CD: 0.35,
    // fase 5 (ruínas): corre sem parar com a cobra gigante atrás. Tropeçar faz a cobra avançar; o 3º pega.
    CHASE_MAX: 3, TRIP: 0.45, TRIP_SLOW: 0.5, TRIP_INV: 1.0,
    LING_WARN: 0.7, LING_HOT: 0.28, LING_BAND: 40,          // língua da estátua: atravessa o caminho
    TONGUE_WARN: 1.0, TONGUE_HOT: 0.3, TONGUE_W: 44,        // língua da cobra gigante: a faixa dela
    CURVA_WARN: 1.3, CURVA_WIN: 0.55,                       // curva: aviso e janela para virar (s)
    TETO_WARN: 1.0, TETO_HOT: 0.25, TETO_R: 30,             // pedra caindo do teto
    // chefe Hebizō (fase 5): a esfera (Rabluegan) carrega sozinha; cheia, encostar nele tira 1 vida
    HEBI_R: 22, HEBI_TOUCH: 10, HEBI_ORBIT: 130, HEBI_FLEE: 180, HEBI_MOVE: 95, HEBI_FULL_MOVE: 150,
    HEBI_FAST: 1.3, HEBI_BACK: 0.7, HEBI_PELE: 1.4, HEBI_CAST: 0.35,
    SNAKE_V: 165, SNAKE_R: 9, SNAKE_TURN: 1.6, SNAKE_CURVE_T: 1.3,
    RING_R: 62, RING_N: 10, RING_T: 3.0, RING_SPIN: 1.5,
    BOTE_R: 58, BOTE_HOT: 0.2, BOTE_CD: 2.5,
  };

  /* Modos: speed = velocidade do caminho; foe = velocidade dos inimigos; inv = tempo
   * piscando depois de um golpe; items = lamens no caminho. */
  const MODES = {
    // na luta: dodge = chance de a Yorukage sumir na fumaça; block = defender com a kunai (desligado,
    // decisão do Helder 2026-11-29: TINK só no Impossível; fumaça e o piscar de 1,3 s em todos); fire = s entre ataques
    // Momohana: lock = tempo com o alvo travado (para sair); cd = descanso entre socos; rocks = pedras; double = dois socos
    facil: { id: 'facil', name: 'FACIL', speed: 1, foe: 1, inv: 1, lives: 3, items: true, dodge: 0.35, block: 0, fire: 1.7, rage: 1,
      lock: 0.6, cd: 1.4, rocks: 3,
      // Iwaashi: wind = aviso antes do golpe; stun = janela do contra-ataque; rest = descanso entre golpes
      iw: { wind: 0.8, stun: 1.2, rest: 1.3, combo: false, feint: false },
      // fase 5: chase = velocidade início → fim; hb = Hebizō (pump = quanto cada toque no Ctrl enche o Rabluegan,
      // decay = quanto ele esvazia por segundo sem apertar (2026-11-30, pedido do Helder: carregar apertando sem parar),
      // wind = aviso do ataque, rest = descanso, fan = cobras no leque, curve 0 nunca / 1 depois da pele / 2 sempre,
      // lose = quanto da carga perde ao levar golpe, bote = aviso do bote da cobra da cintura)
      chase: [1.12, 1.38], hb: { pump: 0.1, decay: 0.1, wind: 0.8, rest: 1.4, fan: 3, curve: 0, flee: 1, lose: 0, bote: 0.7 } },
    normal: { id: 'normal', name: 'NORMAL', speed: 1.12, foe: 1.18, inv: 0.8, lives: 3, items: true, dodge: 0.4, block: 0, fire: 1.4, rage: 2,
      lock: 0.5, cd: 1.1, rocks: 3,
      iw: { wind: 0.62, stun: 0.8, rest: 1.0, combo: true, feint: false },
      chase: [1.22, 1.55], hb: { pump: 0.08, decay: 0.15, wind: 0.62, rest: 1.1, fan: 3, curve: 1, flee: 1, lose: 0.5, bote: 0.55 } },
    // Impossível: bem mais rápido, galhos mais estreitos, chuva mais apertada e obstáculos extras
    impossivel: { id: 'impossivel', name: 'IMPOSSIVEL', speed: 1.4, foe: 1.65, inv: 0.45, lives: 3, items: false,
      hard: true, narrow: 22, rain: 0.82, dodge: 0.45, block: 0.35, fire: 1.15, rage: 3,
      lock: 0.42, cd: 0.8, rocks: 2, double: true,
      iw: { wind: 0.5, stun: 0.5, rest: 0.75, combo: true, feint: true },
      chase: [1.48, 1.92], hb: { pump: 0.07, decay: 0.2, wind: 0.5, rest: 0.8, fan: 5, curve: 2, flee: 1.15, lose: 1, bote: 0.45 } },
  };

  const overlap = (ax, ay, aw, ah, bx, by, bw, bh) =>
    Math.abs(ax - bx) * 2 < aw + bw && Math.abs(ay - by) * 2 < ah + bh;

  function createPlayer(d, mode) {
    return { x: C.W / 2, d: d || 0, z: 0, vz: 0, duck: false, speed: 0, lives: mode.lives,
      inv: 0, hurt: 0, trip: 0, charge: 0, full: false, step: 0, fallT: 0, respawn: null, lastB: null, shotCd: 0, ay: 0, face: 'up', guard: false, punchT: 0, punchCd: 0 };   // face: para onde o corpo vira (arena livre)
  }

  /* Monta os obstáculos a partir dos dados da fase (cópias), a partir de `from`. */
  function buildLevel(level, from, mode) {
    const ents = [];
    for (const src of level.entities) {
      const zona = src.wy1 != null;                     // ponte, correnteza, lama, redemoinho
      if (src.wy < (from || 0) + 1 && !zona) continue;
      if (zona && src.wy1 < (from || 0)) continue;
      if (src.type === 'lamen' && !mode.items) continue;
      if (src.facil && mode.id !== 'facil') continue;      // fase 5: lamen extra só no Fácil
      if (src.hard && !mode.hard) continue;              // obstáculo só do Impossível
      const e = Object.assign({ alive: true, on: false }, src);
      if (e.type === 'cortina' || e.type === 'estacas') e.hot = false;
      ents.push(e);
    }
    return ents;
  }

  function newWorld(level, mode, from) {
    const start = from || 0;
    const W = { level, mode, t: 0, p: createPlayer(start, mode), ents: buildLevel(level, start, mode),
      branches: level.branches ? level.branches.map(b => mode.narrow ? Object.assign({}, b, { x0: b.x0 + mode.narrow, x1: b.x1 - mode.narrow }) : b) : null,
      checkpoint: from ? from : null, done: false, boss: null, shots: [], rng: 12345 + start, cobra: 0 };
    const b = branchAt(W, start);
    if (b) { W.p.x = Math.max(b.x0 + C.PW, Math.min(b.x1 - C.PW, W.p.x)); W.p.lastB = b; }
    if (from) W.p.inv = 1.2;
    return W;
  }

  /* Altura em que o obstáculo pega: 'low' (pular passa), 'high' (abaixar passa), 'all'. */
  function dodged(p, alt) {
    if (alt === 'low') return p.z > C.JUMP_CLEAR;
    if (alt === 'high') return p.duck;
    return false;
  }

  function hurt(W, type, out) {
    const p = W.p;
    if (p.inv > 0) return;
    if (W.level.chase && !W.boss) {        // fase 5: tropeça (não perde vida) e a cobra chega mais perto
      W.cobra = Math.min(C.CHASE_MAX, W.cobra + 1); p.trip = C.TRIP; p.inv = C.TRIP_INV; p.duck = false;
      out.push({ kind: 'damage', type, chase: true, cobra: W.cobra, result: W.cobra >= C.CHASE_MAX ? 'dead' : 'hurt' });
      return;
    }
    if (W.boss && W.boss.kind === 'hebi') {   // Hebizō: levar golpe gasta carga (conforme o modo) e ele ri
      p.charge *= 1 - W.mode.hb.lose; if (p.charge < 1) p.full = false;
      W.boss.laughT = 0.9;
    }
    p.lives -= 1; p.hurt = C.HURT; p.inv = C.HURT + C.INV * W.mode.inv; p.z = 0; p.vz = 0; p.duck = false;
    out.push({ kind: 'damage', type, result: p.lives <= 0 ? 'dead' : 'hurt' });
  }

  function bridgeAt(W, d) {
    for (const e of W.ents) if (e.type === 'ponte' && d >= e.wy && d <= e.wy1) return e;
    return null;
  }

  /* Galho sob a distância d (só o trecho, sem olhar o x). */
  function branchAt(W, d) {
    if (!W.branches) return null;
    for (const b of W.branches) if (d >= b.wy0 && d <= b.wy1) return b;
    return null;
  }

  /* Tem onde pisar? Sem galhos na fase (testes), o chão é contínuo. */
  function supported(W, p) {
    const br = bridgeAt(W, p.d);
    if (br) return br.cf == null || p.d > br.cf;
    if (!W.branches) return true;
    const b = branchAt(W, p.d);
    return !!b && p.x >= b.x0 + 4 && p.x <= b.x1 - 4;
  }

  /* Caiu no vão (ou da ponte): perde vida, cai por FALL s e volta para o pergaminho/início. */
  function fall(W, out, type) {
    const p = W.p;
    p.inv = 0;
    hurt(W, type, out);
    p.hurt = C.FALL; p.fallT = C.FALL; p.respawn = true;
    out.push({ kind: 'fall', type });
  }

  /* Sorteio com semente guardada no mundo: o robô, que copia o mundo, prevê igual ao jogo. */
  function rng(W) { W.rng = (Math.imul(W.rng, 1664525) + 1013904223) >>> 0; return W.rng / 4294967296; }

  /* ---------- chefona Yorukage ---------- */
  /* ---------- chefona Momohana (fase 2): arena livre, como num jogo de aventura vista de cima ----------
   * A Julia anda para qualquer lado (x e ay = altura na arena, 0 = linha de sempre, para cima é +).
   * A Momohana fica no meio; mira com um alvo que segue a Julia, trava, salta e soca. Pedra no alvo
   * = ela se machuca (6 vencem) e a pedra ressurge em outro lugar; na água = onda em anel (pule). */
  const ARENA = { x0: 24 + C.PW / 2, x1: 336 - C.PW / 2, y0: -130, y1: 300 };
  const MOMO_HOME = { x: C.W / 2, y: 160 };
  const R_ROCK = 22, R_JULIA = C.PW / 2, R_MOMO = 24;
  const ROCK_LIM = R_ROCK + R_JULIA;              // distância da Julia encostada numa pedra
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  function rockSpot(W, ox, oy) {                 // lugar novo: longe da antiga, das outras, da Julia e do meio
    const rocks = W.boss.rocks, p = W.p, m = ROCK_LIM + 6;
    const margin = (x, y) => Math.min(
      dist(x, y, p.x, p.ay) - ROCK_LIM - 16,
      dist(x, y, MOMO_HOME.x, MOMO_HOME.y) - 70,
      ox == null ? Infinity : dist(x, y, ox, oy) - 70,
      ...rocks.filter(r => r.alive).map(r => dist(x, y, r.x, r.y) - 80));
    for (let i = 0; i < 40; i++) {
      const x = ARENA.x0 + m + rng(W) * (ARENA.x1 - ARENA.x0 - 2 * m), y = ARENA.y0 + m + rng(W) * (ARENA.y1 - ARENA.y0 - 2 * m);
      if (margin(x, y) >= 0) return [x, y];
    }
    let best = [ARENA.x0 + m, ARENA.y0 + m], bd = -Infinity;      // sem sorte: o ponto mais folgado
    for (let x = ARENA.x0 + m; x <= ARENA.x1 - m; x += 8) for (let y = ARENA.y0 + m; y <= ARENA.y1 - m; y += 8) {
      const d = margin(x, y); if (d > bd) { bd = d; best = [x, y]; }
    }
    return best;
  }
  function startMomo(W, e, out) {
    const m = W.mode, n = m.rocks || 3;
    W.boss = { kind: 'momo', x: MOMO_HOME.x, y: MOMO_HOME.y, hp: C.BOSS_HP, t: 0, phase: 'idle', pt: C.BOSS_INTRO + 0.6,
      tx: MOMO_HOME.x, ty: MOMO_HOME.y, hurtT: 0, dead: false, deadT: 0, rocks: [], waves: [], combo: 0 };
    W.arena = e.wy; W.shots = [];
    const spots = n === 2 ? [[70, 230], [290, -40]] : [[70, 230], [290, 230], [250, -60]];
    for (const [x, y] of spots) W.boss.rocks.push({ x, y, alive: true, resp: 0, broke: 0 });
    W.p.x = 110; W.p.ay = -60;                    // a Julia entra embaixo, num lugar livre
    out.push({ kind: 'boss-start', boss: 'momo' });
  }
  function stepMomo(W, input, dt, out) {
    const b = W.boss, p = W.p, m = W.mode;
    if (b.dead) { b.deadT += dt; b.waves = []; return; }
    b.t += dt;
    if (b.hurtT > 0) b.hurtT = Math.max(0, b.hurtT - dt);
    for (const r of b.rocks) {                      // pedra quebrada ressurge em outro lugar
      if (r.broke > 0) r.broke = Math.max(0, r.broke - dt);
      if (!r.alive && (r.resp -= dt) <= 0) { [r.x, r.y] = rockSpot(W, r.x, r.y); r.alive = true; out.push({ kind: 'rock-back', x: r.x, y: r.y }); }
    }
    b.pt -= dt;
    if (b.phase === 'idle') {                       // no meio da arena, descansando
      b.x = MOMO_HOME.x; b.y = MOMO_HOME.y;
      if (b.pt <= 0 && b.t > C.BOSS_INTRO) {
        b.phase = 'aim'; b.pt = C.MOMO_AIM * (b.combo ? 0.5 : 1); b.tx = p.x; b.ty = p.ay; out.push({ kind: 'momo-aim' });
      }
    } else if (b.phase === 'aim') {                 // o alvo rosa segue a Julia para qualquer lado
      const dx = p.x - b.tx, dy = p.ay - b.ty, d = Math.hypot(dx, dy), st = C.MOMO_TRACK * m.foe * dt;
      if (d <= st) { b.tx = p.x; b.ty = p.ay; } else { b.tx += dx / d * st; b.ty += dy / d * st; }
      if (b.pt <= 0) { b.phase = 'lock'; b.pt = m.lock; b.fromX = b.x; b.fromY = b.y; out.push({ kind: 'momo-lock' }); }
    } else if (b.phase === 'lock') {                // alvo travado: ela salta... hora de sair!
      if (b.pt <= 0) {
        b.x = b.tx; b.y = b.ty;
        const rock = b.rocks.find(r => r.alive && dist(r.x, r.y, b.tx, b.ty) < C.SLAM_R + 4);
        if (dist(p.x, p.ay, b.tx, b.ty) < C.SLAM_R + R_JULIA - 6) hurt(W, 'soco', out);
        if (rock) {                                 // socou a pedra: se machuca
          rock.alive = false; rock.resp = C.ROCK_RESP; rock.broke = 0.6;
          b.hp -= 1; b.hurtT = C.MOMO_HURT; b.combo = 0; b.again = false;
          out.push({ kind: 'boss-hit', hp: b.hp, x: rock.x, y: rock.y });
          if (b.hp <= 0) { b.dead = true; W.done = true; b.waves = []; out.push({ kind: 'boss-win' }); return; }
          b.phase = 'back'; b.pt = C.MOMO_HURT;
        } else {                                    // água: onda em anel saindo do soco
          b.waves.push({ x: b.tx, y: b.ty, r: 6 });
          b.again = !!m.double && !b.combo;          // Impossível: errou na água → soca de novo logo
          out.push({ kind: 'momo-slam', x: b.tx, y: b.ty });
          b.phase = 'back'; b.pt = C.MOMO_BACK;
        }
      }
    } else if (b.phase === 'back') {                // volta para o meio (ou soca de novo no Impossível)
      if (b.pt <= 0) {
        if (b.again) { b.again = false; b.combo = 1; b.phase = 'idle'; b.pt = 0.05; }
        else { b.combo = 0; b.phase = 'idle'; b.pt = m.cd; }
        b.x = MOMO_HOME.x; b.y = MOMO_HOME.y;
      }
    }
    // onda em anel: abre pela água; quando o anel passa pela Julia, pulando passa
    for (const w of b.waves) {
      w.r += C.WAVE_V * m.foe * dt;
      // acerta quando o anel cruza a Julia (mesmo que pule vários px num quadro lento)
      const gap = dist(p.x, p.ay, w.x, w.y) - w.r;
      const crossed = Math.abs(gap) < 10 || (w.gap != null && Math.sign(gap) !== Math.sign(w.gap));
      w.gap = gap;
      if (!w.hit && crossed && p.z <= C.JUMP_CLEAR) { w.hit = true; hurt(W, 'onda', out); }
      if (w.r > 520) w.dead = true;
    }
    b.waves = b.waves.filter(w => !w.dead);
  }
  /* Na arena: pedras e a Momohana são sólidas (pulando passa por cima das pedras); fica dentro da água. */
  function arenaBlock(W, dt) {
    const p = W.p, b = W.boss;
    if (!b || (b.kind !== 'momo' && b.kind !== 'iwa' && b.kind !== 'hebi')) return;
    let budget = Math.max(6, 360 * dt);            // desliza para fora (sem teletransporte de 30 px), por quadro
    const push = (cx, cy, R) => {
      const d = dist(p.x, p.ay, cx, cy);
      if (d >= R || budget <= 0) return;
      const ux = d > 0.001 ? (p.x - cx) / d : 0, uy = d > 0.001 ? (p.ay - cy) / d : -1;
      const k = Math.min(R - d, budget);
      budget -= k;
      p.x += ux * k; p.ay += uy * k;
    };
    for (let pass = 0; pass < 3; pass++) {
      if (b.kind === 'iwa') { if (!b.dead && !['dash', 'hop', 'air', 'lock'].includes(b.phase)) push(b.x, b.y, C.IWA_R + R_JULIA); }
      else if (b.kind === 'hebi') { if (!b.dead && b.phase !== 'back') push(b.x, b.y, C.HEBI_R + R_JULIA); }
      else {
        if (p.z <= C.JUMP_CLEAR) for (const r of b.rocks) if (r.alive) push(r.x, r.y, ROCK_LIM);
        if (!b.dead && b.phase !== 'lock') push(b.x, b.y, R_MOMO + R_JULIA);
      }
      p.x = Math.max(ARENA.x0, Math.min(ARENA.x1, p.x));
      p.ay = Math.max(ARENA.y0, Math.min(ARENA.y1, p.ay));
    }
  }

  /* ---------- chefe Iwaashi (fase 3): arena livre, luta na defensiva ----------
   * Sempre dá para DEFENDER (decisão do Helder, 2026-11-29). A cor, avisada no começo do golpe, diz
   * se abre o contra-ataque: AMARELO (chute, combo) → defendeu, ele fica tonto (stun) e o SOCO acerta;
   * VERMELHO (rasteira, calcanhar) → a defesa segura, mas sem soco. Combo: tonto só depois do 3º.
   * Finta (Impossível): começa amarela, para na frente dela e vira rasteira vermelha. Com 3 socos
   * ele tira os pesos e fica mais rápido. */
  const IWA_HOME = { x: C.W / 2, y: 160 };
  const iwaFast = b => (b.pesos ? 1 : C.IWA_FAST);
  function startIwa(W, e, out) {
    W.boss = { kind: 'iwa', x: IWA_HOME.x, y: IWA_HOME.y, hp: C.BOSS_HP, t: 0, phase: 'idle', pt: C.BOSS_INTRO + 0.6,
      att: null, color: null, combo: 0, dx: 0, dy: 0, left: 0, tx: 0, ty: 0, fromX: 0, fromY: 0,
      hurtT: 0, dead: false, deadT: 0, pesos: true, next: null, face: 1 };
    W.arena = e.wy; W.shots = [];
    W.p.x = C.W / 2; W.p.ay = -60;
    out.push({ kind: 'boss-start', boss: 'iwa' });
  }
  function iwaPick(W) {
    const b = W.boss, iw = W.mode.iw;
    if (b.next) { const n = b.next; b.next = null; return n; }
    const opts = ['chute', 'chute', 'rasteira', 'calcanhar'];
    if (iw.combo) opts.push('combo');
    if (iw.feint) opts.push('finta');
    return opts[Math.floor(rng(W) * opts.length)];
  }
  function iwaWind(W, b) { return W.mode.iw.wind / (b.pesos ? 1 : 1.15); }
  function iwaAim(W, b, stopShort) {             // trava a direção do chute na Julia
    const p = W.p, dx = p.x - b.x, dy = p.ay - b.y, d = Math.hypot(dx, dy) || 1;
    b.dx = dx / d; b.dy = dy / d; b.face = dx >= 0 ? 1 : -1;
    b.left = stopShort ? Math.max(0, d - 44) : Math.min(260, d + 50);
  }
  function iwaRest(W, b, t) { b.phase = 'rest'; b.pt = t; b.color = null; b.att = null; b.combo = 0; }
  function stepIwa(W, input, dt, out) {
    const b = W.boss, p = W.p, m = W.mode, iw = m.iw, fast = iwaFast(b);
    // soco da Julia (o botão PULA): acerta só com ele tonto e perto
    if (p.punchT > 0) p.punchT = Math.max(0, p.punchT - dt);
    if (p.punchCd > 0) p.punchCd = Math.max(0, p.punchCd - dt);
    if (b.dead) { b.deadT += dt; return; }
    if (input.jumpPressed && p.hurt <= 0 && p.punchCd === 0) {
      p.punchT = 0.25; p.punchCd = C.PUNCH_CD; p.face = b.x >= p.x ? 'right' : 'left';
      out.push({ kind: 'soco' });
      if (b.phase === 'stun' && dist(p.x, p.ay, b.x, b.y) < C.IWA_REACH) {
        b.hp -= 1; b.hurtT = 0.6;
        out.push({ kind: 'boss-hit', hp: b.hp, x: b.x, y: b.y });
        if (b.hp <= 0) { b.dead = true; W.done = true; out.push({ kind: 'boss-win' }); return; }
        const d = dist(p.x, p.ay, b.x, b.y) || 1;          // mortal para trás, para longe dela
        b.fromX = b.x; b.fromY = b.y;
        b.tx = Math.max(ARENA.x0 + 30, Math.min(ARENA.x1 - 30, b.x + (b.x - p.x) / d * 110));
        b.ty = Math.max(ARENA.y0 + 30, Math.min(ARENA.y1 - 30, b.y + (b.y - p.ay) / d * 110));
        if (b.pesos && b.hp <= C.BOSS_HP / 2) { b.phase = 'pesos'; b.pt = C.IWA_PESOS; b.color = null; out.push({ kind: 'pesos' }); }
        else { b.phase = 'back'; b.pt = C.IWA_BACK; b.color = null; }
        return;
      }
    }
    b.t += dt;
    if (b.hurtT > 0) b.hurtT = Math.max(0, b.hurtT - dt);
    b.pt -= dt;
    const touching = () => dist(p.x, p.ay, b.x, b.y) < C.IWA_R + R_JULIA + 6;
    switch (b.phase) {
      case 'idle':
      case 'rest': {                                  // saltita mantendo distância dela
        const d = dist(p.x, p.ay, b.x, b.y) || 1;
        const gx = p.x + (b.x - p.x) / d * C.IWA_DIST, gy = p.ay + (b.y - p.ay) / d * C.IWA_DIST;
        const tx = Math.max(ARENA.x0 + 20, Math.min(ARENA.x1 - 20, gx)), ty = Math.max(ARENA.y0 + 20, Math.min(ARENA.y1 - 20, gy));
        const k = Math.hypot(tx - b.x, ty - b.y), st = C.IWA_MOVE * m.foe * fast * dt;
        if (k > st) { b.x += (tx - b.x) / k * st; b.y += (ty - b.y) / k * st; } else { b.x = tx; b.y = ty; }
        b.face = p.x >= b.x ? 1 : -1;
        if (b.phase === 'rest' && b.pt <= 0) { b.phase = 'idle'; b.pt = iw.rest; }
        else if (b.phase === 'idle' && b.pt <= 0 && b.t > C.BOSS_INTRO) {
          b.att = iwaPick(W); b.combo = 0;
          if (b.att === 'chute' || b.att === 'combo' || b.att === 'finta') { b.phase = 'wind'; b.pt = iwaWind(W, b); b.color = 'y'; out.push({ kind: 'iwa-wind', color: 'y' }); }
          else if (b.att === 'rasteira') { b.phase = 'hop'; b.pt = C.IWA_HOP; b.fromX = b.x; b.fromY = b.y; b.tx = p.x; b.ty = p.ay; b.color = 'r'; out.push({ kind: 'iwa-wind', color: 'r' }); }
          else { b.phase = 'air'; b.pt = C.IWA_AIR; b.tx = b.x; b.ty = b.y; b.color = 'r'; out.push({ kind: 'iwa-wind', color: 'r' }); out.push({ kind: 'iwa-jump' }); }
          b.blocked = false;
        }
        break;
      }
      case 'wind':                                    // brilho amarelo: vai chutar
        b.face = p.x >= b.x ? 1 : -1;
        if (b.pt <= 0) { iwaAim(W, b, b.att === 'finta'); b.phase = 'dash'; out.push({ kind: 'iwa-dash' }); }
        break;
      case 'dash': {                                  // avança na direção travada
        const st = Math.min(b.left, C.IWA_DASH * m.foe * fast * dt);
        b.x += b.dx * st; b.y += b.dy * st; b.left -= st;
        b.x = Math.max(ARENA.x0, Math.min(ARENA.x1, b.x)); b.y = Math.max(ARENA.y0, Math.min(ARENA.y1, b.y));
        if (b.att !== 'finta' && touching() && p.fallT === 0) {
          if (p.guard) {                              // bloqueou!
            out.push({ kind: 'block', x: (p.x + b.x) / 2, y: (p.ay + b.y) / 2, counter: b.att !== 'combo' || b.combo >= 2 });
            b.x -= b.dx * 16; b.y -= b.dy * 16;
            if (b.att === 'combo' && b.combo < 2) { b.combo++; b.phase = 'wind'; b.pt = 0.35 / fast; out.push({ kind: 'iwa-wind', color: 'y' }); }
            else { b.phase = 'stun'; b.pt = iw.stun; b.color = null; }
            break;
          }
          if (p.inv <= 0) hurt(W, 'chute', out);
          b.left = 0;
        }
        if (b.left <= 0) {
          if (b.att === 'finta') { b.phase = 'swind'; b.pt = 0.5; b.color = 'r'; out.push({ kind: 'iwa-wind', color: 'r' }); }
          else if (b.att === 'combo' && b.combo < 2) { b.combo++; b.phase = 'wind'; b.pt = 0.35 / fast; }
          else iwaRest(W, b, 0.35);
        }
        break;
      }
      case 'stun':                                    // tonto: hora do soco!
        if (b.pt <= 0) iwaRest(W, b, 0.3);
        break;
      case 'back':                                    // levou o soco: mortal para trás
      case 'pesos': {                                 // ... e na metade tira os pesos
        const dur = b.phase === 'back' ? C.IWA_BACK : C.IWA_PESOS;
        const k = Math.max(0, Math.min(1, (dur - b.pt) / Math.min(dur, 0.5)));   // recua em 0,5 s; depois fica
        b.x = b.fromX + (b.tx - b.fromX) * k; b.y = b.fromY + (b.ty - b.fromY) * k;
        if (b.phase === 'pesos' && b.pt <= dur / 2) b.pesos = false;
        if (b.pt <= 0) { b.pesos = b.phase === 'pesos' ? false : b.pesos; iwaRest(W, b, 0.2); }
        break;
      }
      case 'hop': {                                   // rasteira: salta até onde ela estava
        const k = Math.min(1, 1 - Math.max(0, b.pt) / C.IWA_HOP);
        b.x = b.fromX + (b.tx - b.fromX) * k; b.y = b.fromY + (b.ty - b.fromY) * k;
        if (b.pt <= 0) { b.phase = 'swind'; b.pt = iwaWind(W, b) + 0.15; }
        break;
      }
      case 'swind':                                   // círculo vermelho em volta dele: saia!
        if (b.pt <= 0) { b.phase = 'sweep'; b.pt = C.IWA_SWEEP_HOT; out.push({ kind: 'iwa-sweep' }); }
        break;
      case 'sweep':
        if (dist(p.x, p.ay, b.x, b.y) < C.IWA_SWEEP_R + R_JULIA * 0.5) {
          if (p.guard) { if (!b.blocked) { b.blocked = true; out.push({ kind: 'block', x: p.x, y: p.ay, counter: false }); } }
          else hurt(W, 'rasteira', out);
        }
        if (b.pt <= 0) iwaRest(W, b, 0.4);
        break;
      case 'air': {                                   // lá em cima: a sombra persegue a Julia
        const dx = p.x - b.tx, dy = p.ay - b.ty, d = Math.hypot(dx, dy), st = C.IWA_TRACK * m.foe * fast * dt;
        if (d <= st) { b.tx = p.x; b.ty = p.ay; } else { b.tx += dx / d * st; b.ty += dy / d * st; }
        if (b.pt <= 0) { b.phase = 'lock'; b.pt = m.lock; }
        break;
      }
      case 'lock':                                    // sombra travada (vermelha): ele cai
        if (b.pt <= 0) {
          b.x = b.tx; b.y = b.ty;
          if (dist(p.x, p.ay, b.x, b.y) < C.IWA_LAND_R + R_JULIA - 4) {
            if (p.guard) out.push({ kind: 'block', x: p.x, y: p.ay, counter: false });
            else hurt(W, 'calcanhar', out);
          }
          out.push({ kind: 'iwa-land', x: b.x, y: b.y });
          iwaRest(W, b, 0.6);
        }
        break;
    }
  }


  /* ---------- chefe Hebizō (fase 5): arena livre ----------
   * O Rabluegan (esfera azul na mão da Julia) enche apertando sem parar (e esvazia se parar). Cheio: encostar nele tira 1 vida e
   * zera a carga. Ele anda em volta dela mandando cobrinhas (mirada, leque, anel com uma brecha) e
   * foge quando a esfera está cheia; antes de cada ataque ele para (a brecha). Perto dela sem carga, a
   * cobra da cintura dá um bote. Com 3 acertos troca de pele e fica mais rápido (e, conforme o modo,
   * as cobrinhas passam a fazer curva atrás dela). 6 acertos vencem. */
  const HEBI_HOME = { x: C.W / 2, y: 170 };
  const hebiFast = b => (b.skin ? C.HEBI_FAST : 1);
  const hebiCurve = (W, b) => W.mode.hb.curve === 2 || (W.mode.hb.curve === 1 && b.skin);
  const inArena = (x, y, m) => [Math.max(ARENA.x0 + m, Math.min(ARENA.x1 - m, x)), Math.max(ARENA.y0 + m, Math.min(ARENA.y1 - m, y))];
  function startHebi(W, e, out) {
    W.boss = { kind: 'hebi', x: HEBI_HOME.x, y: HEBI_HOME.y, hp: C.BOSS_HP, t: 0, phase: 'idle', pt: C.BOSS_INTRO + 0.6,
      att: null, snakes: [], ring: null, skin: false, peles: [], hurtT: 0, dead: false, deadT: 0, boteCd: 0,
      face: 1, moving: false, laughT: 0, orbit: 1, orbitT: 3, fromX: 0, fromY: 0, tx: 0, ty: 0 };
    W.arena = e.wy; W.shots = [];
    W.p.x = C.W / 2; W.p.ay = -60; W.p.charge = 0; W.p.full = false;
    out.push({ kind: 'boss-start', boss: 'hebi' });
  }
  function hebiSnake(W, b, ang, curve) {
    const v = C.SNAKE_V * W.mode.foe * hebiFast(b);
    b.snakes.push({ x: b.x + Math.cos(ang) * 26, y: b.y + Math.sin(ang) * 26, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, t: 0, curve });
  }
  function ringSnakes(b) {                       // posições das cobras do anel (sem as duas da brecha)
    const r = b.ring, pts = [];
    if (!r) return pts;
    for (let i = 0; i < C.RING_N; i++) {
      if (i === r.gap || i === (r.gap + 1) % C.RING_N) continue;
      const a = r.rot + i * 2 * Math.PI / C.RING_N;
      pts.push({ x: b.x + Math.cos(a) * C.RING_R, y: b.y + Math.sin(a) * C.RING_R, a });
    }
    return pts;
  }
  function stepHebi(W, input, dt, out) {
    const b = W.boss, p = W.p, m = W.mode, hb = m.hb, fast = hebiFast(b);
    if (b.dead) { b.deadT += dt; b.snakes = []; b.ring = null; return; }
    b.t += dt;
    if (b.hurtT > 0) b.hurtT = Math.max(0, b.hurtT - dt);
    if (b.laughT > 0) b.laughT = Math.max(0, b.laughT - dt);
    if (b.boteCd > 0) b.boteCd = Math.max(0, b.boteCd - dt);
    // o Rabluegan enche apertando sem parar (Ctrl / botão CARREGA); parado ou devagar, esvazia. Cheio, fica cheio.
    if (!p.full) {
      const n = p.hurt > 0 ? 0 : (input.pump || 0);
      p.charge = Math.max(0, Math.min(1, p.charge + n * hb.pump - (n ? 0 : hb.decay * dt)));
      if (p.charge >= 1) { p.full = true; out.push({ kind: 'charged' }); }
    }
    // encostou com a esfera cheia: acerto!
    const d = dist(p.x, p.ay, b.x, b.y);
    if (p.full && p.hurt <= 0 && b.phase !== 'back' && b.phase !== 'pele' && d < C.HEBI_R + R_JULIA + C.HEBI_TOUCH) {
      b.hp -= 1; b.hurtT = 0.6; p.charge = 0; p.full = false; b.ring = null;
      out.push({ kind: 'boss-hit', hp: b.hp, x: b.x, y: b.y });
      if (b.hp <= 0) { b.dead = true; W.done = true; b.snakes = []; out.push({ kind: 'boss-win' }); return; }
      const k = d || 1;
      b.fromX = b.x; b.fromY = b.y;
      [b.tx, b.ty] = inArena(b.x + (b.x - p.x) / k * 120, b.y + (b.y - p.ay) / k * 120, 30);
      b.phase = 'back'; b.pt = C.HEBI_BACK; b.att = null;
      return;
    }
    b.pt -= dt;
    const stop = b.phase === 'wind' || b.phase === 'cast' || b.phase === 'bote' || b.phase === 'bite';
    b.moving = false;
    if (!stop && (b.phase === 'idle' || (b.ring && b.phase !== 'back' && b.phase !== 'pele'))) {   // parado no aviso e no ataque (a brecha), mesmo com o anel
      // anda em volta dela; com a esfera cheia, foge para mais longe
      if ((b.orbitT -= dt) <= 0) { b.orbit = -b.orbit; b.orbitT = 2 + rng(W) * 2.5; }
      const ang = Math.atan2(b.y - p.ay, b.x - p.x) + b.orbit * 0.7;
      const R = p.full ? C.HEBI_FLEE : C.HEBI_ORBIT;
      const [tx, ty] = inArena(p.x + Math.cos(ang) * R, p.ay + Math.sin(ang) * R, 26);
      const k = Math.hypot(tx - b.x, ty - b.y);
      let v = (p.full ? Math.min(C.HEBI_FULL_MOVE, C.HEBI_MOVE * m.foe * fast * hb.flee * 1.2) : C.HEBI_MOVE * m.foe * fast) * (b.ring ? 0.5 : 1);
      const st = v * dt;
      if (k > 1) { b.moving = true; if (k > st) { b.x += (tx - b.x) / k * st; b.y += (ty - b.y) / k * st; } else { b.x = tx; b.y = ty; } }
      b.face = p.x >= b.x ? 1 : -1;
    }
    switch (b.phase) {
      case 'idle':
        if (!p.full && b.boteCd <= 0 && d < C.BOTE_R && b.t > C.BOSS_INTRO) {   // perto dele sem carga: bote da cintura
          b.phase = 'bote'; b.pt = hb.bote; out.push({ kind: 'hebi-bote' }); break;
        }
        if (b.pt <= 0 && b.t > C.BOSS_INTRO) {
          const opts = ['mira', 'mira', 'leque', 'anel'];
          if (b.skin) opts.push('leque');
          b.att = b.next || opts[Math.floor(rng(W) * opts.length)]; b.next = null;
          if (b.att === 'anel' && b.ring) b.att = 'mira';
          b.phase = 'wind'; b.pt = hb.wind / fast; b.face = p.x >= b.x ? 1 : -1;
          out.push({ kind: 'hebi-wind', att: b.att });
        }
        break;
      case 'wind':                                  // braço esticado, brilho roxo: vai lançar (e está parado)
        if (b.pt <= 0) {
          const aim = Math.atan2(p.ay - b.y, p.x - b.x), curve = hebiCurve(W, b);
          if (b.att === 'mira') hebiSnake(W, b, aim, curve);
          else if (b.att === 'leque') { const n = hb.fan; for (let i = 0; i < n; i++) hebiSnake(W, b, aim + (i - (n - 1) / 2) * 0.32, false); }
          else b.ring = { t: C.RING_T, rot: rng(W) * 6.28, gap: Math.floor(rng(W) * C.RING_N) };
          out.push({ kind: 'hebi-cast', att: b.att });
          b.phase = 'cast'; b.pt = C.HEBI_CAST;
        }
        break;
      case 'cast':
        if (b.pt <= 0) { b.phase = 'idle'; b.pt = hb.rest; }
        break;
      case 'bote':                                  // a cobra da cintura recua (aviso)... e dá o bote
        if (b.pt <= 0) { b.phase = 'bite'; b.pt = C.BOTE_HOT; out.push({ kind: 'hebi-bite' }); }
        break;
      case 'bite':
        if (d < C.BOTE_R + 6) hurt(W, 'bote', out);
        if (b.pt <= 0) { b.phase = 'idle'; b.pt = Math.max(b.pt, 0.6); b.boteCd = C.BOTE_CD; }
        break;
      case 'back': {                                // levou o Rabluegan: sai girando para trás
        const k = Math.min(1, 1 - Math.max(0, b.pt) / C.HEBI_BACK);
        b.x = b.fromX + (b.tx - b.fromX) * ease3(k); b.y = b.fromY + (b.ty - b.fromY) * ease3(k);
        if (b.pt <= 0) {
          if (!b.skin && b.hp <= C.BOSS_HP / 2) { b.phase = 'pele'; b.pt = C.HEBI_PELE; out.push({ kind: 'hebi-pele' }); }
          else { b.phase = 'idle'; b.pt = hb.rest; }
        }
        break;
      }
      case 'pele':                                  // troca de pele: deixa a velha no chão e fica mais rápido
        if (b.pt <= C.HEBI_PELE / 2 && !b.skin) { b.skin = true; b.peles.push({ x: b.x - 16, y: b.y - 4 }); }
        if (b.pt <= 0) { b.phase = 'idle'; b.pt = 0.5; }
        break;
    }
    // anel de cobras girando em volta dele (com uma brecha)
    if (b.ring) {
      b.ring.t -= dt; b.ring.rot += C.RING_SPIN * m.foe * dt;
      for (const s of ringSnakes(b)) if (dist(p.x, p.ay, s.x, s.y) < C.SNAKE_R + R_JULIA) { hurt(W, 'cobra', out); break; }
      if (b.ring.t <= 0) b.ring = null;
    }
    // cobrinhas andando (as de curva viram na direção dela por um tempo)
    for (const s of b.snakes) {
      s.t += dt;
      if (s.curve && s.t < C.SNAKE_CURVE_T) {
        const a = Math.atan2(s.vy, s.vx), want = Math.atan2(p.ay - s.y, p.x - s.x);
        let da = want - a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        const na = a + Math.max(-C.SNAKE_TURN * dt, Math.min(C.SNAKE_TURN * dt, da)), v = Math.hypot(s.vx, s.vy);
        s.vx = Math.cos(na) * v; s.vy = Math.sin(na) * v;
      }
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (!s.dead && dist(p.x, p.ay, s.x, s.y) < C.SNAKE_R + R_JULIA) { s.dead = true; hurt(W, 'cobra', out); }
      if (s.x < -30 || s.x > C.W + 30 || s.y < ARENA.y0 - 60 || s.y > ARENA.y1 + 60) s.dead = true;
    }
    b.snakes = b.snakes.filter(s => !s.dead);
  }
  const ease3 = k => 1 - Math.pow(1 - k, 3);

  function startBoss(W, e, out) {
    if (W.level.boss === 'hebi') return startHebi(W, e, out);
    if (W.level.boss === 'momo') return startMomo(W, e, out);
    if (W.level.boss === 'iwa') return startIwa(W, e, out);
    W.boss = { x: C.W / 2, vx: C.BOSS_MOVE, hp: C.BOSS_HP, t: 0, cd: C.BOSS_INTRO + 0.4, guard: 0, tele: 0,
      teleTo: 0, block: 0, hurtT: 0, dead: false, deadT: 0, pending: 0 };
    W.arena = e.wy; W.shots = [];
    out.push({ kind: 'boss-start' });
  }

  function yoruShot(W, b, angle, slow) {
    const v = C.YSHOT_V * W.mode.foe * (slow ? 0.8 : 1);
    W.shots.push({ own: 'y', x: b.x, ay: C.BOSS_AY - 30, vx: Math.sin(angle) * v, vay: -Math.cos(angle) * v });
  }

  function stepBoss(W, input, dt, out) {
    const b = W.boss, p = W.p, m = W.mode;
    // tiros da Julia
    if (p.shotCd > 0) p.shotCd = Math.max(0, p.shotCd - dt);
    if (!b.dead && input.shoot && p.hurt <= 0 && p.shotCd === 0 && W.shots.filter(s => s.own === 'j').length < C.SHOT_MAX) {
      W.shots.push({ own: 'j', x: p.x, ay: 50, vx: 0, vay: C.SHOT_V });
      p.shotCd = C.SHOT_CD; out.push({ kind: 'throw' });
    }
    if (b.dead) { b.deadT += dt; W.shots = []; return; }
    b.t += dt;
    if (b.hurtT > 0) b.hurtT = Math.max(0, b.hurtT - dt);
    if (b.block > 0) b.block = Math.max(0, b.block - dt);
    if (b.guard > 0) b.guard = Math.max(0, b.guard - dt);
    // anda de um lado para o outro (ou reaparece depois de sumir na fumaça)
    if (b.tele > 0) {
      b.tele = Math.max(0, b.tele - dt);
      if (b.tele === 0) b.x = b.teleTo;
    } else {
      b.x += b.vx * m.foe * dt;
      if (b.x < 70) { b.x = 70; b.vx = Math.abs(b.vx); }
      if (b.x > C.W - 70) { b.x = C.W - 70; b.vx = -Math.abs(b.vx); }
      if (rng(W) < dt * 0.9) b.vx = -b.vx;
    }
    // ataques: mirado; com menos vida, leque de 3; no fim, leque + mirado logo depois
    if (b.t > C.BOSS_INTRO && b.tele === 0) {
      b.cd -= dt;
      b.windup = b.cd < 0.45;                          // aviso para quem joga: vai atirar
      if (b.cd <= 0) {
        // rage 1 (Fácil): mirada; com 4 de vida ou menos, alterna mirada e leque
        // rage 2 (Normal): leque a partir de 4; com 2 ou menos, leque + mirada logo depois
        // rage 3 (Impossível): sempre leque; com 4 ou menos, leque + mirada
        const aim = Math.atan2(p.x - b.x, C.BOSS_AY - 30), r = m.rage || 1;
        b.n = (b.n || 0) + 1;
        const fan = r === 3 || (r === 2 && b.hp <= 4) || (r === 1 && b.hp <= 4 && b.n % 2 === 0);
        if (fan) for (const da of [-0.44, 0, 0.44]) yoruShot(W, b, aim + da, true); else yoruShot(W, b, aim);
        if ((r === 2 && b.hp <= 2) || (r === 3 && b.hp <= 4)) b.pending = 0.45;
        b.cd = m.fire;
        out.push({ kind: 'boss-throw' });
      }
      if (b.pending > 0) { b.pending -= dt; if (b.pending <= 0) { b.pending = 0; yoruShot(W, b, Math.atan2(p.x - b.x, C.BOSS_AY - 30)); } }
    }
    // shuriken da Julia chegando: às vezes some na fumaça, às vezes defende
    for (const s of W.shots) {
      if (s.own !== 'j' || s.checked || s.dead || b.tele > 0) continue;
      if (s.ay > C.BOSS_AY - 120 && Math.abs(s.x - b.x) < 30) {
        s.checked = true;
        if (b.guard > 0 || b.hurtT > 0) continue;
        const r = rng(W);
        if (r < m.dodge) {
          let to = 70 + rng(W) * (C.W - 140);
          if (Math.abs(to - b.x) < 90) to = b.x < C.W / 2 ? Math.min(C.W - 70, b.x + 130) : Math.max(70, b.x - 130);
          out.push({ kind: 'boss-tele', from: b.x, to });
          b.tele = 0.35; b.teleTo = to; b.guard = 0.9;
        } else if (r < m.dodge + m.block) {
          s.dead = true; b.block = 0.35; b.guard = 0.8;
          out.push({ kind: 'boss-block', x: s.x });
        }
      }
    }
    // tiros andam e acertam: primeiro os da Julia (se ela vence neste instante, a vitória
    // ganha de um golpe no mesmo quadro), depois os da Yorukage
    for (const s of W.shots) {
      if (s.dead) continue;
      s.x += s.vx * dt; s.ay += s.vay * dt;
      // piscando depois de um acerto: a shuriken passa direto (não conta, sem TINK)
      if (s.own === 'j' && b.tele === 0 && b.hurtT === 0 && Math.abs(s.x - b.x) < 20 && Math.abs(s.ay - C.BOSS_AY) < 30) {
        s.dead = true;
        b.hp -= 1; b.hurtT = C.BOSS_INV;
        out.push({ kind: 'boss-hit', hp: b.hp });
        if (b.hp <= 0) { b.dead = true; W.done = true; W.shots = []; out.push({ kind: 'boss-win' }); return; }
        if (rng(W) < 0.5) {             // foge para o outro lado na fumaça
          const to = b.x < C.W / 2 ? C.W - 70 - rng(W) * 60 : 70 + rng(W) * 60;
          out.push({ kind: 'boss-tele', from: b.x, to }); b.tele = 0.35; b.teleTo = to;
        }
      }
    }
    for (const s of W.shots) {
      if (s.dead) continue;
      if (s.own === 'y' && overlap(p.x, 22, 28, 52, s.x, s.ay, 12, 12) && p.inv <= 0) {   // corpo, do pé à cabeça
        s.dead = true; hurt(W, 'yorukage', out);
      }
      if (s.ay > C.BOSS_AY + 120 || s.ay < -120 || s.x < -30 || s.x > C.W + 30) s.dead = true;
    }
    W.shots = W.shots.filter(s => !s.dead);
  }

  /* Um passo da simulação. input = { dir: -1|0|1, spd: -1|0|1, jumpPressed, duck, shoot } */
  function stepWorld(W, input, dt) {
    const p = W.p, m = W.mode, out = [];
    W.t += dt;
    if (p.fallT > 0) {                  // caindo no vão: ao fim, volta antes dele
      p.fallT = Math.max(0, p.fallT - dt);
      if (p.fallT === 0 && p.respawn) {
        // caiu: volta para o pergaminho (ou o início) com as vidas que sobraram; obstáculos remontados
        const from = W.checkpoint || 0;
        W.ents = buildLevel(W.level, from, W.mode);
        p.d = from; p.respawn = null; p.lastB = branchAt(W, from);
        p.x = p.lastB ? (p.lastB.x0 + p.lastB.x1) / 2 : C.W / 2;
        out.push({ kind: 'respawn', from });
      }
    }
    const ctrl = p.hurt <= 0;
    if (p.hurt > 0) p.hurt = Math.max(0, p.hurt - dt);
    if (p.inv > 0) p.inv = Math.max(0, p.inv - dt);
    if (p.trip > 0) p.trip = Math.max(0, p.trip - dt);

    // velocidade: ▲ acelera, ▼ freia; caída no chão não anda
    const mul = !ctrl ? 0 : input.spd > 0 ? C.FAST : input.spd < 0 ? C.SLOW : 1;
    const lama = W.ents.some(e => e.type === 'lama' && e.alive && p.d >= e.wy && p.d <= e.wy1);
    p.speed = C.SPEED * m.speed * mul * (lama ? C.MUD : 1);
    if (W.level.chase) {                     // fase 5: corre sem parar (▲▼ não mudam), mais rápido com o tempo
      const [v0, v1] = m.chase, k = Math.max(0, Math.min(1, p.d / W.level.end));
      p.speed = C.SPEED * (v0 + (v1 - v0) * k) * (p.trip > 0 ? C.TRIP_SLOW : 1);
    }
    if (W.boss) p.speed = 0;                 // arena: a tela para
    p.d += p.speed * dt;
    const free = !!W.boss && (W.boss.kind === 'momo' || W.boss.kind === 'iwa' || W.boss.kind === 'hebi');   // arena livre
    p.step += p.speed * dt + (W.boss && (input.dir || (free && input.spd)) ? C.MOVE * dt : 0);

    // pulo e abaixar
    const momo = W.boss && W.boss.kind === 'momo';
    if (ctrl && input.jumpPressed && p.z === 0 && !p.duck && (!W.boss || momo)) { p.vz = C.JUMP_V; out.push({ kind: 'jump' }); }   // na luta não pula
    if (p.z > 0 || p.vz > 0) {
      p.z += p.vz * dt; p.vz -= C.GRAV * dt;
      if (p.z <= 0) { p.z = 0; p.vz = 0; out.push({ kind: 'land' }); }
    }
    // fase 3: o ABAIXA vira DEFENDE (não abaixa; defende no chão, andando devagar de lado)
    p.guard = ctrl && !!input.duck && p.z === 0 && !!W.level.guard && (!W.boss || W.boss.kind === 'iwa');
    p.duck = ctrl && !!input.duck && p.z === 0 && !W.boss && !W.level.guard;

    // lateral: no ar dá para se ajeitar; no chão fica dentro do galho/ponte
    if (ctrl) p.x += (input.dir || 0) * C.MOVE * (p.duck || p.guard ? 0.5 : 1) * dt;
    if (ctrl && free) p.ay += (input.spd || 0) * C.MOVE * (p.guard ? 0.5 : 1) * dt;   // arena livre: ▲▼ andam para cima e para baixo
    if (ctrl && free) {                  // vira o corpo para onde anda; na diagonal fica de lado; parada, guarda
      if (input.dir) p.face = input.dir > 0 ? 'right' : 'left';
      else if (input.spd) p.face = input.spd > 0 ? 'up' : 'down';
    }
    for (const e of W.ents) {            // correnteza empurra de lado (dá para vencer andando contra)
      if ((e.type === 'correnteza' || e.type === 'redemoinho') && e.alive && p.d >= e.wy && p.d <= e.wy1 && p.fallT === 0 && p.hurt <= 0) p.x += e.vx * m.foe * dt;
    }
    let lo = C.PATH_L + C.PW / 2, hi = C.PATH_R - C.PW / 2;
    if (W.level.bounds) { lo = W.level.bounds[0] + C.PW / 2; hi = W.level.bounds[1] - C.PW / 2; }
    if (W.branches) { lo = 16; hi = C.W - 16; }
    const br = bridgeAt(W, p.d), gb = branchAt(W, p.d);
    if (p.z === 0 && br) { lo = br.x0 + C.PW / 2; hi = br.x1 - C.PW / 2; }
    else if (p.z === 0 && gb && p.x >= gb.x0 && p.x <= gb.x1) { lo = gb.x0 + C.PW / 2; hi = gb.x1 - C.PW / 2; }
    // fora da faixa (entrando na ponte vinda de um galho largo): desliza para dentro, sem teletransporte
    const tx = Math.max(lo, Math.min(hi, p.x));
    p.x = Math.abs(tx - p.x) <= 260 * dt || !br ? tx : p.x + Math.sign(tx - p.x) * 260 * dt;
    arenaBlock(W, dt);

    // pisando: guarda o galho; sem onde pisar, cai no vão e volta antes dele
    if (p.fallT === 0 && p.z === 0) {
      if (gb && supported(W, p)) p.lastB = gb;
      else if (W.branches && !br && !supported(W, p)) {
        fall(W, out, 'vao');
      }
    }

    for (const e of W.ents) {
      if (!e.alive) continue;
      const ahead = e.wy - p.d;
      switch (e.type) {
        case 'tronco':
          if (e.vx) {                    // fase 2: boiando na correnteza, vai e volta
            e.x += e.vx * m.foe * dt;
            const [b0, b1] = W.level.bounds || [C.PATH_L, C.PATH_R];
            if (e.x - e.w / 2 < b0) { e.x = b0 + e.w / 2; e.vx = Math.abs(e.vx); }
            if (e.x + e.w / 2 > b1) { e.x = b1 - e.w / 2; e.vx = -Math.abs(e.vx); }
          }
          if (overlap(p.x, p.d, C.PW, C.PD, e.x, e.wy, e.w, 14) && !dodged(p, 'low')) hurt(W, 'tronco', out);
          break;
        case 'kunai':                    // cai de cima em linha reta
          if (!e.on && ahead < 560) e.on = true;
          if (e.on) e.wy -= C.KUNAI_V * m.foe * dt;
          // acerta o corpo inteiro, do pé até a cabeça (do jeito que aparece na tela)
          if (overlap(p.x, p.d + C.BODY_H / 2 - 8, C.BODY_W, C.BODY_H, e.x, e.wy, 8, 6)) hurt(W, 'kunai', out);
          if (e.wy < p.d - 140) e.alive = false;
          break;
        case 'shuriken':                 // atravessa a tela girando, baixa (pula) ou alta (abaixa)
        case 'peixe':                    // fase 2: pula alto (abaixa) ou vem rasante (pula)
        case 'barbatana': {              // fase 2: corta a água rente (pula)
          // lança na hora certa para cruzar a Julia quando ela chega andando normal
          const v = C.CROSS_V[e.type] * m.foe, alt = e.type === 'barbatana' ? 'low' : e.alt;
          const sx = e.from === 'R' ? C.W + 20 : -20;
          const lead = C.SPEED * m.speed * Math.abs(sx - p.x) / v;
          if (!e.on && ahead <= lead) { e.on = true; e.x = sx; }
          if (e.on) e.x += (e.from === 'R' ? -1 : 1) * v * dt;
          if (e.on && overlap(p.x, p.d, C.PW, C.PD, e.x, e.wy, 16, 12) && !dodged(p, alt)) hurt(W, e.type, out);
          if (e.x < -60 || e.x > C.W + 60) e.alive = false;
          break;
        }
        case 'tubarao': {                // fase 2: a sombra avisa a faixa; ele salta e pega quem estiver nela
          // marcado para saltar bem quando ela chegaria andando normal: desvie para o lado ou freie
          // aparece assim que entra na tela (barbatana rodando na sombra); quem chega acelerando
          // faz ele saltar antes (a 70 px): acelerar não passa por baixo, tem que sair da sombra
          if (!e.on && ahead < 640) { e.on = true; e.t0 = W.t + ahead / (C.SPEED * m.speed) - C.SHARK_HOT / 2; }
          if (!e.on) break;
          // vindo mais rápido que o normal: o aviso vermelho começa já, com a duração inteira,
          // e o salto fica marcado para quando ela chega nessa velocidade
          if (W.t < e.t0 - C.SHARK_WARN && p.speed > 0 && ahead <= p.speed * C.SHARK_WARN + 30) e.t0 = W.t + C.SHARK_WARN;
          const k = W.t - e.t0;
          e.warn = k < 0;
          e.hot = k >= 0 && k < C.SHARK_HOT;
          e.k = k;
          if (e.hot && overlap(p.x, p.d, C.PW, C.PD, e.x, e.wy, e.w, 30)) hurt(W, 'tubarao', out);
          if (k > 1.5 && e.wy < p.d - 100) e.alive = false;
          break;
        }
        case 'correnteza':               // fase 2: empurra de lado (aplicada antes do limite lateral)
        case 'redemoinho':               // fase 3: redemoinho de poeira, igual
        case 'lama':                     // fase 3: deixa mais devagar (aplicada na velocidade)
          if (e.wy1 < p.d - 50) e.alive = false;
          break;
        case 'pedra': {                  // fase 3: rola ladeira abaixo; pequena = pule, grande = desvie
          if (!e.on && ahead < 560) e.on = true;
          if (e.on) e.wy -= C.ROLL_V * m.foe * dt;
          const w = e.big ? 44 : 26;
          if (overlap(p.x, p.d, C.PW, C.PD, e.x, e.wy, w, e.big ? 40 : 22) && (e.big || !dodged(p, 'low'))) hurt(W, 'pedra', out);
          if (e.wy < p.d - 140) e.alive = false;
          break;
        }
        case 'racha':                    // fase 3: o chão abre; quem passa no chão cai no buraco
          e.open = Math.max(0, Math.min(1, (300 - ahead) / 140));
          if (p.fallT === 0 && p.z <= C.JUMP_CLEAR && p.d >= e.wy && p.d <= e.wy + (e.len || C.RACHA)) fall(W, out, 'racha');
          if (e.wy + (e.len || C.RACHA) < p.d - 200) e.alive = false;
          break;
        case 'muro':                     // fase 3: muro de terra alto com uma passagem (gx ± gw/2)
          if (Math.abs(p.d - e.wy) * 2 < C.PD + 16 && Math.abs(p.x - e.gx) > e.gw / 2 - C.PW / 2) hurt(W, 'muro', out);
          if (e.wy < p.d - 200) e.alive = false;
          break;
        case 'tora': {                   // fase 3: tora pendurada balança de um lado ao outro, na altura do peito
          if (!e.on && ahead < 640) { e.on = true; e.t0 = W.t; }
          if (!e.on) break;
          e.x = e.cx + e.amp * Math.sin((W.t - e.t0) * m.foe * 2 * Math.PI / e.period + (e.ph || 0));
          if (overlap(p.x, p.d, C.PW, C.PD, e.x, e.wy, C.TORA_W, 14)) hurt(W, 'tora', out);
          if (e.wy < p.d - 200) e.alive = false;
          break;
        }
        case 'boneco': {                 // fase 3: boneco de treino chuta quando ela chega; DEFENDE bloqueia
          if (e.broken) { if (e.wy < p.d - 200) e.alive = false; break; }
          // o chute sai quando ela vai estar na frente dele (na velocidade de agora), com aviso antes
          if (e.t0 == null && ahead > 0 && ahead <= p.speed * C.KICK_WARN + 12) e.t0 = W.t + C.KICK_WARN;
          const k = e.t0 == null ? -1 : W.t - e.t0;
          e.warn = e.t0 != null && k < 0;
          e.hot = k >= 0 && k < C.KICK_HOT;
          if (e.hot && Math.abs(p.d - e.wy) * 2 < C.KICK_BAND && p.fallT === 0) {
            if (p.guard) { e.broken = true; e.hot = false; out.push({ kind: 'block', x: p.x }); }
            else { hurt(W, 'boneco', out); e.struck = true; }
          }
          if (k >= C.KICK_HOT && ahead < -C.KICK_BAND) e.alive = false;
          else if (k >= C.KICK_HOT && ahead > 0 && !e.struck) e.t0 = null;   // chutou cedo (ela freou): chuta de novo quando chegar
          break;
        }
        case 'passaros':                 // bando em voo rasante na altura da cabeça
          if (!e.on && ahead < 560) e.on = true;
          if (e.on) e.wy -= C.BIRD_V * m.foe * dt;
          if (overlap(p.x, p.d, C.PW, C.PD, e.x, e.wy, e.w, 18) && !dodged(p, 'high')) hurt(W, 'passaros', out);
          if (e.wy < p.d - 140) e.alive = false;
          break;
        case 'estacas':                  // fase 3: estacas sobem do chão em ritmo (o chão estufa antes)
        case 'cortina': {                // chuva de kunais: bate no chão em ritmo, a sombra avisa
          // o ritmo começa quando ela se aproxima, marcado para bater bem quando ela chegaria
          // andando normal: quem não freia (ou acelera) na hora certa leva
          if (!e.on && ahead < 320) { e.on = true; e.t0 = W.t + ahead / (C.SPEED * m.speed) - 0.15; }
          if (!e.on) break;
          const period = e.period * (m.rain || 1);
          const ph = (((W.t - e.t0) % period) + period) % period;
          e.hot = ph < e.onT;
          e.warn = ph > period - 0.6;
          if (e.hot && overlap(p.x, p.d, C.PW, C.PD, C.W / 2, e.wy, C.W, 14)) hurt(W, e.type === 'estacas' ? 'estacas' : 'chuva', out);
          if (e.wy < p.d - 200) e.alive = false;
          break;
        }
        case 'ponte': {                  // desaba atrás dela: precisa acelerar
          if (p.fallT > 0) { e.cf = null; break; }   // caindo: a ponte se refaz e só volta a desabar quando ela pisar de novo
          if (e.cf == null && p.d > e.wy + 30 && p.d < e.wy1) e.cf = e.wy;
          if (e.cf != null && e.cf < e.wy1) e.cf += C.SPEED * m.speed * C.COLLAPSE * dt;
          if (p.fallT === 0 && e.cf != null && p.d >= e.wy && p.d < e.wy1 && e.cf > p.d - C.PD / 2) {
            fall(W, out, 'ponte');
            e.cf = null;
            out.push({ kind: 'reset-ponte' });
          }
          break;
        }
        case 'lamen':
          if (overlap(p.x, p.d, C.PW, C.PD, e.x, e.wy, 18, 16) && p.hurt <= 0) {
            e.alive = false;
            if (W.level.chase) { W.cobra = Math.max(0, W.cobra - 1); out.push({ kind: 'lamen', chase: true }); }   // fase 5: a cobra recua
            else { p.lives = Math.min(C.MAX_LIVES, p.lives + 1); out.push({ kind: 'lamen' }); }
          }
          break;
        // ---------- fase 5: ruínas ----------
        case 'raiz':                     // baixa no chão: pule
        case 'coluna':                   // coluna caída atravessada: pule
          if (overlap(p.x, p.d, C.PW, C.PD, e.x, e.wy, e.w, e.type === 'coluna' ? 22 : 12) && !dodged(p, 'low')) hurt(W, e.type, out);
          if (e.wy < p.d - 200) e.alive = false;
          break;
        case 'buraco':                   // piso quebrado: pule (cair = tropeço, ela se agarra e sobe)
          if (overlap(p.x, p.d, C.PW, C.PD, e.x, e.wy, e.w, 36) && p.z <= C.JUMP_CLEAR) hurt(W, 'buraco', out);
          if (e.wy < p.d - 200) e.alive = false;
          break;
        case 'arco':                     // viga / arco baixo atravessado: abaixe
          if (overlap(p.x, p.d, C.PW, C.PD, C.W / 2, e.wy, C.W, 16) && !dodged(p, 'high')) hurt(W, 'arco', out);
          if (e.wy < p.d - 200) e.alive = false;
          break;
        case 'estatua': {                // estátua de cobra: os olhos acendem e a língua atravessa o caminho
          if (e.t0 == null && ahead > 0 && ahead <= p.speed * C.LING_WARN + 10) { e.t0 = W.t + C.LING_WARN; out.push({ kind: 'estatua' }); }
          const k = e.t0 == null ? -1 : W.t - e.t0;
          e.warn = e.t0 != null && k < 0;
          e.hot = k >= 0 && k < C.LING_HOT;
          if (e.hot && !e.struck && Math.abs(p.d - e.wy) * 2 < C.LING_BAND && !dodged(p, 'low')) {
            e.struck = true;
            if (p.duck) out.push({ kind: 'block', x: p.x });   // defendeu com o Ctrl, como nos bonecos ("TOC!")
            else hurt(W, 'lingua', out);
          }
          if (k >= C.LING_HOT && ahead < -200) e.alive = false;
          break;
        }
        case 'lingua': {                 // língua da cobra gigante: mira a faixa dela, vem de trás; mude de lado
          if (!e.on && p.d >= e.wy) { e.on = true; e.x = p.x; e.t0 = W.t + C.TONGUE_WARN; out.push({ kind: 'lingua' }); }
          if (!e.on) break;
          const k = W.t - e.t0;
          e.warn = k < 0;
          e.hot = k >= 0 && k < C.TONGUE_HOT;
          if (e.hot && !e.struck && Math.abs(p.x - e.x) * 2 < C.TONGUE_W + C.PW) { e.struck = true; hurt(W, 'lingua', out); }
          if (k >= C.TONGUE_HOT) e.alive = false;
          break;
        }
        case 'curva': {                  // o corredor vira: aperte o lado certo na hora (a câmera gira 90°)
          e.warn = !e.turned && ahead > 0 && ahead <= p.speed * C.CURVA_WARN + 40;
          const win = ahead > -4 && ahead <= Math.max(60, p.speed * C.CURVA_WIN);
          if (!e.turned && win && ctrl && input.dir === (e.side === 'L' ? -1 : 1)) { e.turned = true; out.push({ kind: 'curva', side: e.side }); }
          if (!e.turned && p.d >= e.wy) { e.turned = true; e.bump = true; hurt(W, 'muro', out); out.push({ kind: 'curva', side: e.side, bump: true }); }
          if (ahead < -400) e.alive = false;
          break;
        }
        case 'teto': {                   // pedra caindo do teto: a sombra cresce; saia de baixo
          if (!e.on && ahead < 560) { e.on = true; e.t0 = W.t + Math.max(C.TETO_WARN, ahead / Math.max(60, p.speed)) - C.TETO_HOT / 2; }
          if (!e.on) break;
          const k = W.t - e.t0;
          e.k = k;
          e.warn = k < 0 && k > -C.TETO_WARN;
          e.hot = k >= 0 && k < C.TETO_HOT;
          if (e.hot && !e.struck && overlap(p.x, p.d, C.PW, C.PD, e.x, e.wy, C.TETO_R * 2, 40)) { e.struck = true; hurt(W, 'teto', out); }
          if (k > 0.8 && ahead < -100) e.alive = false;
          break;
        }
        case 'pergaminho':
          if (p.d >= e.wy) {
            e.alive = false; W.checkpoint = e.wy;
            out.push({ kind: 'save', wy: e.wy });
          }
          break;
        case 'fim':
          if (p.d >= e.wy && !W.done) { W.done = true; out.push({ kind: 'end' }); }
          break;
        case 'arena':
          if (p.d >= e.wy && !W.boss) { p.d = e.wy; e.alive = false; startBoss(W, e, out); }
          break;
      }
    }
    if (W.boss) (W.boss.kind === 'momo' ? stepMomo : W.boss.kind === 'iwa' ? stepIwa : W.boss.kind === 'hebi' ? stepHebi : stepBoss)(W, input, dt, out);
    return { out };
  }

  /* Sem vidas: volta do pergaminho (ou do começo), com as vidas do modo. */
  function restart(W) {
    return newWorld(W.level, W.mode, W.checkpoint);
  }

  /* Fases liberadas (guardadas no navegador): começa com a 1; vencer a fase n libera a n+1. */
  function parseUnlocked(raw, total) {
    const n = parseInt(raw, 10);
    return Number.isInteger(n) && n >= 1 ? Math.min(n, total) : 1;
  }
  /* Último pergaminho antes da arena (?liberar começa dele, para testar o chefe direto). */
  function bossCheckpoint(level) {
    const arena = level.entities.find(e => e.type === 'arena');
    const saves = level.entities.filter(e => e.type === 'pergaminho' && (!arena || e.wy < arena.wy)).map(e => e.wy);
    return saves.length ? Math.max(...saves) : 0;
  }
  function unlockAfter(unlocked, phaseId, total) { return Math.min(total, Math.max(unlocked, phaseId + 1)); }

  const api = { HEBI_HOME, ringSnakes, hebiCurve, bossCheckpoint, IWA_HOME, iwaFast, ARENA, MOMO_HOME, ROCK_LIM, R_MOMO, parseUnlocked, unlockAfter, C, MODES, overlap, createPlayer, buildLevel, newWorld, stepWorld, restart, dodged, branchAt, rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Logic = api;
})(typeof window !== 'undefined' ? window : this);
