/* Os quinze chefões da jornada e a galinha do bônus: como andam, viram, avisam e batem, e o poder que cada um deixa. Sem desenho.
   e.a é o rumo do corpo (0 = direita, PI/2 = para a tela). Ele vira aos poucos: anda para onde olha, então correr em curva o deixa para trás. */
(function (g) {
  const T2 = Math.PI * 2, dif = (a, b) => { let d = (a - b) % T2; if (d > Math.PI) d -= T2; if (d < -Math.PI) d += T2; return d; };
  // v: velocidade (Ren faz 14); vira: radianos por segundo; pausa: descanso entre golpes; volta: distância que fecha um ciclo de passos
  // r: tamanho do corpo; ronda: anda de lado, sem tirar os olhos de Ren; ginga: serpenteia no caminho
  const CHEFES = {
    mukade: { vida: 1.35, nome: 'Mukade', v: 12.5, vira: 2.3, pausa: 1.5, volta: 15, golpes: ['foices', 'bote', 'laco'] },
    akagane: { vida: 1.1, nome: 'Akagane', v: 10, vira: 2.1, pausa: 1.6, volta: 15, golpes: ['martelo', 'corre', 'chuva'] },
    kuragari: { vida: 1.25, nome: 'Kuragari', v: 9.5, vira: 3, pausa: 1.6, volta: 17, golpes: ['some', 'leque', 'maos'] },
    gasha: { vida: 1.05, nome: 'Gashadokuro', v: 10, vira: 1.7, pausa: 1.5, volta: 19, golpes: ['palma', 'lancas', 'sopro'] },
    tetsu: { vida: 0.95, nome: 'Tetsuguma', v: 11, vira: 3.4, pausa: 1.5, volta: 13, ronda: 1, golpes: ['rajada', 'salto', 'corte'] },
    raijin: { vida: 1.1, nome: 'Raijin Partido', v: 11, vira: 2.7, pausa: 1.5, volta: 22, ginga: .5, golpes: ['raios', 'tambores', 'mergulho'] },
    umibozu: { vida: 1.25, nome: 'Umibozu', v: 8.5, vira: 1.9, pausa: 1.5, volta: 20, r: 4.5, golpes: ['onda', 'ancora', 'geiser'] },
    tsuru: { vida: 1, nome: 'Tsuru de Mil Dobras', v: 12, vira: 2.8, pausa: 1.5, volta: 14, ginga: .4, golpes: ['rasante', 'penas', 'dobra'] },
    escriba: { vida: 1.05, nome: 'O Escriba', v: 9.5, vira: 2.8, pausa: 1.6, volta: 16, ronda: 1, golpes: ['pincel', 'selos', 'paginas'] },
    espelho: { vida: 1.05, nome: 'Ren do Espelho', v: 12.5, vira: 3.2, pausa: 1.3, volta: 11, golpes: ['passo', 'lunares', 'copias'] },
    kyubi: { vida: 1, nome: 'Kyubi', v: 12.8, vira: 3, pausa: 1.4, volta: 13, ronda: 1, golpes: ['caudas', 'fogos', 'bote'] },
    ferreiro: { vida: 1.2, nome: 'O Ferreiro', v: 9, vira: 1.9, pausa: 1.5, volta: 12, r: 4.5, golpes: ['malho', 'brasas', 'volta'] },
    titereiro: { vida: 1.05, nome: 'O Titereiro', v: 9, vira: 2.6, pausa: 1.5, volta: 18, ronda: 1, golpes: ['bonecos', 'gaiola', 'agulhas'] },
    portao: { vida: 1.3, nome: 'O Portão Vivo', v: 8, vira: 1.6, pausa: 1.5, volta: 13, r: 5, golpes: ['punhos', 'lanternas', 'engole'] },
    // o último muda de forma a cada terço de vida
    mestre: { vida: 1.6, nome: 'Mestre das Sombras', v: 10.5, vira: 2.6, pausa: 1.35, volta: 20, r: 6, golpes: ['passo', 'lunares', 'garras'], formas: [['passo', 'lunares', 'garras'], ['copias', 'maos', 'salto'], ['espiral', 'passo', 'eclipse']] },
    // bônus, fora da jornada: fica sempre por último, porque a ordem desta lista é a ordem das fases
    galinha: { vida: 1.7, nome: 'Galinhona', v: 12.4, vira: 2.9, pausa: 1, volta: 14, ginga: .6, golpes: ['bicadas', 'ovos', 'doida'] },
  };
  const DONS = {
    mukade: { nome: 'Foice na Corrente', texto: 'Uma foice gigante varre tudo em volta de você' },
    akagane: { nome: 'Punho de Magma', texto: 'O chão racha em fogo no meio da horda' },
    kuragari: { nome: 'Mãos da Sombra', texto: 'Mãos saem do chão e prendem os inimigos' },
    gasha: { nome: 'Fogo-fátuo', texto: 'Uma chama que salta de um inimigo para outro' },
    tetsu: { nome: 'Drone Aranha', texto: 'Um drone luta ao seu lado e atira sem parar' },
    raijin: { nome: 'Tambores do Trovão', texto: 'Uma roda de raios cai em volta de você' },
    umibozu: { nome: 'Onda do Abismo', texto: 'O chão treme e joga todos para longe' },
    tsuru: { nome: 'Penas-navalha', texto: 'Uma roda de penas corta em volta' },
    escriba: { nome: 'Selo Escrito', texto: 'Selos aparecem sob a horda e explodem' },
    espelho: { nome: 'Nodachi do Reflexo', texto: 'Uma espada gigante varre tudo à sua frente' },
    kyubi: { nome: 'Fogo da Raposa', texto: 'Nove chamas azuis caçam os inimigos' },
    ferreiro: { nome: 'Corrente em Brasa', texto: 'Uma bola de ferro em chamas gira em volta de você' },
    titereiro: { nome: 'Fios do Titereiro', texto: 'Fios prendem e cortam quem está perto' },
    portao: { nome: 'Punho de Pedra', texto: 'Um punho gigante cai sobre a horda' },
    mestre: { nome: 'Raio Negro', texto: 'Um raio que suga a horda e explode' },
    galinha: { nome: 'Ovos Explosivos', texto: 'Ovos caem sobre a horda e explodem' },
  };
  const FUJA = { some: 1, salta: 1, muda: 1 };                 // nesses modos ele não encosta nem apanha
  const AJOELHA = { akagane: 6, mestre: 9 };                   // estes não morrem de dano: caem de joelhos por tantos segundos
  const LANCE = { bote: [30, .62], corre: [27, .75], laco: [24, 1.5], rasante: [31, .7], passo: [29, .6], doida: [23, 1.5] };   // arrancadas: velocidade e duração. São mais rápidas que Ren, mas sempre com aviso
  const SALTO = { salto: .65, mergulho: .6, dobra: .7 };       // sobe e cai em cima: tempo no ar
  const ALCANCES = { foices: [12, .25], bote: [18, .22], corre: [20, .22], palma: [17, .25], corte: [20, .2], raios: [22, .3], onda: [18, .25], ancora: [16, .25], rasante: [20, .22], pincel: [24, .25], passo: [19, .22], malho: [17, .25], punhos: [16, .25], engole: [20, .25], garras: [18, .25], bicadas: [18, .25], doida: [24, .22] };      // de que distância, e com que pontaria, ele começa cada golpe
  const MIRA = { corre: .85, bote: .75, laco: .7, some: .55, rajada: .7, salto: .6, foices: .75, corte: .85, palma: .9, mergulho: .65, dobra: .6, rasante: .8, passo: .75, tambores: .7, penas: .7, paginas: .7, lunares: .7, fogos: .7, agulhas: .7, lanternas: .7, brasas: .6, espiral: .8, volta: .8, engole: .7, bicadas: .7, ovos: .7, doida: .85 };

  g.Chefoes = function (m) {                                   // m: ferramentas das regras (logica.js)
    const { fx, tiro, machuca, area, fere, explode, perto } = m;
    const aviso = (S, x, y, r, dur, cai, dano = 11, o) => S.avisos.push(Object.assign({ x, y, r, t: 0, dur, cai, dano }, o));
    const nasce = (S, base, vida = base * CHEFES[S.c.chefe].vida) => ({ tipo: 9, chefe: S.c.chefe, x: S.p.x, y: S.p.y - S.tela[1] - 6, vida, total: vida, r: CHEFES[S.c.chefe].r || 4, olha: 1, f: 0, bate: 0, dor: 0, fogo: 0, rel: 1.6, dur: 1, modo: 'anda', a: Math.PI / 2, passo: 0, vez: 0, forma: 0, nasceu: S.t });
    const golpes = e => (CHEFES[e.chefe].formas || [CHEFES[e.chefe].golpes])[e.forma || 0];
    // o Mestre não passa de forma sem mostrar cada uma: o dano para no terço
    const piso = e => CHEFES[e.chefe].formas && e.forma < 2 ? e.total * (2 - e.forma) / 3 : 0;
    const anda = (e, B, v, dt, a = e.a) => { e.x += Math.cos(a) * v * dt; e.y += Math.sin(a) * v * dt; e.passo += v * dt / B.volta; };
    const gira = (e, alvo, q) => { const d = dif(alvo, e.a); e.a += Math.max(-q, Math.min(q, d)); return Math.abs(d); };
    const modo = (e, k, dur) => { e.modo = k; e.rel = e.dur = dur; };
    const frente = (e, r, a = 0, l = 0) => [e.x + Math.cos(e.a + a) * r - Math.sin(e.a) * l, e.y + Math.sin(e.a + a) * r + Math.cos(e.a) * l];
    const mau = (S, x, y, a, v, arte, r, dano, dur, o) => tiro(S, x, y, a, v, Object.assign({ mau: 1, arte, r, dano, dur }, o));

    // golpes que soltam várias coisas em sequência: [duração, quantas, quanto ainda vira, o que sai]
    const CANAL = {
      rajada: [1.35, 11, .9, (S, e, i) => mau(S, ...frente(e, 6), e.a + e.lado * (i / 10 - .5) * 1.5, 11, 'bala', .42, 7, 2.6)],
      sopro: [1.1, 9, 1.2, (S, e) => mau(S, ...frente(e, 6), e.a + (S.r() - .5) * .8, 6.5 + S.r() * 2.5, 'fatuo', .75, 8, 3)],
      tambores: [1.5, 3, 0, (S, e, i) => { const b = i * 2.1; for (let j = 0; j < 15; j++) if (j > 1) mau(S, e.x, e.y, e.a + b + j * T2 / 15, 8.5, 'tambor', .6, 8, 3.6); S.ev.push('bum'); }],
      penas: [1, 2, 0, (S, e, i, al) => { for (let j = 0; j < 8 + i; j++) mau(S, e.x, e.y, al + (j - (7 + i) / 2) * .2, 9.5, 'pena', .5, 8, 3.2); S.ev.push('lunar'); }],
      paginas: [1.8, 26, 0, (S, e, i) => { for (const q of [0, Math.PI]) mau(S, e.x, e.y, e.a + e.lado * i * .33 + q, 8, 'pagina', .5, 7, 3.4); }],
      lunares: [1.15, 3, 2.2, (S, e) => { mau(S, ...frente(e, 3), e.a, 12, 'meialua', 1.2, 10, 2.6); S.ev.push('lunar'); }],
      fogos: [.9, 7, 0, (S, e, i, al) => mau(S, e.x, e.y, al + (i - 3) * .55, 8.5, 'fogoazul', .6, 8, 3.2, { segue: 1.5 })],
      agulhas: [1.3, 4, 1.4, (S, e, i) => { for (let j = 0; j < 5; j++) mau(S, ...frente(e, 4), e.a + (j - 2) * .16 + (i % 2) * .08, 12, 'agulha', .4, 7, 2.6); S.ev.push('faisca'); }],
      lanternas: [1.4, 9, .8, (S, e, i) => mau(S, ...frente(e, 5), e.a + ((i * 4 % 9) / 8 - .5) * 1.7, 6.5, 'lanterna', .9, 9, 4)],
      brasas: [1.5, 11, .8, (S, e, i) => { const p = S.p, a = S.r() * T2, r = i % 3 ? 3 + S.r() * 6 : S.r() * 1.5; aviso(S, p.x + p.vx * .4 + Math.cos(a) * r, p.y + p.vy * .4 + Math.sin(a) * r, 2.5, .95, 'fogo', 10); }],
      espiral: [1.9, 11, 0, (S, e, i) => { for (let j = 0; j < 4; j++) mau(S, e.x, e.y, e.a + j * T2 / 4 + e.lado * i * .24, 8.5, 'lamina', .5, 8, 3.8); if (i % 3 === 0) S.ev.push('lunar'); }],
    };
    // golpes que marcam o chão antes: (partida, chefão, distância até Ren, Ren)
    const MARCA = {
      martelo: (S, e) => { for (let i = 0; i < 5; i++) aviso(S, ...frente(e, 9 + i * 5), 3.9 - i * .2, .95 + i * .13, 'fogo'); },
      chuva: (S, e, d, p) => { for (let i = 0; i < 10; i++) { const a = i * 2.4, r = i ? 3 + i * 1.15 : 0; aviso(S, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 2.6, 1 + i * .09, 'fogo'); } },
      foices: (S, e) => { aviso(S, ...frente(e, 7), 7, e.dur, 'foice', 12, { a: e.a }); e.trava = 1; },
      maos: (S, e, d, p) => { for (let i = 0; i < 7; i++) aviso(S, p.x + p.vx * (.5 + i * .22) + (S.r() - .5) * i * 1.6, p.y + p.vy * (.5 + i * .22) + (S.r() - .5) * i * 1.6, 2.7, .95 + i * .13, 'mao', 10); },
      palma: (S, e, d) => { const q = Math.min(13, Math.max(8, d)); aviso(S, ...frente(e, q), 6, e.dur, 'palma', 13); e.trava = 1; },
      lancas: (S, e, d, p) => { for (let i = 0; i < 12; i++) { const a = i * 2.4, r = i ? 2.6 + i * 1.1 : 0; aviso(S, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 1.9, .9 + i * .08, 'lanca', 10); } },
      corte: (S, e) => { for (let i = 0; i < 5; i++) aviso(S, ...frente(e, 6 + i * 4.6), 3, e.dur, i ? 'nada' : 'corte', 12, { a: e.a, longo: 27 }); e.trava = 1; },
      raios: (S, e) => { for (const s of [-1, 0, 1]) for (let i = 0; i < 5; i++) aviso(S, ...frente(e, 6 + i * 4.8, s * .42), 2.6, .9 + i * .11 + (s ? .12 : 0), 'raio'); e.trava = 1; },
      onda: (S, e) => { for (let i = 0; i < 5; i++) for (const l of [-1, 0, 1]) aviso(S, ...frente(e, 7 + i * 4.6, 0, l * (4.4 + i * .3)), 3.2, .95 + i * .17, 'agua', 10); e.trava = 1; },
      ancora: (S, e, d) => { const q = Math.min(13, Math.max(8, d)); aviso(S, ...frente(e, q), 6.2, e.dur, 'palma', 14); e.trava = 1; },
      geiser: (S, e, d, p) => { for (let i = 0; i < 11; i++) { const a = i * 2.4, r = i ? 2.8 + i * 1.15 : 0; aviso(S, p.x + p.vx * .3 + Math.cos(a) * r, p.y + p.vy * .3 + Math.sin(a) * r, 2.2, .95 + i * .09, 'geiser', 10); } },
      pincel: (S, e) => { [0, -.42, .42].forEach((q, i) => aviso(S, e.x, e.y, 2.5, .85 + i * .28, 'corte', 11, { a: e.a + q, longo: 36 })); e.trava = 1; },
      selos: (S, e, d, p) => { aviso(S, p.x, p.y, 2.8, .85, 'selo', 11); for (let i = 0; i < 8; i++) aviso(S, p.x + Math.cos(i * T2 / 8) * 6.4, p.y + Math.sin(i * T2 / 8) * 6.4, 2.4, i % 2 ? 1.25 : 1.65, 'selo', 10); },
      copias: (S, e, d, p) => { const b = S.r() * 3; for (let i = 0; i < 4; i++) aviso(S, p.x + p.vx * i * .16 - Math.cos(b + i * .8) * 13, p.y + p.vy * i * .16 - Math.sin(b + i * .8) * 13, 2.1, .85 + i * .27, 'copia', 10, { a: b + i * .8, longo: 32 }); },
      caudas: (S, e, d, p) => { for (let i = 0; i < 9; i++) aviso(S, p.x + p.vx * (.35 + i * .13) + (i ? Math.cos(i * 2.4) * (1.5 + i * .8) : 0), p.y + p.vy * (.35 + i * .13) + (i ? Math.sin(i * 2.4) * (1.5 + i * .8) : 0), 2.3, .9 + i * .12, 'raposa', 10); },
      malho: (S, e) => { aviso(S, ...frente(e, 8), 5, e.dur, 'palma', 13); for (const s of [-1, 0, 1]) for (let i = 0; i < 3; i++) aviso(S, ...frente(e, 14 + i * 4.6, s * .38), 2.7, e.dur + .16 + i * .13, 'fogo', 10); e.trava = 1; },
      bonecos: (S, e, d, p) => { const b = Math.atan2(p.y - e.y, p.x - e.x) + Math.PI / 2; [b, b + Math.PI + .5, b + 1.1].forEach((a, i) => aviso(S, p.x + p.vx * i * .2 - Math.cos(a) * 14, p.y + p.vy * i * .2 - Math.sin(a) * 14, 2.2, .9 + i * .32, 'boneco', 10, { a, longo: 34, v: i })); },
      gaiola: (S, e, d, p) => { const b = S.r() * T2; for (let i = 0; i < 12; i++) if (i > 1) aviso(S, p.x + Math.cos(b + i * T2 / 12) * 7, p.y + Math.sin(b + i * T2 / 12) * 7, 2.1, .8, 'fio', 9); aviso(S, p.x, p.y, 5.4, 1.5, 'palma', 13); },
      punhos: (S, e, d) => { const q = Math.min(13, Math.max(9, d)); [[-.5, .95], [.5, 1.2], [0, 1.6]].forEach(([a, t]) => aviso(S, ...frente(e, q, a), 5, t, 'palma', 13)); e.trava = 1; },
      engole: (S, e) => { aviso(S, ...frente(e, 7.5), 7, e.dur + 1.5, 'palma', 15); e.trava = 1; },
      garras: (S, e) => { for (const [a, t] of [[-.3, .85], [.3, 1.15]]) aviso(S, ...frente(e, 9.5, a), 6.4, t, 'foice', 12, { a: e.a + a }); for (let i = 0; i < 3; i++) aviso(S, ...frente(e, 17 + i * 4.4), 2.8, 1.3 + i * .12, 'mao', 10); e.trava = 1; },
      bicadas: (S, e) => { for (let i = 0; i < 6; i++) aviso(S, ...frente(e, 6 + i * 3.6, (i % 2 ? .16 : -.16)), 3, .75 + i * .16, 'palma', 11); e.trava = 1; },
      ovos: (S, e, d, p) => { for (let i = 0; i < 10; i++) { const a = i * 2.4, r = i ? 3 + i * 1.15 : 0; aviso(S, p.x + p.vx * .3 + Math.cos(a) * r, p.y + p.vy * .3 + Math.sin(a) * r, 2.6, 1 + i * .1, 'ovo', 11); } },
      eclipse: (S, e, d, p) => { const b = S.r() * T2; for (let i = 0; i < 14; i++) if (i > 2) aviso(S, p.x + Math.cos(b + i * T2 / 14) * 8.6, p.y + Math.sin(b + i * T2 / 14) * 8.6, 2.4, .95, 'mao', 10); aviso(S, p.x, p.y, 6.6, 1.75, 'negro', 14); },
    };

    function prepara(S, e, d) {                                // escolhe o golpe e mostra onde vai cair
      const p = S.p, k = e.golpe = golpes(e)[e.vez++ % 3]; modo(e, 'mira', MIRA[k] || .95); S.ev.push('mira');
      if (LANCE[k] && k !== 'laco') { const [v, dur] = LANCE[k]; for (let i = 1; i <= 5; i++) aviso(S, ...frente(e, v * dur * i / 5), e.r * .85 + (k === 'doida' ? 1.8 : 0), e.dur, 'nada'); e.trava = 1; }
      if (SALTO[k]) { e.ax = p.x + p.vx * .5; e.ay = p.y + p.vy * .5; aviso(S, e.ax, e.ay, e.r + 2.5, e.dur + SALTO[k], k === 'mergulho' ? 'raio' : 'palma', 13); }
      if (MARCA[k]) MARCA[k](S, e, d, p);
    }
    function solta(S, e) {                                     // fim do aviso: o golpe sai
      const p = S.p, k = e.golpe, al = Math.atan2(p.y - e.y, p.x - e.x); e.trava = 0; e.bateu = S.t;
      if (LANCE[k]) { e.a0 = e.a; e.tiros = 0; return modo(e, 'corre', LANCE[k][1]); }
      if (k === 'some') { S.ev.push('some'); e.ax = p.x + p.vx * .5 + Math.cos(al + 1.6 + S.r() * 3) * 10; e.ay = p.y + p.vy * .5 + Math.sin(al + 1.6 + S.r() * 3) * 9; return modo(e, 'some', 1.1); }
      if (SALTO[k]) { e.ox = e.x; e.oy = e.y; return modo(e, 'salta', SALTO[k]); }
      if (k === 'engole') { S.ev.push('some'); return modo(e, 'suga', 1.5); }
      if (CANAL[k]) { e.tiros = 0; e.lado = S.r() < .5 ? -1 : 1; return modo(e, 'canal', CANAL[k][0]); }
      if (k === 'foices') for (const s of [-1, 1]) mau(S, e.x, e.y, e.a + s * .55, 9.5, 'foice', 1, 9, 3.6, { curva: -s * .75 });
      if (k === 'leque') { for (let i = 0; i < 7; i++) mau(S, e.x, e.y, al + (i - 3) * .23, 8.5, 'lamina', .5, 8, 3.6); S.ev.push('lunar'); }
      if (k === 'volta') { for (const s of [-.35, .35]) mau(S, e.x, e.y, al + s, 23, 'forjada', 1.3, 11, 3, { retorna: e }); S.ev.push('lunar'); }
      modo(e, 'bate', .45);
    }
    function age(S, e, dt, dx, dy, d) {
      const B = CHEFES[e.chefe], raiva = e.vida < e.total * .5 ? 1.25 : 1, alvo = Math.atan2(dy, dx), p = S.p; e.rel -= dt * (e.modo === 'anda' ? raiva : 1);
      // o corpo da centopeia corta: vem atrás dele, na direção contrária à que olha
      if (e.chefe === 'mukade') for (const r of [8, 12, 16]) if (Math.hypot(e.x - Math.cos(e.a) * r - p.x, e.y - Math.sin(e.a) * r - p.y) < 2.1) machuca(S, 8);
      if (e.modo === 'regenera') { const T = AJOELHA[e.chefe]; if (d < m.ALCANCE + (e.r - 4) * 1.3) return e.chefe === 'mestre' ? m.abraca(S, e) : m.decapita(S, e); e.vida = Math.max(1, e.total * (T > 6 ? .22 : .35) * (1 - e.rel / T)); if (e.rel <= 0) { modo(e, 'anda', 1); S.ev.push('regenerou'); } return; }
      // outra forma: fica fora de alcance, cresce, e uma onda de choque sai dele
      if (piso(e) && e.vida <= piso(e) + 1 && !FUJA[e.modo]) { e.forma++; e.vez = 0; e.trava = 0; S.avisos = S.avisos.filter(a => !a.cai); aviso(S, e.x, e.y, 13, 1.35, 'palma', 13); S.ev.push('forma'); return modo(e, 'muda', 1.8); }
      if (e.modo === 'muda') { if (e.rel <= 0) modo(e, 'anda', .7); return; }
      if (e.modo === 'corre') { if (e.golpe === 'laco') gira(e, alvo, 1.9 * dt); if (e.golpe === 'doida') { const t = e.dur - e.rel; e.a = e.a0 + Math.sin(t * 8) * (t * 8 < Math.PI ? .3 : .6); if (t > e.tiros * .28) { e.tiros++; aviso(S, e.x, e.y, 2.6, .9, 'ovo', 10); } } anda(e, B, LANCE[e.golpe][0], dt); if (e.rel <= 0) modo(e, 'anda', B.pausa); return; }
      if (e.modo === 'some') { if (e.rel < .55 && !e.veio) { e.veio = 1; e.x = e.ax; e.y = e.ay; e.a = Math.atan2(p.y - e.y, p.x - e.x); aviso(S, e.x, e.y, 5.5, .55, 'mao', 11); } if (e.rel <= 0) { e.veio = 0; modo(e, 'bate', .45); } return; }
      if (e.modo === 'salta') { const q = Math.min(1, 1 - e.rel / e.dur); e.x = e.ox + (e.ax - e.ox) * q; e.y = e.oy + (e.ay - e.oy) * q; if (e.rel <= 0) { S.ev.push('bum'); modo(e, 'bate', .4); } return; }
      if (e.modo === 'suga') { if (d > 3 && !S.final) { const v = 8.5 * dt; p.x -= dx / d * v; p.y -= dy / d * v; } if (e.rel <= 0) modo(e, 'bate', .45); return; }      // puxa mais devagar do que Ren corre
      if (e.modo === 'canal') { const [, n, vira, sai] = CANAL[e.golpe], q = 1 - e.rel / e.dur; if (vira) gira(e, alvo, vira * dt); while (e.tiros < n * Math.min(1, q)) { sai(S, e, e.tiros++, alvo); if (S.ev.length < 40) S.ev.push('faisca'); } if (e.rel <= 0) modo(e, 'anda', B.pausa); return; }
      if (e.modo === 'bate') { if (e.rel <= 0) modo(e, 'anda', B.pausa); return; }
      if (e.modo === 'mira') { if (!e.trava) gira(e, alvo, B.vira * .8 * dt); if (e.rel <= 0) solta(S, e); return; }
      // andando: cada um do seu jeito
      const longe = d > 26 ? 1.7 : raiva > 1 ? 1.12 : 1; let v = B.v * longe;
      if (B.ronda) { e.lado2 = e.lado2 || 1; if (S.r() < dt * .35) e.lado2 *= -1; gira(e, alvo, B.vira * dt); const reto = d > 17 ? 1 : d < 10 ? -.7 : .1, a = alvo + e.lado2 * (1 - Math.abs(reto) * .75) * Math.PI / 2 + (reto < 0 ? e.lado2 * 1.2 : 0); anda(e, B, v, dt, a); }      // de lado, sem tirar os olhos de você
      else {
        const onda = e.chefe === 'mukade' ? Math.sin(e.passo * T2 * .7) * .75 * Math.max(0, Math.min(1, (d - 5) / 9)) : B.ginga ? Math.sin(S.t * 1.7) * B.ginga * Math.max(0, Math.min(1, (d - 10) / 9)) : 0; gira(e, alvo + onda, B.vira * dt);
        if (e.chefe === 'gasha') v *= .35 + 1.3 * Math.max(0, Math.sin(e.passo * T2 * 2)) ** .7;      // puxa o corpo com uma mão e depois com a outra
        if (d > e.r + 1) anda(e, B, v, dt);
      }
      const prox = golpes(e)[e.vez % 3], [ate, mira] = ALCANCES[prox] || [25, .7]; if (e.rel <= 0 && d < ate && Math.abs(dif(alvo, e.a)) < mira) prepara(S, e, d);
    }
    // o que cai do aviso machuca Ren; o fogo pega também a horda
    const DURA = { lanca: .8, mao: .8, geiser: .75, raposa: .75, agua: .6, selo: .55, fio: .6, copia: .45, boneco: .5 }, CORTA = { foice: 1, corte: 1, copia: 1, boneco: 1, fio: 1 };
    function cai(S, a) {
      if (a.cai === 'nada') return; const p = S.p, dx = p.x - a.x, dy = p.y - a.y;
      if (a.cai === 'fogo' || a.cai === 'ovo') { explode(S, a.x, a.y, a.r, 60); if (a.cai === 'ovo') { const b = S.r() * T2; for (let i = 0; i < 4; i++) mau(S, a.x, a.y, b + i * T2 / 4, 9, 'pena', .5, 8, 1.5); } } else if (a.cai === 'raio') { explode(S, a.x, a.y, a.r, 60, 'raio'); S.ev.push('raio'); } else if (a.cai === 'negro') { explode(S, a.x, a.y, a.r, 60, 'negro'); S.ev.push('raio', 'bum'); }
      else { fx(S, 'c_' + a.cai, a.x, a.y, a.r, DURA[a.cai] || .42, { a: a.a === undefined ? S.r() * 6.28 : a.a, longo: a.longo, v: a.v }); if (S.ev.filter(v => v === 'bum').length < 2) S.ev.push(CORTA[a.cai] ? 'lunar' : 'bum'); }
      let pega = Math.hypot(dx, dy) < a.r; if (a.longo) { const c = Math.cos(a.a), n = Math.sin(a.a), u = dx * c + dy * n; pega = u > -5 && u < a.longo - 6 && Math.abs(dy * c - dx * n) < a.r; } if (pega) machuca(S, a.dano);
    }

    const droneEm = S => { const a = S.t * 1.5; return [S.p.x + Math.cos(a) * 4.2, S.p.y + Math.sin(a) * 3]; };
    function poderes(S, dt) {
      const p = S.p, D = S.dons, R = S.rel, vez = (k, cada) => D[k] && (R[k] = (R[k] ?? .5) - dt) <= 0 && (R[k] = cada, true);
      if (vez('mukade', 2.1)) { const r = 10 + D.mukade; R.lado2 = -(R.lado2 || 1); fx(S, 'foice', p.x, p.y, r, .5, { a: Math.atan2(p.dy, p.dx), lado: R.lado2 }); area(S, p.x, p.y, r, e => { fere(S, e, 40 + D.mukade * 26); }); S.ev.push('lunar'); }
      if (vez('akagane', 2.4)) { const e = perto(S, p.x + p.dx * 6, p.y + p.dy * 6, 15) || null; if (e) { const a = Math.atan2(e.y - p.y, e.x - p.x), n = 4 + D.akagane; for (let i = 0; i < n; i++) S.avisos.push({ x: p.x + Math.cos(a) * (4 + i * 3.6), y: p.y + Math.sin(a) * (4 + i * 3.6), r: 2.7 + D.akagane * .25, t: 0, dur: .05 + i * .07, amigo: 24 + D.akagane * 26 }); } }
      if (vez('kuragari', 2.5)) for (let i = 0; i < 3 + D.kuragari; i++) { const a = S.r() * T2, e = perto(S, p.x + Math.cos(a) * 9, p.y + Math.sin(a) * 9, 9); if (!e) continue; const r = 2.9 + D.kuragari * .2; fx(S, 'c_mao', e.x, e.y, r, 1, { amigo: 1 }); area(S, e.x, e.y, r, q => { if (q.tipo < 9) q.preso = 1.3; fere(S, q, 24 + D.kuragari * 22); }); }
      if (vez('gasha', 1.6)) { let e = perto(S, p.x, p.y, 16); if (e) { const ja = new Set(), pts = [p.x, p.y]; for (let i = 0; e && i < 5 + D.gasha * 3; i++) { ja.add(e); pts.push(e.x, e.y); e = perto(S, e.x, e.y, 8, ja); } for (const q of ja) { q.fogo = Math.max(q.fogo, 1); fere(S, q, 26 + D.gasha * 24); } fx(S, 'fatuo', p.x, p.y, 1, .55, { pts }); } }
      if (vez('tetsu', .26)) { const [x, y] = droneEm(S), e = perto(S, x, y, 17); if (e) { const a = Math.atan2(e.y - y, e.x - x); R.drone = a; tiro(S, x, y, a, 26, { laser: 1, r: .5, k: 2, dano: 15 + D.tetsu * 13, fura: 1 + D.tetsu, ja: new Set(), dur: .9 }); } }
      if (vez('raijin', 2.3)) { const n = 5 + D.raijin, b = S.r() * T2; for (let i = 0; i < n; i++) { const a = b + i * T2 / n, r = 7, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r, e = perto(S, x, y, 7) || { x, y }; explode(S, e.x, e.y, 2.6 + D.raijin * .2, 26 + D.raijin * 24, 'raio'); } S.ev.push('raio'); }
      if (vez('escriba', 2.4)) for (let i = 0; i < 2 + D.escriba; i++) { const a = S.r() * T2, e = perto(S, p.x + Math.cos(a) * 8, p.y + Math.sin(a) * 8, 9); if (e) S.avisos.push({ x: e.x, y: e.y, r: 3.1 + D.escriba * .25, t: 0, dur: .45 + i * .08, amigo: 30 + D.escriba * 26, selo: 1 }); }
      if (vez('titereiro', 1.9)) { const ja = new Set(), pts = []; for (let i = 0; i < 5 + D.titereiro * 3; i++) { const e = perto(S, p.x, p.y, 14, ja); if (!e) break; ja.add(e); pts.push(e.x, e.y); } for (const q of ja) { if (q.tipo < 9) q.preso = .9; fere(S, q, 24 + D.titereiro * 24); } if (pts.length) { fx(S, 'fios', p.x, p.y, 1, .5, { pts }); S.ev.push('corte'); } }
      if (vez('portao', 2.6)) { const e = perto(S, p.x + p.dx * 8, p.y + p.dy * 8, 13); if (e) explode(S, e.x, e.y, 4.6 + D.portao * .4, 50 + D.portao * 34, 'punho'); if (e) S.ev.push('bum'); }
      if (vez('galinha', 2.2)) for (let i = 0; i < 3 + D.galinha; i++) { const a = S.r() * T2, e = perto(S, p.x + Math.cos(a) * 9, p.y + Math.sin(a) * 9, 9); if (e) S.avisos.push({ x: e.x, y: e.y, r: 2.9 + D.galinha * .25, t: 0, dur: .4 + i * .09, amigo: 28 + D.galinha * 26, ovo: 1 }); }
    }
    return { nasce, age, cai, poderes, droneEm, piso };
  };
  Object.assign(g.Chefoes, { LANCE, CHEFES, DONS, FUJA, AJOELHA, dif }); if (typeof module !== 'undefined') module.exports = g.Chefoes;
})(typeof window !== 'undefined' ? window : globalThis);
