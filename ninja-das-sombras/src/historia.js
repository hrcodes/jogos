/* A história de Ren em silhuetas: o começo, o final e o final secreto (reservas dos animados), e os textos de cada fase. Quadro = { t, p, pinta(ctx, largura, altura, segundos) } */
(function (g) {
  const { po, re, ov, li, cu, luz } = g.Tintas, K = '#1d0b12', rng = g.Logica.rng;
  const SIL = { base: K, couro: K, gola: '#c9a08a', fita: '#ffe9c0', brilho: '#2a121b', aco: '#2a121b', capa: K, forro: '#5c1016', faixa: '#e0332a', ouro: '#7a2a20', pele: '#4a2228', cabelo: K, olho: '#ffe9c0', iris: K, mascara: K, lam: '#8a6a68' };
  // reserva da abertura animada: conta a mesma história. [título, texto, qual dos seis desenhos]
  const TEXTO = [
    ['A Vila dos Lampiões', 'Toda noite, Ren medita. Aya, sua irmã, guarda a última chama do reino.', 0],
    ['Uma noite diferente', 'Mas, nesta noite, havia algo diferente na sombra dele.', 1],
    ['A sombra se solta', 'Ela saltou da parede. Ren tentou cortá-la, mas a lâmina não conseguiu.', 3],
    ['Aya é levada', 'A sombra levou Aya para a escuridão. Com Ren, ficou só a fita da irmã.', 2],
    ['A chama se partiu', 'Cada chefão guarda um pedaço. Quem Ren vence deixa com ele o seu poder.', 4],
    ['A jornada começa', 'Trazer Aya de volta. E descobrir por que a própria sombra fez isso.', 5],
  ];
  const casa = (c, x, y, s, acesa) => { c.save(); c.translate(x, y); c.scale(s, s); re(c, K, -2, -2, 4, 2.2); po(c, K, -3.1, -1.8, -2, -2.5, -1.2, -3.5, 1.2, -3.5, 2, -2.5, 3.1, -1.8); for (const a of [-1.3, .4]) { re(c, acesa ? '#ffd27a' : '#4a1a20', a, -1.5, .9, .9); re(c, K, a + .4, -1.5, .1, .9); } c.restore(); };
  const morro = (c, cor, W, y, h, f) => { c.fillStyle = cor; c.beginPath(); c.moveTo(-1, 40); for (let x = -1; x <= W + 1; x += .5) c.lineTo(x, y - Math.sin(x * .23 + f) * h - Math.sin(x * .61 + f * 2) * h * .35); c.lineTo(W + 1, 40); c.fill(); };
  const ren = (c, x, y, s, t, f = 1) => { c.save(); c.translate(x, y); c.scale(s * f, s); for (const d of [0, .2]) cu(c, '#e0332a', .17, -.1, -2.05, -1.1, -2.4 + Math.sin(t * 5 + d * 6) * .25, -2.3 + d, -1.95 + d + Math.sin(t * 5 - 1) * .3); g.Corpo.ren(c, .42, 0, 0, SIL); c.restore(); };
  const aya = (c, x, y, s, t) => { c.save(); c.translate(x, y); c.scale(s, s); luz(c, '#ffe08a', 1, -.75, 2.6 + Math.sin(t * 6) * .12, .85); po(c, K, -.62, 0, -.25, -1.25, .25, -1.25, .62, 0); ov(c, K, 0, -1.6, .42, .44); ov(c, K, -.05, -2.08, .24, .2); li(c, K, .15, .1, -1, .9, -1.05); re(c, '#fff0b8', .78, -1.05, .4, .55); re(c, K, .74, -1.12, .48, .1); re(c, K, .74, -.54, .48, .09); c.restore(); };
  const mestre = (c, x, y, s, t) => { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = K; c.beginPath(); c.moveTo(-3, .5); c.bezierCurveTo(-2.4, -3, -1.5, -4.2, -.6, -4.7); c.quadraticCurveTo(0, -5.6, .6, -4.7); c.bezierCurveTo(1.5, -4.2, 2.4, -3, 3, .5); c.fill(); for (let i = 0; i < 6; i++) cu(c, K, .4, -2 + i * .8, -1, -3 + i * 1.2, -2.5 + Math.sin(t + i) * .4, -4.4 + i * 1.75, -1.9 - Math.sin(t * 1.4 + i) * .7); po(c, '#fff0c8', -.5, -4.45, -.08, -4.12, -.45, -4.05); po(c, '#fff0c8', .5, -4.45, .08, -4.12, .45, -4.05); c.restore(); };
  function pinta(c, w, h, n, t) {
    const e = h / 14, W = w / e, m = W / 2, r = rng(n * 7 + 2), estreito = W < 12; c.setTransform(e, 0, 0, e, 0, 0);
    const ceu = [['#c23a28', '#ff9a4a'], ['#4a1526', '#b5342c'], ['#2e0e20', '#8a2030'], ['#8f2030', '#e0643a'], ['#a82c30', '#f0894a'], ['#d6402b', '#ffb15a']][n], q = c.createLinearGradient(0, 0, 0, 12); q.addColorStop(0, ceu[0]); q.addColorStop(1, ceu[1]); re(c, q, 0, 0, W + 1, 15);
    const lx = estreito ? m + 1 : W * .7, lr = n === 5 ? (estreito ? 2.9 : 4.1) : 2.7, ly = n === 5 && estreito ? 4.2 : 5; if (n !== 2) { c.globalAlpha = .18; ov(c, '#fff0c8', lx, ly, lr * 1.3); c.globalAlpha = 1; ov(c, n === 1 ? '#f0603c' : '#ffe9c0', lx, ly, lr); }
    morro(c, ['#a8352c', '#6b1c28', '#571628', '#a83030', '#b83a30', '#c8452e'][n], W, 9.3, 1.1, n + t * .01); morro(c, ['#74222a', '#451322', '#3a0f1f', '#6e1f2a', '#7c2530', '#8c2a2a'][n], W, 10.8, .7, n * 2 + 1);
    if (n === 0) { for (let i = 0; i < W / 4 + 1; i++) casa(c, i * 4.1 + .5, 11.4 + (i % 2) * .7, .62 + (i % 3) * .12, 1); re(c, K, 0, 12, W + 1, 3); ren(c, m - 2, 12.1, .95, t); aya(c, m + 1, 12.1, .95, t); for (let i = 0; i < 14; i++) { const x = r() * W, y = 10 - ((t * .35 + r() * 9) % 9); luz(c, '#ffe08a', x, y, .5, .7); re(c, '#fff0b8', x - .1, y - .13, .2, .26); } }
    if (n === 1) { for (let i = 0; i < W / 4 + 1; i++) casa(c, i * 4.1 + .5, 11.6 + (i % 2) * .6, .66 + (i % 3) * .12, i * 4.1 > (t * 5) % (W + 14)); mestre(c, lx, 11.6, 1.7, t); re(c, K, 0, 12, W + 1, 3); for (let i = 0; i < W; i += 1.15) { const y = 12.1 + Math.sin(t * 3 + i * 2) * .15; ov(c, K, i, y, .55, .7); ov(c, '#fff0c8', i - .13, y - .3, .07); ov(c, '#fff0c8', i + .13, y - .3, .07); } }
    if (n === 2) { luz(c, '#ff8a4a', m, 7, 7, .5); mestre(c, m, 13, 2.05, t); const y = 8.6 + Math.sin(t * 1.5) * .25; aya(c, m - .3, y, 1.15, t); for (let i = 0; i < 5; i++) cu(c, K, .55, m - 3.6 + i * .3, 11 + i * .5, m - 3 + i * .4, y - .9 + i * .55, m - .7 + i * .28, y + .15 + i * .1); for (let i = 0; i < 26; i++) { const x = r() * W, yy = 13 - ((t * 1.2 + r() * 13) % 13); ov(c, '#ffc27a', x + Math.sin(t + i) * .3, yy, .05 + r() * .07); } }
    if (n === 3) { re(c, K, 0, 12, W + 1, 3); re(c, '#e8a05a', 0, 11.9, W + 1, .5); ren(c, m - 2.2, 12, 1.35, t); const d = Math.min(1, t / 3) * 2.8 + Math.sin(t * 2) * .1; c.globalAlpha = .82; c.save(); c.translate(m - 1 + d, 12 - d * .5); c.rotate(.35); c.scale(1.35, 1.35); ov(c, '#5b1a6e', 0, -1.45, .56, .52); po(c, '#5b1a6e', -.45, 0, -.36, -1.1, .36, -1.1, .45, 0); po(c, '#fff', -.35, -1.55, -.05, -1.4, -.3, -1.34); po(c, '#fff', .35, -1.55, .05, -1.4, .3, -1.34); c.restore(); c.globalAlpha = 1; for (let i = 0; i < 4; i++) cu(c, '#5b1a6e', .16, m - 2.2, 12, m - .8, 12.2 - i * .4, m - 1 + d, 12 - d * .5 - i * .35); }
    if (n === 4) { re(c, K, 0, 12, W + 1, 3); const a = estreito ? 3 : 5; for (let i = 0; i < a; i++) { const x = W * (i + .5) / a, y = 6.2 + Math.sin(t * 1.4 + i) * .3 + (i % 2) * 1.3; luz(c, '#fff0b8', x, y, 2, .9); po(c, '#fff7dc', x - .35, y + .3, x, y - 1.05, x + .42, y + .3, x, y + .65); po(c, '#ff8a2a', x - .17, y + .3, x, y - .35, x + .2, y + .3, x, y + .5); c.save(); c.translate(x, 12.1); c.scale(.62, .62); const z = i % 3; if (z === 0) { po(c, K, -1.4, 0, -.9, -2, .9, -2, 1.4, 0); ov(c, K, 0, -2.5, .7); po(c, K, -1.1, -2.7, 0, -3.5, 1.1, -2.7); po(c, K, -.1, -3.3, -1, -4.4, 0, -3.7, 1, -4.4, .1, -3.3); } else if (z === 1) { for (let j = 0; j < 9; j++) { const b = -2.9 + j * .33; cu(c, K, .42, 0, -.6, Math.cos(b) * 1, -1 + Math.sin(b) * 2, Math.cos(b) * 2.3, -1 + Math.sin(b) * 2.3); } po(c, K, -.8, -2.5, 0, -.4, .8, -2.5, 0, -1.9); } else { ov(c, K, 0, -.9, 1.7, 1.1); ov(c, K, -.8, -1.9, .5); ov(c, K, .8, -1.9, .5); } for (const s of [-1, 1]) ov(c, '#fff0c8', s * (z === 2 ? .8 : .28), z === 0 ? -2.45 : z === 1 ? -1.7 : -1.95, .13); c.restore(); } }
    if (n === 5) { const y = estreito ? 7.6 : 10.6, x = estreito ? m - .5 : W * .66; po(c, K, x - 9, 15, x - 6, y + 1, x - 4.6, y, x + 4.6, y, x + 6, y + 1, x + 9, 15); po(c, K, x - 6.8, y + 1.2, x - 5, y + .05, x - 6.2, y - .35); po(c, K, x + 6.8, y + 1.2, x + 5, y + .05, x + 6.2, y - .35); for (let i = -9; i < 10; i++) li(c, '#4a1a20', .07, x + i * .48, y + .25, x + i * .86, 15); ren(c, x, y + .05, 1.55, t); for (let i = 0; i < 20; i++) { const u = (r() * W + t * (1 + r())) % (W + 2), v = (r() * 13 + t * .5) % 13; c.save(); c.translate(u, v); c.rotate(t + i); ov(c, '#ffd9b0', 0, 0, .16, .08); c.restore(); } }
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
  // ---------- peças das silhuetas do final ----------
  const PAPEL = '#fff0c8';
  const brasa = (c, x, y, s, t) => { luz(c, '#ff9a3a', x, y, 1.5 * s + Math.sin(t * 7 + x) * .1, .9); po(c, '#ff8a2a', x - .3 * s, y + .3 * s, x, y - .75 * s, x + .3 * s, y + .3 * s, x, y + .5 * s); po(c, PAPEL, x - .14 * s, y + .25 * s, x, y - .25 * s, x + .14 * s, y + .25 * s, x, y + .4 * s); };
  // a sombra de Ren: o mesmo coque, as mesmas duas espadas
  const sombra = (c, x, y, s, t, f = 1, cor = '#14060f') => { c.save(); c.translate(x, y); c.scale(s * f, s); for (const d of [0, .2]) cu(c, '#8c1424', .17, -.1, -2.05, -1.1, -2.4 + Math.sin(t * 3 + d * 6) * .25, -2.3 + d, -1.95 + d + Math.sin(t * 3 - 1) * .3); g.Corpo.ren(c, .42, 0, 0, { ...SIL, base: cor, couro: cor, gola: '#2a1020', fita: '#8c1424', brilho: cor, capa: cor, cabelo: cor, forro: '#3a0c18', faixa: '#8c1424', pele: '#2a1020', olho: '#ff3a4a', lam: '#5a2030' }); c.restore(); };
  const rosto = (c, x, y, s, cor, pele, olho, f = 1) => { c.save(); c.translate(x, y); c.scale(s * f, s); po(c, cor, -2.6, 3.6, -1.9, 1.7, 1.9, 1.7, 2.6, 3.6); po(c, pele, -1.15, -.9, 1.15, -.9, 1.2, .5, .45, 1.6, -.45, 1.6, -1.2, .5); ov(c, cor, 0, -1.05, 1.35, .75); ov(c, cor, .1, -2, .55, .5); po(c, cor, -1.35, -1, -1.35, .7, -1.05, .2, -.95, -.7); po(c, cor, 1.35, -1, 1.35, .7, 1.05, .2, .95, -.7); li(c, '#c8281e', .16, -1.3, -1.45, 1.3, -1.45); li(c, cor, .13, -1.2, -.55, 1.2, .2); ov(c, cor, -.45, -.02, .42, .36); po(c, olho, .2, -.05, .5, -.2, .82, -.02, .5, .1); ov(c, cor, .52, -.05, .1); li(c, cor, .08, .15, -.38, .85, -.3); li(c, cor, .07, -.25, .95, .25, .95); c.restore(); };
  // [título, por que Ren está aqui, o que ele descobre ao vencer (puxa a próxima fase): uma linha por ideia, separadas por |; a que começa com ! ganha destaque]
  const HISTORIA = {
    nanquim: ['O clã traiu', 'Alguém do clã abriu o portão para a sombra. Ren vem buscar os traidores, e saber aonde ela levou Aya.', 'A chama que Aya protegia se partiu em 15 brasas.|Ren achou a primeira. Juntas, elas levam até Aya.|!Para pegar a próxima brasa, Ren precisa enfrentar os onis.'],
    onis: ['A estrada sem lua', 'Os onis guardam a próxima brasa e fecharam a estrada. As famílias só escapam se o sol nascer.', 'O sol nasceu, e Ren pegou a segunda brasa.|Numa árvore, Ren encontra um cartaz de teatro.|!É Aya no cartaz.'],
    teatro: ['A peça', 'O cartaz trouxe Ren até aqui. No palco, alguém encena o sequestro de Aya, gesto por gesto.', 'Quem escreveu a peça sabia de tudo antes de acontecer.|!As máscaras vieram do cemitério.'],
    lirios: ['Os mortos', 'Ren segue as máscaras até o cemitério. As lápides têm nomes da vila, e datas de cem anos à frente.', 'Aquelas mortes ainda vão acontecer.|!As brasas se acendem e levam Ren para o futuro.'],
    neon: ['A estátua', 'Cem anos à frente, todos rezam para uma estátua: o Mestre das Sombras.', '!Espera!|As espadas da estátua são idênticas às espadas de Ren?|!Como assim?'],
    trovao: ['', '', ''],
    onda: ['', '', ''],
    origami: ['', '', ''],
    biblioteca: ['', '', ''],
    espelho: ['', '', ''],
    floresta: ['', '', ''],
    forja: ['', '', ''],
    dojo: ['', '', ''],
    muralha: ['', '', ''],
    trono: ['', '', ''],
  };
  const FALA = { mukade: 'O clã já escolheu um lado.', akagane: 'O sol não nasce mais aqui.', kuragari: 'A peça termina com você.', gasha: 'Nós esperamos cem anos.', tetsu: 'Alvo reconhecido: Mestre.', raijin: '', umibozu: '', tsuru: '', escriba: '', espelho: '', kyubi: '', ferreiro: '', titereiro: '', portao: '', mestre: '', galinha: '' };
  // ---------- o final ----------
  const quadro = (t, p, ceu, f) => ({ t, p, pinta: (c, w, h, s) => { const e = h / 14, W = w / e, m = W / 2, ap = Math.min(1, W / 13), q = c.createLinearGradient(0, 0, 0, 13); c.setTransform(e, 0, 0, e, 0, 0); q.addColorStop(0, ceu[0]); q.addColorStop(1, ceu[1]); re(c, q, 0, 0, W + 1, 15); c.save(); if (ap < 1) { c.translate(m, 12); c.scale(ap, ap); c.translate(-m, -12); } f(c, m, s, W); c.restore(); c.setTransform(1, 0, 0, 1, 0, 0); } });
  const chao = (c, cor = K) => re(c, cor, -60, 12, 200, 9);
  const FINAL = [
    quadro('', '', ['#12060e', '#6a1424'], (c, m, t) => { luz(c, '#ff3a3a', m, 6.5, 9, .5); rosto(c, m - 2.9, 7.4, 1.35, K, '#c98a68', PAPEL); rosto(c, m + 2.9, 7.4, 1.35, '#0a040c', '#2c1024', '#ff3a4a', -1); }),
    quadro('', '', ['#2a1030', '#8a3050'], (c, m, t) => { chao(c); c.save(); c.translate(m + 3.2, 12.05); po(c, '#12060e', -.7, 0, -.7, -1.8, -.35, -2.3, .35, -2.3, .7, -1.8, .7, 0); c.restore(); ov(c, '#ffd0a0', m + 3.2, 12.05, .3, .12); ren(c, m + .9, 12.05, 1.25, t); const d = Math.min(1, t / 3) * 2.6; c.globalAlpha = .85; sombra(c, m - .5 - d, 12.05, 1.25, t, -1, '#2c0c3c'); c.globalAlpha = 1; if (t % 4 < 2.6) li(c, PAPEL, .1, m + .3, 9.4, m - .5, 12.4); for (let i = 0; i < 18; i++) { const x = m - 9 + i * 1.1 + Math.sin(t + i) * .2, y = (i * 3.7 + t * 1.1) % 12; ov(c, '#ff7a90', x, y, .13, .07); } }),
    quadro('', '', ['#3a1020', '#ff9a4a'], (c, m, t) => { luz(c, '#ffd88a', m, 9.6, 6, .9); chao(c); ren(c, m - 2.1, 12.05, 1.7, t); sombra(c, m + 2.1, 12.05, 1.7, t, -1); li(c, '#c98a68', .26, m - 1.2, 9.9, m + .02, 9.7); li(c, '#14060f', .26, m + 1.2, 9.9, m - .02, 9.7); luz(c, PAPEL, m, 9.7, 1.6 + Math.sin(t * 4) * .12, 1); for (let i = 0; i < 16; i++) { const q = (t * .35 + i / 16) % 1; ov(c, i % 3 ? '#ffd88a' : '#ff5a4a', m + 2.6 - q * 4.6, 8 + Math.sin(i * 2.4) * 2.6 * (1 - q) + q * 2, .1 * (1.3 - q)); } }),
    quadro('', '', ['#2c0e20', '#d6602b'], (c, m, t) => { const j = Math.min(1, t / 2.6); luz(c, '#ffc05a', m, 6, 4 + j * 5, .9); for (let i = 0; i < 15; i++) { const a = i / 15 * 6.28 + t * .5, r = 4.6 * (1 - j) + .15; if (j < 1) brasa(c, m + Math.cos(a) * r, 6 + Math.sin(a) * r * .75, .5, t + i); } if (j >= 1) brasa(c, m, 6.2, 2.7 + Math.sin(t * 5) * .08, t); chao(c); aya(c, m + .3, 12.05, 1.5, t); ren(c, m - 3, 12.05, 1.4, t); }),
    quadro('', '', ['#d6402b', '#ffc870'], (c, m, t, W) => { ov(c, '#ffe9c0', m + 3.4, 5.4, 2.6); morro(c, '#a83030', W + 12, 9.6, 1, 1); for (let i = -2; i < W / 3.6 + 2; i++) casa(c, i * 3.6, 11.5 + (i & 1) * .5, .72, t > .4 + (i + 2) * .35); chao(c); re(c, '#7a2a20', -60, 12, 200, 2); ren(c, m - 1.6, 12.2, 1.2, t); aya(c, m + 1, 12.2, 1.15, t); c.save(); c.globalAlpha = .75; c.translate(m - 1.6, 12.2); c.scale(1, -.55); c.transform(1, 0, .5, 1, 0, 0); g.Corpo.ren(c, .42, 0, 0, Object.fromEntries(Object.keys(SIL).map(k => [k, '#2a0c14']))); c.restore(); for (let i = 0; i < 16; i++) { const x = (i * 5.3) % W, y = 11 - ((t * .5 + i * 1.7) % 11); luz(c, '#ffe08a', x, y, .5, .8); re(c, '#fff0b8', x - .1, y - .13, .2, .26); } }),
  ];
  const SECRETO = quadro('', '', ['#e0502c', '#ffd98a'], (c, m, t) => { ov(c, '#fff0c8', m, 5.6, 4); chao(c); ren(c, m - 1.9, 12.05, 1.7, t); c.save(); c.translate(m + 1.9, 12.05); c.scale(1.6, 1.6); po(c, K, -.62, 0, -.25, -1.25, .25, -1.25, .62, 0); ov(c, K, 0, -1.6, .42, .44); ov(c, K, .05, -2.08, .24, .2); li(c, K, .15, .1, -1, .75, -1.35); c.translate(.75, -1.35); c.rotate(.35 + Math.sin(t * 2) * .03); re(c, '#c8281e', -.24, -.07, .48, .1); re(c, '#fff7dc', -.06, -1.9, .13, 1.85); c.restore(); luz(c, '#fff7dc', m + 3.9, 7.4, 1.5, .8); });
  // as legendas do final animado, na ordem de Abertura.FINAL; os quadros acima são a reserva
  const NARRA = [];
  // o resumo da pausa: a primeira frase já vem aberta, e cada fase vencida abre mais uma
  const RESUMO = [
    'Numa noite, a sombra de Ren se soltou da parede e levou Aya, a irmã dele.',
    'O clã tinha aberto o portão para a sombra. A chama que Aya protegia se partiu em 15 brasas, e Ren achou a primeira.',
    'Na estrada dos onis, Ren encontrou um cartaz de teatro com o rosto de Aya.',
    'No palco, o sequestro estava escrito antes de acontecer. As máscaras vinham do cemitério.',
    'As lápides tinham datas de cem anos à frente. As brasas levaram Ren para o futuro.',
    'No futuro, todos rezam para a estátua do Mestre das Sombras. E as espadas dela são as de Ren.',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
  ];
  const COMECO = TEXTO.map(([t, p, n]) => ({ t, p, pinta: (c, w, h, s) => pinta(c, w, h, n, s) }));
  g.Historia = { COMECO, FINAL, NARRA, SECRETO, FALA, RESUMO, depois: id => ((HISTORIA[id] || [])[2] || '').split('|').filter(Boolean), imagem: { onis: ['img/cartaz.jpg', 'Cartaz do Teatro de sombras: O sequestro de Aya'], neon: ['img/espadas.jpg', 'As espadas da estátua e as de Ren, iguais, e o olhar espantado dele'] }, HISTORIA };
})(window);
