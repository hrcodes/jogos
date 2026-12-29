/* Som: gravações reais (sons.js), com variação de tom, eco de ambiente e tambores de guerra que apertam com a horda. */
(function (g) {
  // o que toca em cada acontecimento: [gravações, volume, variação de tom, intervalo mínimo em segundos, eco]
  const MAPA = {
    corte: [['corte1', 'corte2', 'corte3'], .2, .18, .085, .05], morte: [['morte1', 'morte2'], .17, .2, .075, .08], alma: [['alma'], .06, .02, .06, .1], nivel: [[], .5, 0, .3, 0], dor: [['dor'], .75, .06, .2, .1],
    raio: [['trovao1', 'trovao2'], .55, .14, .16, .3], faisca: [['faisca1', 'faisca2'], .22, .2, .12, .12], bum: [['bum1', 'bum2', 'bum3'], .36, .2, .11, .16], lunar: [['lunar'], .3, .1, .2, .2],
    furia: [['furia'], .85, 0, 1, .3], cerco: [['gongo'], .6, .04, 1, .5], capitao: [['capitao'], .85, .04, 1, .35], chefe: [['chefe'], 1, 0, 1, .45], venceu: [['gongo'], .9, 0, 1, .6], perdeu: [['chefe'], .6, 0, 1, .5],
    mira: [['grito1', 'grito2', 'grito3'], .55, .08, .5, .5], some: [['lunar'], .5, 0, .5, .6],
    pescoco: [['capitao'], .9, 0, 1, .4], ajoelha: [['gongo'], .8, .02, 1, .7], forma: [['chefe'], 1, .05, 1, .6], abraco: [['lunar'], .6, 0, 1, .8], regenerou: [['chefe'], .9, 0, 1, .4], decapita: [['lunar'], 1.2, 0, 1, .7],
    aco: [['aco1', 'aco2', 'aco3'], .09, .12, .3, .2], grito: [['grito1', 'grito2', 'grito3'], .14, .16, .45, .22],
  };
  const EXTRA = { corte: 'aco', morte: 'grito' }, CHUVA = /neon|trovao/;
  let au = null, geral, eco, mudo = false, bufs = {}, ult = {}, vozes = 0, fundo = {}, prox = 0, batida = 0, subida = 0;
  const agora = () => au.currentTime;
  function liga() {
    if (au) { au.resume().catch(() => {}); return; } const A = g.AudioContext || g.webkitAudioContext; if (!A || !g.SONS) return;
    try {
      au = new A(); geral = au.createGain(); geral.gain.value = mudo ? 0 : .9; const c = au.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; c.attack.value = .004; c.release.value = .18; geral.connect(c).connect(au.destination);
      eco = au.createConvolver(); const n = au.sampleRate * 1.7 | 0, ir = au.createBuffer(2, n, au.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const q = i / n; y += ((Math.random() * 2 - 1) - y) * (.5 - q * .38); d[i] = y * (1 - q) ** 2.6; } } eco.buffer = ir; const v = au.createGain(); v.gain.value = .9; eco.connect(v).connect(geral);
      for (const [k, b] of Object.entries(g.SONS)) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); au.decodeAudioData(u.buffer, q => { bufs[k] = q; }, () => {}); } au.resume().catch(() => {});
    } catch (_) { au = null; }
  }
  function solta(nome, vol, tom = 1, ec = 0, quando = 0, lado = 0) {
    const b = bufs[nome]; if (!b || vozes > 26) return; const s = au.createBufferSource(), v = au.createGain(); s.buffer = b; s.playbackRate.value = tom; v.gain.value = vol; s.connect(v); let f = v; if (lado && au.createStereoPanner) { f = au.createStereoPanner(); f.pan.value = lado; v.connect(f); } f.connect(geral); if (ec) { const e = au.createGain(); e.gain.value = ec; f.connect(e).connect(eco); } vozes++; s.onended = () => { vozes--; }; s.start(quando || agora());
  }
  // subir de nível: acorde aberto e macio, cinco vozes dedilhadas de leve. Cada vez vem uma harmonia diferente
  const ACORDES = [[293.66, 440, 554.37, 659.26, 880], [246.94, 369.99, 554.37, 587.33, 880], [196, 392, 493.88, 587.33, 739.99], [220, 440, 493.88, 659.26, 739.99]]; let harmonia = 0;
  function acorde(c, saida, ec, q0, n) {
    const f = c.createBiquadFilter(), v = c.createGain(), e = c.createGain(); f.type = 'lowpass'; f.frequency.value = 2100; f.Q.value = .3; v.gain.value = .5; e.gain.value = .55; f.connect(v); v.connect(saida); if (ec) v.connect(e).connect(ec);
    ACORDES[n % ACORDES.length].forEach((hz, i) => { const q = q0 + i * .055, dur = 1.9 - i * .12; for (const [m, vol, des, cai] of [[1, .085, -3, 1], [1, .06, 4, 1], [2, .016, 0, .45]]) { const o = c.createOscillator(), a = c.createGain(); o.type = 'sine'; o.frequency.value = hz * m; o.detune.value = des; a.gain.setValueAtTime(0, q); a.gain.linearRampToValueAtTime(vol * (1 - i * .1), q + .03); a.gain.exponentialRampToValueAtTime(.0004, q + dur * cai); o.connect(a).connect(f); o.start(q); o.stop(q + dur * cai + .05); } });
  }
  let povo = 'ninja'; const VOZ = { oni: .72, zumbi: .55, sombra: .82, tengu: 1.3, afogado: .6, origami: 1.55, livro: .9, reflexo: 1.12, raposa: 1.5, armadura: .5, marionete: 1.2, misto: .85, eco: .66 }, OCO = { robo: [['aco1', 'aco2', 'aco3'], .13, .55], armadura: [['aco1', 'aco2', 'aco3'], .11, .42], marionete: [['aro'], .16, .7], livro: [['aro'], .1, .45], origami: [['corte1', 'corte2'], .1, 1.5] };      // estes não gritam ao cair: soam como o que são
  function toca(k) {
    if (!au || mudo || au.state !== 'running') return; const m = MAPA[k]; if (!m) return; const a = agora(); if (a - (ult[k] ?? -9) < m[3]) return; ult[k] = a; const oco = k === 'morte' && OCO[povo]; if (oco) { solta(oco[0][Math.random() * oco[0].length | 0], oco[1], oco[2] + Math.random() * .3, .1); if (povo === 'robo' && Math.random() < .25) toca('faisca'); return; } if (EXTRA[k] && Math.random() < .5) toca(EXTRA[k]);
    if (k === 'nivel') { acorde(au, geral, eco, a, harmonia++); return; }
    // almas pegas em sequência vão subindo de tom
    let tom = 1 + (Math.random() * 2 - 1) * m[2]; if (k === 'alma') { subida = a - (ult.serie || 0) < .5 ? Math.min(12, subida + 1) : 0; ult.serie = a; tom = 1.1 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28][subida] / 24); } if (k === 'mira') tom *= .5; if (k === 'grito') tom *= VOZ[povo] || 1; if (k === 'perdeu') tom = .7; if (k === 'forma') tom = .8; if (k === 'abraco') acorde(au, geral, eco, a, 2); if (k === 'venceu') { tom = 1.2; acorde(au, geral, eco, a + .5, 0); }
    solta(m[0][Math.random() * m[0].length | 0], m[1] * (.8 + Math.random() * .3), tom, m[4], 0, /corte|morte|bum|raio|faisca|grito/.test(k) ? Math.random() * 1.2 - .6 : 0);
  }
  function continuo(nome, vol) { let f = fundo[nome]; if (!f) { if (!bufs[nome] || vol <= 0) return; const s = au.createBufferSource(), v = au.createGain(); s.buffer = bufs[nome]; s.loop = true; s.loopStart = .2; s.loopEnd = bufs[nome].duration - .2; v.gain.value = 0; s.connect(v).connect(geral); s.start(0, .2); f = fundo[nome] = { v }; } f.v.gain.setTargetAtTime(vol, agora(), .4); }
  // tambores: compasso de 8 tempos. F = forte, f = fraco, a = aro
  const RITMO = ['F..f..F.', 'F..f.fF.', 'F.fFa.Ff', 'FafFafFF'];
  function quadro(S) {
    if (!au || au.state !== 'running') return; const joga = S && S.fase === 'jogando' && !S.final; const quieto = mudo || document.hidden; if (!S || quieto) { for (const k of new Set([...Object.keys(fundo), ...Object.keys(cena)])) continuo(k, quieto ? 0 : cena[k] || 0); return; }
    povo = S.c.povo; const quente = S.inim.reduce((n, e) => n + (e.fogo > 0), 0); continuo('fogo', joga ? Math.min(.5, (S.armas.fogo ? .12 : 0) + quente * .007 + (S.c.id === 'forja' ? .14 : 0)) : 0); continuo('chuva', CHUVA.test(S.c.id) ? .3 : S.c.id === 'onda' ? .09 + .07 * Math.sin(S.t * .7) : 0); continuo('vento', CHUVA.test(S.c.id) ? .05 : .1);
    const nv = S.chefe ? 3 : Math.min(3, S.t / 51 | 0), dur = 60 / (S.chefe ? 132 : 92 + nv * 9) / 2; if (!joga) { prox = 0; return; } if (prox < agora() - .3) prox = agora() + .1;
    while (prox < agora() + .15) { const b = batida % 32, r = b >= 28 ? 'FfFFfFFF'[b - 24] : RITMO[nv][b % 8]; if (r === 'F') solta('taiko', .3 + nv * .04, .95, .16, prox, -.15); else if (r === 'f') solta('taiko', .15 + nv * .03, 1.3, .1, prox, .3); else if (r === 'a') solta('aro', .09, 1, .12, prox, .4); batida++; prox += dur; }
  }
  let cena = {};                                           // sons de fundo pedidos pela abertura
  const nota = (...x) => { if (au && !mudo && au.state === 'running') { const [nome, vol, tom, ec] = x; solta(nome, vol, tom, ec); } };
  // a música da festa das fases bônus: uma melodia curta e leve, com taiko; na da galinha, uns cacarejos. Devolve como parar
  const MUSICA = { galinha: [.15, 1, '0.4.7.4.9.7.4...2.4.7.9.12..9..7.9.7.4.2.4.0...0.4.7.9.12.9.7...'], aya: [.21, .5, '0..4.7..9...7...12..9.7..4...2...4..7.9..12...14..12.9..7...0...'] };
  function festa(k) {
    if (!au || mudo || au.state !== 'running') return () => {}; const [dur, tom, lista] = MUSICA[k], v = au.createGain(), e = au.createGain(), q0 = agora() + .9, notas = lista.replace(/\.(?=\d)/g, '. ').match(/\d+|\./g); v.gain.value = 1; e.gain.value = .4; v.connect(geral); v.connect(e).connect(eco); let i = 0;
    for (let vez = 0; vez < 2; vez++) { i = vez * 64; for (const n of notas) { if (n === '.') { i++; continue; } const q = q0 + i * dur, hz = 587.33 * tom * 2 ** (+n / 12); for (const [m, vol, cai] of [[1, .075, .55], [2, .02, .25]]) { const o = au.createOscillator(), a = au.createGain(); o.type = 'triangle'; o.frequency.value = hz * m; a.gain.setValueAtTime(0, q); a.gain.linearRampToValueAtTime(vol, q + .012); a.gain.exponentialRampToValueAtTime(.0004, q + cai); o.connect(a).connect(v); o.start(q); o.stop(q + cai + .05); } } }
    const fim = i * dur, tambor = (nome, vol, tom, q) => { const b = bufs[nome]; if (!b) return; const s = au.createBufferSource(), a = au.createGain(); s.buffer = b; s.playbackRate.value = tom; a.gain.value = vol; s.connect(a).connect(v); s.start(q); }; for (let j = 0; j * dur < fim; j += 4) tambor('taiko', j % 8 ? .09 : .16, j % 8 ? 1.3 : 1, q0 + j * dur);
    if (k === 'galinha') for (const [q, l] of [[.1, .09], [.35, .09], [.6, .09], [.8, .34], [5.2, .09], [5.45, .09], [5.7, .34]]) { const o = au.createOscillator(), f = au.createBiquadFilter(), a = au.createGain(), z = q0 - .8 + q; o.type = 'sawtooth'; o.frequency.setValueAtTime(430, z); o.frequency.linearRampToValueAtTime(l > .2 ? 980 : 760, z + l * .45); o.frequency.linearRampToValueAtTime(l > .2 ? 620 : 420, z + l); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 1.6; a.gain.setValueAtTime(0, z); a.gain.linearRampToValueAtTime(.12, z + .015); a.gain.linearRampToValueAtTime(0, z + l); o.connect(f).connect(a).connect(v); o.start(z); o.stop(z + l + .02); }
    return () => { v.gain.setTargetAtTime(0, agora(), .12); setTimeout(() => { v.disconnect(); e.disconnect(); }, 900); };
  }
  g.Som = { acorde, nota, festa, get cena() { return cena; }, set cena(v) { cena = v; }, liga, toca, quadro, get mudo() { return mudo; }, set mudo(v) { mudo = v; if (geral) geral.gain.setTargetAtTime(v ? 0 : .9, agora(), .05); }, get estado() { return { ctx: au && au.state, prontos: Object.keys(bufs).length, vozes, fundo: Object.keys(fundo) }; }, MAPA };
})(window);
