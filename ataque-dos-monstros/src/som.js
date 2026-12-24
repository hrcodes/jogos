/* Sons gerados na hora, sem arquivo. */
(function () {
'use strict';
  // ---------- som (gerado, sem arquivo) ----------
  // Suave de propósito: só senoide/triângulo, entrada macia (sem estalo), tudo passa por
  // um filtro que corta o agudo e um compressor; volume geral baixo; tiro tem limite por segundo.
  let audio = null, saida = null, ruido = null, somLigado = true;
  function liga() {
    if (audio) return audio;
    audio = new AudioContext();
    const mestre = audio.createGain(); mestre.gain.value = 0.55;
    const filtro = audio.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 2600; filtro.Q.value = 0.5;
    const comp = audio.createDynamicsCompressor(); comp.threshold.value = -24; comp.ratio.value = 4;
    filtro.connect(comp).connect(mestre).connect(audio.destination);
    saida = filtro;
    ruido = audio.createBuffer(1, audio.sampleRate * 0.3, audio.sampleRate);
    const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return audio;
  }
  // envelope: sobe em `ataque` s e desce suave até o fim — é o que tira o "bipe"
  function envelope(g, t, vol, dur, ataque = 0.012) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function nota(f, { dur = 0.15, vol = 0.06, ate, tipo = 'sine', ataque, atraso = 0 } = {}) {
    if (!somLigado) return;
    try {
      liga();
      const t = audio.currentTime + atraso, o = audio.createOscillator(), g = audio.createGain();
      o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
      envelope(g, t, vol, dur, ataque);
      o.connect(g).connect(saida); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* sem som, sem problema */ }
  }
  // "tum"/"splosh": ruído passado num filtro grave — som de coisa macia, não de chip
  function baque(freq, { dur = 0.12, vol = 0.08, atraso = 0 } = {}) {
    if (!somLigado) return;
    try {
      liga();
      const t = audio.currentTime + atraso, s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
      s.buffer = ruido; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * 0.4, t + dur);
      envelope(g, t, vol, dur, 0.005);
      s.connect(f).connect(g).connect(saida); s.start(t); s.stop(t + dur + 0.02);
    } catch (e) { /* sem som */ }
  }
  const varia = (f, p = 0.06) => f * (1 + (Math.random() * 2 - 1) * p);   // cada repetição sai um pouco diferente
  let ultimoTiro = 0;
  const SOM = {
    planta: () => { baque(500, { dur: 0.14, vol: 0.09 }); nota(varia(392), { dur: 0.22, vol: 0.035, tipo: 'triangle', atraso: 0.03 }); },
    tiro: () => {
      const t = performance.now(); if (t - ultimoTiro < 110) return; ultimoTiro = t;   // tapete cheio não vira metralhadora
      nota(varia(520, 0.1), { dur: 0.07, vol: 0.016, ate: 330, ataque: 0.006 });
    },
    acerto: () => baque(varia(900, 0.15), { dur: 0.08, vol: 0.05 }),
    pega: () => { nota(1047, { dur: 0.35, vol: 0.035, ataque: 0.008 }); nota(1568, { dur: 0.45, vol: 0.022, ataque: 0.008, atraso: 0.07 }); },
    morreu: () => { baque(700, { dur: 0.22, vol: 0.1 }); nota(varia(220), { dur: 0.25, vol: 0.03, ate: 140, tipo: 'triangle' }); },
    comido: () => { baque(350, { dur: 0.25, vol: 0.09 }); nota(196, { dur: 0.3, vol: 0.03, ate: 130, tipo: 'triangle' }); },
    grande: () => { nota(110, { dur: 0.9, vol: 0.07, ataque: 0.05 }); nota(165, { dur: 0.9, vol: 0.035, ataque: 0.05 }); nota(147, { dur: 1.1, vol: 0.06, ataque: 0.05, atraso: 0.45 }); },
    nao: () => nota(185, { dur: 0.12, vol: 0.03, tipo: 'triangle', ate: 165 }),
  };

  Object.assign(SOM, {
    puf: () => { baque(1100, { dur: 0.28, vol: 0.08 }); nota(varia(660), { dur: 0.3, vol: 0.022, ate: 990 }); },
    furia: () => { nota(180, { dur: 0.5, vol: 0.06, ate: 420, tipo: 'triangle', ataque: 0.04 }); nota(270, { dur: 0.6, vol: 0.03, ate: 500, tipo: 'triangle', atraso: 0.2, ataque: 0.05 }); },
    venceu: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, { dur: 0.7, vol: 0.04, atraso: i * 0.14, ataque: 0.02 })),
    perdeu: () => [392, 330, 262].forEach((f, i) => nota(f, { dur: 0.6, vol: 0.045, atraso: i * 0.22, tipo: 'triangle', ataque: 0.03 })),
    susto: () => { nota(520, { dur: 0.7, vol: 0.06, ate: 1150, tipo: 'triangle' }); nota(780, { dur: 0.6, vol: 0.03, ate: 1500, atraso: 0.05 }); },
    passo: () => baque(420, { dur: 0.09, vol: 0.05 }), pula: () => nota(330, { dur: 0.3, vol: 0.04, ate: 660 }), pano: () => baque(1500, { dur: 0.3, vol: 0.05 }),
    range: () => { nota(150, { dur: 0.9, vol: 0.035, ate: 230, tipo: 'triangle', ataque: 0.1 }); nota(98, { dur: 1.1, vol: 0.03, ate: 140, tipo: 'triangle', ataque: 0.1, atraso: 0.2 }); },
    encolhe: () => nota(620, { dur: 0.8, vol: 0.05, ate: 130, tipo: 'triangle' }), manha: () => [523, 587, 659, 784, 880].forEach((f, i) => nota(f, { dur: 0.9, vol: 0.03, atraso: i * 0.28, ataque: 0.05 })),
    pocao: () => [660, 520, 390, 290].forEach((f, i) => nota(f, { dur: 0.35, vol: 0.04, atraso: i * 0.1 })), raio: () => [392, 523, 784, 1047].forEach((f, i) => nota(f, { dur: 0.25, vol: 0.04, atraso: i * 0.07, tipo: 'triangle' })),
    soco: () => baque(260, { dur: 0.16, vol: 0.1 }), foguete: () => { baque(700, { dur: 0.3, vol: 0.1 }); nota(160, { dur: 0.9, vol: 0.06, ate: 900, tipo: 'triangle', ataque: 0.03 }); }, magia: () => { nota(880, { dur: 0.4, vol: 0.025, ate: 440 }); nota(1320, { dur: 0.4, vol: 0.015, ate: 660, atraso: 0.06 }); },
    clique: () => nota(700, { dur: 0.09, vol: 0.025, ate: 900 }),
  });
  window.Som = { SOM, ligado: v => { if (v !== undefined) somLigado = v; return somLigado; }, acorda: () => { try { liga(); audio.resume(); } catch (e) { /* sem som */ } } };
})();
