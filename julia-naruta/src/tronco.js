/* Julia-Naruta — fase 4 "Amarrada no tronco": lógica pura (sem DOM), testada.
 * A Julia está amarrada; a tela pede uma sequência de teclas (◀ ▶ ▲ ▼ e AÇÃO) e ela tem que
 * apertar na ordem antes de o tempo acabar. Cada rodada vencida deixa a próxima mais longa e mais
 * rápida; a cada quarto das rodadas uma volta de corda arrebenta. Errar a tecla ou deixar o tempo
 * acabar é um erro: o 3º erro perde ("não conseguiu se soltar a tempo"). Decisões do Helder em
 * docs/plano-fase4.md. Roda no navegador (window.Tronco) e no Node (testes). */
(function (root) {
  'use strict';

  const KEYS = ['L', 'R', 'U', 'D', 'A'];            // ◀ ▶ ▲ ▼ e AÇÃO (Ctrl / botão ACAO)
  const C = {
    LIVES: 3,           // o 3º erro perde (decisão do Helder)
    ROPES: 4,           // voltas de corda na Julia
    READ: 0.4,          // folga para ler a sequência antes da 1ª tecla (s)
    GAP_OK: 0.6,        // pausa entre rodadas ("BOA!")
    GAP_ERR: 1.0,       // pausa depois de um erro (a Ginkaze ri) antes da sequência nova
    MAX_REPEAT: 2,      // a mesma tecla no máximo 2 vezes seguidas
  };

  /* rounds = rodadas; len = tamanho da sequência (início → fim); per = segundos por tecla (início → fim).
   * Números do plano; o Impossível só fica mais rápido e mais longo, sem truque (decisão do Helder). */
  const MODES = {
    facil: { rounds: 8, len: [3, 5], per: [1.2, 0.9] },
    normal: { rounds: 10, len: [4, 6], per: [0.9, 0.6] },
    impossivel: { rounds: 12, len: [4, 8], per: [0.6, 0.38] },
  };

  function rng(G) { G.seed = (Math.imul(G.seed, 1664525) + 1013904223) >>> 0; return G.seed / 4294967296; }

  /* Tamanho e tempo por tecla da rodada r (0..rounds-1): crescem/caem em linha reta. */
  function roundSpec(mode, r) {
    const k = mode.rounds > 1 ? r / (mode.rounds - 1) : 1;
    const len = Math.round(mode.len[0] + (mode.len[1] - mode.len[0]) * k);
    const per = mode.per[0] + (mode.per[1] - mode.per[0]) * k;
    return { len, per, limit: len * per + C.READ };
  }

  function makeSeq(G, len) {
    const seq = [];
    while (seq.length < len) {
      const key = KEYS[Math.floor(rng(G) * KEYS.length)];
      const n = seq.length;
      if (n >= C.MAX_REPEAT && seq.slice(n - C.MAX_REPEAT).every(k => k === key)) continue;
      seq.push(key);
    }
    return seq;
  }

  function newSeq(G) {
    const s = roundSpec(G.mode, G.round);
    G.seq = makeSeq(G, s.len); G.pos = 0; G.limit = s.limit; G.left = s.limit; G.phase = 'play';
  }

  function newGame(modeId, seed) {
    const mode = MODES[modeId] || MODES.facil;
    const G = { modeId, mode, round: 0, seq: [], pos: 0, limit: 0, left: 0, lives: C.LIVES, ropes: C.ROPES,
      errors: 0, phase: 'play', gap: 0, t: 0, seed: (seed == null ? 4242 : seed) >>> 0 };
    newSeq(G);
    return G;
  }

  /* Voltas que já arrebentaram depois de vencer `done` rodadas. */
  function ropesLeft(mode, done) { return C.ROPES - Math.floor(done * C.ROPES / mode.rounds); }

  function error(G, reason, out) {
    G.lives -= 1; G.errors += 1;
    out.push({ kind: 'error', reason, lives: G.lives });
    if (G.lives <= 0) { G.phase = 'lose'; out.push({ kind: 'lose' }); return; }
    G.phase = 'gap'; G.gap = C.GAP_ERR;          // a mesma rodada recomeça com uma sequência nova
  }

  /* Uma tecla apertada ('L','R','U','D','A'). Fora da hora de jogar, não conta (nem como erro). */
  function press(G, key) {
    const out = [];
    if (G.phase !== 'play' || KEYS.indexOf(key) < 0) return out;
    if (key !== G.seq[G.pos]) { error(G, 'key', out); return out; }
    G.pos += 1;
    out.push({ kind: 'ok', pos: G.pos, len: G.seq.length });
    if (G.pos < G.seq.length) return out;
    G.round += 1;                                 // rodada vencida
    const r = ropesLeft(G.mode, G.round);
    out.push({ kind: 'round', round: G.round });
    if (r < G.ropes) { G.ropes = r; out.push({ kind: 'rope', left: r }); }
    if (G.round >= G.mode.rounds) { G.phase = 'win'; out.push({ kind: 'free' }); return out; }
    G.phase = 'gap'; G.gap = C.GAP_OK;
    return out;
  }

  /* Passa o tempo: a barra esvazia; acabou = erro. */
  function step(G, dt) {
    const out = [];
    G.t += dt;
    if (G.phase === 'gap') {
      G.gap -= dt;
      if (G.gap <= 0) { newSeq(G); out.push({ kind: 'seq', round: G.round }); }
    } else if (G.phase === 'play') {
      G.left -= dt;
      if (G.left <= 0) { G.left = 0; error(G, 'time', out); }
    }
    return out;
  }

  /* O jogo (main.js) só guarda tecla na hora da sequência: nada da pausa, da captura, do final ou das
   * telas de derrota/vitória vira erro depois (achado da revisão de 2026-11-30). */
  function acceptsInput(appState, sub) { return appState === 'play' && sub === 'play'; }

  /* Falta pouco (últimas 2 rodadas): a Ginkaze fica nervosa. */
  const nearEnd = G => G.round >= G.mode.rounds - 2;

  const api = { acceptsInput, KEYS, C, MODES, roundSpec, ropesLeft, newGame, press, step, nearEnd, makeSeq };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Tronco = api;
})(typeof window !== 'undefined' ? window : this);
