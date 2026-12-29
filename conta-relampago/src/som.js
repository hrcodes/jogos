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
    // cada acerto seguido toca uma nota mais aguda
    certo: k => { const f = 440 * 2 ** (ESCALA[Math.min(Math.max(k, 1) - 1, 10)] / 12); nota(f, 0.28, 0.16); nota(f * 1.5, 0.25, 0.07, { atraso: 0.05 }); },
    // tic-tac de marimba: duas notas que se alternam; perto do fim fica mais agudo e um pouco mais forte. k = parte do tempo que resta
    tic: (tac, k) => { const f = (tac ? 392 : 523) * 2 ** (k < 0.2 ? 5 / 12 : k < 0.45 ? 2 / 12 : 0), v = 0.05 + 0.05 * (1 - k); nota(f, 0.11, v); nota(f * 4, 0.035, v * 0.35); },
    conta: n => nota(n === 1 ? 659 : 440, 0.2, 0.13),              // 3, 2, 1
    errou: () => nota(260, 0.28, 0.14, { ate: 110, tipo: 'triangle' }),
    fase: () => [392, 523, 659].forEach((f, i) => nota(f, 0.22, 0.1, { atraso: i * 0.07 })),
    fim: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, 0.4, 0.12, { atraso: i * 0.1 })),
  };
})();
