/* Regras do jogo, sem desenho nenhum. O mundo é um quadrado de lado L que se repete para sempre. */
(function (g) {
  const Ch = typeof require !== 'undefined' && typeof window === 'undefined' ? require('./chefoes.js') : g.Chefoes;
  const L = 144, TEMPO_CHEFE = 180, CEL = 3, VEL = 2, FURIA = 260;     // VEL: ritmo da ação; o relógio da fase, os avisos e a proteção depois do golpe seguem o tempo real
  const TIPOS = [
    { nome: 'espadachim', vida: 6, vel: 3, r: .5, dano: 6, xp: 1, em: 0 },
    { nome: 'foices', vida: 5, vel: 5, r: .5, dano: 6, xp: 1, em: 20 },
    { nome: 'arremessador', vida: 10, vel: 3, r: .5, dano: 6, xp: 2, em: 60 },
    { nome: 'oni', vida: 60, vel: 2, r: 1, dano: 14, xp: 6, em: 80 },
    { nome: 'lanceiro', vida: 16, vel: 2.7, r: .55, dano: 9, xp: 2, em: 45 },
  ];
  // cada fase tem um povo: velocidade, vida, embalo na curva e tamanho da horda
  const POVO = { ninja: { v: 1, vida: 1, giro: 1, n: 1 }, oni: { v: .95, vida: 1.15, giro: .9, n: .95 }, sombra: { v: 1.1, vida: .8, giro: 1.3, n: 1 }, zumbi: { v: .8, vida: 1.1, giro: .8, n: 1.2 }, robo: { v: 1, vida: 1.1, giro: 1.8, n: .95 },
    // capítulos 2 e 3: cada povo tem uma mania. bote: arranca de perto; zig: ziguezague; lado: anda de lado; tranco: anda aos trancos; redobra: chance de virar um tsuru menor ao cair; imita: espelha o passo de Ren
    tengu: { v: 1.05, vida: .85, giro: 1.1, n: .95, bote: 1 }, afogado: { v: .84, vida: 1.2, giro: .9, n: 1.1, lado: 1 }, origami: { v: 1.05, vida: .75, giro: 1.4, n: 1, redobra: .2 }, livro: { v: .9, vida: 1, giro: 1.2, n: 1.05, zig: .5 }, reflexo: { v: 1, vida: 1, giro: 1.6, n: 1, imita: .3 },
    raposa: { v: 1.15, vida: .7, giro: 1.5, n: 1.05, zig: .9 }, armadura: { v: .8, vida: 1.5, giro: .7, n: .88 }, marionete: { v: 1, vida: 1, giro: 2, n: 1, tranco: 1 }, misto: { v: 1, vida: 1.05, giro: 1, n: 1.05 }, eco: { v: 1.05, vida: 1, giro: 1.4, n: 1, bote: 1 } }, povo = S => POVO[S.c.povo] || POVO.ninja;
  const GIRO = [1.7, 1.2, 2.4, 1, 1.6];                       // rapidez com que cada tipo corrige o rumo
  const MELHORIAS = {
    espada: { nome: 'Espadas giratórias', texto: 'Mais uma lâmina; com 6, abre um segundo anel', max: 10 },
    fogo: { nome: 'Lâminas de fogo', texto: 'As espadas incendeiam, e quem queima explode', max: 3, pede: ['espada', 3] },
    trovao: { nome: 'Lâminas de raio', texto: 'O corte salta de um inimigo para outro', max: 3, pede: ['espada', 4] },
    shuriken: { nome: 'Shuriken', texto: 'Mais uma por vez, e atravessam mais', max: 8 },
    bomba: { nome: 'Shuriken explosiva', texto: 'Cada acerto vira uma explosão', max: 3, pede: ['shuriken', 3] },
    lunar: { nome: 'Corte lunar', texto: 'Uma onda que corta tudo à sua frente', max: 6 },
    raio: { nome: 'Tempestade', texto: 'Mais raios de uma vez no meio da horda', max: 8 },
    kunai: { nome: 'Chuva de kunais', texto: 'Mais kunais explosivas em volta de você', max: 7 },
    clone: { nome: 'Clone das sombras', texto: 'Mais um de você na luta', max: 3, nivel: 6 },
    forca: { nome: 'Força interior', texto: 'Todo o dano aumenta 15%', max: 6 },
    passo: { nome: 'Passo leve', texto: 'Anda mais rápido', max: 3 },
    ima: { nome: 'Ímã de almas', texto: 'Puxa almas de mais longe', max: 3 },
    cura: { nome: 'Chá da vovó', texto: 'Recupera metade da vida', max: 99 },
  };
  const DONS = Ch.DONS, NIVEL_DOM = 3, LEVA = 5;                // poder deixado por cada chefão; vencer o mesmo de novo aumenta o nível. Ren leva até cinco
  const ZERO = Object.fromEntries(Object.keys(MELHORIAS).map(k => [k, 0]));
  const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const volta = v => v - L * Math.round(v / L);
  const semente = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
  const SOLIDO = { celeiro: 2.4, casaSil: 2.2 };                  // só o herói esbarra; sombra atravessa

  function mundo(c) {
    const r = rng(semente(c.id)), props = [], pocas = [];
    const livre = (x, y, d) => { if (Math.hypot(volta(x), volta(y)) < d + 3) return false; for (const p of props) { const a = volta(p.x - x), b = volta(p.y - y), m = Math.max(d, p.d) * .8; if (a * a + b * b < m * m) return false; } return pocas.every(p => Math.hypot(volta(p.x - x), volta(p.y - y)) > p.r + d * .7); };
    const poe = (n, d, f) => { for (let i = 0, t = 0; i < n && t < n * 12; t++) { const x = r() * L, y = r() * L; if (livre(x, y, d)) { f(x, y); i++; } } };
    poe((c.pocas || 0) * 3, 3, (x, y) => pocas.push({ x, y, r: 2 + r() * 2 }));
    for (const [k, n, a, b, d] of c.props) poe(Math.round(n * (d < 1.3 ? 4 : 4.4)), d * 1.05, (x, y) => props.push({ k, x, y, d, s: a + r() * (b - a), g: r(), v: r() }));
    return { props, pocas, solidos: props.filter(p => SOLIDO[p.k]).map(p => ({ x: p.x, y: p.y, r: SOLIDO[p.k] * p.s })) };
  }

  function novo(c, antes, seed) {
    const a = antes || {};
    const aliados = c.jogada === 'aliados' ? [0, 1, 2, 3].map(v => ({ k: 'liberto', v, x: v * 2 - 3, y: 3, t: 0 })) : [];
    return { c, m: mundo(c), r: rng(seed || 1), t: 0, fase: 'jogando', abates: 0, subiu: 0, chefe: null, giro: 0, etapa: a.etapa || 0, frente: { a: (seed || 1) * 2.4 % 6.283, ate: 13, lado: 1, virou: -9 }, visao: 46, tela: [28, 16], max: 560, furia: 0, furioso: 0, final: 0,
      p: { x: 0, y: 0, vx: 0, vy: 0, vida: 100, inv: 0, olha: 1, nivel: 1, xp: 0, anda: 0, dx: 1, dy: 0 },
      armas: Object.assign({}, ZERO, { espada: 2, shuriken: 1 }, a.armas),
      aliados, dons: Object.assign({}, a.dons),
      lance: { n: 0, a: 0, mira: 0, dura: .9, pronto: false }, inim: [], tiros: [], almas: [], itens: [], fx: [], avisos: [], opcoes: [], ev: [], fila: [], grade: new Map(), dobras: [],
      rel: { nasce: 0, shuriken: 0, raio: 1, kunai: 1.5, lunar: .8, nodachi: .6, negro: 1, raposa: .8, jato: 2.4, salto: 1.4, penas: .5, ceu: 3, mau: 0, cerco: 30, capitao: 45, cadeia: 0, giros: 0 }, vento: [0, 0] };
  }
  const CURVA = { v: 1, a: 40, b: 15, ritmo: .12, chefe: 34000, dureza: [.42, .95, 1.2, 1.08, 1.2, 1.3, 1.33, 1.85, 1.5, 2.1, 1.65, 1.55, 1.6, 2.3, 1.75], horda: [.55, .78, 1.12, 1.32, 1.1, 1.32, 1.33, 1.9, 2.2, 1.75, 1.55, .82, 1.7, 1.95, 1.7, 2.3] };                    // resistência da horda e velocidade com que ela chega; o 16º da horda é o Galinheiro
  // os seis primeiros níveis vêm espaçados e cada escolha vale por dois; PAUSA é o menor intervalo entre duas escolhas
  const DOBRO = 6, PAUSA = n => n <= DOBRO ? 9.5 : 8.5, vale = S => S.p.nivel - 1 <= DOBRO ? 2 : 1;
  // quanto falta para o próximo nível, de 0 a 1: só enche na hora em que o nível abre. Devolve uma parte por nível que a escolha vai valer
  const barra = S => { const n = S.p.nivel, f = Math.max(0, Math.min(1, S.p.xp / precisa(n), (S.t - S.subiu) / PAUSA(n))); return n <= DOBRO ? [Math.min(1, f * 2), Math.max(0, f * 2 - 1)] : [f, 0]; };
  const INICIO = [0, 60, 140, 180, 220, 230, 250], precisa = n => INICIO[n] || 250 + (n - 7) * 12;
  // a fase foi desenhada para 5 minutos e dura 3 até o chefão: a horda, a câmera e a música seguem este relógio, que corre mais depressa
  const hora = S => S.t * 300 / TEMPO_CHEFE;
  const forca = S => CURVA.v * (1 + hora(S) / CURVA.a + CURVA.b * (hora(S) / 150) ** 2) * CURVA.horda[S.c.n > 14 && S.etapa > 13 ? 15 : Math.min(14, S.etapa)];
  const alvo = S => Math.min(S.max, (84 + hora(S) * 1.95) * (S.c.jogada === 'horda' ? 1.25 : 1) * (1 + Math.min(S.etapa, 6) * .04) * povo(S).n) * (S.chefe ? .55 : 1);     // quantos vivos ao mesmo tempo
  const poder = S => (1 + S.armas.forca * .15) * (S.furioso > 0 ? 1.8 : 1);
  // poças numa grade de 4 em 4: com 500 inimigos, procurar uma a uma pesava mais que o resto da partida
  function gradeDePocas(m) { const n = Math.ceil(L / 4), g = Array.from({ length: n * n }, () => null), mod = v => ((v % n) + n) % n; for (const q of m.pocas) { const x0 = Math.floor((q.x - q.r) / 4), x1 = Math.floor((q.x + q.r) / 4), y0 = Math.floor((q.y - q.r) / 4), y1 = Math.floor((q.y + q.r) / 4); for (let i = x0 - 1; i <= x1 + 1; i++) for (let j = y0 - 1; j <= y1 + 1; j++) { const k = mod(i) * n + mod(j); (g[k] = g[k] || []).push(q); } } return { n, g }; }
  const naPoca = (S, x, y) => { const m = S.m; if (!m.pocas.length) return false; const { n, g } = m.grade || (m.grade = gradeDePocas(m)), l = g[Math.min(n - 1, Math.floor((x - L * Math.floor(x / L)) / 4)) * n + Math.min(n - 1, Math.floor((y - L * Math.floor(y / L)) / 4))]; if (l) for (const q of l) if (Math.hypot(volta(q.x - x), volta(q.y - y)) < q.r) return true; return false; };
  const fx = (S, k, x, y, r, dur, o) => { if (S.fx.length < 170 || k !== 'morte') S.fx.push(Object.assign({ k, x, y, r, t: 0, dur, a: S.r() * 6.28 }, o)); };
  // grade: acha vizinhos sem comparar todo mundo com todo mundo
  const chave = (x, y) => (Math.floor(x / CEL) + 20000) * 65536 + Math.floor(y / CEL) + 20000;
  function monta(S) { S.grade.clear(); for (const e of S.inim) { const k = chave(e.x, e.y), l = S.grade.get(k); if (l) l.push(e); else S.grade.set(k, [e]); } }
  // o chefão é grande demais para a grade: é testado à parte
  const FOLEGO = { abaixo: 50, espera: 13, respiro: .8, chao: 3 };
  function area(S, x, y, r, f) { const b = S.chefe; if (b && b.vida > 0 && !Ch.FUJA[b.modo] && S.inim.includes(b)) { const m = r + b.r, dx = b.x - x, dy = b.y - y; if (dx * dx + dy * dy < m * m && f(b) === false) return; } const R = r + 1.7; for (let i = Math.floor((x - R) / CEL); i <= Math.floor((x + R) / CEL); i++) for (let j = Math.floor((y - R) / CEL); j <= Math.floor((y + R) / CEL); j++) { const l = S.grade.get((i + 20000) * 65536 + j + 20000); if (l) for (const e of l) if (e.vida > 0 && e.tipo !== 9) { const m = r + e.r, dx = e.x - x, dy = e.y - y; if (dx * dx + dy * dy < m * m && f(e) === false) return; } } }
  const perto = (S, x, y, max, fora) => { let m = null, d = max; area(S, x, y, max, e => { const q = Math.hypot(e.x - x, e.y - y); if (q < d && !(fora && fora.has(e))) { d = q; m = e; } }); return m; };

  // a horda vem de um lado só (a frente), que vira de tempos em tempos; do meio da fase em diante abre um flanco vizinho.
  // O lado oposto fica sempre livre: é por ali que se conduz a massa
  const FRENTE = { dura: 13, arco: 1.4, solto: .06, flanco: 90, desvio: .5 };      // solto: parte que vem de qualquer lado
  function viraFrente(S) { const f = S.frente; if (S.t < f.ate) return; const lado = S.r() < .5 ? -1 : 1; f.a += lado * (1 + S.r() * .9); f.lado = lado; f.ate = S.t + FRENTE.dura + S.r() * 4; f.virou = S.t; S.ev.push('frente'); }
  function borda(S) { const [w, h] = S.tela, f = S.frente, flanco = hora(S) > FRENTE.flanco && S.r() < .25, a = S.r() < FRENTE.solto ? S.r() * 6.283 : f.a + (S.r() - .5) * FRENTE.arco * (flanco ? .5 : 1) + (flanco ? f.lado * 1.5 : 0), c = Math.cos(a), n = Math.sin(a), k = Math.min((w + 2.5) / Math.abs(c), (h + 3) / Math.abs(n)) + S.r() * 9; return [S.p.x + c * k, S.p.y + n * k]; }
  function cria(S, tipo, x, y, o) { const T = TIPOS[tipo], P = povo(S), vida = T.vida * forca(S) * P.vida, e = Object.assign({ tipo, desvio: (S.r() - .5) * FRENTE.desvio, nasceu: S.t, x, y, vida, r: T.r, olha: 1, f: S.r() * 6.28, bate: 0, dor: 0, fogo: 0, rel: 1 + S.r() * 2, v: T.vel * P.v * (.85 + S.r() * .3) }, o); S.inim.push(e); return e; }
  function sorteiaTipo(S) { const m = S.c.mix, w = [m[0] * 1.5, m[1], m[2] * .4, m[3] * .4 + .15, 1.8].map((v, i) => hora(S) < TIPOS[i].em ? 0 : v); let q = S.r() * w.reduce((a, b) => a + b, 0), k = 0; while (k < 4 && (q -= w[k]) > 0) k++; return w[k] ? k : 0; }
  function cerco(S) { const n = Math.max(40, Math.min(Math.round(46 + hora(S) * .3), S.max + 40 - S.inim.length)), [w, h] = S.tela; for (let i = 0; i < n; i++) { const a = S.frente.a + i / n * 6.2832; cria(S, hora(S) > 45 && i % 3 === 0 ? 4 : 0, S.p.x + Math.cos(a) * w * .95, S.p.y + Math.sin(a) * h * .95, { surge: 1 }); } S.ev.push('cerco'); }
  function capitao(S) { const [x, y] = borda(S), e = cria(S, 3, x, y, { capitao: 1, r: 1.6, v: 2.7 }); e.vida *= 16; e.total = e.vida; S.ev.push('capitao'); }
  function chamaChefe(S) { const vida = CURVA.chefe * CURVA.dureza[Math.min(14, S.etapa)]; S.chefe = bicho.nasce(S, vida); S.inim.push(S.chefe); S.ev.push('chefe'); S.p.vida = 100; S.ajuda = { parte: 4, rel: 6 }; }        // Ren entra inteiro na luta
  // fôlego na luta do chefão: um onigiri a cada quarto de vida que ele perde, e outro de tempos em tempos se Ren está mal
  function ajuda(S, rt) {
    const e = S.chefe, p = S.p, q = S.ajuda, parte = Math.ceil(e.vida / e.total * 4); q.rel -= rt; let cai = 0;
    if (parte < q.parte) { q.parte = parte; cai = 1; } if (p.vida < FOLEGO.abaixo && q.rel <= 0 && S.itens.filter(i => i.luta).length < FOLEGO.chao) { q.rel = FOLEGO.espera; cai = 1; } if (!cai) return;
    const foge = Math.atan2(p.y - e.y, p.x - e.x); let x, y, i = 0; do { const a = foge + (S.r() - .5) * 2.6; x = p.x + Math.cos(a) * 11; y = p.y + Math.sin(a) * 9; } while (++i < 9 && S.m.solidos.some(s => Math.hypot(volta(x - s.x), volta(y - s.y)) < s.r + 1)); S.itens.push({ x, y, k: 'onigiri', luta: 1 });
  }

  function fere(S, e, dano) {
    if (e.vida <= 0 || e.modo === 'regenera' || Ch.FUJA[e.modo]) return; e.vida -= dano * poder(S); e.dor = .1; if (e.tipo === 9) e.vida = Math.max(e.vida, bicho.piso(e)); if (e.vida > 0) return;
    if (Ch.AJOELHA[e.chefe]) { e.vida = 1; e.modo = 'regenera'; e.rel = Ch.AJOELHA[e.chefe]; S.avisos = S.avisos.filter(a => !a.cai); if (e.chefe === 'mestre') S.tiros = S.tiros.filter(q => !q.mau); S.ev.push(e.chefe === 'mestre' ? 'ajoelha' : 'pescoco'); return; }        // oni não morre de dano: falta o pescoço. O Mestre também não: falta a mão de Ren
    S.abates++; S.ev.push('morte'); fx(S, 'morte', e.x, e.y, e.r, .42, { e });
    if (S.furioso <= 0 && !S.final) S.furia += 1;
    if (e.tipo === 9) { S.final = 2.6; S.finalDur = 2.6; S.caiu = { x: e.x, y: e.y, t: S.t }; S.avisos = S.avisos.filter(a => !a.cai); S.ev.push('venceu'); S.tiros = S.tiros.filter(q => !q.mau); for (let i = 0; i < 9; i++) fx(S, 'explode', e.x + (S.r() - .5) * 9, e.y + (S.r() - .5) * 7, 3 + S.r() * 3, .5 + S.r() * .6); return; }
    if (e.fogo > 0 && S.armas.fogo > 1 && S.fila.length < 24) S.fila.push([e.x, e.y, 1.5 + S.armas.fogo * .3, 6 + S.armas.fogo * 5]);
    const xp = e.capitao ? 70 : TIPOS[e.tipo].xp, rd = povo(S).redobra; if (rd && !e.filhote && !e.capitao && !S.final && S.r() < rd) S.dobras.push([e.x, e.y]);
    if (e.capitao || S.r() < .0035) S.itens.push({ x: e.x, y: e.y, k: 'onigiri' });
    // muitas almas no chão: junta com uma vizinha em vez de criar outra
    if (S.almas.length > 230) S.almas[S.r() * S.almas.length | 0].xp += xp; else S.almas.push({ x: e.x, y: e.y, xp });
  }
  function machuca(S, dano) {
    const p = S.p; if (p.inv > 0 || S.fase !== 'jogando' || S.final) return; p.vida -= dano; p.inv = S.chefe ? FOLEGO.respiro : .6; S.ev.push('dor');
    const abre = S.chefe ? 3 : 1.6; area(S, p.x, p.y, S.chefe ? 5 : 3, e => { if (e.tipo !== 9) { const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1; e.x += dx / d * abre; e.y += dy / d * abre; } });        // o golpe abre uma brecha
    if (p.vida <= 0) { p.vida = 0; S.fase = 'perdeu'; S.ev.push('perdeu'); }
  }
  function explode(S, x, y, r, dano, k) { fx(S, k || 'explode', x, y, r, .34); if (!k) S.ev.push('bum'); area(S, x, y, r, e => { fere(S, e, dano); }); }
  const tiro = (S, x, y, a, v, o) => { if (S.tiros.length < 190) S.tiros.push(Object.assign({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, t: 0, dur: 2.2 }, o)); };
  function cadeia(S, e, n, dano) { const ja = new Set([e]), pts = [e.x, e.y]; for (let i = 0, q = e; i < n; i++) { q = perto(S, q.x, q.y, 5.5, ja); if (!q) break; ja.add(q); pts.push(q.x, q.y); } if (pts.length < 4) return; for (const q of ja) if (q !== e) fere(S, q, dano); fx(S, 'cadeia', e.x, e.y, 1, .2, { pts }); S.ev.push('faisca'); }

  function sorteia(S) {
    const A = S.armas, pode = Object.keys(MELHORIAS).filter(k => { const m = MELHORIAS[k]; return k === 'cura' ? S.p.vida < 70 : A[k] < m.max && (!m.pede || A[m.pede[0]] >= m.pede[1]) && (!m.nivel || S.p.nivel >= m.nivel); }), o = [];
    const ataque = pode.filter(k => !/passo|ima|cura|forca/.test(k)); if (ataque.length) { const k = ataque[S.r() * ataque.length | 0]; o.push(k); pode.splice(pode.indexOf(k), 1); }     // sempre há uma arma na escolha
    while (o.length < 3 && pode.length) o.push(pode.splice(S.r() * pode.length | 0, 1)[0]); return o;
  }
  function aplica(S, k) { if (k === 'cura') S.p.vida = Math.min(100, S.p.vida + 50 * vale(S)); else for (let i = vale(S); i > 0 && S.armas[k] < MELHORIAS[k].max; i--) { S.armas[k]++; if (k === 'clone') S.aliados.push({ k: 'clone', x: S.p.x, y: S.p.y, t: 0 }); } }
  function escolhe(S, i) { const k = S.opcoes[i]; if (S.fase !== 'escolha' || !k) return false; aplica(S, k); S.p.inv = Math.max(S.p.inv, .8); S.fase = 'jogando'; S.opcoes = []; return true; }

  const alcance = S => S.furioso > 0 ? 1.45 : 1;
  function laminas(S) { const n = S.armas.espada, fora = n > 5 ? n >> 1 : 0, o = [], z = alcance(S), dentro = n - fora; for (let i = 0; i < n; i++) { const f = i >= dentro, a = f ? -S.giro * .75 + (i - dentro) * 6.2832 / fora : S.giro + i * 6.2832 / dentro, r = (f ? 8 + n * .05 : 5 + n * .05) * z; o.push([S.p.x + Math.cos(a) * r, S.p.y + Math.sin(a) * r, a, r, f ? -1 : 1]); } return o; }

  const corrente = (S, r) => { const a = S.rel.elo || 0; return [S.p.x + Math.cos(a - (8.5 - r) * .05) * r, S.p.y + Math.sin(a - (8.5 - r) * .05) * r, a]; };
  // poderes herdados dos chefões, cada um no seu compasso
  function poderes(S, dt) {
    const p = S.p, D = S.dons, R = S.rel, vez = (k, r, cada) => D[k] && (R[r] -= dt) <= 0 && (R[r] = cada, true);
    if (vez('espelho', 'nodachi', 1.7)) { const a = Math.atan2(p.dy, p.dx), r = 9 + D.espelho; R.lado = -(R.lado || 1); fx(S, 'nodachi', p.x, p.y, r, .34, { a, lado: R.lado }); area(S, p.x, p.y, r, e => { let q = Math.abs(Math.atan2(e.y - p.y, e.x - p.x) - a); if (q > Math.PI) q = 6.2832 - q; if (q < 1.75) fere(S, e, 50 + D.espelho * 30); }); S.ev.push('lunar'); }
    if (D.ferreiro) { R.elo = (R.elo || 0) + dt * 5.2; for (const [r, w] of [[3, 1], [5.6, 1.1], [8.5, 1.9 + D.ferreiro * .2]]) { const [x, y] = corrente(S, r); area(S, x, y, w, e => { if (S.t < (e.elo || 0)) return; e.elo = S.t + .3; e.fogo = 2.5; fere(S, e, 24 + D.ferreiro * 20); }); } }
    if (vez('mestre', 'negro', 2.6)) { const e = perto(S, p.x + p.dx * 9, p.y + p.dy * 9, 14); if (e) { const x = e.x, y = e.y, r = 5 + D.mestre * .5; area(S, x, y, r * 1.6, q => { if (q.tipo < 9) { q.x += (x - q.x) * .7; q.y += (y - q.y) * .7; } }); monta(S); explode(S, x, y, r, 60 + D.mestre * 35, 'negro'); S.ev.push('raio'); } }
    if (vez('kyubi', 'raposa', 2.4)) { for (let i = 0; i < 9; i++) tiro(S, p.x, p.y, i * .698 + S.t, 13, { raposa: 1, r: .6, k: 2, dano: 26 + D.kyubi * 16, fura: 2 + D.kyubi, ja: new Set(), dur: 3 }); S.ev.push('lunar'); }
    if (vez('umibozu', 'salto', 2.8)) { const r = 8 + D.umibozu; fx(S, 'salto', p.x, p.y, r, .5); area(S, p.x, p.y, r, e => { if (e.tipo < 9) { const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1; e.x += dx / d * 3; e.y += dy / d * 3; } fere(S, e, 34 + D.umibozu * 22); }); S.ev.push('bum'); }
    if (vez('tsuru', 'penas', 1.6)) { const n = 14 + D.tsuru * 2; for (let i = 0; i < n; i++) tiro(S, p.x, p.y, i * 6.2832 / n + S.t, 15, { pena: 1, r: .5, k: 2.2, dano: 22 + D.tsuru * 14, fura: 4, ja: new Set(), dur: 1.4 }); S.ev.push('lunar'); }
  }

  const ALCANCE = 6.4;                                          // distância em que Ren dá o golpe no pescoço
  // o fim da história: Ren não mata a sombra, estende a mão, e ela volta para ele
  function abraca(S, e) { e.vida = 0; S.final = S.finalDur = 5.2; S.lento = 1; S.tiros = S.tiros.filter(q => !q.mau); S.avisos = []; S.mao = { x: e.x, y: e.y, t: S.t }; S.ev.push('abraco', 'venceu'); }
  function decapita(S, e) { e.vida = 0; S.abates++; S.final = S.finalDur = 4.4; S.lento = 1.2; S.tiros = S.tiros.filter(q => !q.mau); S.avisos = []; S.corte = { x: e.x, y: e.y, t: S.t, d: e._d, a: Math.atan2(e.y - S.p.y, e.x - S.p.x) }; S.ev.push('decapita', 'venceu'); }
  const bicho = Ch({ fx, tiro, machuca, area, fere, explode, perto, decapita, abraca, ALCANCE });

  // a ação corre VEL vezes mais rápido; vai em pedaços pequenos para nada atravessar nada
  function passo(S, dt, ix, iy) { S.ev.length = 0; if (S.apagou || S.segura && S.chefe) return S;       // a tela apagou, ou a imagem dele se perdeu no meio da luta: tudo espera
    dt = Math.min(dt, .05); if (S.lento > 0) { S.lento -= dt; dt *= .22; } const n = Math.ceil(dt * VEL / .034) || 1; for (let i = 0; i < n && S.fase === 'jogando'; i++) tique(S, dt / n, ix, iy); if (S.fase === 'perdeu' || S.fase === 'venceu') S.furioso = 0; return S; }
  function tique(S, rt, ix, iy) {
    if (S.final) { ix = iy = 0; S.furioso = 0; }      // o chefão caiu: Ren para e baixa as armas
    const dt = rt * VEL; S.t += rt; const p = S.p, c = S.c, A = S.armas, R = S.rel, n0 = Math.hypot(ix, iy); if (n0 > 1) { ix /= n0; iy /= n0; }
    // a câmera se afasta com o tempo; na luta final chega um pouco mais perto
    S.visao += ((S.chefe ? S.chefe.r > 5 ? 74 : 61 : 46 + Math.min(1, hora(S) / 260) * 26) - S.visao) * Math.min(1, rt * .8);
    const pocaLenta = c.jogada === 'lodo' || c.jogada === 'mare', vel = 7 * (1 + A.passo * .1) * (pocaLenta && naPoca(S, p.x, p.y) ? .55 : 1), pega = c.jogada === 'gelo' ? 3.6 : 16;
    p.vx += (ix * vel - p.vx) * Math.min(1, pega * dt); p.vy += (iy * vel - p.vy) * Math.min(1, pega * dt); if (n0 > .2) { p.dx = ix; p.dy = iy; }
    if (c.jogada === 'vento') { const a = S.t * .35; S.vento = [Math.cos(a) * 1.9, Math.sin(a * 1.3) * 1.3]; }
    p.x += (p.vx + S.vento[0]) * dt; p.y += (p.vy + S.vento[1]) * dt; for (const q of S.m.solidos) { const dx = volta(p.x - q.x), dy = volta(p.y - q.y), d = Math.hypot(dx, dy) || .01, m = q.r + .4; if (d < m) { p.x += dx / d * (m - d); p.y += dy / d * (m - d); } }
    p.inv -= rt; p.anda += Math.hypot(p.vx, p.vy) * dt; if (Math.abs(ix) > .1) p.olha = Math.sign(ix);
    // fúria: enche matando e dispara sozinha
    if (S.furioso > 0) S.furioso -= rt; else if (S.furia >= FURIA) { S.furia = 0; S.furioso = 7; S.ev.push('furia'); }
    // chegada da horda
    if (!S.final) {
      viraFrente(S); const falta = alvo(S) - S.inim.length; R.nasce += dt * Math.min(10 + hora(S) * CURVA.ritmo, Math.max(0, falta) * 1.2 + 2); while (R.nasce >= 1) { R.nasce--; if (S.inim.length < alvo(S)) cria(S, sorteiaTipo(S), ...borda(S)); }
      if (!S.chefe) { if ((R.cerco -= rt) <= 0) { R.cerco = 24; cerco(S); } if ((R.capitao -= rt) <= 0) { R.capitao = 40; capitao(S); } if (S.t >= TEMPO_CHEFE && !S.segura) chamaChefe(S); } else if (S.chefe.vida > 0) ajuda(S, rt);
    }
    monta(S);
    if (c.jogada === 'raio' && !S.final && (R.ceu -= rt) <= 0) { R.ceu = 1.3; const e = S.inim[S.r() * S.inim.length | 0], q = S.r() < .14 || !e ? p : e; S.avisos.push({ x: q.x + S.r() * 2 - 1, y: q.y + S.r() * 2 - 1, r: 3.2, t: 0, dur: 1.1, raio: 1 }); }
    if (c.jogada === 'jatos' && !S.final && (R.jato -= rt) <= 0) { R.jato = 2.6; const b = S.r() * 6.28, x = p.x + p.vx * .5 + (S.r() - .5) * 16, y = p.y + p.vy * .5 + (S.r() - .5) * 10; for (let i = -2; i < 3; i++) S.avisos.push({ x: x + Math.cos(b) * i * 4.2, y: y + Math.sin(b) * i * 4.2, r: 2.4, t: 0, dur: 1.15 + (i + 2) * .1, cai: 'fogo', dano: 7, jato: 1 }); }
    for (const a of S.avisos) if ((a.t += rt) >= a.dur && a.raio) { explode(S, a.x, a.y, a.r, 40, 'raio'); S.ev.push('raio'); if (Math.hypot(p.x - a.x, p.y - a.y) < a.r) machuca(S, 7); }
    for (const a of S.avisos) if (a.t >= a.dur) { if (a.cai) bicho.cai(S, a); else if (a.amigo) explode(S, a.x, a.y, a.r, a.amigo); }
    S.avisos = S.avisos.filter(a => a.t < a.dur);
    // inimigos: correm até você e se empurram para não virar um bolo só
    const [tw, th] = S.tela; R.mau -= rt;
    for (const e of S.inim) {
      if (e.vida <= 0) continue; let dx = p.x - e.x, dy = p.y - e.y; const d = Math.hypot(dx, dy) || 1; e.f += dt * 5; e.bate -= dt; e.dor -= rt; if (Math.abs(dx) > .3) e.olha = Math.sign(dx);
      if (e.fogo > 0) { e.fogo -= dt; e.brasa = (e.brasa || 0) - dt; if (e.brasa <= 0) { e.brasa = .4; fere(S, e, (3 + A.fogo * 3) * (e.tipo === 9 ? 2 : 1)); if (e.vida <= 0) continue; } }
      if (e.tipo === 9) bicho.age(S, e, rt, dx, dy, d);
      else {
        if (Math.abs(dx) > tw + 14 || Math.abs(dy) > th + 14) { [e.x, e.y] = borda(S); e.ux = undefined; continue; }
        let v = e.v, s = 1; if (e.preso > 0) { e.preso -= rt; v = 0; } if (e.surge && S.t - e.nasceu < .6) v = 0;
        // de longe cada um vem por um caminho; só fecham em você quando chegam perto
        if (e.desvio && d > 6) { const z = e.desvio * Math.min(1, (d - 6) / 14); [dx, dy] = [dx - dy * z, dy + dx * z]; }
        const PV = povo(S); if (e.tipo === 1 || PV.zig && d > 3) { const z = Math.sin(e.f * .5) * (PV.zig || .6); [dx, dy] = [dx - dy * z, dy + dx * z]; }
        if (e.tipo === 2 && d < 11) { s = d < 7 ? -.6 : 0; if ((e.rel -= rt) <= 0 && R.mau <= 0) { e.rel = 5; R.mau = Math.max(.9, 1.7 - hora(S) / 400); tiro(S, e.x, e.y, Math.atan2(dy, dx), 7.5, { mau: 1, r: .32, dano: 7, dur: 2.6 }); } }       // poucos tiros: um arremessador por vez
        if (PV.lado && e.tipo === 1 && d > 5) { const z = e.desvio < 0 ? -1.3 : 1.3; [dx, dy] = [dx - dy * z, dy + dx * z]; const n = d / Math.hypot(dx, dy); dx *= n; dy *= n; }
        if (PV.tranco) v *= Math.sin(e.f * .9) > -.25 ? 1.45 : .15; if (PV.bote && e.tipo !== 3 && !e.capitao) { if (e.pula > 0) { e.pula -= rt; v *= 2.1; } else if (d > 5 && d < 11 && (e.arma = (e.arma ?? S.r() * 5) - rt) <= 0) { e.arma = 4 + S.r() * 4; e.pula = .38; e.ux = dx / d; e.uy = dy / d; } }
        if (pocaLenta && naPoca(S, e.x, e.y)) v *= .55;
        // embalo: eles demoram a fazer a curva, então uma mudança de direção deixa a massa passar
        const g = Math.min(1, GIRO[e.tipo] * povo(S).giro * dt); if (e.ux === undefined) { e.ux = dx / d; e.uy = dy / d; } e.ux += (dx / d - e.ux) * g; e.uy += (dy / d - e.uy) * g;
        if (PV.imita && d > 2 && d < 16) { const n = PV.imita * dt; e.x -= p.vx * n; e.y -= p.vy * n; }
        const ox = e.x, oy = e.y; e.x += (e.ux * v * s + S.vento[0] * .6) * dt; e.y += (e.uy * v * s + S.vento[1] * .6) * dt;
        for (let k = 0; k < 2; k++) { const l = S.grade.get(k ? chave(ox + (ox / CEL - Math.floor(ox / CEL) < .5 ? -CEL : CEL) * (e.f & 1), oy + (oy / CEL - Math.floor(oy / CEL) < .5 ? -CEL : CEL) * (e.f & 1 ^ 1)) : chave(ox, oy)); if (!l) continue; const i0 = S.r() * l.length | 0; for (let i = 0; i < 7 && i < l.length; i++) { const o = l[(i0 + i) % l.length]; if (o === e) continue; const ax = e.x - o.x, ay = e.y - o.y, m = (e.r + o.r) * 1.45, q2 = ax * ax + ay * ay; if (q2 < m * m) { const q = Math.sqrt(q2) || .01, f = (m - q) * .4; e.x += ax / q * f; e.y += ay / q * f; } } }
      }
      if (d < e.r + .4 && e.modo !== 'regenera' && !Ch.FUJA[e.modo] && !(e.preso > 0) && e.vida > 0) machuca(S, e.tipo === 9 ? 14 : TIPOS[e.tipo].dano + (e.capitao ? 6 : 0));
      if (S.final && e.tipo !== 9 && d < ((S.finalDur || 1.9) - S.final - (S.corte || S.mao ? 1.7 : 0)) * 30) { e.vida = 0; if (S.corte) e.fogo = 9; S.abates++; fx(S, 'morte', e.x, e.y, e.r, .5, { e }); }
    }
    monta(S);
    if (!S.final) {
    // espadas
    S.giro += dt * (2.5 + A.espada * .08) * (S.furioso > 0 ? 1.7 : 1); R.cadeia -= dt; const zl = alcance(S);
    for (const [x, y] of laminas(S)) area(S, x, y, 1.25 * zl, e => { if (e.bate > 0) return; e.bate = .24; if (A.fogo) e.fogo = 2.5; fere(S, e, 6 + A.espada * 1.5); S.ev.push('corte'); if (A.trovao && R.cadeia <= 0) { R.cadeia = .34 - A.trovao * .08; cadeia(S, e, 2 + A.trovao * 2, 10 + A.trovao * 8); } if (e.tipo < 9 && e.tipo !== 3) { const d = Math.hypot(e.x - p.x, e.y - p.y) || 1; e.x += (e.x - p.x) / d * .5; e.y += (e.y - p.y) / d * .5; } });
    // armas que disparam sozinhas; na fúria, bem mais rápido
    const fu = S.furioso > 0 ? 1.8 : 1, da = dt * fu, dg = rt * 1.8 * fu; poderes(S, rt * fu); bicho.poderes(S, rt * fu);      // golpes grandes num compasso que dá para ver
    // S.lance conta os arremessos e guarda o compasso: é ele que move os braços de Ren. Sem ninguém perto, ele lança para onde anda
    const mira = () => { const e = perto(S, p.x, p.y, 16); return e ? Math.atan2(e.y - p.y, e.x - p.x) : Math.atan2(p.dy, p.dx); }, lc = S.lance;
    if (A.shuriken) { R.shuriken -= da; if (!lc.pronto && R.shuriken < lc.dura * .45) { lc.pronto = true; lc.mira = mira(); }
      if (R.shuriken <= 0) { const a = mira(); R.shuriken = .95 - A.shuriken * .055; lc.n++; lc.a = lc.mira = a; lc.dura = R.shuriken; lc.pronto = false; const roda = A.shuriken > 5 && ++R.giros % 3 === 0, n = roda ? A.shuriken * 2 : A.shuriken; for (let i = 0; i < n; i++) tiro(S, p.x, p.y, roda ? a + i * 6.2832 / n : a + (i - (n - 1) / 2) * .17, 17, { r: .5, dano: 8 + A.shuriken * 2, fura: 1 + (A.shuriken >> 1), bomba: A.bomba, ja: new Set(), dur: 1.6 }); } }
    if (A.lunar && (R.lunar -= da) <= 0) { R.lunar = 1.7 - A.lunar * .14; const a = Math.atan2(p.dy, p.dx); for (const q of A.lunar > 3 ? [0, Math.PI] : [0]) tiro(S, p.x, p.y, a + q, 17, { lunar: 1, k: 2, r: 1.7 + A.lunar * .32, dano: 12 + A.lunar * 7, fura: 999, ja: new Set(), dur: 1.5 }); S.ev.push('lunar'); }
    if (A.raio && (R.raio -= dg) <= 0 && S.inim.length) { R.raio = 1.5 - A.raio * .1; for (let i = 0; i < 1 + Math.round(A.raio * 1.4); i++) { let e, t = 0; do e = S.inim[S.r() * S.inim.length | 0]; while ((e.vida <= 0 || Math.abs(e.x - p.x) > tw || Math.abs(e.y - p.y) > th) && ++t < 8); if (t < 8) explode(S, e.x, e.y, 1.7 + A.raio * .12, 34 + A.raio * 10, 'raio'); } S.ev.push('raio'); }
    if (A.kunai && (R.kunai -= dg) <= 0) { R.kunai = 3.1 - A.kunai * .25; const n = 6 + A.kunai * 2, a = S.r() * 6; for (let i = 0; i < n; i++) tiro(S, p.x, p.y, a + i * 6.2832 / n, 13, { r: .45, k: 2, dano: 20 + A.kunai * 10, bum: 1.8 + A.kunai * .18, dur: .95 }); }
    // clones das sombras
    S.aliados.forEach((a, i) => { a.alvo = a.alvo && a.alvo.vida > 0 && (a.muda -= dt) > 0 ? a.alvo : (a.muda = 1.2, perto(S, p.x + Math.cos(i * 2.4) * 5, p.y + Math.sin(i * 2.4) * 5, 6)); const e = a.alvo, q = i * 2.4 + S.t * .6, tx = e ? e.x : p.x + Math.cos(q) * 3.5, ty = e ? e.y : p.y + Math.sin(q) * 3.5, d = Math.hypot(tx - a.x, ty - a.y); if (d > 25) { a.x = p.x; a.y = p.y; } else if (d > .5) { const v = Math.min(13, d * 6); a.x += (tx - a.x) / d * v * dt; a.y += (ty - a.y) / d * v * dt; a.olha = Math.sign(tx - a.x) || 1; } if ((a.t -= da) <= 0 && e && d < 2.2) { a.t = .5; explode(S, a.x, a.y, a.k === 'liberto' ? 3 : 2.4, (14 + p.nivel) * (a.k === 'liberto' ? 2.2 : 1), 'golpe'); } });
    }
    // tiros
    for (const q of S.tiros) {
      const kt = rt * (q.k || (q.mau ? 1.6 : VEL)); q.t += kt; if (q.raposa && q.t > .35) { if (!q.alvo || q.alvo.vida <= 0 || q.ja.has(q.alvo)) q.alvo = perto(S, q.x, q.y, 12, q.ja); if (q.alvo) { const a = Math.atan2(q.alvo.y - q.y, q.alvo.x - q.x); q.vx += (Math.cos(a) * 17 - q.vx) * .16; q.vy += (Math.sin(a) * 17 - q.vy) * .16; q.a = Math.atan2(q.vy, q.vx); } } if (q.curva) { const c = Math.cos(q.curva * rt), n = Math.sin(q.curva * rt); [q.vx, q.vy] = [q.vx * c - q.vy * n, q.vx * n + q.vy * c]; q.a = Math.atan2(q.vy, q.vx); } if (q.segue && q.t < 2.4) { const v = Math.hypot(q.vx, q.vy), d = Ch.dif(Math.atan2(p.y - q.y, p.x - q.x), q.a); q.a += Math.max(-q.segue * rt, Math.min(q.segue * rt, d)); q.vx = Math.cos(q.a) * v; q.vy = Math.sin(q.a) * v; } if (q.retorna) { const b = q.retorna, dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy) || 1; q.vx += dx / d * 19 * kt; q.vy += dy / d * 19 * kt; if (q.t > 1 && d < 3) q.t = 9; }
      q.x += q.vx * kt; q.y += q.vy * kt;
      if (q.mau) { if (Math.hypot(q.x - p.x, q.y - p.y) < q.r + .35) { machuca(S, q.dano); q.t = 9; } continue; }
      if (q.bum && q.t >= q.dur) { explode(S, q.x, q.y, q.bum, q.dano); continue; }
      area(S, q.x, q.y, q.r, e => { if (q.bum) { explode(S, q.x, q.y, q.bum, q.dano); S.ev.push('bum'); q.t = 9; return false; } if (q.ja.has(e)) return; q.ja.add(e); fere(S, e, q.dano); if (q.bomba) { S.fila.push([q.x, q.y, 1.3 + q.bomba * .35, 6 + q.bomba * 6]); S.ev.push('bum'); } if (q.fura-- <= 0) { q.t = 9; return false; } });
    }
    S.tiros = S.tiros.filter(q => q.t < q.dur); for (const q of S.fila.splice(0, 14)) explode(S, ...q); S.inim = S.inim.filter(e => e.vida > 0);
    for (const [x, y] of S.dobras.splice(0)) if (S.inim.length < S.max) { const e = cria(S, 1, x, y, { filhote: 1, r: .4 }); e.vida *= .35; e.v *= 1.15; }
    // almas, comida e nível
    const ima = 3.4 + A.ima * 1.6;
    for (const a of S.almas) { const dx = p.x - a.x, dy = p.y - a.y, d = Math.hypot(dx, dy) || 1; if (d < ima || a.vem) { a.vem = 1; const v = Math.min(d, 19 * dt); a.x += dx / d * v; a.y += dy / d * v; } if (d < .7) { p.xp += a.xp; a.foi = 1; if (!S.final) S.ev.push('alma'); } else if (d > 70) a.foi = 1; }
    S.almas = S.almas.filter(a => !a.foi); S.itens = S.itens.filter(i => { if (Math.hypot(i.x - p.x, i.y - p.y) > 1.4) return true; p.vida = Math.min(100, p.vida + 25); S.ev.push('nivel'); return false; });
    for (const f of S.fx) f.t += rt; S.fx = S.fx.filter(f => f.t < f.dur);
    if (S.final && (S.final -= rt) <= 0) { S.final = 0; S.fase = 'venceu'; return S; }
    if (S.fase === 'jogando' && !S.final && p.xp >= precisa(p.nivel) && S.t - S.subiu >= PAUSA(p.nivel)) { p.xp = Math.min(p.xp - precisa(p.nivel), precisa(p.nivel + 1) * .6); p.nivel++; S.subiu = S.t; S.opcoes = sorteia(S); if (S.opcoes.length) { S.fase = 'escolha'; S.ev.push('nivel'); } }
    return S;
  }
  // só para o protótipo: pula tempo e escolhe melhorias sozinho, para ver o auge da fase sem esperar
  // o que anunciar neste instante sobre a chegada do chefão: 1 minuto, 30 segundos e a contagem dos 10 finais. Cada aviso sai uma vez
  function vemChefe(S) { if (S.chefe || S.final) return ''; const f = Math.ceil(TEMPO_CHEFE - S.t); if (f === S.falta) return ''; S.falta = f; return f === 60 ? 'Falta 1 minuto para o chefe aparecer!' : f === 30 ? 'Faltam 30 segundos para o chefe!' : f > 0 && f <= 10 ? f + 's' : ''; }
  function adianta(S, seg) { const antes = S.t; S.t = Math.min(TEMPO_CHEFE - 1, S.t + seg); const n = Math.round((S.t - antes) / 9); for (let i = 0; i < n; i++) { S.p.nivel++; const o = sorteia(S); if (o.length) aplica(S, o[0]); } S.p.vida = 100; S.p.xp = 0; S.subiu = S.t; if (S.fase === 'escolha') { S.fase = 'jogando'; S.opcoes = []; } }
  // a próxima fase começa com metade da força, para voltar a crescer; nunca abaixo de um mínimo, para ninguém ficar preso
  const MINIMO = n => ({ espada: Math.min(5, 2 + (n >> 1)), shuriken: Math.min(3, 1 + (n >> 2)), lunar: n > 2 ? 1 : 0, raio: n > 4 ? 1 : 0, kunai: n > 7 ? 1 : 0, forca: Math.min(3, n >> 2) });
  function entrada(n, armas = {}) { const o = Object.fromEntries(Object.entries(armas).filter(([k]) => k !== 'clone' && k !== 'cura')); if (n) for (const [k, v] of Object.entries(MINIMO(n))) o[k] = Math.max(o[k] || 0, v); return o; }
  const leva = S => ({ etapa: S.etapa + 1, armas: entrada(S.etapa + 1, Object.fromEntries(Object.entries(S.armas).map(([k, v]) => [k, k === 'espada' ? Math.max(2, v >> 1) : v >> 1]))), dons: Object.assign({}, S.dons, { [S.c.chefe]: Math.min(NIVEL_DOM, (S.dons[S.c.chefe] || 0) + 1) }) });
  // progresso salvo: conserta o que vier torto do armazenamento
  // no celular a câmera chega mais perto; com o chefão, um pouco menos, para o golpe dele caber na tela; o gigante, com o celular deitado, só cabe na distância normal
  const zoom = (w, h, toque, chefe) => toque && Math.min(w, h) <= 600 ? !chefe ? 1.3 : chefe.r > 5 && w > h ? 1 : 1.2 : 1;
  function jornada(v) { const o = v && typeof v === 'object' ? v : {}, num = (x, m) => Math.max(0, Math.min(m, Math.floor(+x) || 0)), limpa = (q, f) => Object.fromEntries(Object.entries(q && typeof q === 'object' ? q : {}).map(([k, x]) => [k, f(k, x)]).filter(e => e[1])), dons = limpa(o.dons, (k, x) => Object.hasOwn(DONS, k) && num(x, NIVEL_DOM)); return { fase: num(o.fase, 15), dons, usa: (Array.isArray(o.usa) ? [...new Set(o.usa)] : []).filter(k => dons[k]).slice(0, LEVA), armas: limpa(o.armas, (k, x) => /^(\d|1[0-4])$/.test(k) && limpa(x, (a, n) => Object.hasOwn(MELHORIAS, a) && num(n, MELHORIAS[a].max))), rec: limpa(o.rec, (k, x) => /^[a-z]{3,12}$/.test(k) && +x > 0 && +x), final: o.final ? 1 : 0, secreto: o.secreto ? 1 : 0, vez: num(o.vez, 1e6) }; }
  // junta o progresso do aparelho com o da conta: fica sempre o mais adiantado de cada coisa. vez = quantas vezes a pessoa apagou o progresso: quem apagou por último manda. tudo = quem tem todas as fases abertas
  function junta(a, b, tudo) { let x = jornada(a), y = jornada(b); if (x.vez > y.vez) y = jornada({ vez: x.vez }); else if (y.vez > x.vez) x = jornada({ vez: y.vez }); const [m, o] = y.fase > x.fase ? [y, x] : [x, y], soma = l => Object.values(l || {}).reduce((p, q) => p + q, 0), une = (k, f) => { const r = { ...o[k] }; for (const i in m[k]) r[i] = i in r ? f(m[k][i], r[i]) : m[k][i]; return r; }; return jornada({ vez: x.vez, fase: tudo ? 15 : m.fase, final: tudo || x.final || y.final, secreto: x.secreto || y.secreto, usa: m.usa.length ? m.usa : o.usa, dons: une('dons', Math.max), rec: une('rec', Math.min), armas: une('armas', (p, q) => soma(q) > soma(p) ? q : p) }); }
  function vence(J, S, secreto) { const n = S.c.n, k = S.c.chefe, l = leva(S), soma = a => Object.values(a || {}).reduce((x, y) => x + y, 0); if (!J.dons[k] && J.usa.length < LEVA) J.usa.push(k); J.dons[k] = Math.min(NIVEL_DOM, (J.dons[k] || 0) + 1); if (n < 14 && soma(l.armas) > soma(J.armas[n + 1])) J.armas[n + 1] = l.armas; J.rec[S.c.id] = Math.min(J.rec[S.c.id] || 1e9, S.t); if (n < 15) J.fase = Math.max(J.fase, n + 1); if (n === 14) { J.final = 1; if (secreto) J.secreto = 1; } return J; }
  // o que Ren tem, o que leva e como entra na fase n. No modo de teste ele tem tudo e, sem escolher, leva os poderes dos cinco chefões anteriores
  const ORDEM = Object.keys(Ch.CHEFES), temPoder = (J, teste) => teste ? Object.assign(Object.fromEntries(ORDEM.map(k => [k, 1])), J.dons) : J.dons;
  const usaPoder = (J, n, teste, escolha) => (teste ? escolha || ORDEM.slice(Math.max(0, Math.min(n, 15) - LEVA), Math.min(n, 15)) : J.usa).filter(k => temPoder(J, teste)[k]);
  const carga = (J, n, teste, escolha) => ({ etapa: Math.min(n, 14), armas: entrada(Math.min(n, 14), J.armas[n]), dons: Object.fromEntries(usaPoder(J, n, teste, escolha).map(k => [k, temPoder(J, teste)[k]])) });
  const api = { zoom, L, ORDEM, temPoder, usaPoder, carga, jornada, junta, vence, FOLEGO, CURVA, FRENTE, POVO, borda, VEL, FURIA, DONS, NIVEL_DOM, LEVA, entrada, ALCANCE, area, Ch, CHEFES: Ch.CHEFES, droneEm: bicho.droneEm, corrente, poderes: (S, dt) => { poderes(S, dt); bicho.poderes(S, dt); }, forca, TIPOS, MELHORIAS, TEMPO_CHEFE, vemChefe, volta, rng, semente, mundo, novo, passo, escolhe, laminas, adianta, leva, precisa, hora, vale, barra, naPoca, fere, machuca, chamaChefe, cerco, capitao, alcance };
  g.Logica = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
