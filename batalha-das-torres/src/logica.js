/* Batalha das Torres: regras puras, sem desenho. Roda no navegador (window.Logica) e no Node (testes).
 * Coordenadas: x (lado), z (fundo→frente). */
(function (root) {
  'use strict';
  const NEUTRO = 0, JOGADOR = 1;
  const CASA = { max: 64, ws: 0.5, cwc: 0.3, sc: 1.7, gl: 1.7, raio: 0.8, maxRua: 30, maxRepasse: 40 };
  const TORRE = { ad: 2, supl: 1.75, bs: 12, raio: 0.65, max: 64 };   // alcance por estágio em raioTorre
  // 1 soldado, 2 tanque, 3 avião (nosso: voa por cima de prédios, pedras e tropas de chão; só torre e tanque derrubam)
  // 4 navio (sai do porto na beira da água, contorna a ilha pelo mar, desembarca na praia mais perto do alvo e segue a pé como soldado forte)
  const TROPA = { 1: { hp: 1, atk: 1, vel: 2.1 }, 2: { hp: 2, atk: 2, vel: 1.6 }, 3: { hp: 1, atk: 2, vel: 3.0 }, 4: { hp: 3, atk: 2, vel: 1.5 } };
  const PORTO = { borda: 7.0, X: 7.4, Z: 9.9, praiaX: 6.7, praiaZ: 9.2 };   // porto na borda de cima ou de baixo (o mar que aparece na tela); navio corre no anel X × Z e desembarca na praia
  // artilharia: prédio que se captura e se aponta para um alvo; lança míssil em arco
  const ARTILHARIA = { alcance: 6.5, tiro: 3.2, voo: 1.3, dano: 2, raioDano: 0.7 };
  // ajudas: cada uma vale uma vez por mundo (o jogo guarda quais já foram gastas e passa as que sobram para nova())
  const AJUDA = { voo: 1.6, raio: 1.3, reforco: 10, congela: 8 };
  const ENCOSTA = 0.3;                                   // distância em que tropas inimigas brigam
  const REPASSE = 1.6;                                   // repasse no castelo cheio: velocidade ×1,6, sem limite de castelos
  const TANQUE = { alcance: 1.4, tiro: 1.3 };            // tanque atira na tropa inimiga mais perto

  // ---- fases (mapas próprios) ----
  // p: [tipo, x, z, dono, nivel, wt?]  tipo c = casa, t = torre. pedras: [x, z, r]
  const FASES = [
    // fase 1 = tutorial (src/tutorial.js): o inimigo fica parado até a lição acabar; aí L.luta liga a IA (iaDepois)
    // ids fixos usados pelo tutorial: 0 castelo, 1 casa A, 2 casa B, 3 torre, 4 inimigo
    { nome: 'Tutorial', tutorial: true, ia: {}, iaDepois: { 2: [5, 2.2, 3.8] },
      p: [['c', 0, 5.4, 1, 8], ['c', -2.6, 2.6, 0, 3], ['c', 2.8, 2.0, 0, 4], ['t', 0, -0.6, 0, 3], ['c', 0, -5.2, 2, 10], ['c', -2.8, -2.8, 0, 5]] },
    { nome: 'Duas Margens', ia: { 2: [17, 3.4, 5.4] },
      p: [['c', -2.2, 5.4, 1, 18], ['c', 2.4, 4.6, 0, 6], ['c', -3.4, 0.6, 0, 9], ['t', 0.4, 0.2, 0, 6], ['c', 3.3, -1.6, 0, 5],
        ['c', -1.6, -4.0, 2, 9], ['c', 2.6, -5.6, 2, 6]] },
    { nome: 'Três Coroas', ia: { 2: [12, 1.4, 2.8], 3: [13, 1.4, 2.8] },
      p: [['c', 0, 5.8, 1, 20], ['c', -3.5, 3.0, 0, 4], ['c', 3.5, 3.0, 0, 4], ['t', 0, 1.2, 0, 5], ['c', -3.2, -1.4, 0, 10], ['c', 3.2, -1.4, 0, 10],
        ['c', -2.4, -5.4, 2, 14], ['c', 2.4, -5.4, 3, 14]] },
    { nome: 'Rochedo', ia: { 2: [7, 1, 2.2] }, pedras: [[0, 0.6, 1.3], [-2.6, -2.6, 0.8], [2.8, 2.6, 0.7]],
      p: [['c', -1.8, 5.6, 1, 16], ['c', 2.2, 5.2, 1, 6], ['c', -3.6, 1.6, 0, 8], ['c', 3.6, 0.0, 0, 8], ['t', 0.2, -2.4, 0, 7],
        ['c', -2.6, -5.6, 2, 16], ['c', 2.6, -4.6, 2, 10]] },
    { nome: 'Forja de Ferro', ia: { 2: [8.5, 1.2, 2.4] }, pedras: [[-1.4, 1.2, 0.7], [1.6, -0.6, 0.7]],
      p: [['c', 0, 5.6, 1, 26], ['c', -3.4, 3.4, 0, 6], ['c', 3.4, 2.8, 0, 12, 2], ['t', -3.2, -0.8, 0, 6], ['c', 3.2, -2.4, 0, 7],
        ['c', -1.8, -5.2, 2, 18, 2], ['c', 2.0, -6.0, 2, 8]] },
    { nome: 'Torres Gêmeas', ia: { 2: [8, 1.2, 2.4], 3: [8.5, 1.2, 2.4] },
      p: [['c', 0, 6.0, 1, 30], ['t', -2.2, 3.4, 0, 5], ['t', 2.2, 3.4, 0, 5], ['c', -3.6, 0.4, 0, 9], ['c', 3.6, 0.4, 0, 9], ['c', 0, 0.2, 0, 15],
        ['t', -1.6, -3.0, 2, 6], ['t', 1.6, -3.0, 3, 6], ['c', -3.0, -5.6, 2, 12], ['c', 3.0, -5.6, 3, 12]] },
    { nome: 'O Cerco', ia: { 2: [18, 4, 6.5], 3: [19, 4, 6.5], 4: [20, 4, 6.5] },
      p: [['c', 0, 0.4, 1, 46], ['c', -1.8, 2.8, 0, 6], ['c', 1.8, -2.0, 0, 6], ['t', 2.0, 2.4, 0, 6], ['t', -2.0, -1.8, 0, 6],
        ['c', -3.6, 6.0, 2, 14], ['c', 3.6, 5.6, 3, 14], ['c', 0, -6.0, 4, 14], ['c', -3.8, -3.6, 0, 10], ['c', 3.8, -4.4, 0, 4]] },
    { nome: 'Rei da Ilha', ia: { 2: [16, 2.8, 4.6] }, pedras: [[-1.3, -0.4, 0.7], [1.3, -0.4, 0.7]],
      p: [['c', -2.0, 5.8, 1, 30], ['c', 2.0, 5.8, 1, 30], ['c', 0, 3.0, 0, 10], ['t', -4.3, 1.6, 0, 8], ['t', 4.3, 1.6, 0, 8], ['c', 0, -1.6, 0, 6],
        ['t', -3.4, -2.6, 0, 6], ['t', 3.4, -2.6, 0, 6], ['c', 0, -6.0, 2, 16, 2], ['c', -2.4, -6.6, 2, 12], ['c', 2.4, -6.6, 2, 12]] },
  ];

  // ---- fases 9 a 100: geradas por número (sempre o mesmo mapa para o mesmo número) ----
  // d vai de 0,25 (fase 9) a 2,4 (fase 100): mais inimigos, IA mais rápida, inimigos mais fortes, tanques e torres.
  // A variante (tabela VARIANTES) é escolhida offline por tools/escolhe-fases.js: a primeira em que o robô vence.
  // Variantes mais altas aliviam um pouco a dificuldade, então a busca sempre termina numa fase vencível.
  const TOTAL = 100;
  const NOME_A = ['Baía', 'Ilha', 'Recife', 'Enseada', 'Cabo', 'Atol', 'Vale', 'Pico', 'Porto', 'Farol', 'Duna', 'Lagoa', 'Forte', 'Trilha', 'Ponta', 'Colina', 'Ilhota', 'Praia'];
  const NOME_B = ['do Vento', 'das Gaivotas', 'do Sol', 'da Névoa', 'das Conchas', 'do Coral', 'da Maré', 'do Trovão', 'das Palmeiras', 'do Eco',
    'da Aurora', 'das Pedras', 'da Brisa', 'do Leme', 'das Âncoras', 'da Lua', 'do Ouro', 'das Ondas', 'do Mangue', 'da Areia'];
  const ZONAS_IA = {
    1: [{ x: [-3.6, 3.6], z: [-6.3, -3.8] }],
    2: [{ x: [-3.7, -0.8], z: [-6.3, -3.4] }, { x: [0.8, 3.7], z: [-6.3, -3.4] }],
    3: [{ x: [-2.0, 2.0], z: [-6.3, -4.2] }, { x: [-3.8, -2.4], z: [-3.2, 0.2] }, { x: [2.4, 3.8], z: [-3.2, 0.2] }],
  };
  function gera(n, v = 0) {
    const r = sorteio(n * 7919 + v * 104729 + 13);
    const d = Math.max(0, 0.25 + 2.15 * Math.pow((n - 9) / 91, 1.4) - 0.08 * Math.floor(v / 2));   // 0,25 → 2,4, mais suave no meio
    const ent = (a, b) => a + Math.floor(r() * (b - a + 1)), entre = (a, b) => a + r() * (b - a), um = (a) => +a.toFixed(1);
    const p = [], pedras = [];
    const cabe = (x, z, folga = 2.6) => p.every(q => Math.hypot(q[1] - x, q[2] - z) >= folga) && pedras.every(([a, b, rr]) => Math.hypot(a - x, b - z) >= rr + 1.3);
    const poe = (zona, item, tent = 40) => {
      for (let i = 0; i < tent; i++) {
        const x = um(entre(zona.x[0], zona.x[1])), z = um(entre(zona.z[0], zona.z[1]));
        if (cabe(x, z)) { p.push([item[0], x, z, ...item.slice(1)]); return true; }
      }
      return false;
    };
    const nIA = 1 + (n >= 14 && r() < 0.2 + 0.4 * d ? 1 : 0) + (n >= 45 && r() < 0.3 * d ? 1 : 0);
    // jogador embaixo
    const nJ = d < 0.5 && r() < 0.4 ? 2 : 1, nivelJ = Math.round(Math.max(16, 26 - 6 * d + entre(0, 6)));
    for (let i = 0; i < nJ; i++) poe({ x: nJ === 1 ? [-1.2, 1.2] : i ? [0.8, 3.2] : [-3.2, -0.8], z: [4.6, 6.0] }, ['c', 1, nJ === 1 ? nivelJ : Math.round(nivelJ * 0.7)]);
    // inimigos
    const zonas = ZONAS_IA[nIA], ia = {};
    zonas.forEach((zona, k) => {
      const dono = 2 + k, nCasas = 1 + ent(0, 1 + Math.round(d * 1.4));
      for (let i = 0; i < nCasas; i++) {
        const sorte = r(), tipo = n >= 18 && sorte < 0.06 + 0.1 * d ? 4 : n >= 12 && sorte < 0.16 + 0.3 * d ? 2 : 1;   // 4 base aérea, 2 tanques
        poe(zona, ['c', dono, Math.round((8 + 14 * d + entre(0, 6)) / (nIA > 1 ? 1.25 : 1)), ...(tipo > 1 ? [tipo] : [])]);
      }
      if (r() < 0.15 + 0.45 * d) poe({ x: zona.x, z: [zona.z[0], Math.min(1, zona.z[1] + 2)] }, ['t', dono, Math.round(5 + 4 * d)]);
      if (n >= 30 && r() < 0.25 * d) poe({ x: zona.x, z: [zona.z[0], Math.min(1, zona.z[1] + 2)] }, ['k', dono, Math.round(5 + 3 * d)]);   // artilharia inimiga
      ia[dono] = [um(Math.max(4, 13 - 4 * d + entre(0, 1.5))), um(Math.max(0.8, 2.4 - 0.7 * d)), um(Math.max(1.6, 4.2 - 1.1 * d))];
    });
    // pedras e neutros no meio
    for (let i = ent(0, 3); i > 0; i--) {
      const x = um(entre(-3, 3)), z = um(entre(-3, 3)), rr = um(entre(0.6, 1.0));
      if (cabe(x, z, rr + 1.4)) pedras.push([x, z, rr]);
    }
    const meio = { x: [-3.8, 3.8], z: [-3.6, 3.8] };
    for (let i = ent(3, 6); i > 0; i--) poe(meio, ['c', 0, ent(3, 8 + Math.round(10 * d)), ...(n >= 12 && r() < 0.12 ? [2] : [])]);
    for (let i = ent(0, 2); i > 0; i--) poe(meio, ['t', 0, ent(4, 8)]);
    if (n >= 14 && r() < 0.35 + 0.15 * d) poe(meio, ['k', 0, ent(5, 9)]);                    // artilharia neutra para capturar
    if ((n === 16 || n === 18) && !poe(meio, ['c', 0, ent(4, 9), 4])) {                 // avião no mundo 2: base aérea neutra para capturar
      const q = p.find(q => q[0] === 'c' && q[3] === 0 && !q[5]); if (q) q[5] = 4;          // sem espaço: uma casa neutra vira base aérea
    }
    if (n >= 20 && r() < 0.15) poe(meio, ['c', 0, ent(4, 9), 4]);                             // base aérea neutra
    // porto (navios) do mundo 4 em diante: uma casa simples da beira vira porto (não sorteia nada: o mapa continua igual)
    // porto (navios) do mundo 4 em diante: uma casa simples vai para a borda da ilha, encostada no mar, e vira porto
    // (não sorteia nada: o resto do mapa continua igual)
    const portoNaBorda = dono => {
      for (const q of p.filter(q => q[0] === 'c' && q[3] === dono && !q[5]).sort((a, b) => Math.abs(b[2]) - Math.abs(a[2]))) {
        const x = q[1], z = Math.sign(q[2] || 1) * PORTO.borda;
        const longe = p.every(o => o === q || Math.hypot(o[1] - x, o[2] - z) >= 2.3) && pedras.every(([a, b, rr]) => Math.hypot(a - x, b - z) >= rr + 1.3);
        if (longe) { q[2] = z; q[5] = 5; return true; }
      }
      return false;
    };
    if (n === 31 || n === 33 || (n >= 36 && n % 3 === 0)) portoNaBorda(0);
    if (n >= 40 && n % 4 === 0) portoNaBorda(2);
    return { nome: NOME_A[ent(0, NOME_A.length - 1)] + ' ' + NOME_B[ent(0, NOME_B.length - 1)], ia, pedras, p, gerada: true, d };
  }
  // variante escolhida para cada fase gerada (índice 0 = fase 9); preenchida por tools/escolhe-fases.js
  const VARIANTES = [1,0,0,2,0,0,1,0,0,1,0,2,0,3,1,0,4,0,0,0,3,0,0,0,0,0,2,3,2,1,3,0,0,1,0,0,0,0,0,2,1,6,2,0,3,0,3,10,1,6,0,6,2,0,3,6,7,10,10,11,1,4,7,5,7,5,5,10,2,6,1,12,5,15,7,15,4,12,14,11,11,19,11,35,12,13,16,22,16,18,21,13];
  const FEITAS = FASES.length;
  for (let n = FEITAS + 1; n <= TOTAL; n++) FASES.push(gera(n, VARIANTES[n - FEITAS - 1]));


  function sorteio(s) {
    return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  const AJUDAS = ['bomba', 'reforco', 'congela'];
  function nova(f, semente = 1, F = FASES[f], ajudas = { bomba: true, reforco: true, congela: true }) {
    const predios = F.p.map(([tp, x, z, dono, nivel, wt], id) => ({
      id, tipo: tp === 't' ? 'torre' : tp === 'k' ? 'canhao' : 'casa', x, z, dono, nivel, wt: wt || 1, alvo: null,
      max: tp === 't' ? TORRE.max : CASA.max, cresce: 0, tiro: 0, mira: 0, rua: 0,
    }));
    const ias = Object.entries(F.ia).map(([dono, [ad, rmin, rmax]]) => ({ dono: +dono, ad, rmin, rmax, prox: ad * 0.35 + rmin }));
    return { f, fase: F, t: 0, predios, caminhos: [], tropas: [], balas: [], misseis: [], ajudas: { ...ajudas }, usadas: [], congela: 0,
      calmo: !!F.tutorial, cresceX: 1, bombardeio: null, ias, pedras: (F.pedras || []).map(([x, z, r]) => ({ x, z, r })),
      eventos: [], estado: 'jogando', seq: 1, rnd: sorteio(semente * 977 + f * 31) };
  }

  // ---- fórmulas ----
  const estagio = n => Math.floor(n / 10);
  const vagas = n => (n < 10 ? 1 : n < 30 ? 2 : 3);
  const tempoCrescer = n => (0.9 / Math.sqrt(estagio(n) + 1) + 1) * CASA.gl;
  function intervaloEnvio(p, nCaminhos) {
    const coef = nCaminhos > 1 ? CASA.cwc * (nCaminhos - 1) + 1 : 1;
    const mult = p.dono === JOGADOR ? CASA.sc : CASA.sc * 0.9;
    return (coef * 60) / (CASA.ws * Math.max(p.nivel, 1) + 60) / mult;
  }
  // torre evolui em 10, 30 e no máximo: alcance 1,6 → 2,2 → 2,8 → 3,4 e passa a acertar prédios
  const estagioTorre = p => (p.nivel >= p.max ? 3 : p.nivel >= 30 ? 2 : p.nivel >= 10 ? 1 : 0);
  const raioTorre = p => [1.6, 2.2, 2.8, 3.4][estagioTorre(p)];
  const tempoTiro = p => TORRE.ad / Math.pow(TORRE.supl, estagioTorre(p) * 0.6);   // cadência sobe nos mesmos estágios do alcance
  const raio = p => (p.tipo === 'casa' ? CASA.raio : TORRE.raio);

  const saindo = (J, p) => J.caminhos.filter(c => c.de === p.id);
  const ev = (J, e) => J.eventos.push(e);

  // segmento a-b passa por algum círculo (pedra ou prédio que não é ponta)?
  function distSeg(px, pz, ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    const u = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2));
    return Math.hypot(ax + dx * u - px, az + dz * u - pz);
  }
  function livre(J, a, b) {
    if (a.wt === 4 || a.wt === 5) return true;            // base aérea e porto: avião e navio passam por cima / em volta de tudo
    if (J.pedras.some(r => distSeg(r.x, r.z, a.x, a.z, b.x, b.z) < r.r + 0.12)) return false;
    // a base desenhada do prédio (escala 1,3 no 3D) não pode ser cortada pela estrada
    return !J.predios.some(p => p !== a && p !== b && distSeg(p.x, p.z, a.x, a.z, b.x, b.z) < raio(p) * 1.2);   // base desenhada ≈ 0,9 × escala 1,0
  }

  function podeCriar(J, de, para, dono) {
    return !!de && !!para && de !== para && de.tipo === 'casa' && de.dono === dono && dono !== NEUTRO && livre(J, de, para);
  }

  const semVaga = (J, p) => saindo(J, p).length >= vagas(p.nivel);

  function cria(J, idDe, idPara, dono = JOGADOR) {
    const de = J.predios[idDe], para = J.predios[idPara];
    if (!podeCriar(J, de, para, dono)) return null;
    if (J.caminhos.some(c => c.de === de.id && c.para === para.id)) return null;
    if (semVaga(J, de)) return null;                                                 // sem vaga: corte um antes
    const volta = J.caminhos.find(c => c.de === para.id && c.para === de.id && c.dono === dono);
    if (volta) corta(J, volta, 0);                                                    // inverte o sentido
    const dx = para.x - de.x, dz = para.z - de.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    const c = { id: J.seq++, de: de.id, para: para.id, dono, timer: intervaloEnvio(de, 1) * 0.6,
      ax: de.x + ux * raio(de) * 0.8, az: de.z + uz * raio(de) * 0.8, bx: para.x - ux * raio(para) * 0.8, bz: para.z - uz * raio(para) * 0.8 };
    c.len = Math.hypot(c.bx - c.ax, c.bz - c.az);
    if (de.wt === 5) rotaMar(c, de, para);                 // porto: rota pelo mar até a praia mais perto do alvo, depois a pé
    J.caminhos.push(c); de.cresce = 0;
    ev(J, { tipo: 'caminho', id: c.id, dono });
    return c;
  }

  // corta o caminho na fração f (0 = na casa). Tropas antes do corte voltam; as depois seguem.
  function corta(J, c, f = 0.5) {
    const i = J.caminhos.indexOf(c); if (i < 0) return false;
    J.caminhos.splice(i, 1);
    for (const t of J.tropas) if (t.c === c.id && !t.volta && t.s / c.len < f) t.volta = true;
    ev(J, { tipo: 'corte', id: c.id, dono: c.dono, x: c.ax + (c.bx - c.ax) * f, z: c.az + (c.bz - c.az) * f, f });
    return true;
  }

  // aponta a artilharia para um prédio inimigo ao alcance (neutro e próprio não)
  function mira(J, id, alvoId, dono = JOGADOR) {
    const k = J.predios[id], a = J.predios[alvoId];
    if (!k || !a || k.tipo !== 'canhao' || k.dono !== dono || dono === NEUTRO || a === k) return false;
    if (a.dono === dono || a.dono === NEUTRO || Math.hypot(a.x - k.x, a.z - k.z) > ARTILHARIA.alcance) return false;
    k.alvo = a.id; k.mira = Math.atan2(a.x - k.x, a.z - k.z); ev(J, { tipo: 'mira', id: k.id, alvo: a.id }); return true;
  }
  const intervaloMissil = k => ARTILHARIA.tiro / (1 + 0.25 * Math.min(estagio(k.nivel), 3));

  function trocaDono(J, p, dono) {
    const antes = p.dono; p.dono = dono; p.cresce = 0; p.tiro = 0; p.alvo = null;
    for (const c of saindo(J, p).slice()) corta(J, c, 0);
    ev(J, { tipo: 'captura', id: p.id, dono, antes });
  }

  function mudaNivel(J, p, n) {
    const e0 = estagio(p.nivel), v0 = vagas(p.nivel), n0 = p.nivel, t0 = p.tipo === 'torre' ? estagioTorre(p) : 0;
    p.nivel = Math.min(p.max, n);
    if (p.nivel >= p.max && n0 < p.max) ev(J, { tipo: 'maximo', id: p.id, dono: p.dono });
    if (estagio(p.nivel) !== e0) ev(J, { tipo: 'estagio', id: p.id, sobe: estagio(p.nivel) > e0 });
    if (p.tipo === 'casa' && vagas(p.nivel) > v0) ev(J, { tipo: 'vaga', id: p.id, dono: p.dono, vagas: vagas(p.nivel) });
    if (p.tipo === 'torre' && estagioTorre(p) > t0) ev(J, { tipo: 'alcance', id: p.id, dono: p.dono, estagio: estagioTorre(p) });
    if (p.tipo === 'casa') { const s = saindo(J, p); while (s.length > vagas(p.nivel)) corta(J, s.pop(), 0); }
  }

  function poeTropa(J, c, q) {
    const lado = (J.rnd() - 0.5) * 0.22, ux = (c.bx - c.ax) / c.len, uz = (c.bz - c.az) / c.len;
    const t = { id: J.seq++, c: c.id, de: c.de, para: c.para, dono: c.dono, ax: c.ax, az: c.az, bx: c.bx, bz: c.bz, len: c.len, pts: c.pts, cum: c.cum, sMar: c.sMar, s: 0, volta: false,
      ox: -uz * lado, oz: ux * lado, ...q };
    J.tropas.push(t); return t;
  }

  // castelo no máximo: a tropa amiga não some, segue direto (e mais rápida) por uma das estradas dele, alternando
  function repassa(J, casa, t) {
    // sem estrada (ou rua de repasse cheia): o castelo continua no máximo e a tropa some
    if (casa.wt === 4 && t.tipo !== 3) return false;      // pela pista só passa avião (senão o soldado andaria por cima de pedra)
    if (casa.wt === 5 && t.tipo !== 4) return false;      // pelo porto só passa navio (quem chega a pé não vira barco)
    if (!saindo(J, casa).length || J.tropas.filter(q => q.turbo && q.de === casa.id).length >= CASA.maxRepasse) return false;
    soltaTurbo(J, casa, casa.wt !== 5 && t.tipo === 4 ? 1 : t.tipo || 1, t.hp || 1, t.atk);   // desembarcado segue a pé
    ev(J, { tipo: 'repasse', id: casa.id, dono: t.dono });
    return true;
  }

  function soltaTurbo(J, casa, tipo, hp, atk) {
    const s = saindo(J, casa);
    casa.giro = ((casa.giro || 0) + 1) % s.length;
    poeTropa(J, s[casa.giro], { tipo, hp, atk, vel: (TROPA[tipo] || TROPA[1]).vel * REPASSE, turbo: true });
  }

  function chega(J, t) {
    const alvo = J.predios[t.volta ? t.de : t.para];
    if (alvo.dono === t.dono && alvo.tipo === 'casa' && alvo.nivel >= alvo.max) repassa(J, alvo, t);
    else if (alvo.dono === t.dono) mudaNivel(J, alvo, alvo.nivel + t.atk);
    else {
      const n = alvo.nivel - t.atk;
      if (n < 0) { trocaDono(J, alvo, t.dono); mudaNivel(J, alvo, -n); }
      else mudaNivel(J, alvo, n);
      ev(J, { tipo: 'golpe', id: alvo.id, dono: t.dono });
    }
  }

  // rota do navio: curva que sai do porto para o mar, contorna pela lateral da ilha e volta para o alvo
  // rota do navio: do porto direto para o mar, pelo anel de água em volta da ilha (pelo lado mais curto),
  // até a praia mais perto do alvo; lá desembarca e segue a pé. pts = pontos da rota, cum = distância acumulada.
  function rotaMar(c, de, para) {
    const { X, Z, praiaX, praiaZ } = PORTO, P = 4 * X + 4 * Z, lim = (v, m) => Math.max(-m, Math.min(m, v));
    const per = (x, z) => (Math.abs(z + Z) < 1e-6 ? x + X : Math.abs(x - X) < 1e-6 ? 2 * X + z + Z : Math.abs(z - Z) < 1e-6 ? 2 * X + 2 * Z + X - x : 4 * X + 2 * Z + Z - z);
    const cantos = [[-X, -Z, 0], [X, -Z, 2 * X], [X, Z, 2 * X + 2 * Z], [-X, Z, 4 * X + 2 * Z]];
    const zl = lim(para.z, 6.2), xl = lim(para.x, 3.8);    // longe das curvas da praia
    const lados = [{ t: [xl, -praiaZ], r: [xl, -Z] }, { t: [xl, praiaZ], r: [xl, Z] }];   // desembarca em cima ou embaixo, onde o mar aparece
    const lado = Math.sign(de.z || 1), sai = [lim(de.x, X), lado * Z], pa = per(...sai);
    // desembarca na praia mais perto do alvo (o navio contorna a ilha pelo lado mais curto até lá)
    const monta = praia => {
    const pb = per(...praia.r);
    const frente = ((pb - pa) % P + P) % P, pts = [[de.x, lado * praiaZ], sai];   // sai da ponta do píer, já na água
    const passa = (pc, a, d) => { const k = ((pc - a) % P + P) % P; return k > 1e-6 && k < d - 1e-6; };
    if (frente <= P / 2) { for (const [x, z, pc] of [...cantos].sort((u, v) => ((u[2] - pa) % P + P) % P - ((v[2] - pa) % P + P) % P)) if (passa(pc, pa, frente)) pts.push([x, z]); }
    else { const tras = P - frente; for (const [x, z, pc] of [...cantos].sort((u, v) => ((pa - u[2]) % P + P) % P - ((pa - v[2]) % P + P) % P)) if (passa(pa, pc, tras) && ((pa - pc) % P + P) % P < tras) pts.push([x, z]); }
    pts.push(praia.r, praia.t);
    const [lx, lz] = praia.t, dx = para.x - lx, dz = para.z - lz, L = Math.hypot(dx, dz) || 1;
    pts.push([para.x - dx / L * raio(para) * 0.8, para.z - dz / L * raio(para) * 0.8]);
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, cum, custo: (cum[cum.length - 1] - cum[cum.length - 2]) * 100 + cum[cum.length - 2] };
    };
    const { pts, cum } = lados.map(monta).sort((a, b) => a.custo - b.custo)[0];
    c.pts = pts; c.cum = cum; c.len = cum[cum.length - 1]; c.sMar = cum[cum.length - 2];
    c.ax = pts[0][0]; c.az = pts[0][1]; c.bx = pts[pts.length - 1][0]; c.bz = pts[pts.length - 1][1];
  }
  // ponto da rota do navio na distância s (e o ângulo do trecho)
  function pontoRota(r, s) {
    const { pts, cum } = r; let i = 1;
    while (i < cum.length - 1 && cum[i] < s) i++;
    const a = pts[i - 1], b = pts[i], f = Math.max(0, Math.min(1, (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1)));
    return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, ang: Math.atan2(b[0] - a[0], b[1] - a[1]) };
  }
  const noMar = t => !!t.pts && t.s < t.sMar;             // navio ainda na água (depois da praia vira soldado)
  function posTropa(J, t) {
    const u = t.s / t.len;
    if (t.pts) { const q = pontoRota(t, t.s); return { x: q.x + t.ox, z: q.z + t.oz }; }
    return { x: t.ax + (t.bx - t.ax) * u + t.ox, z: t.az + (t.bz - t.az) * u + t.oz };
  }

  // tutorial: fim da lição, o inimigo acorda e a IA começa a jogar
  function luta(J) {
    J.calmo = false; J.cresceX = 1;
    J.ias = Object.entries(J.fase.iaDepois || {}).map(([dono, [ad, rmin, rmax]]) => ({ dono: +dono, ad, rmin, rmax, prox: ad * 0.35 + rmin }));
  }

  function passo(J, dt) {
    if (J.estado !== 'jogando') return;
    J.t += dt;
    const P = J.predios;
    // congelar (ajuda): inimigo não cresce, não envia, não anda, não atira e a IA não pensa
    const gelo = J.congela > 0;
    if (gelo) J.congela = Math.max(0, J.congela - dt);
    const frio = d => (gelo || J.calmo) && d !== JOGADOR && d !== NEUTRO;   // calmo: tutorial ensinando
    // bombardeio (ajuda): quando o avião chega, o prédio perde metade do nível e tropas inimigas perto morrem
    if (J.bombardeio && (J.bombardeio.t += dt) >= AJUDA.voo) {
      const a = P[J.bombardeio.alvo]; J.bombardeio = null;
      if (a.dono === JOGADOR || a.dono === NEUTRO) { J.ajudas.bomba = true; J.usadas = J.usadas.filter(u => u !== 'bomba'); ev(J, { tipo: 'bomba', id: a.id, x: a.x, z: a.z, perdida: true }); }   // alvo já não é inimigo: devolve a ajuda
      else {
      mudaNivel(J, a, Math.floor(a.nivel / 2));
      for (const t of J.tropas) if (t.hp > 0 && t.dono !== JOGADOR) { const q = posTropa(J, t); if (Math.hypot(q.x - a.x, q.z - a.z) < AJUDA.raio) t.hp = 0; }
      ev(J, { tipo: 'bomba', id: a.id, x: a.x, z: a.z });
      }
    }
    // crescimento: só casas com dono e sem caminho saindo
    for (const p of P) {
      if (p.tipo !== 'casa' || p.dono === NEUTRO || p.nivel >= p.max || frio(p.dono)) continue;
      if (saindo(J, p).length) { p.cresce = 0; continue; }
      p.cresce += p.dono === JOGADOR ? dt * J.cresceX : dt;
      if (p.cresce >= tempoCrescer(p.nivel)) { p.cresce = 0; mudaNivel(J, p, p.nivel + 1); ev(J, { tipo: 'cresce', id: p.id }); }
    }
    // envio
    const rua = new Map();
    for (const t of J.tropas) if (!t.turbo) rua.set(t.de, (rua.get(t.de) || 0) + 1);   // repasse tem limite próprio
    for (const c of J.caminhos) {
      const de = P[c.de], n = saindo(J, de).length;
      if (frio(de.dono)) continue;
      c.timer += dt;
      const iv = intervaloEnvio(de, n) * (de.wt === 5 ? 2 : 1);   // porto: navio sai a cada 2 tempos (vale por 3 soldados)
      if (c.timer >= iv) {
        c.timer -= iv;
        if ((rua.get(de.id) || 0) >= CASA.maxRua) { c.timer = 0; continue; }
        const tipo = de.wt === 4 ? 3 : de.wt === 5 ? 4 : de.wt, T = TROPA[tipo] || TROPA[1];   // wt 4 base aérea → avião; wt 5 porto → navio
        poeTropa(J, c, { tipo, hp: T.hp, atk: T.atk, vel: T.vel });
        rua.set(de.id, (rua.get(de.id) || 0) + 1);
      }
    }
    // movimento e chegada. Tropa de dono que já perdeu todos os prédios some (não ressuscita a partida)
    const temPredio = new Set(P.map(p => p.dono));
    for (const t of J.tropas) {
      if (t.hp <= 0) continue;
      if (!temPredio.has(t.dono)) { t.hp = 0; continue; }
      if (frio(t.dono)) continue;
      t.s += (t.volta ? -1 : 1) * t.vel * (noMar(t) ? 1.8 : 1) * dt;   // no mar o navio corre mais
      if (t.s >= t.len || t.s <= 0) { chega(J, t); t.hp = 0; t.chegou = true; }
    }
    // briga entre tropas de donos diferentes (grade espacial)
    const grade = new Map(), K = 0.6, vivos = J.tropas.filter(t => t.hp > 0);
    for (const t of vivos) { const q = posTropa(J, t); t.px = q.x; t.pz = q.z; const k = Math.floor(q.x / K) + ',' + Math.floor(q.z / K); (grade.get(k) || grade.set(k, []).get(k)).push(t); }
    for (const t of vivos) {
      if (t.hp <= 0) continue;
      const gx = Math.floor(t.px / K), gz = Math.floor(t.pz / K);
      for (let i = -1; i <= 1 && t.hp > 0; i++) for (let j = -1; j <= 1 && t.hp > 0; j++) {
        for (const o of grade.get((gx + i) + ',' + (gz + j)) || []) {
          if (o === t || o.hp <= 0 || o.dono === t.dono || o.tipo === 3 || t.tipo === 3 || noMar(o) || noMar(t)) continue;   // avião e navio na água não brigam no chão
          if (Math.hypot(o.px - t.px, o.pz - t.pz) > ENCOSTA) continue;
          const a = t.atk, b = o.atk; t.hp -= b; o.hp -= a;
          ev(J, { tipo: 'briga', x: (t.px + o.px) / 2, z: (t.pz + o.pz) / 2, donos: [t.dono, o.dono] });
          if (t.hp <= 0) break;
        }
      }
    }
    // torres
    for (const p of P) {
      if (p.tipo !== 'torre' || p.dono === NEUTRO || frio(p.dono)) continue;
      p.tiro += dt;
      if (p.tiro < tempoTiro(p)) continue;
      const R = raioTorre(p); let melhor = null, md = R;
      for (const t of vivos) if (t.hp > 0 && t.dono !== p.dono) { const d = Math.hypot(t.px - p.x, t.pz - p.z); if (d < md) { md = d; melhor = t; } }
      if (!melhor) {
        // sem tropa inimiga no círculo: acerta o prédio inimigo mais perto (neutro não), tirando 1 nível por tiro, sem capturar
        let pr = null, dp = R;
        for (const q of P) if (q.dono !== p.dono && q.dono !== NEUTRO && q.nivel > 0) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < dp) { dp = d; pr = q; } }
        if (!pr || p.tiro < tempoTiro(p) * 1.5) { p.tiro = Math.min(p.tiro, tempoTiro(p) * 1.5); continue; }
        p.tiro = 0; p.mira = Math.atan2(pr.x - p.x, pr.z - p.z);
        J.balas.push({ id: J.seq++, predio: pr.id, dono: p.dono, x: p.x, z: p.z, y: 1.1 });
        ev(J, { tipo: 'tiroPredio', id: p.id, alvo: pr.id });
        continue;
      }
      p.tiro = 0; p.mira = Math.atan2(melhor.px - p.x, melhor.pz - p.z);
      J.balas.push({ id: J.seq++, alvo: melhor.id, dono: p.dono, x: p.x, z: p.z, y: 1.1 });
      ev(J, { tipo: 'tiro', id: p.id });
    }
    // artilharia: lança míssil no alvo enquanto ele for inimigo
    for (const k of P) {
      if (k.tipo !== 'canhao' || k.dono === NEUTRO || k.alvo == null || frio(k.dono)) continue;
      const a = P[k.alvo];
      if (a.dono === k.dono || a.dono === NEUTRO || a.nivel <= 0) continue;   // não gasta míssil em prédio zerado
      k.tiro += dt;
      if (k.tiro < intervaloMissil(k)) continue;
      k.tiro = 0;
      J.misseis.push({ id: J.seq++, dono: k.dono, alvo: a.id, x0: k.x, z0: k.z, x1: a.x, z1: a.z, t: 0 });
      ev(J, { tipo: 'missil', id: k.id, alvo: a.id });
    }
    for (const m of J.misseis) {
      m.t += dt;
      if (m.t < ARTILHARIA.voo) continue;
      m.fim = true;
      const a = P[m.alvo];
      if (a.dono !== m.dono && a.dono !== NEUTRO && a.nivel > 0) { mudaNivel(J, a, Math.max(0, a.nivel - ARTILHARIA.dano)); ev(J, { tipo: 'golpe', id: a.id, dono: m.dono, tiro: true }); }
      for (const t of J.tropas) if (t.hp > 0 && t.dono !== m.dono && t.tipo !== 3 && !noMar(t) && t.px != null && Math.hypot(t.px - m.x1, t.pz - m.z1) < ARTILHARIA.raioDano + raio(a)) t.hp -= 1;
      ev(J, { tipo: 'explode', x: m.x1, z: m.z1, dono: m.dono });
    }
    J.misseis = J.misseis.filter(m => !m.fim);
    // tanques atiram na tropa inimiga mais perto dentro do alcance
    for (const t of vivos) {
      if (t.tipo !== 2 || t.hp <= 0 || frio(t.dono)) continue;
      t.tiro = (t.tiro || 0) + dt;
      if (t.tiro < TANQUE.tiro) continue;
      let alvo = null, md = TANQUE.alcance;
      for (const o of vivos) if (o.hp > 0 && o.dono !== t.dono) { const d = Math.hypot(o.px - t.px, o.pz - t.pz); if (d < md) { md = d; alvo = o; } }
      if (!alvo) { t.tiro = TANQUE.tiro; continue; }
      t.tiro = 0; t.mira = Math.atan2(alvo.px - t.px, alvo.pz - t.pz);
      J.balas.push({ id: J.seq++, alvo: alvo.id, dono: t.dono, x: t.px, z: t.pz, y: 0.35, tanque: true });
      ev(J, { tipo: 'tiroTanque', id: t.id, x: t.px, z: t.pz, dono: t.dono });
    }
    for (const b of J.balas) {
      if (b.predio != null) {                            // tiro de torre em prédio
        const q = P[b.predio], dx = q.x - b.x, dz = q.z - b.z, d = Math.hypot(dx, dz), v = TORRE.bs * dt;
        if (d <= v + 0.05) {
          b.fim = true;
          if (q.dono !== b.dono && q.dono !== NEUTRO && q.nivel > 0) { mudaNivel(J, q, q.nivel - 1); ev(J, { tipo: 'golpe', id: q.id, dono: b.dono, tiro: true }); }
        } else { b.x += dx / d * v; b.z += dz / d * v; b.y = Math.max(0.6, b.y - dt * 0.6); }
        continue;
      }
      const t = J.tropas.find(q => q.id === b.alvo && q.hp > 0);
      if (!t) { b.fim = true; continue; }
      const dx = t.px - b.x, dz = t.pz - b.z, d = Math.hypot(dx, dz), v = TORRE.bs * dt;
      if (d <= v + 0.05) { b.fim = true; t.hp -= 1; ev(J, { tipo: 'acerto', x: t.px, z: t.pz, dono: t.dono }); }
      else { b.x += dx / d * v; b.z += dz / d * v; b.y = Math.max(0.2, b.y - dt * 2); }
    }
    J.balas = J.balas.filter(b => !b.fim);
    for (const t of J.tropas) if (t.hp <= 0 && !t.chegou) ev(J, { tipo: 'morre', x: t.px, z: t.pz, dono: t.dono });
    J.tropas = J.tropas.filter(t => t.hp > 0);
    // IA
    for (const ia of J.ias) { if (frio(ia.dono)) continue; ia.prox -= dt; if (ia.prox <= 0) { pensa(J, ia); ia.prox = ia.rmin + J.rnd() * (ia.rmax - ia.rmin); } }   // ad = só a espera inicial
    confere(J);
  }

  // força que chega num prédio (positivo = a favor do dono)
  function chegando(J, p) {
    let a = 0, c = 0;
    for (const t of J.tropas) if (!t.volta && t.para === p.id) { if (t.dono === p.dono) a += t.atk; else c += t.atk; }
    return { a, c };
  }

  // IA: defende quem está apanhando; senão ataca o alvo mais barato; corta caminhos inúteis para voltar a crescer
  function pensa(J, ia) {
    const P = J.predios, meus = P.filter(p => p.dono === ia.dono), casas = meus.filter(p => p.tipo === 'casa');
    // artilharia da IA: mira no prédio inimigo mais perto (troca se o alvo deixou de ser inimigo)
    for (const k of meus) if (k.tipo === 'canhao' && (k.alvo == null || P[k.alvo].dono === ia.dono || P[k.alvo].dono === NEUTRO || P[k.alvo].nivel <= 0)) {
      const a = P.filter(q => q.dono !== ia.dono && q.dono !== NEUTRO && q.nivel > 0 && Math.hypot(q.x - k.x, q.z - k.z) <= ARTILHARIA.alcance)
        .sort((u, v) => Math.hypot(u.x - k.x, u.z - k.z) - Math.hypot(v.x - k.x, v.z - k.z))[0];
      if (a) mira(J, k.id, a.id, ia.dono);
    }
    if (!casas.length) return;
    // corta caminho para prédio já seu que está tranquilo (volta a crescer)
    for (const c of J.caminhos) {
      if (c.dono !== ia.dono) continue;
      const alvo = P[c.para];
      if (alvo.dono === ia.dono && chegando(J, alvo).c === 0 && alvo.nivel > 12 && J.rnd() < 0.7) { corta(J, c, 0); break; }
    }
    // defesa
    // defende só casa (torre da IA não é alimentada: senão vira muralha impossível com o alcance novo)
    const apanhando = casas.map(p => ({ p, ...chegando(J, p) })).filter(o => o.c > o.p.nivel * 0.6 + o.a).sort((a, b) => b.c - a.c)[0];
    if (apanhando) {
      const ajuda = casas.filter(h => h !== apanhando.p && saindo(J, h).every(c => c.para !== apanhando.p.id) && livre(J, h, apanhando.p))
        .sort((a, b) => Math.hypot(a.x - apanhando.p.x, a.z - apanhando.p.z) - Math.hypot(b.x - apanhando.p.x, b.z - apanhando.p.z))[0];
      if (ajuda) { cria(J, ajuda.id, apanhando.p.id, ia.dono); return; }
    }
    // ataque: cada casa com vaga livre escolhe o seu alvo mais barato (todas na mesma rodada)
    for (const h of casas) {
      if (h.nivel < 4) continue;
      if (semVaga(J, h)) continue;
      let melhor = null;
      for (const p of P) {
        if (p.dono === ia.dono || !livre(J, h, p)) continue;
        if (saindo(J, h).some(c => c.para === p.id)) continue;
        const def = p.nivel + chegando(J, p).a, dist = Math.hypot(p.x - h.x, p.z - h.z);
        const custo = def / Math.max(1, h.nivel) + dist * 0.08 + (p.dono === NEUTRO ? -0.15 : 0) + (p.tipo === 'torre' ? -0.1 : 0);
        if (def > h.nivel * 1.4 + 4) continue;
        if (!melhor || custo < melhor.custo) melhor = { custo, h, p };
      }
      if (melhor && J.rnd() < 0.85) cria(J, melhor.h.id, melhor.p.id, ia.dono);
    }
  }

  // fase acabou com a bomba ainda no ar: ela não explodiu, então não conta como gasta
  function devolveBomba(J) {
    if (!J.bombardeio) return;
    J.bombardeio = null; J.ajudas.bomba = true; J.usadas = J.usadas.filter(u => u !== 'bomba');
  }
  function confere(J) {
    const donos = new Set(J.predios.map(p => p.dono));
    const tropasJ = J.tropas.some(t => t.dono === JOGADOR);
    if (!donos.has(JOGADOR) && !tropasJ) { devolveBomba(J); J.estado = 'perdeu'; ev(J, { tipo: 'fim', estado: 'perdeu' }); return; }
    const inimigos = [...donos].some(d => d !== JOGADOR && d !== NEUTRO) || J.tropas.some(t => t.dono !== JOGADOR);
    if (!inimigos) { devolveBomba(J); J.estado = 'venceu'; ev(J, { tipo: 'fim', estado: 'venceu' }); }
  }

  // ajuda (cada uma uma vez por mundo). Devolve false sem gastar se não der para usar agora
  function ajuda(J, tipo, alvo) {
    if (!J.ajudas[tipo] || J.estado !== 'jogando') return false;
    if (tipo === 'bomba') {
      const a = J.predios[alvo];
      if (!a || a.dono === JOGADOR || a.dono === NEUTRO) return false;
      J.bombardeio = { alvo: a.id, t: 0 };
      ev(J, { tipo: 'bombardeio', alvo: a.id });
    } else if (tipo === 'reforco') {
      const ids = [];
      for (const p of J.predios) if (p.tipo === 'casa' && p.dono === JOGADOR && p.nivel < p.max) { ids.push([p.id, Math.min(p.max, p.nivel + AJUDA.reforco) - p.nivel]); mudaNivel(J, p, Math.min(p.max, p.nivel + AJUDA.reforco)); }
      ev(J, { tipo: 'reforco', ids });
    } else if (tipo === 'congela') {
      J.congela = AJUDA.congela;
      ev(J, { tipo: 'congela', s: AJUDA.congela });
    }
    J.ajudas[tipo] = false; J.usadas.push(tipo);
    return true;
  }

  // ajudas gastas por mundo, como o jogo guarda no aparelho: { [mundo]: ['reforco', ...] }
  const objeto = g => (g && typeof g === 'object' && !Array.isArray(g) ? g : {});
  const sobram = (g, mundo) => { const u = Array.isArray(objeto(g)[mundo]) ? objeto(g)[mundo] : []; return Object.fromEntries(AJUDAS.map(a => [a, !u.includes(a)])); };
  function anotaGastas(g, mundo, usadas) {
    const o = { ...objeto(g) }; if (!usadas.length) return o;
    o[mundo] = [...new Set([...(Array.isArray(o[mundo]) ? o[mundo] : []), ...usadas])]; return o;
  }

  // força de cada dono (para a barra do topo)
  function forcas(J) {
    const f = {};
    for (const p of J.predios) if (p.dono !== NEUTRO) f[p.dono] = (f[p.dono] || 0) + p.nivel;
    for (const t of J.tropas) f[t.dono] = (f[t.dono] || 0) + t.atk;
    return f;
  }

  const L = { gera, PORTO, pontoRota, noMar, TOTAL, VARIANTES, FEITAS, REPASSE, TANQUE, NEUTRO, JOGADOR, CASA, TORRE, TROPA, FASES, nova, passo, cria, corta, podeCriar, livre, vagas, tempoCrescer, intervaloEnvio,
    ARTILHARIA, AJUDA, AJUDAS, ajuda, luta, sobram, anotaGastas, mira, raioTorre, estagioTorre, tempoTiro, estagio, saindo, posTropa, forcas, chegando, distSeg, raio, pensa, semVaga, __chega: chega };
  if (typeof module !== 'undefined' && module.exports) module.exports = L; else root.Logica = L;
})(typeof window !== 'undefined' ? window : globalThis);
