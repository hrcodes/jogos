/* Personagens com volume: um esqueleto em 3 eixos (frente, lado, altura) que gira e é pintado em 2D.
   Assim o mesmo ninja aparece de frente, de costas e de lado, com a corrida certa em cada direção. */
(function (g) {
  const PI = Math.PI, LUZ = [-.5, -.86], cache = new Map();
  // clareia (q > 0) ou escurece (q < 0) uma cor #rrggbb
  const tom = (h, q) => { q = Math.round(q * 50) / 50; const k = h + q; let v = cache.get(k); if (!v) cache.set(k, v = '#' + [1, 3, 5].map(i => { const n = parseInt(h.slice(i, i + 2), 16); return Math.max(0, Math.min(255, Math.round(q > 0 ? n + (255 - n) * q : n * (1 + q)))).toString(16).padStart(2, '0'); }).join('')); return v; };
  const soma = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], meio = (a, b, k = .5) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  // f = para onde ele olha, s = lado, u = altura. A câmera vê de cima, a 30 graus
  const proj = (fi, f, s, u) => { const c = Math.cos(fi), n = Math.sin(fi), y = f * n + s * c; return [f * c - s * n, y * .5 - u * .87, y * .87 + u * .5]; };

  function mesa(c, fi) {
    let T = null, kf = 1; const L = [], P = p => { if (T) p = T(p); return proj(fi, p[0], p[1], p[2]); }, fr = f => f > 0 ? f * kf : f;
    const b = {
      P,
      // daqui em diante, tudo passa por f; k = quanto o que está pintado na frente do corpo ainda aparece (0 = ele está de bruços)
      vira(f, k = 1) { T = f; kf = k; },
      // osso roliço: do ponto p (raio r) ao ponto q (raio s)
      osso(p, r, q, s, cor, frente = 0) { const A = P(p), B = P(q); L.push([(A[2] + B[2]) / 2 + fr(frente), () => {
        const a = Math.atan2(B[1] - A[1], B[0] - A[0]); let nx = -Math.sin(a), ny = Math.cos(a); if (nx * LUZ[0] + ny * LUZ[1] < 0) { nx = -nx; ny = -ny; } const m = Math.max(r, s), x = (A[0] + B[0]) / 2, y = (A[1] + B[1]) / 2, k = c.createLinearGradient(x + nx * m, y + ny * m, x - nx * m, y - ny * m);
        k.addColorStop(0, tom(cor, .26)); k.addColorStop(.3, tom(cor, .02)); k.addColorStop(1, tom(cor, -.62)); c.fillStyle = k; c.beginPath(); c.arc(A[0], A[1], r, a + PI / 2, a + PI * 1.5); c.arc(B[0], B[1], s, a - PI / 2, a + PI / 2); c.closePath(); c.fill(); }]); },
      bola(p, r, cor, frente = 0, ry = r) { const A = P(p); L.push([A[2] + fr(frente), () => { const k = c.createRadialGradient(A[0] - r * .35, A[1] - ry * .45, r * .05, A[0], A[1], r * 1.1); k.addColorStop(0, tom(cor, .34)); k.addColorStop(.45, tom(cor, .02)); k.addColorStop(1, tom(cor, -.55)); c.fillStyle = k; c.beginPath(); c.ellipse(A[0], A[1], r, ry, 0, 0, PI * 2); c.fill(); }]); },
      // placa: some se estiver virada para trás ("um lado só"), e clareia conforme encara a luz
      placa(pts, cor, o = {}) { const Q = pts.map(P); let d = 0, ar = 0; Q.forEach((q, i) => { const w = Q[(i + 1) % Q.length]; d += q[2]; ar += q[0] * w[1] - w[0] * q[1]; }); const v1 = [Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]], brilho = o.fixo ? 0 : .26 * Math.cos(Math.atan2(v1[1], v1[0]) * 2) - .06;
        L.push([d / Q.length + fr(o.frente || 0), () => { c.fillStyle = tom(o.avesso && ar < 0 ? o.avesso : cor, brilho); c.beginPath(); for (const q of Q) c.lineTo(q[0], q[1]); c.closePath(); c.fill(); if (o.fio) { c.strokeStyle = o.fio === 1 ? c.fillStyle : o.fio; c.lineWidth = o.lf || .035; c.lineJoin = 'round'; c.stroke(); } }]); },
      // lâmina: sai de p na direção d, com curva, fio claro e guarda
      lamina(p, d, l, o = {}) { const A = P(p), B = P(soma(p, d, l)), M = (A[2] + B[2]) / 2 + (o.frente || 0), dx = B[0] - A[0], dy = B[1] - A[1], t = Math.hypot(dx, dy) || .01, ux = dx / t, uy = dy / t, lado = o.lado || 1, nx = -uy * lado, ny = ux * lado, w = o.w || .075, cv = t * .09;
        L.push([M, () => { const X = (q, n) => [A[0] + ux * t * q + nx * n, A[1] + uy * t * q + ny * n], lin = (cor, ls) => { c.fillStyle = cor; c.beginPath(); for (const [q, n] of ls) c.lineTo(...X(q, n)); c.closePath(); c.fill(); }, cu = q => -cv * 4 * q * (1 - q) * .8 + cv * q * q;
          c.strokeStyle = '#0c080c'; c.lineWidth = w * 1.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(...X(-.17 / t * 1.6, 0)); c.lineTo(...X(.02, 0)); c.stroke(); const a = [], f = []; for (let i = 0; i <= 8; i++) { const q = .04 + i / 8 * .96, z = i > 6 ? (8 - i) / 2 : 1; a.push([q, cu(q) - w * z]); f.unshift([q, cu(q) + w * .9 * z]); }
          const gr = c.createLinearGradient(...X(0, -w), ...X(0, w)); gr.addColorStop(0, o.cor || '#6d7689'); gr.addColorStop(.5, o.cor || '#aeb8c9'); gr.addColorStop(1, '#ffffff'); lin('#0c080c', [...a.map(([q, n]) => [q, n - .025]), ...f.map(([q, n]) => [q, n + .02])]); lin(gr, [...a, ...f]); c.strokeStyle = o.guarda || '#c9983a'; c.lineWidth = .06; c.beginPath(); c.moveTo(...X(.035, -w * 1.9)); c.lineTo(...X(.035, w * 1.9)); c.stroke(); }]); },
      // pano: linhas de pontos do ombro para a barra
      pano(ls, cor, avesso, o = {}) { for (let i = 0; i + 1 < ls.length; i++) for (let j = 0; j + 1 < ls[i].length; j++) b.placa([ls[i][j], ls[i][j + 1], ls[i + 1][j + 1], ls[i + 1][j]], j % 2 ? cor : tom(cor, .1), Object.assign({ avesso, fio: 1, lf: .02 }, o)); },
      fecha() { L.sort((a, z) => a[0] - z[0]); for (const l of L) l[1](); L.length = 0; },
    };
    return b;
  }

  // Ren segue a arte de referência, arte/ren-referencia.png: quimono azul-noite, gola branca, coque com fita branca e cabelo comprido solto
  const REN = { base: '#50558f', couro: '#3f4377', aco: '#626aa8', capa: '#1b1b33', forro: '#4a4d7c', faixa: '#c4161c', ouro: '#8f93bd', pele: '#ffdcc0', cabelo: '#201f40', brilho: '#5c64ab', gola: '#ffffff', fita: '#ffffff', olho: '#ffffff', iris: '#120b10', mascara: '#2b2430' };
  // na fúria: armadura de samurai vermelha e dourada, do mesmo tamanho dele
  const FURIA = { furia: 1, base: '#4a0d10', couro: '#8e1418', aco: '#e8201a', capa: '#a8141a', forro: '#ffb52e', faixa: '#ffc93c', ouro: '#ffd75a', mascara: '#8e1418' };
  // pernas em corrida (q de 0 a 1) ou firmes no chão; devolve o balanço do corpo
  function pernas(b, q, corre, o) {
    const a0 = q * PI * 2, sobe = corre ? Math.abs(Math.sin(a0)) * .1 : 0, H = o.alt + sobe, passo = o.passo;
    for (const s of [-1, 1]) {
      const a = a0 + (s > 0 ? 0 : PI), k = Math.max(0, Math.cos(a)), pe = corre ? [Math.sin(a) * passo - .06, s * o.larg * .8, k * .44 + .09] : [s * .2 + .04, s * o.larg * 1.75, .09], quadril = [0, s * o.larg * .85, H], j = meio(quadril, pe), joelho = [j[0] + (corre ? .17 + k * .2 : .12), j[1] + s * .03, j[2] + .05 + k * .1];
      b.osso(quadril, o.r, joelho, o.r * .78, o.cor); b.osso(joelho, o.r * .74, pe, o.r * .5, o.canela); const ponta = corre && k < .2 && Math.sin(a) < -.3 ? [.15, 0, -.08] : [.24, 0, k * .08 - .02]; b.osso(pe, o.r * .56, soma(pe, ponta), o.r * .42, o.bota || o.cor);
      if (o.placa) { b.osso(soma(meio(joelho, pe, .16), [.08, 0, 0]), o.r * .5, soma(meio(joelho, pe, .72), [.05, 0, 0]), o.r * .36, o.placa, .06); b.bola(soma(joelho, [.07, 0, .02]), o.r * .56, o.joelho || o.placa, .08); }
      else if (o.tira) for (const z of [.35, .65]) b.osso(soma(meio(joelho, pe, z), [0, -.05, 0]), o.r * .6, soma(meio(joelho, pe, z), [0, .05, 0]), o.r * .6, o.tira, .02);
    }
    return sobe;
  }
  // REN: quimono, cabelo comprido ao vento e duas katanas; na fúria, armadura. "sil" pinta em silhueta (para a história)
  function ren(c, fi, q, corre, pal) {
    const C = Object.assign({}, REN, pal), b = mesa(c, fi), a = q * PI * 2, z = C.queda !== undefined ? cai(b, C) : pernas(b, q, corre, C.furia ? { alt: 1.08, passo: .78, larg: .2, r: .185, cor: C.base, canela: C.couro, placa: C.aco, joelho: C.ouro, bota: C.capa } : { alt: 1.08, passo: .78, larg: .2, r: .215, cor: C.base, canela: C.couro, bota: C.capa }), tr = corre ? .4 : .1, gi = corre ? Math.sin(a) * .16 : 0;
    const peito = [tr * .72, 0, 1.72 + z], cab = [tr + .16, 0, 2.27 + z - (corre ? .05 : 0)];
    b.osso([0, -.13, 1.1 + z], .23, [0, .13, 1.1 + z], .23, C.base); b.osso([.02, 0, 1.16 + z], .25, peito, .33, C.base);
    b.osso([peito[0], -.2, peito[2] + .02], .29, [peito[0], .2, peito[2] + .02], .29, C.couro, .02);
    if (!C.furia) quimono(b, peito, z, a, corre, C);
    else for (const s of [-1, 1]) { b.placa([[peito[0] + .31, s * .02, 1.93 + z], [peito[0] + .22, s * .3, 1.9 + z], [peito[0] + .2, s * .25, 1.6 + z], [peito[0] + .3, s * .02, 1.5 + z]], C.aco, { fio: C.capa, frente: .1 }); b.placa([[peito[0] + .3, s * .02, 1.5 + z], [peito[0] + .2, s * .25, 1.58 + z], [peito[0] + .12, s * .2, 1.33 + z], [peito[0] + .2, s * .02, 1.28 + z]], C.couro, { fio: C.ouro, lf: .02, frente: .1 }); }
    b.osso([.03, -.16, 1.2 + z], .255, [.03, .16, 1.2 + z], .255, C.faixa, .03);
    // saiote de placas
    if (C.furia) for (let i = 0; i < 8; i++) { const w = i / 8 * PI * 2, w2 = w + .7, o = corre ? Math.sin(a + i) * .05 - .1 * Math.cos(w) : 0, r1 = .27, r2 = .42; b.placa([[Math.cos(w) * r1, Math.sin(w) * r1, 1.13 + z], [Math.cos(w2) * r1, Math.sin(w2) * r1, 1.13 + z], [Math.cos(w2) * r2 + o, Math.sin(w2) * r2, .74 + z], [Math.cos(w) * r2 + o, Math.sin(w) * r2, .74 + z]], i % 2 ? C.couro : C.aco, { fio: C.faixa, lf: .03 }); }
    for (const s of [-1, 1]) {
      if (C.solto) { const x = peito[0] - s * gi; b.osso([x, s * .36, 1.97 + z], .2, [x, s * .62, 1.78 + z], .17, C.furia ? C.aco : C.base, .08); if (C.furia) b.osso([x, s * .52, 1.84 + z], .165, [x, s * .72, 1.62 + z], .13, C.faixa, .05); continue; }      // no jogo os braços são desenhados à parte, ver "bracos"
      const o = [peito[0] - s * gi, s * .44, 1.86 + z], cot = corre ? [o[0] - .34 + s * gi * .6, s * .66, 1.55 + z] : [o[0] + .04, s * .74, 1.46], mao = corre ? [cot[0] - .28, s * .7, 1.3 + z] : [cot[0] + .3, s * .74, 1.2];
      b.osso(o, .16, cot, .12, C.base); b.osso(cot, .13, mao, C.furia ? .09 : .15, C.furia ? C.aco : C.base); b.bola(mao, .1, C.furia ? C.capa : C.pele, .02);
      b.osso([o[0], s * .36, o[2] + .13], .2, [o[0], s * .66, o[2] - .1], .17, C.furia ? C.aco : C.base, .08); if (C.furia) b.osso([o[0], s * .52, o[2] - .02], .165, [o[0], s * .72, o[2] - .24], .13, C.faixa, .05);
      b.lamina(mao, corre ? [-.86, s * .46, .2 + Math.sin(a + s) * .06] : [.5, s * .62, -.36], 1.55, { lado: s, guarda: C.ouro, cor: C.lam });
    }
    if (!C.furia) cabelo(b, cab, a, corre, C);
    else { const ls = []; for (let i = 0; i < 6; i++) { const l = [], q2 = i / 5; for (let j = 0; j < 7; j++) { const v = j / 6 * 2 - 1, on = Math.sin(a * (corre ? 1 : 0) + i * 1.1 + j * .8) * .09 * q2 * (corre ? 1.4 : .6), rasgo = i === 5 ? (j % 2 ? .26 : -.04) + (j === 2 ? .16 : 0) : 0; l.push([peito[0] - .24 - (corre ? 1.35 : .42) * q2 + rasgo * (corre ? .8 : .1) + on * .5 - Math.abs(v) * -.1, v * (.36 + q2 * .3), 1.98 + z - (corre ? 1.02 : 1.62) * q2 ** (corre ? 1.25 : 1) + on + rasgo * (corre ? .3 : .8)]); } ls.push(l); }
    b.pano(ls, C.capa, C.forro, { frente: -.05 }); b.osso([peito[0] - .06, -.26, 2.03 + z], .15, [peito[0] - .06, .26, 2.03 + z], .15, C.faixa, .04); b.osso([peito[0] + .16, -.12, 2.02 + z], .13, [peito[0] + .16, .12, 2.02 + z], .13, C.faixa, .04); }
    cabeca(b, cab, C); if (C.furia) armadura(b, cab, peito, z, gi, C); b.fecha();
  }
  // a derrota: k de 0 (em pé) a 1 (de joelhos) e a 2 (de bruços). Pinta pernas, braços e espadas no lugar certo e deixa o tronco girando pelo quadril
  function cai(b, C) {
    const k = C.queda, a = Math.min(1, k), d = Math.max(0, k - 1), tres = (x, y, z) => x.map((v, i) => v + (y[i] - v) * a + (z[i] - y[i]) * d), [qf, qu, gira, pesc] = tres([0, 1.08, 0, 0], [.16, .62, .2, .55], [.72, .33, 1.52, .1]);
    const roda = (p, f0, u0, g, F, U) => { const f = p[0] - f0, u = p[2] - u0, c = Math.cos(g), n = Math.sin(g); return [F + f * c + u * n, p[1], U + u * c - f * n]; }, tronco = p => roda(p[2] > 2 ? roda(p, .08, 2, pesc, .08, 2) : p, 0, 1.08, gira, qf, qu), chao = p => [p[0], p[1], Math.max(.08, p[2])];
    for (const s of [-1, 1]) {
      const quadril = [qf, s * .17, qu], joelho = tres([.13, s * .26, .62], [.36, s * .24, .16], [.2, s * .2, .15]), pe = tres([.04, s * .35, .09], [-.14, s * .26, .1], [-.32, s * .24, .1]); b.osso(quadril, .215, joelho, .168, C.base); b.osso(joelho, .16, pe, .108, C.couro); b.osso(pe, .12, soma(pe, tres([.24, 0, -.02], [-.18, 0, -.01], [-.24, 0, -.02])), .09, C.capa);
      // um braço cai para a frente, o outro ao longo do corpo
      const o = tronco([.07, s * .5, 1.84]), m = chao(tres([.42, s * .8, 1.22], [.42, s * .74, .46], s > 0 ? [2.05, .74, .1] : [.95, -.92, .1])), v = [0, 1, 2].map(i => m[i] - o[i]), c = Math.hypot(...v), dobra = Math.sqrt(Math.max(0, .27 - c * c / 4)); let h = [-.35, s * .8, -.55 + d * .5]; const pr = (h[0] * v[0] + h[1] * v[1] + h[2] * v[2]) / (c * c || 1); h = h.map((x, i) => x - v[i] * pr); const r = Math.hypot(...h) || 1, cot = chao(o.map((x, i) => x + v[i] / 2 + h[i] / r * dobra));
      b.osso(o, .17, cot, .13, C.base); b.osso(cot, .14, m, .16, C.base); b.bola(m, .115, C.pele, .04);
      // as espadas escapam das mãos quando os joelhos batem no chão
      const g = suave(Math.max(0, Math.min(1, (a - .55) / .45))), e = mistura(m, [.5, s * 1.02, .05], g), l = mistura([.5, s * .62, -.36], [.72, s * .5, 0], g), n = Math.hypot(...l); b.lamina(e, l.map(x => x / n), 1.55, { lado: s, guarda: C.ouro, cor: C.lam });
    }
    b.vira(tronco, 1 - d); return 0;
  }
  // a vitória: depois de baixar as armas, um braço se estende com a mão aberta. k = quanto ele já estendeu, s0 = qual braço
  function recebe(antes, calma, k, s0) {
    return antes.map(b => { const s = b.s, pega = s === s0 ? k : 0, o = [.072, s * .5, 1.84], m = mistura([.2, s * .3, -.74], [.86, s * .08, -.02], pega), l = [.42, s * .34, -.84], c = Math.hypot(...m), dobra = Math.sqrt(Math.max(0, .27 - c * c / 4)); let h = [-.35, s * .8, -.55]; const pr = (h[0] * m[0] + h[1] * m[1] + h[2] * m[2]) / (c * c || 1); h = h.map((x, i) => x - m[i] * pr); const r = Math.hypot(...h) || 1; return { s, w: 1, ombro: mistura(b.ombro, o, calma), cot: mistura(b.cot, o.map((x, i) => x + m[i] / 2 + h[i] / r * dobra), calma), mao: mistura(b.mao, soma(o, m), calma), lam: (v => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); })(mistura(b.lam, l, calma)), tem: false, livre: pega > .02 }; });
  }
  // quimono: gola branca cruzada no peito, lapela, faixa e a barra que abre e balança na corrida
  function quimono(b, t, z, a, corre, C) {
    const x = t[0], alto = 2.03 + z, f = (lx, s, u) => [x + lx, s, u + z];
    b.placa([f(.2, -.15, 2.02), f(.2, .15, 2.02), f(.335, 0, 1.68)], C.pele, { fixo: 1, frente: .1 });
    for (const s of [1, -1]) { b.placa([f(.1, s * .29, 2.1), f(.22, s * .1, 2.08), f(.39, -s * .02, 1.62), f(.36, -s * .13, 1.42)], C.gola, { fixo: 1, frente: s > 0 ? .14 : .13 }); b.placa([f(.04, s * .4, 2.05), f(.1, s * .27, 2.1), f(.37, -s * .11, 1.44), f(.28, -s * .15, 1.3), f(.31, s * .06, 1.44)], C.aco, { fio: C.capa, lf: .02, fixo: 1, frente: s > 0 ? .16 : .15 }); }
    b.osso([x - .1, -.18, alto], .1, [x - .1, .18, alto], .1, C.gola, .02);
    for (let i = 0; i < 9; i++) { const w = i / 9 * PI * 2, w2 = w + .8, v = corre ? Math.sin(a * 2 + i * 1.3) * .05 : 0, r1 = .27, r2 = .44, tras = corre ? .2 : 0, h = .52 + v; b.placa([[Math.cos(w) * r1, Math.sin(w) * r1, 1.14 + z], [Math.cos(w2) * r1, Math.sin(w2) * r1, 1.14 + z], [Math.cos(w2) * r2 - tras, Math.sin(w2) * r2, h + z], [Math.cos(w) * r2 - tras, Math.sin(w) * r2, h + z]], i % 2 ? C.base : C.couro, { fio: C.capa, lf: .018 }); }
  }
  // cabelo comprido: desce da nuca quando ele está parado e voa para trás na corrida
  function cabelo(b, h, a, corre, C) {
    for (const [larg, comp, cor, fr, fase] of [[.3, 1, C.cabelo, -.06, 0], [.17, .82, C.brilho || C.cabelo, -.02, .5]]) {
      const ls = []; for (let i = 0; i < 6; i++) { const k = i / 5, l = []; for (let j = 0; j < 7; j++) { const v = j / 6 * 2 - 1, on = Math.sin((corre ? a : 0) + i * 1.1 + j * .7 + fase) * .1 * k, ponta = i === 5 ? (j % 2 ? .22 : -.05) : 0; l.push([h[0] - .24 - (corre ? 1.3 * k - ponta : .16 * k) * comp - Math.abs(v) * -.08, h[1] + v * larg * (1 + k * .35 - (i === 5 ? .3 : 0)), h[2] + .16 - (corre ? .55 * k ** 1.3 + on * -1 : (1.12 * k - ponta * .7) * comp)]); } ls.push(l); } b.pano(ls, cor, cor, { frente: fr });
    }
  }
  // BRAÇOS de Ren arremessando sem parar, um de cada vez. n = arremessos já feitos, u = quanto falta para o próximo (0 acabou de soltar, 1 solta),
  // mira = [ângulo de cada braço em relação ao corpo], q = quadro da corrida, lado = -1 quando a pintura do corpo está espelhada
  const mistura = (a, b, k) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k), suave = k => k * k * (3 - 2 * k);
  function bracos({ n, u, mira, q = 0, corre = 1, lado = 1 }) {
    const a = q * PI * 2, z = corre ? Math.abs(Math.sin(a)) * .1 : 0, tr = corre ? .4 : .1, gi = corre ? Math.sin(a) * .16 * lado : 0;
    return [-1, 1].map((s, i) => {
      const w = (n + i) % 2 ? u : 1 + u, d = [Math.cos(mira[i]), Math.sin(mira[i]), 0], o = [tr * .72 - s * gi, s * .5, 1.84 + z], gira = (g, r, h) => [Math.cos(mira[i] + g) * r, Math.sin(mira[i] + g) * r, h];
      const solta = { m: gira(0, 1.03, .1), l: gira(s * 1.1, .85, .35) }, passa = { m: gira(-s * .75, .72, -.42), l: gira(-s * 1.2, .9, -.3) };
      const calmo = corre ? { m: [-.56 + s * gi, s * .28, -.55], l: [-.86, s * .46, .2] } : { m: [.34, s * .3, -.62], l: [.5, s * .62, -.36] }, arma = { m: [-d[0] * .45, -d[1] * .45 + s * .22, .62], l: [-d[0] * .75, -d[1] * .75 + s * .2, .75] };
      const P = [[0, solta], [.1, solta], [.28, passa], [.62, calmo], [1, calmo], [1.8, arma], [2, solta]]; let k = 0; while (w > P[k + 1][0]) k++; const [t0, A] = P[k], [t1, B] = P[k + 1], v = (w - t0) / (t1 - t0), e = k === 5 ? v * v : k === 1 ? 1 - (1 - v) ** 2 : suave(v);
      const m = mistura(A.m, B.m, e), l = mistura(A.l, B.l, e), r = Math.hypot(...l) || 1, c = Math.hypot(...m), dobra = Math.sqrt(Math.max(0, .27 - c * c / 4)); let h = [-.35, s * .8, -.55]; const pr = (h[0] * m[0] + h[1] * m[1] + h[2] * m[2]) / (c * c || 1); h = h.map((x, j) => x - m[j] * pr); const hr = Math.hypot(...h) || 1;
      return { s, w, ombro: o, cot: o.map((x, j) => x + m[j] / 2 + h[j] / hr * dobra), mao: soma(o, m), lam: l.map(x => x / r), tem: w > 1.35 };
    });
  }
  // as peças do braço, deitadas para a direita: o jogo gira e encurta cada uma. "borda" pinta só o contorno, um pouco maior
  const PECAS = { ante: [.5, .5], meio: [.5, .5], punho: [0, .4], lamina: [1.55, 2.2] };
  function peca(c, k, pal, borda) {
    const C = Object.assign({}, REN, pal), b = mesa(c, 0), g = borda ? .032 : 0, cor = x => borda || x;
    const K = C.furia; if (k === 'ante') b.osso([-.25, 0, 0], .165 + g, [.25, 0, 0], .125 + g, cor(C.base)); if (k === 'meio') { if (K) b.osso([-.25, 0, 0], .135 + g, [.25, 0, 0], .1 + g, cor(C.aco)); else { b.osso([.1, 0, 0], .085 + g, [.27, 0, 0], .075 + g, cor(C.pele)); b.osso([-.25, 0, 0], .14 + g, [.1, 0, 0], .18 + g, cor(C.base)); if (!borda) b.osso([.14, 0, .15], .03, [.14, 0, -.15], .03, C.gola, .1); } if (!borda && K) for (const x of [-.1, .12]) b.osso([x, 0, .1], .025, [x, 0, -.1], .025, C.ouro, .1); } if (k === 'punho') b.bola([0, 0, 0], .115 + g, cor(K ? C.couro : C.pele));
    if (k === 'lamina') { if (borda) b.osso([-.95, 0, 0], .09, [.76, 0, 0], .1, borda); else b.lamina([-.775, 0, 0], [1, 0, 0], 1.55, { guarda: C.ouro, cor: C.lam, w: .085 }); } b.fecha();
  }
  // rosto limpo de samurai: testa e queixo à mostra, coque alto, mechas soltas, barba rala no queixo e dois olhos estreitos
  function armadura(b, h, peito, z, gi, C) {
    const p = (f, s, u) => [h[0] + f, h[1] + s, h[2] + u], V = C.aco, E = tom(C.aco, -.42), O = C.ouro;
    // elmo: cúpula com frisos, aba, protetor de nuca em lâminas e a meia-lua dourada na testa
    b.bola(p(-.08, 0, .2), .335, V, .13, .3); for (const s of [-.16, 0, .16]) b.osso(p(.13, s, .4), .022, p(-.24, s * 1.2, .44), .022, O, .2); b.bola(p(-.1, 0, .52), .07, O, .2);
    b.placa([p(.2, -.3, .13), p(.36, -.12, .16), p(.36, .12, .16), p(.2, .3, .13), p(.24, .2, .24), p(.27, 0, .27), p(.24, -.2, .24)], E, { fixo: 1, frente: .26, fio: O, lf: .035 });
    for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const w = 1.15 + i / 9 * 3.98, w2 = w + .46, r1 = .31 + k * .08, r2 = .41 + k * .1, u1 = .1 - k * .13, u2 = -.05 - k * .14; b.placa([p(Math.cos(w) * r1 - .06, Math.sin(w) * r1, u1), p(Math.cos(w2) * r1 - .06, Math.sin(w2) * r1, u1), p(Math.cos(w2) * r2 - .06, Math.sin(w2) * r2, u2), p(Math.cos(w) * r2 - .06, Math.sin(w) * r2, u2)], (i + k) % 2 ? V : E, { fio: O, lf: .014, frente: .05 - k * .01 }); }
    for (const s of [-1, 1]) { b.placa([p(.3, s * .03, .2), p(.3, s * .2, .24), p(.27, s * .46, .48), p(.2, s * .5, .98), p(.27, s * .29, .58), p(.3, s * .03, .37)], O, { fixo: 1, frente: .3 }); b.placa([p(.18, s * .3, .16), p(.12, s * .44, .3), p(.0, s * .4, .1)], O, { frente: .16 }); } b.bola(p(.33, 0, .27), .065, '#ff5a2a', .34);
    // ombreiras largas em três lâminas, e placas de ouro no peito
    for (const s of [-1, 1]) { const x = peito[0] - s * gi; for (let i = 0; i < 3; i++) { const u = 2.08 + z - i * .16, l = s * (.42 + i * .09); b.placa([[x - .24, l, u], [x + .24, l, u], [x + .27, l + s * .17, u - .2], [x - .27, l + s * .17, u - .2]], i % 2 ? E : V, { fio: O, lf: .022, frente: .16 - i * .01 }); } b.placa([[peito[0] + .34, s * .03, 1.9 + z], [peito[0] + .27, s * .27, 1.93 + z], [peito[0] + .27, s * .22, 1.8 + z], [peito[0] + .34, s * .03, 1.74 + z]], O, { frente: .14 }); }
    b.bola([peito[0] + .36, 0, 1.62 + z], .085, O, .16);
  }
  function cabeca(b, h, C) {
    const p = (f, s, u) => [h[0] + f, h[1] + s, h[2] + u], esc = tom(C.pele, -.3), sul = tom(C.pele, -.5);
    b.osso(p(-.04, 0, -.2), .15, p(-.08, 0, -.42), .16, esc, -.05); b.bola(p(.04, 0, .02), .275, C.pele, 0, .3);
    b.osso(p(.13, -.1, -.13), .15, p(.13, .1, -.13), .15, C.pele, .03); b.osso(p(.17, -.045, -.25), .085, p(.17, .045, -.25), .085, C.pele, .05); for (const s of [-1, 1]) b.osso(p(-.02, s * .27, .03), .06, p(-.02, s * .28, -.06), .045, esc, .03);
    // cabelo puxado para trás e preso no alto
    b.bola(p(-.13, 0, .1), .285, C.cabelo, -.02, .28); b.osso(p(-.02, -.17, .2), .12, p(-.02, .17, .2), .12, C.cabelo, .01); b.osso(p(-.12, 0, .32), .11, p(-.16, 0, .46), .075, C.cabelo, .04); b.osso(p(-.155, 0, .42), .1, p(-.17, 0, .51), .1, C.fita || C.faixa, .06); b.bola(p(-.18, 0, .6), .13, C.cabelo, .06, .12);
    for (const [s, f, u] of [[-.16, -.62, .78], [.02, -.74, .6], [.17, -.58, .86], [-.05, -.5, 1], [.1, -.7, .42]]) b.osso(p(-.2, s * .4, .6), .09, p(f, s, u), .01, C.cabelo, .05);
    for (const s of [-1, 1]) b.osso(p(.12, s * .2, .22), .05, p(.17, s * .34, -.24), .012, C.cabelo, .1); b.osso(p(-.3, -.1, -.02), .13, p(-.42, -.14, -.3), .02, C.cabelo, -.03); b.osso(p(-.3, .1, -.02), .13, p(-.42, .14, -.32), .02, C.cabelo, -.03);
    // nariz, boca fechada e cavanhaque
    b.osso(p(.3, 0, .05), .026, p(.355, 0, -.055), .042, C.pele, .2); b.placa([p(.33, -.045, -.085), p(.345, 0, -.075), p(.33, .045, -.085), p(.33, 0, -.105)], sul, { fixo: 1, frente: .21 });
    b.placa([p(.27, -.085, -.17), p(.295, 0, -.155), p(.27, .085, -.17), p(.29, 0, -.18)], '#8a4a3c', { fixo: 1, frente: .22 }); b.placa([p(.262, -.045, -.265), p(.27, .045, -.265), p(.262, .02, -.32), p(.262, -.02, -.32)], tom(C.pele, -.45), { fixo: 1, frente: .2 });
    // olhos estreitos, com a sobrancelha descendo para o nariz
    for (const s of [1, -1]) { const e = (f, y, u) => p(f, s * y, u); b.placa([e(.325, .055, .012), e(.29, .2, .06), e(.285, .205, .02), e(.32, .08, -.022)], C.olho, { fixo: 1, frente: .2 }); b.placa([e(.33, .1, .04), e(.31, .16, .052), e(.31, .155, -.002), e(.325, .1, -.012)], C.iris, { fixo: 1, frente: .22 }); b.placa([e(.33, .045, .03), e(.28, .235, .1), e(.28, .22, .066), e(.33, .06, .01)], '#0c070a', { fixo: 1, frente: .23 }); b.placa([e(.335, .035, .08), e(.27, .25, .17), e(.27, .24, .125), e(.335, .045, .045)], C.cabelo, { fixo: 1, frente: .23 }); }
  }

  // inimigos: mesmo esqueleto, cada um com sua arma e postura
  function sombra(c, tipo, fi, q, C) {
    const oni = tipo === 3; if (oni) { c.save(); c.scale(1.42, 1.42); }
    const b = mesa(c, fi), a = q * PI * 2, k = C.inim, m = C.tom, claro = tom(m, .16), d = C.sangue || '#a3202c', baixo = tipo === 1 ? .22 : 0, tr = [.36, .62, .12, .22, .3][tipo], z = pernas(b, q, 1, { alt: 1.02 - baixo * .6, passo: [.66, .8, .5, .5, .62][tipo], larg: oni ? .26 : .17, r: oni ? .21 : .16, cor: k, canela: m, tira: claro, placa: oni ? claro : 0 });
    const U = 1.66 - baixo + z, pt = [tr * .7, 0, U], h = [tr + .14, 0, U + .5], L = oni ? .3 : .19, R = oni ? .32 : .25, mao = (s, f, l, u) => { const o = [pt[0], s * (L + .19), U + .12], M = [pt[0] + f, s * l, U + u], j = meio(o, M); b.osso(o, R * .56, [j[0] - .08, j[1] + s * .1, j[2] - .06], R * .44, k); b.osso([j[0] - .08, j[1] + s * .1, j[2] - .06], R * .46, M, R * .34, m); b.bola(M, R * .36, k, .02); return M; };
    b.osso([0, 0, 1.02 - baixo * .6 + z], R * .92, pt, R * 1.12, k); b.osso([pt[0], -L, U + .04], R, [pt[0], L, U + .04], R, m, .01); b.osso([.03, -.14, 1.1 - baixo * .6 + z], R, [.03, .14, 1.1 - baixo * .6 + z], R, d, .03);
    b.osso([pt[0] + .1, -L * .9, U + .22], .07, [pt[0] + .2, L * .7, U - .3], .07, claro, .12);
    if (tipo !== 1) { const ls = [], w = oni ? .5 : .32; for (let i = 0; i < 4; i++) { const l = [], v = i / 3; for (let j = 0; j < 5; j++) { const s = j / 2 - 1, o = Math.sin(a + i * 1.2 + j) * .08 * v, rs = i === 3 ? (j % 2 ? .24 : 0) : 0; l.push([pt[0] - .22 - .85 * v + rs * .6, s * (w + v * .16), U + .24 - .85 * v + o + rs * .3]); } ls.push(l); } b.pano(ls, k, d, { frente: -.05 }); }
    else for (const s of [-1, 1]) { const l = []; for (let i = 0; i < 5; i++) l.push([[pt[0] - .1 - i * .28, s * .1 - .07 + i * .02, U + .3 - i * .04 + Math.sin(a - i) * .07], [pt[0] - .1 - i * .28, s * .1 + .07, U + .26 - i * .04 + Math.sin(a - i) * .07]]); b.pano(l, d, tom(d, -.3)); }
    if (tipo === 0) { const M = mao(1, .34, .42, .02); mao(-1, -.12, .52, -.42); b.lamina(M, [.35, .3, .88], 1.5, { frente: .1 }); b.osso([pt[0] - .1, -.34, 1.15 + z], .05, [pt[0] - 1, -.42, 1 + z], .035, claro); }
    if (tipo === 1) for (const s of [-1, 1]) { const M = mao(s, .34 + Math.sin(a + s) * .1, .62, -.12); b.osso(soma(M, [0, 0, -.2]), .04, soma(M, [0, 0, .42]), .04, '#4a3022', .1); b.lamina(soma(M, [0, 0, .4]), [.86, s * .3, .12], .85, { lado: s, w: .095, frente: .12, guarda: '#4a3022' }); }
    if (tipo === 2) { const M = mao(1, .42, .4, .42 + Math.sin(a) * .06); mao(-1, .1, .5, -.3); for (let i = 0; i < 4; i++) { const w = i * PI / 2 + .4; b.placa([soma(M, [.1 + Math.cos(w) * .34, 0, .16 + Math.sin(w) * .34]), soma(M, [.1 + Math.cos(w + .8) * .1, 0, .16 + Math.sin(w + .8) * .1]), soma(M, [.1 + Math.cos(w - .8) * .1, 0, .16 + Math.sin(w - .8) * .1])], '#dfe6f2', { fixo: 1, frente: .2 }); } }
    if (tipo === 4) { const A = mao(1, .4, .36, -.2), B = mao(-1, -.12, .4, -.3), v = [A[0] - B[0], A[1] - B[1], A[2] - B[2] + .1], n = Math.hypot(...v), u = v.map(x => x / n), p1 = soma(B, u, -.7), p2 = soma(A, u, .85); b.osso(p1, .045, p2, .045, '#5a3a26', .1); b.lamina(p2, [u[0], u[1], u[2] + .25], .85, { w: .1, frente: .12 }); b.placa([p2, soma(p2, [-.1, 0, -.35]), soma(p2, [-.26, .1, -.2])], d, { frente: .12 }); for (const s of [-1, 1]) b.osso([pt[0], s * .24, U + .28], .17, [pt[0], s * .5, U + .02], .13, claro, .08); }
    if (oni) { const M = mao(1, .32, .74, .06); mao(-1, .24, .72, -.36); const D = [-.2, .22, .95], p2 = soma(M, D, 1.5); b.osso(soma(M, D, -.2), .05, soma(M, D, .4), .06, '#3a2418', .08); b.osso(soma(M, D, .4), .11, p2, .2, '#4b4552', .1); for (let i = 0; i < 6; i++) { const w = i * 2.2, p = soma(M, D, .65 + i * .15); b.osso(soma(p, [Math.cos(w) * .12, Math.sin(w) * .12, 0]), .05, soma(p, [Math.cos(w) * .32, Math.sin(w) * .32, .04]), .006, '#d9d2c4', .14); } for (const s of [-1, 1]) { b.osso([pt[0], s * .34, U + .26], .24, [pt[0], s * .66, U - .02], .19, claro, .08); b.osso([pt[0], s * .56, U + .3], .07, [pt[0], s * .8, U + .58], .008, '#e8dfcf', .12); } }
    // cabeça
    const p = (f, s, u) => [h[0] + f, h[1] + s, h[2] + u], r = oni ? .31 : .275; b.bola(h, r, k, 0, r * 1.06); if (tipo < 3) b.osso(p(-.04, 0, .1), r * .9, p(-.26, 0, .02), r * .5, k, -.02);
    b.placa([p(.25, -.2, .09), p(.29, 0, .06), p(.25, .2, .09), p(.2, .21, -.08), p(.29, 0, -.1), p(.2, -.21, -.08)], '#050307', { fixo: 1, frente: .1 });
    for (const s of [-1, 1]) { b.placa([p(.31, s * .03, -.05), p(.26, s * .2, .055), p(.25, s * .2, -.035), p(.3, s * .06, -.09)], C.olho, { fixo: 1, frente: .2 }); b.placa([p(.3, 0, -.08), p(.2, s * .23, -.07), p(.15, s * .17, -.26), p(.24, 0, -.32)], oni ? d : m, { fio: k, frente: .12 }); if (oni) { b.osso(p(.12, s * .17, .16), .08, p(.16, s * .3, .56), .01, '#efe6d4', .1); b.placa([p(.32, s * .05, -.24), p(.3, s * .12, -.23), p(.33, s * .1, -.08)], '#f3e8d2', { fixo: 1, frente: .22 }); } }
    if (tipo === 0) { b.osso(p(.13, -.22, .14), .06, p(.13, .22, .14), .06, d, .14); for (const s of [0, 1]) b.osso(p(-.24, .04, .12), .045, p(-.75, .1 + s * .1, .1 - s * .16 + Math.sin(a + s) * .1), .03, d); }
    if (tipo === 4) { b.placa([p(.27, -.2, .1), p(.27, .2, .1), p(.2, 0, .44)], claro, { fio: d, frente: .14 }); b.osso(p(-.02, 0, .24), .12, p(-.3, 0, .52), .02, d); }
    if (tipo === 2) { const N = 14, A = [h[0], h[1], h[2] + .52]; for (let i = 0; i < N; i++) { const w = i / N * PI * 2, w2 = (i + 1) / N * PI * 2; b.placa([A, p(Math.cos(w) * .62, Math.sin(w) * .62, .1), p(Math.cos(w2) * .62, Math.sin(w2) * .62, .1)], i % 2 ? '#8a6a3c' : '#7a5c32', { fixo: 1, frente: .3 + (Math.sin(fi + w) > 0 ? .1 : -.9) }); } }
    b.fecha(); if (oni) c.restore();
  }
  // garras, chifres e cabeleira, usados por todos os onis
  const garra = (b, M, s, cor, l = .2) => { for (const z of [-.08, 0, .08]) b.osso(soma(M, [.05, z, -.02]), .035, soma(M, [l, z * 1.7 + s * .02, -.1]), .004, cor, .12); };
  // papel na luta (0 a 4) -> aparências. m = magreza/gordura, h = altura
  // só dois clãs, o vermelho e o azul-ardósia; roupa escura, palha ou pele de tigre
  const VE = '#b5382e', VI = '#8c2c2a', AZ = '#4f6b8f', ESC = '#2a2630', SAN = '#5a1e22', PR = '#17101a', BR = '#e6e0d6';
  const ONIS = [
    [{ pele: VE, pelo: BR, chifre: 'um', roupa: 'tigre', arma: 'garra' }, { pele: AZ, corte: 'careca', chifre: 'dois', roupa: 'palha', arma: 'machado', m: 1.35, h: .9 }, { pele: VI, pelo: PR, corte: 'longo', chifre: 'fino', roupa: 'quimono', pano: ESC, arma: 'katana', m: .82, h: 1.12 }, { pele: VE, pelo: PR, corte: 'moicano', chifre: 'touro', roupa: 'trapo', pano: ESC, arma: 'foice' }],
    [{ pele: VE, pelo: PR, roupa: 'tigre' }, { pele: VI, pelo: BR, corte: 'moicano', chifre: 'fino', roupa: 'trapo', pano: ESC }, { pele: AZ, corte: 'careca', chifre: 'quebrado', roupa: 'palha', m: .85 }],
    [{ pele: VI, pelo: PR, roupa: 'tigre' }, { pele: AZ, pelo: PR, corte: 'longo', chifre: 'dois', chapeu: 1, roupa: 'quimono', pano: ESC, h: 1.08, m: .85 }, { pele: VE, pelo: BR, corte: 'coque', chifre: 'fino', roupa: 'quimono', pano: ESC, m: .85, olhos: 1 }],
    [{ pele: VI, pelo: BR, roupa: 'tigre', arma: 'clava', aco: 1 }, { pele: AZ, corte: 'careca', chifre: 'touro', roupa: 'corda', arma: 'machado', m: 1.3 }, { pele: VE, pelo: PR, corte: 'moicano', chifre: 'carneiro', roupa: 'armadura', pano: SAN, arma: 'clava', aco: 1, olhos: 1 }],
    [{ pele: VE, pelo: PR, roupa: 'tigre' }, { pele: AZ, pelo: BR, corte: 'moicano', chifre: 'touro', roupa: 'corda', arma: 'foices' }, { pele: VI, pelo: BR, corte: 'coque', chifre: 'carneiro', roupa: 'quimono', pano: ESC, m: 1.12 }],
  ];
  function oni(c, tipo, fi, q, C, v = 0) {
    const O = ONIS[tipo][v] || ONIS[tipo][0], G = tipo === 3, m = O.m || 1, S = [1.08, 1, 1.05, 1.5, 1.15][tipo]; c.save(); c.scale(S, S * (O.h || 1)); const b = mesa(c, fi), a = q * PI * 2, k = O.pele, esc = tom(k, -.35), baixo = tipo === 1 ? .34 : 0, tr = [.42, .85, .2, .24, .36][tipo], gar = '#f6ecd6', pano = O.pano || '#efe2c4';
    const z = pernas(b, q, 1, { alt: 1 - baixo * .5, passo: [.72, .84, .55, .5, .62][tipo], larg: G ? .27 : .19, r: (G ? .23 : .175) * Math.sqrt(m), cor: O.roupa === 'quimono' ? tom(pano, -.25) : k, canela: esc, tira: G ? 0 : '#e3d8c4', placa: O.aco ? '#3a3444' : 0, joelho: '#c08a30', bota: esc }), U = 1.62 - baixo + z, pt = [tr * .7, 0, U], h = [tr + .15, 0, U + .47], L = (G ? .34 : .23) * (m > 1 ? 1.1 : m), R = (G ? .35 : .27) * (m > 1 ? 1.08 : m), cin = 1 - baixo * .5 + z, tor = O.roupa === 'quimono' ? pano : k;
    b.osso([0, 0, cin], R * .85, pt, R * 1.1, tor); b.osso([pt[0], -L, U + .05], R, [pt[0], L, U + .05], R, tor, .01);
    if (O.roupa === 'quimono') { b.placa([[pt[0] + R * .9, -L * .55, U + .3], [pt[0] + R * .9, L * .55, U + .3], [pt[0] + R * 1.08, 0, U - .3]], k, { fixo: 1, frente: .12 }); for (const s of [-1, 1]) b.osso([pt[0] + R * .82, s * L * .8, U + .32], .045, [pt[0] + R * 1.05, 0, U - .32], .04, tom(pano, .45), .15); } else for (const s of [-1, 1]) b.bola([pt[0] + R * .72, s * L * .5, U + .02], R * .52, tom(k, .08), .05);
    if (m > 1.2) { b.bola([pt[0] * .55 + R * .5, 0, cin + .24], R * 1.12, tom(k, .06), .04); b.bola([pt[0] * .55 + R * 1.5, 0, cin + .2], .035, esc, .12); }
    if (O.pinta) for (const s of [-1, 1]) for (const [u, l] of [[.2, .9], [0, 1], [-.2, .8]]) b.osso([pt[0] + R * .75, s * L * l * 1.5, U + u], .03, [pt[0] + R * 1.12, s * L * .25, U + u - .07], .015, O.pinta, .2);
    if (O.roupa === 'armadura') { for (const u of [.12, -.08, -.28]) b.osso([pt[0] + .06, -L * .9, U + u], R * .98, [pt[0] + .06, L * .9, U + u], R * .98, u ? '#2f2c3a' : pano, .05); for (const s of [-1, 1]) b.osso([pt[0], s * (L + .1), U + .32], .2, [pt[0], s * (L + .42), U + .06], .17, pano, .1); }
    if (O.roupa === 'corda') { for (let i = 0; i < 8; i++) { const w = i / 7; b.bola([pt[0] + R * (.55 + .62 * Math.sin(w * PI)), L * 1.5 * (1 - 2 * w), U + .34 - w * .6], .085, i % 2 ? '#efe2c4' : '#b8392c', .16); } }
    // saia: pele de tigre, palha, trapos ou barra de quimono
    const N = 8, R2 = R * (m > 1.2 ? 1.15 : 1); b.osso([.02, -.16, cin + .08], R2 * 1.02, [.02, .16, cin + .08], R2 * 1.02, O.roupa === 'quimono' ? '#1c1620' : O.roupa === 'tigre' || O.roupa === 'corda' ? '#efe2c4' : tom(pano, -.2), .03);
    for (let i = 0; i < N; i++) { const w = i / N * PI * 2, w2 = w + .74, P = (x, r, u) => [Math.cos(x) * R2 * r, Math.sin(x) * R2 * r, u + (u < .9 ? -baixo * .3 : -baixo * .5) + z], cp = O.roupa === 'quimono' ? .4 : O.roupa === 'palha' ? .56 : .66, cor = { tigre: ['#2a1a14', '#d8922a'], corda: ['#f3ead8', '#e2d4b8'], palha: ['#c9a452', '#a37c34'], armadura: ['#2f2c3a', pano] }[O.roupa] || [tom(pano, -.12), pano], bico = O.roupa === 'trapo' ? (i % 3) * .12 : O.roupa === 'quimono' ? 0 : -.12; b.placa([P(w, 1, 1.02), P(w2, 1, 1.02), P(w2, 1.55, cp), P(w + .37, 1.6, cp + bico), P(w, 1.55, cp + .02)], cor[i % 2]); }
    const mao = (s, f, l, u, o2 = 0) => { const o = [pt[0], s * (L + .18), U + .12 - o2], M = [pt[0] + f, s * l, U + u - o2], j = meio(o, M), J = [j[0] - .1, j[1] + s * .13, j[2] - .06]; b.osso(o, R * .6, J, R * .45, O.roupa === 'quimono' ? pano : k); b.osso(J, R * .46, M, R * .36, k); b.osso(meio(J, M, .5), R * .46, meio(J, M, .75), R * .43, '#c08a30', .02); b.bola(M, R * .4, esc, .02); return M; }, sw = Math.sin(a) * .14;
    const foice = (M, s, e = 1) => { b.osso(soma(M, [-.1, 0, -.35 * e]), .035, soma(M, [.12, 0, .6 * e]), .035, '#5a2a1a', .1); b.lamina(soma(M, [.12, 0, .56 * e]), [.86, s * .3, -.4], .75 * e, { lado: s, cor: '#b9c2d2', w: .08, frente: .12 }); };
    const machado = (M, e) => { const D = [-.12, .2, .97], T = soma(M, D, .95 * e), P = (x, u) => soma(T, [x * e, 0, u * e]); b.osso(soma(M, D, -.3), .045 * e, soma(T, D, .14), .045 * e, '#4a2a1a', .1); for (const s of G ? [-1, 1] : [1]) b.placa([P(s * .04, .12), P(s * .44, .34), P(s * .54, 0), P(s * .44, -.32), P(s * .04, -.12)], '#aab4c6', { fio: '#1a1620', lf: .035, fixo: 1, frente: .2 }); };
    if (tipo === 0) { if (O.arma === 'garra') for (const s of [-1, 1]) garra(b, mao(s, .5 + s * sw, .5, .1 + s * sw), s, gar, .3); else { const M = mao(1, .42 + sw, .52, .16); garra(b, mao(-1, .46 - sw, .5, -.04), -1, gar, .26); if (O.arma === 'machado') machado(M, .75); if (O.arma === 'foice') foice(M, 1); if (O.arma === 'katana') b.lamina(M, [.35, .3, .88], 1.35, { cor: '#c4ccda', guarda: '#c08a30' }); } }
    if (tipo === 1) for (const s of [-1, 1]) garra(b, mao(s, .5 + s * sw, .5, -.3), s, gar, .3);
    if (tipo === 2) { const M = mao(1, .4, .42, .42); garra(b, mao(-1, .24, .5, -.2), -1, gar, .26); if (v === 0) { b.osso(soma(M, [0, 0, -.1]), .05, soma(M, [.12, 0, .5]), .05, gar, .1); for (const w of [-.1, .55]) for (const s of [-1, 1]) b.bola(soma(M, [w * .2, s * .05, w]), .08, gar, .12); } else { b.bola(soma(M, [.1, 0, .2]), .17, '#ff9a3a', .12); b.bola(soma(M, [.1, 0, .2]), .09, '#ffffff', .16); } }
    if (tipo === 4) for (const s of [-1, 1]) { const M = mao(s, .46 + s * sw, .56, .34), N2 = mao(s, .42 - s * sw, .62, -.02, .3); garra(b, N2, s, gar, .28); if (O.arma === 'foices') foice(M, s, .85); else garra(b, M, s, gar, .28); }
    if (G) { const M = mao(1, .32, .78, .06); garra(b, mao(-1, .4, .72, -.3), -1, gar, .32); if (O.arma === 'machado') machado(M, 1.15); else { const D = [-.2, .22, .95], p2 = soma(M, D, 1.55); b.osso(soma(M, D, -.2), .06, soma(M, D, .4), .07, '#5a1a18', .08); b.osso(soma(M, D, .4), .13, p2, .24, v ? '#6a4424' : '#3a3646', .1); for (let i = 0; i < 9; i++) { const w = i * 2.2, p = soma(M, D, .6 + i * .11); b.osso(soma(p, [Math.cos(w) * .14, Math.sin(w) * .14, 0]), .055, soma(p, [Math.cos(w) * .36, Math.sin(w) * .36, .04]), .006, '#d8d2c4', .14); } } }
    cara(b, h, G ? .34 : .3, { pele: k, pelo: O.pelo || '#1a1420', chif: '#f1e4c6', olho: C.olho, corte: O.corte, chifre: O.chifre, olhos: O.olhos, chapeu: O.chapeu, a }); b.fecha(); c.restore();
  }
  function cara(b, h, r, o) {
    const e = r / .3, p = (f, s, u) => [h[0] + f * e, h[1] + s * e, h[2] + u * e]; b.bola(h, r, o.pele, 0, r * 1.05); b.osso(p(.12, -.09, -.17), .15 * e, p(.12, .09, -.17), .15 * e, o.pele, .04);
    const at = o.corte, cap = () => { b.bola(p(-.09, 0, .1), .3 * e, o.pelo, .01, .28 * e); b.osso(p(-.03, -.15, .18), .14 * e, p(-.03, .15, .18), .14 * e, o.pelo); };
    if (at === 'careca') for (const s of [-1, 1]) b.osso(p(0, s * .28, .04), .06 * e, p(-.1, s * .46, .16), .008, o.pele, .02);
    if (at === 'moicano') for (let i = 0; i < 7; i++) { const w = .5 + i * .42, n = Math.sin(o.a + i) * .03; b.osso(p(Math.cos(w) * .26, 0, .02 + Math.sin(w) * .26), .09 * e, p(Math.cos(w + .2) * .58 + n, n, .04 + Math.sin(w + .2) * .56), .01, o.pelo, .03); }
    if (at === 'longo') { cap(); for (let i = 0; i < 7; i++) { const s = i / 3 - 1, n = Math.sin(o.a + i * 1.3) * .06; b.osso(p(-.12, s * .25, .02), .12 * e, p(-.42 + Math.abs(s) * .2 + n, s * .36, -.62 - (i % 2) * .16), .02, o.pelo, -.04); } for (const s of [-1, 1]) b.osso(p(.14, s * .2, .2), .06 * e, p(.18, s * .32, -.42), .012, o.pelo, .1); }
    if (at === 'coque') { cap(); b.bola(p(-.16, 0, .46), .17 * e, o.pelo, .05); b.osso(p(-.16, -.36, .5), .02 * e, p(-.16, .36, .42), .02 * e, '#d9a13a', .08); }
    if (!at) for (let i = 0; i < 9; i++) { const s = (i / 8 * 2 - 1), n = Math.sin(o.a + i) * .04; b.osso(p(-.08, s * .24, .16 - Math.abs(s) * .1), .13 * e, p(-.5 - (i % 3) * .1 + n, s * .46, .12 - (i % 2) * .34 + n), .012, o.pelo, -.02); } if (!at) b.osso(p(-.05, -.16, .14), .17 * e, p(-.05, .16, .14), .17 * e, o.pelo);
    const cf = o.chifre;
    if (cf === 'touro') for (const s of [-1, 1]) { b.osso(p(.02, s * .22, .16), .1 * e, p(.05, s * .52, .2), .075 * e, o.chif, .1); b.osso(p(.05, s * .52, .2), .075 * e, p(.14, s * .66, .56), .008, o.chif, .1); }
    else if (cf === 'fino') for (const s of [-1, 1]) { b.osso(p(.12, s * .13, .24), .06 * e, p(-.04, s * .24, .6), .045 * e, o.chif, .12); b.osso(p(-.04, s * .24, .6), .045 * e, p(-.4, s * .3, .84), .006, o.chif, .1); }
    else if (cf === 'carneiro') for (const s of [-1, 1]) { let u = 0; for (let i = 0; i < 7; i++) { const w = 1.9 + i * .78, r0 = .25 - i * .014, A = p(-.06 + Math.cos(w) * r0, s * (.3 + i * .02), .1 + Math.sin(w) * r0); if (u) b.osso(u, (.105 - i * .012) * e, A, (.095 - i * .012) * e, i % 2 ? o.chif : tom(o.chif, -.2), .1); u = A; } }
    else if (cf === 'quebrado') { b.osso(p(.14, .17, .2), .09 * e, p(.18, .3, .46), .055 * e, o.chif, .14); b.osso(p(.18, .3, .46), .055 * e, p(.24, .27, .8), .006, o.chif, .14); b.osso(p(.14, -.17, .2), .09 * e, p(.16, -.26, .34), .075 * e, o.chif, .14); }
    else if (cf === 'um') { b.osso(p(.17, 0, .22), .085 * e, p(.27, 0, .66), .008, o.chif, .16); b.osso(p(.16, 0, .2), .1 * e, p(.18, 0, .27), .09 * e, tom(o.pele, -.3), .15); } else for (const s of [-1, 1]) { const m = p(.14, s * .34, .4); b.osso(p(.12, s * .18, .2), .09 * e, m, .06 * e, o.chif, .14); b.osso(m, .06 * e, p(.2, s * .32, .76), .006, o.ponta || o.chif, .14); }
    if (o.chapeu) { const A = p(-.02, 0, .56); for (let i = 0; i < 14; i++) { const w = i / 14 * PI * 2, w2 = w + .47, B = p(-.02 + Math.cos(w) * .66, Math.sin(w) * .66, .15), D = p(-.02 + Math.cos(w2) * .66, Math.sin(w2) * .66, .15); b.placa([A, B, D], i % 2 ? '#c9a452' : '#b48c3c', { frente: .3 }); } }
    if (o.olhos === 3 || o.olhos === 1) { const k = o.olhos === 1 ? 1.9 : 1, u = o.olhos === 1 ? .05 : .2; b.placa([p(.33, -.075 * k, u), p(.33, 0, u + .06 * k), p(.33, .075 * k, u), p(.335, 0, u - .06 * k)], '#14060a', { fixo: 1, frente: .21 }); b.placa([p(.34, -.055 * k, u), p(.34, 0, u + .042 * k), p(.34, .055 * k, u), p(.345, 0, u - .042 * k)], o.olho, { fixo: 1, frente: .23 }); b.placa([p(.35, -.014 * k, u), p(.35, 0, u + .04 * k), p(.35, .014 * k, u), p(.35, 0, u - .04 * k)], '#14060a', { fixo: 1, frente: .25 }); }
    if (o.olhos !== 1) for (const s of [-1, 1]) { b.placa([p(.33, s * .02, .03), p(.27, s * .25, .15), p(.28, s * .24, -.03), p(.335, s * .05, -.07)], '#14060a', { fixo: 1, frente: .16 }); b.placa([p(.345, s * .05, -.02), p(.29, s * .21, .06), p(.29, s * .2, -.015), p(.34, s * .08, -.05)], o.olho, { fixo: 1, frente: .2 }); b.osso(p(.33, s * .03, .06), .035 * e, p(.25, s * .25, .17), .03 * e, tom(o.pele, -.4), .22); }
    b.placa([p(.32, -.17, -.13), p(.35, 0, -.1), p(.32, .17, -.13), p(.29, .13, -.28), p(.32, 0, -.31), p(.29, -.13, -.28)], '#1c0508', { fixo: 1, frente: .2 }); for (const s of [-1, 1]) { b.placa([p(.35, s * .06, -.12), p(.34, s * .13, -.12), p(.35, s * .1, -.25)], '#fff6e2', { fixo: 1, frente: .24 }); b.placa([p(.35, s * .08, -.29), p(.33, s * .15, -.27), p(.35, s * .15, -.08)], '#fff6e2', { fixo: 1, frente: .25 }); }
  }
  const membro = (b, o, M, r, cor, cor2, dob = [-.08, .1, -.06], s = 1) => { const j = meio(o, M), J = [j[0] + dob[0], j[1] + s * dob[1], j[2] + dob[2]]; b.osso(o, r, J, r * .78, cor); b.osso(J, r * .8, M, r * .58, cor2 || cor); return J; };
  // ZUMBIS: mortos de guerra, curvados, de braços estendidos, costela à mostra e roupa podre
  const ZUMBIS = { pele: ['#93a07c', '#7f8c80'], pano: ['#4a3f38', '#39423f'] };
  function zumbi(c, tipo, fi, q, C, v = 0) {
    const G = tipo === 3, S = [1.08, 1, 1.06, 1.5, 1.12][tipo]; c.save(); c.scale(S, S); const b = mesa(c, fi), a = q * PI * 2, k = ZUMBIS.pele[v], pn = ZUMBIS.pano[(v + (tipo & 1)) % 2], esc = tom(k, -.4), osso = '#e2d9c0', car = '#6a1f1c', baixo = tipo === 1 ? .42 : .06, tr = [.34, .92, .22, .3, .26][tipo], torto = Math.sin(a) * .07 + (v ? .07 : -.07);
    const z = pernas(b, q, 1, { alt: 1 - baixo * .5, passo: [.44, .8, .4, .42, .46][tipo], larg: G ? .27 : .18, r: G ? .24 : .15, cor: pn, canela: k, tira: v ? 0 : '#a89f88', bota: esc }), U = 1.6 - baixo + z, pt = [tr * .7, torto, U], h = [tr + .24, torto * 2.2, U + .38], L = G ? .36 : .2, R = G ? .38 : .22, cin = 1 - baixo * .5 + z;
    b.osso([0, 0, cin], R * .9, pt, R * 1.05, pn); b.osso([pt[0], torto - L, U + .05], R * .95, [pt[0], torto + L, U + .02], R * .95, v ? k : pn, .01);
    // rasgo no peito com as costelas
    b.placa([[pt[0] + R * .98, torto - .15, U + .16], [pt[0] + R * .98, torto + .13, U + .2], [pt[0] + R, torto + .17, U - .2], [pt[0] + R, torto - .11, U - .27]], car, { fixo: 1, frente: .1 }); for (const u of [.1, -.02, -.14]) b.osso([pt[0] + R, torto - .13, U + u], .026, [pt[0] + R, torto + .14, U + u + .03], .026, osso, .16);
    if (G) { b.bola([pt[0] * .6 + R * .55, 0, cin + .26], R * 1.12, tom(k, .04), .04); for (const [y, u] of [[-.14, .34], [.16, .16], [.02, .44]]) b.bola([pt[0] * .6 + R * 1.52, y, cin + u], .055, '#c9c46a', .1); }
    for (let i = 0; i < 8; i++) { const w = i / 8 * PI * 2, w2 = w + .74, P = (x, r, u) => [Math.cos(x) * R * r, Math.sin(x) * R * r, u - baixo * .4 + z]; b.placa([P(w, 1, 1.02), P(w2, 1, 1.02), P(w2, 1.5, .62 + (i % 3) * .13), P(w + .37, 1.45, .74), P(w, 1.5, .5 + (i % 2) * .2)], i % 2 ? pn : tom(pn, -.25)); }
    const o = s => [pt[0], torto + s * (L + .13), U + .12], sw = Math.sin(a) * .1, mao = (s, f, l, u) => { const M = [pt[0] + f, s * l, U + u]; membro(b, o(s), M, R * .46, v && s > 0 ? pn : k, k, [-.02, .08, -.1], s); b.bola(M, R * .3, esc, .02); garra(b, M, s, osso, .2); return M; };
    if (tipo === 0) { mao(1, .74 + sw, .3, .12); mao(-1, .58 - sw, .36, -.08); b.osso([pt[0] - .5, -.05, U + .62], .03, [pt[0] + .1, .02, U + .08], .035, '#5a4632', .02); if (v) b.osso([pt[0] - .2, .3, U + .7], .03, [pt[0] + .05, .16, U + .1], .03, '#5a4632', .02); }
    if (tipo === 1) for (const s of [-1, 1]) mao(s, .5 + s * sw * 2.4, .42, -.62);
    if (tipo === 2) { const M = mao(1, .4, .4, .4); mao(-1, .4, .34, -.2); b.bola(soma(M, [.06, 0, .2]), .16, osso, .14); for (const s of [-1, 1]) b.bola(soma(M, [.19, s * .06, .21]), .04, '#1c1012', .22); }
    if (G) { const M = mao(1, .4, .74, .02); mao(-1, .62, .62, -.1); const D = [-.12, .2, .97], T = soma(M, D, 1), P = (y, u) => soma(T, [.02, y, u]); b.osso(soma(M, D, -.3), .05, T, .06, '#4a3626', .08); b.placa([P(-.36, -.2), P(.36, -.2), P(.36, .5), P(.2, .72), P(-.2, .72), P(-.36, .5)], '#7a7f86', { fio: '#3a3d44', lf: .05, fixo: 1, frente: .14 }); for (const u of [.1, .3, .5]) b.osso(P(-.12, u), .025, P(.12, u), .025, '#3a3d44', .2); }
    if (tipo === 4) { const A = mao(1, .4, .36, -.2), D = [.62, -.1, .5], p2 = soma(A, D, 1.05); mao(-1, .5, .3, -.04); b.osso(soma(A, D, -.9), .04, p2, .04, '#4f3a28', .1); b.lamina(p2, [.7, -.1, .5], .5, { cor: '#8f7a62', w: .1, frente: .12 }); for (const s of [-1, 1]) b.osso([pt[0], s * .26, U + .24], .16, [pt[0], s * .5, U], .12, '#4d2a26', .08); }
    // cabeça caída de lado, olhos fundos (um deles vazio) e o queixo pendurado
    const r = G ? .3 : .27, p = (f, s, u) => [h[0] + f, h[1] + s + u * torto * 1.5, h[2] + u]; b.bola(h, r, k, 0, r * 1.05); b.osso(p(.12, -.07, -.17), .11, p(.12, .07, -.17), .11, k, .03);
    b.placa([p(.3, -.13, -.11), p(.32, .13, -.11), p(.29, .1, -.36), p(.29, -.1, -.38)], '#1a0709', { fixo: 1, frente: .18 }); for (const s of [-.09, -.02, .06]) { b.placa([p(.33, s, -.11), p(.33, s + .05, -.11), p(.33, s + .025, -.18)], osso, { fixo: 1, frente: .22 }); b.placa([p(.32, s, -.35), p(.32, s + .05, -.35), p(.32, s + .025, -.28)], osso, { fixo: 1, frente: .22 }); }
    for (const s of [-1, 1]) { b.bola(p(.23, s * .115, .03), .078, '#170a0c', .14); if (s > 0 || !v) b.bola(p(.28, s * .115, .03), .038, C.olho, .2); }
    if (tipo === 4) { b.bola(p(-.04, 0, .12), .3, '#3b2f33', .04, .24); b.osso(p(.02, -.3, .06), .06, p(.02, .3, .06), .06, '#4d2a26', .08); b.osso(p(.22, .08, .2), .035, p(.26, .24, .52), .008, '#b08a3c', .16); } else for (let i = 0; i < 6; i++) { const y = (i / 5 - .5) * .42; b.osso(p(-.04, y, .2 - Math.abs(y) * .4), .05, p(-.24 + (i % 2) * .1, y * 1.7, -.2 - (i % 3) * .1), .008, '#2a2624', .02); }
    b.fecha(); c.restore();
  }
  // ROBÔS: ninjas mecânicos de chapa escura, juntas aparentes e um visor aceso
  const ROBOS = { chapa: ['#5d6a86', '#3d4358'], luz: ['#3ff5ff', '#ff3fa4'] };
  function caixa(b, m, x, y, z, cor, o = {}) { const P = (i, j, k) => [m[0] + i * x + (o.inc || 0) * k * z, m[1] + j * y, m[2] + k * z], F = [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], .22], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1], .04], [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1], -.16], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], -.16], [[-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1], -.26]]; for (const f of F) b.placa(f.slice(0, 4).map(q => P(...q)), tom(cor, f[4]), { fixo: 1, fio: '#12121c', lf: .025, frente: o.frente || 0 }); }
  function robo(c, tipo, fi, q, C, v = 0) {
    const G = tipo === 3, S = [1.08, 1, 1.05, 1.5, 1.12][tipo]; c.save(); c.scale(S, S); const b = mesa(c, fi), a = q * PI * 2, k = ROBOS.chapa[v], lz = ROBOS.luz[v], junta = '#1c1d28', baixo = tipo === 1 ? .38 : 0, tr = [.3, .74, .12, .16, .24][tipo];
    const z = pernas(b, q, 1, { alt: 1 - baixo * .5, passo: [.7, .84, .5, .46, .6][tipo], larg: G ? .3 : .19, r: G ? .2 : .13, cor: junta, canela: k, placa: k, joelho: lz, bota: junta }), U = 1.62 - baixo + z, pt = [tr * .7, 0, U], h = [tr + .12, 0, U + .5], L = G ? .46 : .27, cin = 1 - baixo * .5 + z;
    b.osso([0, 0, cin], G ? .22 : .13, pt, G ? .24 : .14, junta); caixa(b, [0, 0, cin + .04], G ? .24 : .16, G ? .3 : .19, .1, k); caixa(b, [pt[0], 0, U + .04], G ? .32 : .21, L, G ? .34 : .26, k, { inc: .18, frente: .03 });
    b.bola([pt[0] + (G ? .4 : .27), 0, U + .06], G ? .13 : .075, lz, .16); b.bola([pt[0] + (G ? .42 : .29), 0, U + .06], G ? .06 : .035, '#ffffff', .2); for (const s of [-1, 1]) b.osso([pt[0] - .24, s * .12, U + .2], .055, [pt[0] - .36, s * .14, U + (G ? .62 : .44)], .045, junta, -.02);
    const sw = Math.sin(a) * .12, mao = (s, f, l, u) => { const o = [pt[0], s * (L + .12), U + .14], M = [pt[0] + f, s * l, U + u], r = G ? .19 : .11; const J = membro(b, o, M, r * .7, junta, k, [-.1, .1, -.06], s); b.bola(o, r * 1.25, k, .05); b.bola(J, r * .62, lz, .05); b.bola(M, r * .75, junta, .02); return M; };
    const feixe = (M, D, l) => { b.osso(M, .035, soma(M, D, .16), .045, junta, .12); b.osso(soma(M, D, .16), .075, soma(M, D, l), .03, lz, .12); b.osso(soma(M, D, .18), .032, soma(M, D, l * .96), .012, '#ffffff', .18); };
    if (tipo === 0) { feixe(mao(1, .4 + sw, .46, .02), [.4, .3, .86], 1.25); mao(-1, .1 - sw, .46, -.36); }
    if (tipo === 1) for (const s of [-1, 1]) { const M = mao(s, .46 + s * sw, .5, -.28); b.lamina(M, [.9, s * .24, .2], .85, { lado: s, cor: '#c3cede', guarda: lz, frente: .1 }); }
    if (tipo === 2) { const M = mao(1, .46, .4, .14); mao(-1, .3, .42, -.24); b.osso(soma(M, [-.1, 0, 0]), .12, soma(M, [.4, 0, .02]), .1, k, .08); b.bola(soma(M, [.44, 0, .02]), .085, lz, .14); }
    if (G) for (const s of [-1, 1]) { const M = mao(s, .44 + s * sw, .84, -.2); caixa(b, soma(M, [.06, 0, -.04]), .22, .2, .22, k, { frente: .1 }); b.osso(soma(M, [.29, -.12, 0]), .035, soma(M, [.29, .12, 0]), .035, lz, .2); caixa(b, [pt[0], s * .66, U + .34], .22, .2, .16, k, { frente: .08 }); }
    if (tipo === 4) { const A = mao(1, .4, .38, -.16), D = [.66, 0, .5], p2 = soma(A, D, 1); mao(-1, .42, .3, .02); b.osso(soma(A, D, -.9), .04, p2, .04, junta, .1); feixe(p2, D, .55); b.placa([[pt[0] + .56, -.52, U + .3], [pt[0] + .6, -.1, U + .36], [pt[0] + .6, -.1, U - .34], [pt[0] + .56, -.32, U - .54], [pt[0] + .52, -.54, U - .3]], k, { fio: lz, lf: .04, frente: .1 }); }
    // cabeça: elmo em bloco, visor em fenda e aletas
    const p = (f, s, u) => [h[0] + f, h[1] + s, h[2] + u], r = G ? 1.12 : 1; b.osso(p(-.04, 0, -.3), .08, h, .08, junta); caixa(b, p(0, 0, .02), .2 * r, .2 * r, .19 * r, k, { frente: .05 }); caixa(b, p(.06, 0, -.2), .15 * r, .13 * r, .07, junta, { frente: .06 });
    if (v && tipo !== 4) { b.bola(p(.21 * r, 0, .04), .105, '#0a0a12', .2); b.bola(p(.24 * r, 0, .04), .07, lz, .24); b.bola(p(.27 * r, 0, .05), .028, '#ffffff', .28); } else { b.placa([p(.215 * r, -.19 * r, .1), p(.215 * r, .19 * r, .1), p(.215 * r, .15 * r, -.03), p(.215 * r, -.15 * r, -.03)], '#0a0a12', { fixo: 1, frente: .2 }); b.placa([p(.225 * r, -.17 * r, .075), p(.225 * r, .17 * r, .075), p(.225 * r, .13 * r, .005), p(.225 * r, -.13 * r, .005)], lz, { fixo: 1, frente: .24 }); }
    for (const s of v ? [1] : [-1, 1]) b.osso(p(-.06, s * .2, .12), .035, p(-.2, s * .3, G ? .62 : .5), .012, v ? lz : k, .06); b.fecha(); c.restore();
  }
  // SOMBRAS: vultos altos sem pernas, de fumaça preta, braços compridos demais, garras e boca rasgada
  function espectro(c, tipo, fi, q, C, v = 0) {
    const G = tipo === 3, S = [1.1, 1, 1.05, 1.5, 1.14][tipo]; c.save(); c.scale(S, S); const b = mesa(c, fi), a = q * PI * 2, k = C.inim, m = C.tom, cl = tom(m, .22), baixo = tipo === 1 ? .55 : 0, tr = [.4, .95, .16, .26, .34][tipo], U = 1.72 - baixo + Math.sin(a) * .06, pt = [tr * .7, 0, U], h = [tr + .2, 0, U + (tipo === 1 ? .22 : .5)], L = G ? .34 : .18, R = G ? .36 : .23;
    // cauda de fumaça que se desfaz em pontas
    for (let n = 0; n < (G ? 7 : 5); n++) { const l = G ? 6 : 4, y = (n / l - .5) * (G ? 1.1 : .7); let u = [pt[0] - .04, y * .5, U - .1], r = R * .8; for (let i = 1; i < 6; i++) { const w = i / 5, A = [pt[0] * (1 - w) - w * (.42 + (n % 2) * .3) - (tipo === 1 ? w * .7 : 0) + Math.sin(a - i * .9 + n * 1.7) * .1 * w, y * (.5 + w * .75) + Math.cos(a - i + n) * .06, (U - .1) * (1 - w * (n % 2 ? .97 : .82)) + .05], r2 = R * .8 * (1 - w) ** .8 + .012; b.osso(u, r, A, r2, i < 3 ? k : tom(k, .05), -.02 * i); u = A; r = r2; } }
    b.osso([pt[0], -L, U + .06], R, [pt[0], L, U + .06], R, k, .01); b.osso([pt[0] * .5, 0, U - .4], R * .8, pt, R * 1.05, k);
    for (let i = 0; i < 5; i++) { const y = (i / 4 - .5) * L * 3.2; b.osso([pt[0] - .1, y, U + .22], .1, [pt[0] - .46 - (i % 2) * .16, y * 1.35 + Math.sin(a + i) * .05, U + .52 - (i % 2) * .3], .008, m, -.02); }
    const sw = Math.sin(a) * .13, garras = (M, s, l) => { for (let i = 0; i < 4; i++) { const w = (i - 1.5) * .13, J = soma(M, [l * .5, w * 1.3 + s * .03, .06]); b.osso(M, .045, J, .032, k, .08); b.osso(J, .032, soma(M, [l, w * 1.7 + s * .04, -.16]), .004, cl, .1); } }, mao = (s, f, l, u, g2 = .42, e = 0) => { const o = [pt[0], s * (L + .12), U + .12 - e], M = [pt[0] + f, s * l, U + u]; membro(b, o, M, R * .44, k, k, [-.1, .3, .16], s); garras(M, s, g2); return M; };
    if (tipo === 0) { mao(1, .78 + sw, .5, .1); mao(-1, .62 - sw, .56, -.3); if (v) { mao(1, .3 - sw, .74, -.66, .34, .3); mao(-1, .34 + sw, .74, -.6, .34, .3); } }
    if (tipo === 1) for (const s of [-1, 1]) mao(s, .56 + s * sw * 2, .5, -.7);
    if (tipo === 2) { const M = mao(1, .5, .44, .4, .26); mao(-1, .36, .5, -.3); b.bola(soma(M, [.2, 0, .24]), .17, C.olho, .14); b.bola(soma(M, [.2, 0, .24]), .09, '#ffffff', .18); }
    if (G) { mao(1, .74 + sw, .9, .2, .62); mao(-1, .7 - sw, .9, -.24, .62); mao(1, .36, 1.02, -.7, .46, .3); mao(-1, .36, 1.02, -.66, .46, .3); }
    if (tipo === 4) { const A = mao(1, .46, .4, -.1, .18), D = [-.18, .1, .97], T = soma(A, D, 1); mao(-1, .5, .3, -.34, .18); b.osso(soma(A, D, -1), .04, T, .04, cl, .1); b.lamina(T, [.92, -.2, -.24], 1.15, { lado: 1, w: .11, cor: '#c9c4d8', frente: .14, guarda: cl }); }
    // cabeça alongada, coroada de pontas, olhos rasgados e a boca aberta em lâminas de luz
    const r = G ? .3 : .25, p = (f, s, u) => [h[0] + f, h[1] + s, h[2] + u]; b.bola(h, r, k, .02, r * 1.2); b.osso(p(-.04, 0, .08), r * .85, p(-.4, 0, .22 + (v ? .14 : 0)), .02, k, -.02);
    if (v || G) for (const s of [-1, 1]) { b.osso(p(0, s * .17, .16), .07, p(-.04, s * .36, .44), .045, m, .06); b.osso(p(-.04, s * .36, .44), .045, p(.12, s * .42, .74), .006, m, .06); } else for (const s of [-.2, 0, .2]) b.osso(p(-.02, s, .16), .08, p(-.16, s * 1.5, .52 - Math.abs(s)), .006, m, .04);
    for (const s of [-1, 1]) { b.placa([p(.26, s * .03, .0), p(.2, s * .24, .15), p(.21, s * .2, .02), p(.26, s * .07, -.045)], C.olho, { fixo: 1, frente: .2 }); if (G) b.placa([p(.25, s * .05, .13), p(.17, s * .2, .25), p(.19, s * .17, .17), p(.25, s * .07, .1)], C.olho, { fixo: 1, frente: .2 }); }
    b.placa([p(.25, -.17, -.09), p(.27, -.08, -.13), p(.27, 0, -.1), p(.27, .08, -.13), p(.25, .17, -.09), p(.25, .1, -.22), p(.26, .05, -.17), p(.26, 0, -.26), p(.26, -.05, -.17), p(.25, -.1, -.22)], tom(C.olho, -.12), { fixo: 1, frente: .19 }); b.fecha(); c.restore();
  }
  // povo da fase -> [pintor, aparências por papel, cor do contorno]
  const POVOS = { oni: [oni, t => ONIS[t].length, (C, t, v) => ONIS[t][v].pele], zumbi: [zumbi, () => 2, (C, t, v) => ZUMBIS.pele[v]], robo: [robo, () => 2, (C, t, v) => ROBOS.luz[v]], sombra: [espectro, () => 2, C => C.rim], ninja: [(c, t, fi, q, C) => sombra(c, t, fi, q, C), () => 1, C => C.rim] };
  g.Corpo = { F: { mesa, pernas, membro, garra, caixa, soma, meio, tom }, POVOS, FURIA, oni, ren, bracos, recebe, peca, PECAS, sombra, proj, tom, REN }; if (typeof module !== 'undefined') module.exports = g.Corpo;
})(typeof window !== 'undefined' ? window : globalThis);
