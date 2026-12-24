/* Regras do jogo, sem nada de desenho. Roda no navegador (window.Logica) e no Node (testes).
 * O tapete é uma grade de LINHAS × COLUNAS. Coluna 0 fica do lado da cama (esquerda);
 * os monstros saem do armário, à direita (x > COLUNAS), e andam para x < 0. Posições em "quadrados".
 * Poderes dos monstros (tema.js): voa = passa por cima do urso; remonta = levanta uma vez; pula = salta o primeiro brinquedo;
 * dorme = põe um brinquedo para dormir (o urso não: dormindo ele seguraria igual); benze = cura os vizinhos; estoura = solta ajudantes ao sumir; imune = a poção não pega;
 * queima = morde dois brinquedos; furia = corre quando está machucado; cura = recupera vida mordendo; chama = traz ajudantes. */
(function (root) {
  'use strict';
  const LINHAS = 5, COLUNAS = 9;
  const NASCE = COLUNAS + 0.6, CASA = -0.7;   // onde o monstro aparece / onde ele chega na cama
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

  // os números do brinquedo no nível em que ele está nesta fase
  const ficha = (d, nivel = 1) => nivel > 1 && d.niveis ? { ...d, ...d.niveis[nivel - 2] } : d;

  function nova(tema, f = 0, semente = 7) {
    const fase = tema.FASES[f], rnd = sorteio(semente + f * 101);
    const recarga = {};
    for (const k in tema.DEFENSORES) recarga[k] = tema.DEFENSORES[k].recargaInicial || 0;
    const fila = filaDaFase(fase, rnd), restam = {};
    for (const [k, d] of [...Object.entries(tema.DEFENSORES), ...Object.entries(tema.AJUDAS)]) restam[k] = f + 1 < (d.desde || 1) ? 0 : d.limite ? d.limite + (d.maisEm && f + 1 >= d.maisEm ? 1 : 0) : Infinity;
    for (const n of fila) if (tema.INVASORES[n.tipo].chefe) n.linha = 2;   // o chefão vem pelo meio
    const fichas = {}; for (const k in tema.DEFENSORES) fichas[k] = ficha(tema.DEFENSORES[k], (fase.nivel || {})[k]);
    return {
      tema, f, fase, fichas, rnd, t: 0, estado: 'jogo', energia: fase.luz || tema.ENERGIA.inicial, recarga,
      grade: Array.from({ length: LINHAS }, () => Array(COLUNAS).fill(null)),
      defs: [], invs: [], tiros: [], gotas: [], fila, total: fila.length, nasceram: 0,
      proxCeu: tema.ENERGIA.ceu.primeiro, avisouGrande: false, id: 1,
      restam,                                           // quantas vezes cada brinquedo ou ajuda ainda pode ser usado nesta fase
      efeito: { pocao: 0, raio: 0 },                    // segundos que faltam de cada ajuda
      calmo: false,                                     // tutorial: sem monstros novos nem luz caindo, o relógio da fase espera
    };
  }

  const progresso = J => J.total ? J.nasceram / J.total : 1;

  function podePlantar(J, tipo, l, c) {
    const d = J.fichas[tipo];
    if (!d) return 'não existe';
    if (J.estado !== 'jogo') return 'partida acabou';
    if (!Number.isInteger(l) || !Number.isInteger(c) || l < 0 || l >= LINHAS || c < 0 || c >= COLUNAS) return 'fora do tapete';
    if (J.grade[l][c]) return 'ocupado';
    if (J.invs.some(v => v.l === l && v.x > c - 0.4 && v.x <= c + ALCANCE)) return 'tem monstro'; // em cima do quadrado
    if (!(J.restam[tipo] > 0)) return 'acabou';
    if (J.energia < d.custo) return 'falta energia';
    if (J.recarga[tipo] > 0) return 'recarregando';
    return null;
  }

  function planta(J, tipo, l, c) {
    const erro = podePlantar(J, tipo, l, c);
    if (erro) return { ok: false, erro };
    const d = J.fichas[tipo];
    J.energia -= d.custo; J.restam[tipo]--;
    J.recarga[tipo] = d.recarga;
    const def = { id: J.id++, tipo, l, c, vida: d.vida, max: d.vida, espera: d.tiro ? 0.6 : d.gera ? d.gera.primeiro : d.lanca ? d.lanca.espera : 0, dorme: 0 };
    J.grade[l][c] = def; J.defs.push(def);
    return { ok: true, def };
  }

  function remove(J, l, c) { // guardar o brinquedo
    const def = J.grade[l] && J.grade[l][c];
    if (!def) return null;
    J.grade[l][c] = null; J.defs.splice(J.defs.indexOf(def), 1);
    return def;
  }

  // ajudas: valem para o tapete todo por alguns segundos
  function usa(J, k) {
    const a = J.tema.AJUDAS[k];
    if (!a || J.estado !== 'jogo' || !(J.restam[k] > 0) || J.efeito[k] > 0) return false;
    J.restam[k]--; J.efeito[k] = a.dura; return true;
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

  function poeMonstro(J, tipo, l, x) {
    const d = J.tema.INVASORES[tipo];
    const inv = { id: J.id++, tipo, l, x, vida: d.vida, max: d.vida, comendo: null, furioso: false, caido: 0, salto: null, magia: (d.dorme || d.benze || {}).cada || 0, chama: d.chama ? d.chama.primeiro : 0 };
    J.invs.push(inv); return inv;
  }

  // avança o jogo dt segundos; devolve a lista do que aconteceu (para o desenho e o som)
  function passo(J, dt) {
    const ev = [];
    if (J.estado !== 'jogo') return ev;
    const T = J.tema;
    if (!J.calmo) J.t += dt;
    for (const k in J.recarga) J.recarga[k] = Math.max(0, J.recarga[k] - dt);
    for (const k in J.efeito) if (J.efeito[k] > 0 && (J.efeito[k] -= dt) <= 0) { J.efeito[k] = 0; ev.push({ tipo: 'passou', ajuda: k }); }
    const forca = J.efeito.raio > 0 ? T.AJUDAS.raio.dano : 1;

    // energia do céu
    if (!J.calmo && J.t >= J.proxCeu) {
      const [a, b] = T.ENERGIA.ceu.cada;
      J.proxCeu = J.t + a + J.rnd() * (b - a);
      ev.push({ tipo: 'gota', g: soltaGota(J, 0.5 + J.rnd() * (COLUNAS - 1.5), 0.2 + J.rnd() * (LINHAS - 1.4), T.ENERGIA.ceu.valor, 'ceu') });
    }
    for (let i = J.gotas.length - 1; i >= 0; i--) {
      const g = J.gotas[i]; g.idade += dt;
      if (g.idade > g.queda + T.ENERGIA.some) { J.gotas.splice(i, 1); ev.push({ tipo: 'sumiu', g }); }
    }

    // monstros saindo do armário
    while (!J.calmo && J.fila.length && J.fila[0].em <= J.t) {
      const n = J.fila.shift();
      if (n.grande && !J.avisouGrande) { J.avisouGrande = true; ev.push({ tipo: 'grande' }); }
      J.nasceram++; ev.push({ tipo: 'surgiu', inv: poeMonstro(J, n.tipo, n.linha, NASCE + J.rnd() * 0.4) });
    }

    // defensores agem
    for (const def of [...J.defs]) {
      const d = J.fichas[def.tipo];
      if (def.dorme > 0) { def.dorme = Math.max(0, def.dorme - dt); continue; }
      if (d.soco || d.facho || d.lanca) {
        def.espera = Math.max(0, def.espera - dt); if (def.espera > 0) continue;
        const naLinha = J.invs.filter(v => v.l === def.l && !v.caido && v.x > def.c - 0.6 && v.x < COLUNAS + 0.1);
        if (d.soco) { const v = naLinha.filter(v => v.x < def.c + d.soco.alcance).sort((a, b) => a.x - b.x)[0]; if (v) { def.espera = d.soco.cada; v.vida -= d.soco.dano * forca; ev.push({ tipo: 'soco', def, inv: v }); } }
        else if (d.facho) { if (naLinha.length) { def.espera = d.facho.cada; for (const v of naLinha) v.vida -= d.facho.dano * forca; ev.push({ tipo: 'facho', def, invs: naLinha }); } }
        else { for (const v of naLinha) v.vida -= d.lanca.dano * forca; J.grade[def.l][def.c] = null; J.defs.splice(J.defs.indexOf(def), 1); ev.push({ tipo: 'foguete', def, invs: naLinha }); }
        continue;
      }
      if (d.gera) {
        def.espera -= dt;
        if (def.espera <= 0) { def.espera = d.gera.cada; ev.push({ tipo: 'gota', g: soltaGota(J, def.c + 0.25, def.l + 0.15, d.gera.valor, 'def'), def }); }
      }
      if (d.tiro) {
        def.espera = Math.max(0, def.espera - dt);
        const alvo = J.invs.some(v => v.l === def.l && !v.caido && v.x > def.c - 0.2 && v.x < COLUNAS + 0.1);
        if (alvo && def.espera === 0) {
          def.espera = d.tiro.cada;
          for (let r = 0; r < (d.tiro.rolhas || 1); r++) {
            const tiro = { id: J.id++, l: def.l, x: def.c + 0.35 - r * 0.3, dano: d.tiro.dano * forca, forte: forca > 1, vel: d.tiro.vel, tipo: def.tipo };
            J.tiros.push(tiro); ev.push({ tipo: 'tiro', tiro, def });
          }
        }
      }
    }

    // tiros voam e acertam o primeiro invasor da linha
    for (let i = J.tiros.length - 1; i >= 0; i--) {
      const p = J.tiros[i]; p.x += p.vel * dt;
      let alvo = null;
      for (const v of J.invs) if (v.l === p.l && !v.caido && v.x <= p.x + 0.25 && v.x >= p.x - 0.6 && (!alvo || v.x < alvo.x)) alvo = v;
      if (alvo) {
        alvo.vida -= p.dano; J.tiros.splice(i, 1); ev.push({ tipo: 'acerto', tiro: p, inv: alvo });
      } else if (p.x > COLUNAS + 1) J.tiros.splice(i, 1);
    }

    let chegou = null;
    // invasores andam, mordem, morrem ou invadem
    for (let i = J.invs.length - 1; i >= 0; i--) {
      const v = J.invs[i], d = T.INVASORES[v.tipo];
      if (v.vida <= 0 && d.remonta && !v.remontou) { v.remontou = true; v.vida = v.max * d.remonta.vida; v.caido = d.remonta.espera; v.comendo = null; ev.push({ tipo: 'caiu', inv: v }); }
      if (v.caido > 0) { v.caido -= dt; if (v.caido <= 0) { v.caido = 0; ev.push({ tipo: 'remontou', inv: v }); } continue; }
      if (v.vida <= 0) {
        if (d.estoura) for (let k = 0; k < d.estoura.quantos; k++) { const l = v.l + [0, 1, -1][k % 3]; ev.push({ tipo: 'surgiu', inv: poeMonstro(J, d.estoura.tipo, l < 0 || l >= LINHAS ? v.l : l, Math.min(NASCE, v.x + 0.2 * k)) }); }
        J.invs.splice(J.invs.indexOf(v), 1); ev.push({ tipo: 'morreu', inv: v }); continue; }
      if (d.furia && !v.furioso && v.vida <= v.max * d.furia.abaixo) { v.furioso = true; ev.push({ tipo: 'furia', inv: v }); }
      const lento = J.efeito.pocao > 0 && !d.imune ? T.AJUDAS.pocao.fator : 1;
      if (v.magia && v.x < COLUNAS && (v.magia -= dt) <= 0) {
        if (d.dorme) {
          const q = J.defs.filter(b => b.l === v.l && b.c < v.x && !b.dorme && !J.fichas[b.tipo].segura).sort((a, b) => b.c - a.c)[0];
          v.magia = d.dorme.cada; if (q) { q.dorme = d.dorme.dura; ev.push({ tipo: 'feitico', inv: v, def: q }); }
        } else {
          v.magia = d.benze.cada; const perto = J.invs.filter(o => o !== v && Math.abs(o.l - v.l) <= 1 && Math.abs(o.x - v.x) < 2.5 && o.vida > 0 && o.vida < o.max);
          for (const o of perto) o.vida = Math.min(o.max, o.vida + d.benze.vida); if (perto.length) ev.push({ tipo: 'benzeu', inv: v, invs: perto });
        }
      }
      if (v.salto) { const s = v.salto; s.t = Math.min(1, s.t + dt / 0.6 * lento); v.x = s.de + (s.para - s.de) * s.t; v.comendo = null; if (s.t >= 1) v.salto = null; continue; }
      if (d.chama && (v.chama -= dt) <= 0) {
        v.chama = d.chama.cada;
        for (const l of [v.l - 1, v.l + 1]) if (l >= 0 && l < LINHAS) ev.push({ tipo: 'surgiu', inv: poeMonstro(J, d.chama.tipo, l, Math.min(NASCE, v.x + 0.4)) });
        ev.push({ tipo: 'chamou', inv: v });
      }
      const c = Math.ceil(v.x - ALCANCE);       // o quadrado logo à frente do invasor
      let def = c >= 0 && c < COLUNAS ? J.grade[v.l][c] : null;
      if (def && d.voa && J.fichas[def.tipo].segura) def = null;
      if (def && d.pula && !v.pulou) { v.pulou = true; v.salto = { de: v.x, para: v.x - 1.15, t: 0 }; v.comendo = null; ev.push({ tipo: 'pulou', inv: v }); continue; }
      v.comendo = def;
      if (def) {
        def.vida -= d.mordida * lento * dt;
        const atras = d.queima && c > 0 ? J.grade[v.l][c - 1] : null;
        if (atras) { atras.vida -= d.mordida * d.queima * lento * dt; if (atras.vida <= 0) { J.grade[atras.l][atras.c] = null; J.defs.splice(J.defs.indexOf(atras), 1); ev.push({ tipo: 'comido', def: atras, inv: v }); } }
        if (d.cura) v.vida = Math.min(v.max, v.vida + d.mordida * d.cura * lento * dt);
        if (def.vida <= 0) { J.grade[def.l][def.c] = null; J.defs.splice(J.defs.indexOf(def), 1); v.comendo = null; ev.push({ tipo: 'comido', def, inv: v }); }
      } else {
        v.x -= d.vel * (J.fase.pressa || 1) * (v.furioso ? d.furia.vel : 1) * lento * dt;
        if (v.x < CASA) chegou = chegou || v;
      }
    }

    // sem o chefão, os outros somem de medo e a noite acaba
    if (ev.some(e => e.tipo === 'morreu' && T.INVASORES[e.inv.tipo].chefe)) { for (const v of J.invs.splice(0)) ev.push({ tipo: 'morreu', inv: v }); J.fila = []; }
    else if (chegou) { J.estado = 'perdeu'; ev.push({ tipo: 'perdeu', inv: chegou }); return ev; }
    if (!J.calmo && !J.fila.length && !J.invs.length) { J.estado = 'venceu'; ev.push({ tipo: 'venceu' }); }
    return ev;
  }

  const api = { LINHAS, COLUNAS, NASCE, CASA, sorteio, filaDaFase, ficha, nova, progresso, podePlantar, planta, remove, usa, coleta, soltaGota, poeMonstro, passo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Logica = api;
})(typeof window !== 'undefined' ? window : this);
