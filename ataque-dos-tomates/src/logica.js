/* Regras do jogo, sem nada de desenho. Roda no navegador (window.Logica) e no Node (testes).
 * O quintal é uma grade de LINHAS × COLUNAS. Coluna 0 fica do lado da casa (esquerda);
 * os invasores nascem à direita (x > COLUNAS) e andam para x < 0. Posições em "quadrados". */
(function (root) {
  'use strict';
  const LINHAS = 5, COLUNAS = 9;
  const NASCE = COLUNAS + 0.6, CASA = -0.7;   // onde o invasor aparece / onde ele invade
  const ALCANCE = 0.6;                      // distância para morder quem está na frente

  // sorteio com semente: a mesma fase sempre sorteia igual (bom para testar)
  function sorteio(semente) {
    let a = semente >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // transforma as ondas do tema numa fila: [{ em, tipo, linha }] em ordem de tempo
  function filaDaFase(fase, rnd) {
    const fila = [];
    for (const onda of fase.ondas) {
      const tipos = [];
      for (const k in onda) if (k !== 'em' && k !== 'grande') for (let i = 0; i < onda[k]; i++) tipos.push(k);
      const espaco = onda.grande ? 1.1 : 2.2;
      tipos.forEach((tipo, i) => fila.push({ em: onda.em + i * espaco + rnd() * 0.8, tipo, linha: Math.floor(rnd() * LINHAS), grande: !!onda.grande }));
    }
    return fila.sort((a, b) => a.em - b.em);
  }

  function nova(tema, f = 0, semente = 7) {
    const fase = tema.FASES[f], rnd = sorteio(semente + f * 101);
    const recarga = {};
    for (const k in tema.DEFENSORES) recarga[k] = tema.DEFENSORES[k].recargaInicial || 0;
    const fila = filaDaFase(fase, rnd);
    return {
      tema, f, fase, rnd, t: 0, estado: 'jogo', energia: tema.ENERGIA.inicial, recarga,
      grade: Array.from({ length: LINHAS }, () => Array(COLUNAS).fill(null)),
      defs: [], invs: [], tiros: [], gotas: [], fila, total: fila.length, nasceram: 0,
      proxCeu: tema.ENERGIA.ceu.primeiro, avisouGrande: false, id: 1,
    };
  }

  const progresso = J => J.total ? J.nasceram / J.total : 1;

  function podePlantar(J, tipo, l, c) {
    const d = J.tema.DEFENSORES[tipo];
    if (!d) return 'não existe';
    if (J.estado !== 'jogo') return 'partida acabou';
    if (!Number.isInteger(l) || !Number.isInteger(c) || l < 0 || l >= LINHAS || c < 0 || c >= COLUNAS) return 'fora do quintal';
    if (J.grade[l][c]) return 'ocupado';
    if (J.invs.some(v => v.l === l && v.x > c - 0.4 && v.x <= c + ALCANCE)) return 'tem invasor'; // em cima do quadrado
    if (J.energia < d.custo) return 'falta energia';
    if (J.recarga[tipo] > 0) return 'recarregando';
    return null;
  }

  function planta(J, tipo, l, c) {
    const erro = podePlantar(J, tipo, l, c);
    if (erro) return { ok: false, erro };
    const d = J.tema.DEFENSORES[tipo];
    J.energia -= d.custo;
    J.recarga[tipo] = d.recarga;
    const def = { id: J.id++, tipo, l, c, vida: d.vida, max: d.vida, espera: d.tiro ? 0.6 : d.gera ? d.gera.primeiro : 0 };
    J.grade[l][c] = def; J.defs.push(def);
    return { ok: true, def };
  }

  function remove(J, l, c) { // a pá
    const def = J.grade[l] && J.grade[l][c];
    if (!def) return null;
    J.grade[l][c] = null; J.defs.splice(J.defs.indexOf(def), 1);
    return def;
  }

  function coleta(J, id) {
    const i = J.gotas.findIndex(g => g.id === id);
    if (i < 0 || J.estado !== 'jogo') return 0;
    const g = J.gotas.splice(i, 1)[0];
    J.energia += g.valor;
    return g.valor;
  }

  function soltaGota(J, x, l, valor, deOnde) {
    const g = { id: J.id++, x, l, valor, idade: 0, deOnde, queda: deOnde === 'ceu' ? 3.2 : 0.7 };
    J.gotas.push(g); return g;
  }

  // avança o jogo dt segundos; devolve a lista do que aconteceu (para o desenho e o som)
  function passo(J, dt) {
    const ev = [];
    if (J.estado !== 'jogo') return ev;
    const T = J.tema;
    J.t += dt;
    for (const k in J.recarga) J.recarga[k] = Math.max(0, J.recarga[k] - dt);

    // energia do céu
    if (J.t >= J.proxCeu) {
      const [a, b] = T.ENERGIA.ceu.cada;
      J.proxCeu = J.t + a + J.rnd() * (b - a);
      ev.push({ tipo: 'gota', g: soltaGota(J, 0.5 + J.rnd() * (COLUNAS - 1.5), 0.2 + J.rnd() * (LINHAS - 1.4), T.ENERGIA.ceu.valor, 'ceu') });
    }
    for (let i = J.gotas.length - 1; i >= 0; i--) {
      const g = J.gotas[i]; g.idade += dt;
      if (g.idade > g.queda + T.ENERGIA.some) { J.gotas.splice(i, 1); ev.push({ tipo: 'sumiu', g }); }
    }

    // invasores nascendo
    while (J.fila.length && J.fila[0].em <= J.t) {
      const n = J.fila.shift(), d = T.INVASORES[n.tipo];
      if (n.grande && !J.avisouGrande) { J.avisouGrande = true; ev.push({ tipo: 'grande' }); }
      const inv = { id: J.id++, tipo: n.tipo, l: n.linha, x: NASCE + J.rnd() * 0.4, vida: d.vida, max: d.vida, comendo: null };
      J.invs.push(inv); J.nasceram++; ev.push({ tipo: 'surgiu', inv });
    }

    // defensores agem
    for (const def of J.defs) {
      const d = T.DEFENSORES[def.tipo];
      if (d.gera) {
        def.espera -= dt;
        if (def.espera <= 0) { def.espera = d.gera.cada; ev.push({ tipo: 'gota', g: soltaGota(J, def.c + 0.25, def.l + 0.15, d.gera.valor, 'def'), def }); }
      }
      if (d.tiro) {
        def.espera = Math.max(0, def.espera - dt);
        const alvo = J.invs.some(v => v.l === def.l && v.x > def.c - 0.2 && v.x < COLUNAS + 0.1);
        if (alvo && def.espera === 0) {
          def.espera = d.tiro.cada;
          const tiro = { id: J.id++, l: def.l, x: def.c + 0.35, dano: d.tiro.dano, vel: d.tiro.vel, tipo: def.tipo };
          J.tiros.push(tiro); ev.push({ tipo: 'tiro', tiro, def });
        }
      }
    }

    // tiros voam e acertam o primeiro invasor da linha
    for (let i = J.tiros.length - 1; i >= 0; i--) {
      const p = J.tiros[i]; p.x += p.vel * dt;
      let alvo = null;
      for (const v of J.invs) if (v.l === p.l && v.x <= p.x + 0.25 && v.x >= p.x - 0.6 && (!alvo || v.x < alvo.x)) alvo = v;
      if (alvo) {
        alvo.vida -= p.dano; J.tiros.splice(i, 1); ev.push({ tipo: 'acerto', tiro: p, inv: alvo });
      } else if (p.x > COLUNAS + 1) J.tiros.splice(i, 1);
    }

    // invasores andam, mordem, morrem ou invadem
    for (let i = J.invs.length - 1; i >= 0; i--) {
      const v = J.invs[i], d = T.INVASORES[v.tipo];
      if (v.vida <= 0) { J.invs.splice(i, 1); ev.push({ tipo: 'morreu', inv: v }); continue; }
      const c = Math.ceil(v.x - ALCANCE);       // o quadrado logo à frente do invasor
      const def = c >= 0 && c < COLUNAS ? J.grade[v.l][c] : null;
      v.comendo = def;
      if (def) {
        def.vida -= d.mordida * dt;
        if (def.vida <= 0) { J.grade[def.l][def.c] = null; J.defs.splice(J.defs.indexOf(def), 1); v.comendo = null; ev.push({ tipo: 'comido', def, inv: v }); }
      } else {
        v.x -= d.vel * dt;
        if (v.x < CASA) { J.estado = 'perdeu'; ev.push({ tipo: 'perdeu', inv: v }); return ev; }
      }
    }

    if (!J.fila.length && !J.invs.length) { J.estado = 'venceu'; ev.push({ tipo: 'venceu' }); }
    return ev;
  }

  const api = { LINHAS, COLUNAS, NASCE, CASA, sorteio, filaDaFase, nova, progresso, podePlantar, planta, remove, coleta, passo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Logica = api;
})(typeof window !== 'undefined' ? window : this);
