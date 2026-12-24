/* Sons gerados na hora, sem arquivo. */
(function () {
  'use strict';
  let audio = null, saida = null, ligado = true;
  function acorda() {
    try {
      if (!audio) {
        audio = new (window.AudioContext || window.webkitAudioContext)();
        const f = audio.createBiquadFilter(), v = audio.createGain(); f.type = 'lowpass'; f.frequency.value = 3200; v.gain.value = 0.6;
        f.connect(v).connect(audio.destination); saida = f;
      }
      if (audio.state !== 'running') audio.resume();
    } catch (e) { audio = null; /* sem som, o jogo segue */ }
  }
  function nota(f, dur, vol, { ate, tipo = 'sine', atraso = 0 } = {}) {
    if (!ligado || !audio) return;
    const t = audio.currentTime + atraso, o = audio.createOscillator(), g = audio.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(saida); o.start(t); o.stop(t + dur + 0.02);
  }
  const ESCALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  window.Som = {
    acorda, liga: v => { ligado = v; },
    cortou: () => { nota(170, 0.16, 0.28, { ate: 80 }); nota(420, 0.09, 0.05, { ate: 240, tipo: 'triangle' }); },
    // cada perfeito seguido toca uma nota mais aguda
    perfeito: k => { const f = 392 * 2 ** (ESCALA[Math.min(k - 1, ESCALA.length - 1)] / 12); nota(150, 0.12, 0.2, { ate: 90 }); nota(f, 0.5, 0.16); nota(f * 1.5, 0.45, 0.07, { atraso: 0.05 }); },
    errou: () => { nota(330, 0.5, 0.14, { ate: 90, tipo: 'triangle' }); nota(110, 0.5, 0.2, { ate: 50, atraso: 0.35 }); },
    recorde: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, 0.4, 0.12, { atraso: i * 0.1 })),
  };
})();
