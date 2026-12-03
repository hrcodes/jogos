/* Regras do Barquinho, sem nada de desenho: fases, obstáculos, moedas, poderes, save e batidas.
 * Roda no navegador (Logica) e no Node (testes com robô). Distâncias em metros: d = avanço, x = lado. */
(function (root) {
  'use strict';
  const LADO = 9.5, VIDAS = 1;                       // bateu, afundou (só o escudo e a estrela salvam)
  const DUR = { estrela: 6, ima: 9 };
  const MODOS = {
    facil: { nome: 'Fácil', vel: 1, lat: 1.05, esp: 1, mov: 1 },
    medio: { nome: 'Médio', vel: 1.6, lat: 1.5, esp: 1.02, mov: 1.45 },
    impossivel: { nome: 'Impossível', vel: 1.95, lat: 1.85, esp: 1, mov: 1.8, duro: true },
  };
  // vel: começo e fim da fase; esp: distância entre as fileiras; movel: parte das fileiras com algo que se mexe
  // duro: o que aparece no impossível, já desde a fase 1
  const FASES = [
    { nome: 'Baía das Pedras', fim: 1150, vel: [17, 22], esp: [29, 24], movel: 0, tipos: [], duro: ['tora', 'bala', 'tubarao'] },
    { nome: 'Rio das Toras', fim: 1210, vel: [17.5, 23], esp: [28, 23.5], movel: 0.5, tipos: ['tora'], duro: ['tora', 'bala', 'tora', 'tubarao'] },
    { nome: 'Recife dos Tubarões', fim: 1265, vel: [18, 24], esp: [27.5, 23], movel: 0.55, tipos: ['tubarao', 'tubarao', 'tora'], duro: ['tubarao', 'bala', 'tubarao', 'tentaculo'] },
    { nome: 'Mar de Gelo', fim: 1320, vel: [18.5, 25], esp: [27, 22.5], movel: 0.65, tipos: ['gelo'], duro: ['gelo', 'bala', 'gelo', 'tubarao'] },
    { nome: 'Noite dos Piratas', fim: 1380, vel: [19, 26], esp: [26.5, 22], movel: 0.7, tipos: ['bala', 'tubarao', 'bala', 'tora'], duro: ['bala', 'tubarao', 'bala', 'tentaculo'] },
    { nome: 'Mar dos Tentáculos', fim: 1440, vel: [19.3, 26.5], esp: [26.3, 21.8], movel: 0.78, tipos: ['tentaculo', 'bala', 'tentaculo', 'tubarao'], duro: ['tentaculo', 'bala', 'tentaculo', 'tubarao'] },
    { nome: 'Mar do Kraken', fim: 1300, vel: [19.5, 26.5], esp: [26.3, 22], movel: 0.75, tipos: ['geiser', 'tentaculo', 'bala'], duro: ['geiser', 'bala', 'tentaculo'], chefe: true },
  ];
  // sorteio de cada mapa, escolhido para o robô dos testes vencer sem bater (scripts/sementes.js)
  const SEMENTES = { facil: [0, 0, 0, 0, 0, 0, 0], medio: [0, 1, 2, 2, 6, 0, 2], impossivel: [0, 2, 4, 4, 0, 0, 13] };
  // meia largura e raio de cada coisa que se move
  const CORPO = { tora: { l: 1.95, r: 0.65 }, tubarao: { l: 1.8, r: 0.75 }, gelo: { l: 1.8, r: 1.8 }, tentaculo: { l: 0.95, r: 0.95 }, geiser: { l: 0.95, r: 0.95 } };
  const BALA = { aviso: 1.25, fogo: 0.6, r: 1.9 };

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  function sorteio(s) {                              // sempre o mesmo mapa para a mesma fase e modo
    return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  function gera(f, modo, semente = SEMENTES[modo][f]) {
    const F = FASES[f], M = MODOS[modo], r = sorteio(1000 * (f + 1) + Object.keys(MODOS).indexOf(modo) * 77 + semente * 7919);
    const movel = M.duro ? Math.min(0.85, F.movel + 0.6 - F.movel * 0.55) : F.movel, tipos = M.duro ? F.duro : F.tipos;
    const entre = (a, b) => a + r() * (b - a), meio = F.fim / 2;
    const obst = [], moedas = [], poderes = [], rota = [{ d: 20, x: 0 }];
    let px = 0, d = 62, n = 0;
    while (d < F.fim - 38) {
      if (Math.abs(d - meio) < 22 || (d > meio && d < meio + 40)) { d = meio + 42; rota.push({ d: meio, x: 0 }); px = 0; }
      const tipo = r() < movel ? tipos[n++ % tipos.length] : 'pedra', w = entre(0.75, 1.05) * M.mov * (1 + f * 0.05);
      if (tipo === 'bala') {                         // mira onde o barco está: tem que sair do lugar
        obst.push({ tipo, d, x: 0, r: BALA.r });
        if (f > 4 || r() < 0.4) obst.push({ tipo, d: d + 11, x: 0, r: BALA.r });
        rota.push({ d, x: px }); d += 6;
      } else if (tipo === 'geiser') {                // quatro jatos que acendem e apagam, em vez
        const x0 = entre(-1.2, 1.2), q = entre(0, 1);
        for (let i = 0; i < 4; i++) obst.push({ tipo, d: d + (i % 2) * 2, x: x0 - 7.5 + i * 5, r: CORPO.geiser.r, w: 0.42 * M.mov ** 0.5, f: q + i * 0.5 });
        px = x0 + [-5, 0, 5][Math.floor(r() * 3)]; rota.push({ d, x: px });
      } else if (tipo !== 'pedra' && r() < 0.5) {    // atravessa o canal inteiro, sozinho na fileira
        obst.push({ tipo, d, x: 0, A: LADO - CORPO[tipo].l + 0.5, w: w * (tipo === 'tubarao' ? 1 : 0.75), f: entre(0, 6.28), r: CORPO[tipo].r });
        rota.push({ d, x: px });
      } else {
        const antes = px; let passo = entre(4.8, 7) * (r() < 0.5 ? -1 : 1); if (Math.abs(px + passo) > 7.5) passo = -passo; px += passo;
        rota.push({ d, x: px });
        const fila = []; let lo = -LADO, hi = LADO;
        if (tipo !== 'pedra') {                      // vai e volta só de um lado; do outro ficam pedras
          const c = CORPO[tipo], esq = px > 0, a = (esq ? -LADO : px + 2.6) + c.l, b = (esq ? px - 2.6 : LADO) - c.l;
          obst.push({ tipo, d, x: (a + b) / 2, A: Math.max(0, (b - a) / 2), w, f: entre(0, 6.28), r: c.r });
          if (esq) lo = px; else hi = px;
        }
        const tenta = (x, raio) => {
          if (x < lo || x > hi || Math.abs(x - px) < raio + 2.5 || fila.some(q => Math.abs(q.x - x) < q.r + raio + 0.3)) return;
          fila.push({ x, r: raio }); obst.push({ tipo: 'pedra', d: d + entre(-1.5, 1.5), x, r: raio });
        };
        tenta(antes, Math.min(2.2, Math.abs(passo) - 2.6)); // sempre uma pedra no caminho de quem vinha reto
        for (let i = 0; i < 7 && fila.length < 3; i++) tenta(entre(-LADO, LADO), entre(1.2, 2.2));
      }
      d += mix(F.esp[0], F.esp[1], d / F.fim) * M.esp;
    }
    rota.push({ d: F.fim, x: 0 });
    const livre = (x, q, folga) => obst.every(o => o.tipo !== 'pedra' || Math.hypot(o.x - x, o.d - q) > o.r + folga);
    const naRota = q => { let i = 1; while (i < rota.length - 1 && rota[i].d < q) i++; const a = rota[i - 1], b = rota[i], t = clamp((q - a.d) / (b.d - a.d || 1), 0, 1); return mix(a.x, b.x, t * t * (3 - 2 * t)); };
    [0.13, 0.34, 0.6, 0.8].forEach((p, i) => {       // quatro poderes por fase, no trecho aberto entre duas fileiras
      let q = F.fim * p; while (!livre(naRota(q), q, 2.2)) q++;
      poderes.push({ tipo: ['escudo', 'ima', 'estrela'][(i + f) % 3], d: q, x: naRota(q) });
    });
    for (let i = 1; i < rota.length; i++) if (i % 3) for (let k = 0; k < 4; k++) {
      const q = mix(rota[i - 1].d, rota[i].d, (k + 0.7) / 4.2), x = naRota(q);
      if (q < F.fim - 8 && livre(x, q, 1.2) && poderes.every(p => Math.abs(p.d - q) > 3)) moedas.push({ d: q, x });
    }
    return { obst, moedas, poderes, rota, meio, fim: F.fim };
  }

  function nova(f, modo, semente) {
    return zera({ f, modo, nivel: gera(f, modo, semente), salvo: false, tSalvo: 0, t: 0 });
  }
  // volta ao save (ou ao começo, se ainda não passou por ele)
  function zera(J) {
    const luta = !!J.K, de = luta ? J.nivel.fim : J.salvo ? J.nivel.meio : 0; // afundou no chefão: volta ao começo da luta
    for (const o of J.nivel.obst) { o.fora = false; o.t0 = null; o.caiu = false; }
    for (const l of [J.nivel.moedas, J.nivel.poderes]) for (const c of l) if (!luta && c.d > de) c.pega = false;
    if (!luta) J.nivel.moedas.forEach(c => { if (J.salvo && c.d <= de) c.pega = !!c.guardada; });
    Object.assign(J, { estado: 'jogo', d: de, x: 0, vx: 0, vel: 5, vidas: VIDAS, livre: 1, escudo: false, abalado: false, estrela: 0, ima: 0, t: J.salvo ? J.tSalvo : 0, moedas: J.nivel.moedas.filter(c => c.pega).length });
    if (luta) comecaChefe(J);
    return J;
  }

  const ondeX = (o, t) => (o.A ? o.x + o.A * Math.sin(o.w * t + o.f) : o.x);
  // gêiser: 0 a 1 do ciclo; avisa borbulhando antes de subir (a partir de 0,45 machuca)
  const jato = (o, t) => (((o.w * t + o.f) % 1) + 1) % 1;
  // o obstáculo machuca neste instante?
  function ativo(o, t) {
    if (o.fora) return false;
    if (o.tipo === 'bala') return o.t0 !== null && t - o.t0 >= BALA.aviso && t - o.t0 < BALA.aviso + BALA.fogo;
    if (o.tipo === 'geiser') { const k = jato(o, t); return k > 0.47 && k < 0.97; }
    if (o.tipo === 'tentaculo') return o.t0 !== null && t - o.t0 > 0.45;
    return true;
  }
  // distância do casco até o obstáculo (negativa = bateu)
  function folga(o, t, x, d) {
    const ox = ondeX(o, t), c = CORPO[o.tipo], meia = c ? c.l - c.r : 0;
    const perto = q => Math.hypot(Math.max(0, Math.abs(ox - x) - meia), o.d - q);
    return Math.min(perto(d + 1.5), perto(d - 1)) - o.r * 0.95 - 0.9;
  }
  // bateu: estrela quebra o que vier, escudo segura uma, senão afunda
  function fere(J, o, ev) {
    if (J.estrela > 0) { o.fora = true; ev.push({ tipo: 'quebrou', o }); return; }
    if (J.livre > 0) return;
    o.fora = true; J.livre = 1.3; J.vx = (J.x >= ondeX(o, J.t) ? 1 : -1) * 8;
    if (J.escudo) { J.escudo = false; J.abalado = true; ev.push({ tipo: 'escudo', o }); return; }
    J.vidas--; J.vel *= 0.45; ev.push({ tipo: 'bateu', o });
    if (J.vidas <= 0) { J.estado = 'afundou'; ev.push({ tipo: 'afundou' }); }
  }

  /* ---------- chefão: o Kraken recua na frente do barco, atira tinta, dá patada e às vezes abre a guarda ---------- */
  const LONGE = 36;                                  // distância do barco até ele
  const KRAKEN = {                                   // ritmo: segundos entre ataques; voo: tempo da tinta; aviso: antes da patada
    facil: { vida: 16, ritmo: 1.6, voo: 1.75, aviso: 1.3, fecha: 4, abre: 3.4, anda: 0.5, escudo: 10 },
    medio: { vida: 18, ritmo: 1.2, voo: 1.45, aviso: 1.02, fecha: 4.2, abre: 3.1, anda: 0.65, escudo: 11 },
    impossivel: { vida: 22, ritmo: 0.84, voo: 1.12, aviso: 0.88, fecha: 4.6, abre: 2.8, anda: 0.85, escudo: 14 },
  };
  function comecaChefe(J) {
    const M = KRAKEN[J.modo]; J.lutas = (J.lutas || 0) + 1;
    J.K = { r: sorteio(J.lutas * 991 + M.vida), vida: M.vida, max: M.vida, x: 0, t: 0, aberto: false, muda: M.fecha, prox: 2, golpes: [], tiros: [], itens: [], carga: 0, semPatada: 1, escudo: M.escudo * 0.6, fim: 0 };
    J.escudo = true;                                 // entra na luta com um escudo
  }
  const tintaEm = (g, t) => { const u = (t - g.t0) / g.voo; return { u, x: mix(g.x0, g.x1, u), f: LONGE * (1 - u) }; };
  function acerta(g, t, x) {                          // o golpe pega um barco em x neste instante?
    if (g.fora) return false;
    if (g.tipo === 'tinta') { const p = tintaEm(g, t); return Math.abs(p.f) < 2.6 && Math.abs(p.x - x) < g.r + 0.9; }
    return t >= g.t0 + g.aviso && t < g.t0 + g.aviso + 0.4 && Math.abs(g.x - x) < g.r + 0.9;
  }
  function passoChefe(J, dt, fogo, ev) {
    const K = J.K, M = KRAKEN[J.modo], bravo = K.vida <= K.max / 2 ? 0.85 : 1, r = K.r; K.t += dt; K.carga -= dt;
    if (K.fim > 0) { K.fim -= dt; if (K.fim <= 0) { J.estado = 'chegou'; ev.push({ tipo: 'chegou' }); } return; }
    K.x = 5 * Math.sin(K.t * M.anda);
    if ((K.muda -= dt) < 0) { K.aberto = !K.aberto; K.muda = K.aberto ? M.abre : M.fecha * bravo; ev.push({ tipo: K.aberto ? 'abriu' : 'fechou' }); }
    if ((K.prox -= dt) < 0) {
      K.prox = M.ritmo * bravo * (K.aberto ? 1.7 : 1); let s = K.aberto ? 0 : r(); if (!K.aberto && ++K.semPatada > 2) s = 1; if (s >= 0.7) K.semPatada = 0;   // nunca passa muito tempo sem patada
      const tinta = x1 => K.golpes.push({ tipo: 'tinta', t0: K.t, voo: M.voo, x0: K.x, x1, r: 0.85 });
      if (s < 0.45) tinta(J.x); else if (s < 0.7) for (const q of [-5.2, 0, 5.2]) tinta(J.x + q);
      else K.golpes.push({ tipo: 'patada', t0: K.t, aviso: M.aviso, x: J.x, r: 1.7 });
      ev.push({ tipo: s < 0.7 ? 'cuspiu' : 'ergueu' });
    }
    for (const g of K.golpes) {
      if (g.tipo === 'patada' && !g.caiu && K.t >= g.t0 + g.aviso) { g.caiu = true; ev.push({ tipo: 'patada', o: { tipo: 'patada', x: g.x, d: J.d, r: g.r } }); }
      if (J.estado === 'jogo' && acerta(g, K.t, J.x)) { const o = { tipo: g.tipo, x: g.tipo === 'tinta' ? tintaEm(g, K.t).x : g.x, d: J.d, r: g.r }; fere(J, o, ev); if (o.fora) g.fora = true; }
    }
    K.golpes = K.golpes.filter(g => !g.fora && K.t < g.t0 + (g.tipo === 'tinta' ? g.voo * 1.25 : g.aviso + 0.9));
    if (J.estado !== 'jogo') return;
    if (fogo && K.carga <= 0) { K.carga = 0.42; K.tiros.push({ x: J.x, f: 2 }); ev.push({ tipo: 'atirou' }); }
    for (const b of K.tiros) {
      b.f += 52 * dt; if (b.f < LONGE - 4 || b.fora) continue;
      b.fora = true; if (Math.abs(b.x - K.x) > 5) continue;
      const o = { tipo: 'kraken', x: b.x, d: J.d + LONGE - 5, r: 1 };
      if (!K.aberto) { ev.push({ tipo: 'defendeu', o }); continue; }
      K.vida--; ev.push({ tipo: 'acertou', o });
      if (K.vida <= 0) { K.fim = 2.6; K.golpes = []; K.itens = []; K.tiros = []; ev.push({ tipo: 'derrotou', o }); return; }
    }
    K.tiros = K.tiros.filter(b => !b.fora);
    if (!J.escudo && (K.escudo -= dt) < 0) { K.escudo = M.escudo; K.itens.push({ tipo: 'escudo', x: (r() - 0.5) * 14, f: LONGE }); }
    for (const p of K.itens) { p.f -= 13 * dt; if (Math.abs(p.f) < 2.8 && Math.abs(p.x - J.x) < 2.3) { p.fora = true; J.escudo = true; ev.push({ tipo: 'poder', o: { tipo: 'escudo', x: p.x, d: J.d } }); } }
    K.itens = K.itens.filter(p => !p.fora && p.f > -10);
  }

  const velAlvo = J => J.K ? 21 : mix(...FASES[J.f].vel, J.d / J.nivel.fim) * MODOS[J.modo].vel;
  function anda(p, dir, dt, modo) {                  // movimento de lado, igual para o jogador e para o robô
    p.vx += (clamp(dir, -1, 1) * 13 * MODOS[modo].lat - p.vx) * Math.min(1, dt * 6.5 * MODOS[modo].lat);
    p.x += p.vx * dt; if (Math.abs(p.x) > LADO) { p.x = clamp(p.x, -LADO, LADO); p.vx *= 0.5; }
  }

  // um passo do jogo; devolve o que aconteceu, para o desenho e o som reagirem
  function passo(J, dt, dir, fogo = false) {
    const ev = [], N = J.nivel; if (J.estado !== 'jogo') return ev;
    J.t += dt; J.livre -= dt; J.estrela = Math.max(0, J.estrela - dt); J.ima = Math.max(0, J.ima - dt);
    J.vel += (velAlvo(J) - J.vel) * Math.min(1, dt * 1.5); anda(J, dir, dt, J.modo); J.d += J.vel * dt;
    if (J.K) { passoChefe(J, dt, fogo, ev); return ev; }

    if (!J.salvo && J.d >= N.meio) { J.salvo = true; J.tSalvo = J.t; for (const c of N.moedas) c.guardada = !!c.pega; ev.push({ tipo: 'save' }); }
    for (const c of N.moedas) {
      if (c.pega || Math.abs(c.d - J.d) > 12) continue;
      if (J.ima > 0 ? Math.hypot(c.x - J.x, c.d - J.d) < 9 : Math.abs(c.x - J.x) < 1.75 && Math.abs(c.d - J.d) < 2.6) { c.pega = true; J.moedas++; ev.push({ tipo: 'moeda', o: c }); }
    }
    for (const p of N.poderes) if (!p.pega && Math.abs(p.x - J.x) < 2.3 && Math.abs(p.d - J.d) < 2.8) {
      p.pega = true; if (p.tipo === 'escudo') J.escudo = true; else J[p.tipo] = DUR[p.tipo]; ev.push({ tipo: 'poder', o: p });
    }
    for (const o of N.obst) {
      const f = o.d - J.d; if (o.fora || f > 130 || f < -8) continue;
      if (o.t0 === null && f > 0) {
        if (o.tipo === 'bala' && f / J.vel < BALA.aviso + 0.2) { o.t0 = J.t; o.x = J.x; ev.push({ tipo: 'tiro', o }); }
        if (o.tipo === 'tentaculo' && f / J.vel < 2.4) { o.t0 = J.t; ev.push({ tipo: 'subiu', o }); }
      }
      if (o.tipo === 'bala' && o.t0 !== null && !o.caiu && J.t - o.t0 >= BALA.aviso) { o.caiu = true; ev.push({ tipo: 'caiu', o }); }
      if (J.estado !== 'jogo' || !ativo(o, J.t) || folga(o, J.t, J.x, J.d) > 0) continue;
      fere(J, o, ev);
    }
    if (J.estado === 'jogo' && J.d >= N.fim) { if (FASES[J.f].chefe) { comecaChefe(J); ev.push({ tipo: 'chefe' }); } else { J.estado = 'chegou'; ev.push({ tipo: 'chegou' }); } }
    return ev;
  }

  const api = { LONGE, KRAKEN, tintaEm, acerta, LADO, VIDAS, DUR, MODOS, FASES, CORPO, BALA, SEMENTES, gera, nova, volta: zera, passo, anda, ondeX, jato, ativo, folga, velAlvo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Logica = api;
})(typeof window !== 'undefined' ? window : this);
