/* Piscina do Douglinhas — música tema 8-bit ("surf de sprint") e o sintetizador que a toca.
 * Sem DOM: render() devolve as amostras (Float32Array). O jogo põe isso num AudioBuffer em
 * loop; o vídeo grava o mesmo som num .wav (video/scripts/musica-wav.cjs). Funciona no
 * navegador (window.Musica) e no Node (module.exports) para os testes. */
(function (root) {
  'use strict';

  /* 128 BPM, 16 compassos de 16 semicolcheias = 30 s exatos (o tamanho do vídeo).
   * Notas: "C5" começa nota, "-" segura a anterior, "." silêncio.
   * Acorde com espaço ("F G") = meio compasso para cada um. */
  const TEMA = {
    bpm: 128,
    chords: ['C', 'G', 'C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G', 'F', 'G', 'Em', 'Am', 'F G', 'C'],
    lead: [
      '. . . . . . . . . . . . G4 . C5 .',
      'D5 . G4 . B4 . D5 . G5 - - . F5 . D5 .',
      // A (praia)
      'E5 . G5 . C6 - - . B5 . G5 . E5 - G5 .',
      'A5 - - . G5 . E5 . C5 - - . E5 . G5 .',
      'A5 . A5 . C6 . A5 . G5 - F5 . E5 . F5 .',
      'G5 - - - - - . . D5 . G5 . B5 . D6 .',
      'E5 . G5 . C6 - - . B5 . G5 . E5 - G5 .',
      'A5 - - . C6 . A5 . E5 - - . G5 . A5 .',
      'C6 . A5 . F5 . A5 . G5 - E5 . D5 . E5 .',
      'D5 - - - G5 - - - B5 - - - D6 . E6 .',
      // B (chefão)
      'A5 - - . C6 . F6 - - . E6 . C6 . A5 .',
      'B5 - - . D6 . G6 - - . F6 . D6 . B5 .',
      'G5 - - . B5 . E6 - - . D6 . B5 . G5 .',
      'A5 - - . C6 . E6 - - - - - D6 . C6 .',
      'A5 . C6 . F6 . C6 . B5 . D6 . G6 . F6 .',
      // fim (mergulho)
      'E6 - - - - - - - C6 . G5 . C6 - - .',
    ],
    // k bumbo, s caixa, h chimbal, c prato
    drums: [
      'k.h.k.h.k.h.k.hh',
      'k.h.s.h.k.s.ssss',
      'c.h.s.h.k.hks.h.', 'k.h.s.h.k.hks.h.', 'k.h.s.h.k.hks.h.', 'k.h.s.h.k.hks.hs',
      'k.h.s.h.k.hks.h.', 'k.h.s.h.k.hks.h.', 'k.h.s.h.k.hks.h.', 'k.h.s.h.k.s.ssss',
      'c.hkshh.k.hkshhs', 'k.hkshh.k.hkshhs', 'k.hkshh.k.hkshhs', 'k.hkshh.k.s.ssss',
      'k.hkshh.k.hkssss',
      'c.......k.......',
    ],
    arpFrom: 2,           // arpejo entra junto com a melodia (compasso 3)
  };

  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function noteMidi(name) {
    const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
    if (!m) return null;
    return 12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  }
  const freq = midi => 440 * Math.pow(2, (midi - 69) / 12);

  // acorde → notas (tríade) a partir da fundamental na oitava 0
  function chordNotes(name) {
    const m = /^([A-G])(#|b)?(m?)$/.exec(name);
    if (!m) return null;
    const r = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    return [r, r + (m[3] ? 3 : 4), r + 7];
  }
  const halves = c => { const p = c.split(' '); return p.length === 2 ? p : [p[0], p[0]]; };

  /* Erros de escrita da música (vazio = ok). Os testes garantem que não há nenhum. */
  function validate(song) {
    const err = [];
    const n = song.chords.length;
    if (song.lead.length !== n) err.push(`lead tem ${song.lead.length} compassos, acordes ${n}`);
    if (song.drums.length !== n) err.push(`bateria tem ${song.drums.length} compassos, acordes ${n}`);
    song.chords.forEach((c, i) => {
      if (!halves(c).every(chordNotes)) err.push(`acorde inválido no compasso ${i + 1}: ${c}`);
    });
    song.lead.forEach((bar, i) => {
      const t = bar.trim().split(/\s+/);
      if (t.length !== 16) err.push(`melodia: compasso ${i + 1} tem ${t.length} tempos`);
      t.forEach(x => { if (x !== '.' && x !== '-' && noteMidi(x) === null) err.push(`nota inválida no compasso ${i + 1}: ${x}`); });
    });
    song.drums.forEach((bar, i) => {
      if (bar.length !== 16) err.push(`bateria: compasso ${i + 1} tem ${bar.length} tempos`);
      if (/[^kshc.]/.test(bar)) err.push(`bateria: símbolo inválido no compasso ${i + 1}`);
    });
    return err;
  }

  const stepSec = song => 60 / song.bpm / 4;
  const duration = song => song.chords.length * 16 * stepSec(song);

  /* Lista de notas por voz: { at (passo), len (passos), midi } */
  function events(song) {
    const lead = [], bass = [], arp = [], drums = [];
    const last = song.chords.length - 1;
    song.lead.forEach((bar, b) => {
      bar.trim().split(/\s+/).forEach((x, s) => {
        const at = b * 16 + s;
        if (x === '-') { if (lead.length && lead[lead.length - 1].at + lead[lead.length - 1].len === at) lead[lead.length - 1].len++; }
        else if (x !== '.') lead.push({ at, len: 1, midi: noteMidi(x) });
      });
    });
    song.chords.forEach((c, b) => {
      halves(c).forEach((name, h) => {
        const [r, t, f] = chordNotes(name);
        const at = b * 16 + h * 8, root = 36 + r;          // baixo na oitava 2
        if (b === last) {                                   // acorde final segurado
          if (h === 0) bass.push({ at, len: 8, midi: root });
          if (h === 0) [r, t, f].forEach(n => arp.push({ at, len: 10, midi: 60 + n }));
          return;
        }
        // "tresillo" de praia: 3 + 3 + 2
        bass.push({ at, len: 2, midi: root }, { at: at + 3, len: 2, midi: root + 7 }, { at: at + 6, len: 2, midi: root + 12 });
        if (b >= song.arpFrom) {
          const tones = [r, t, f, r + 12, f, t, r + 12, f];
          tones.forEach((n, i) => arp.push({ at: at + i, len: 1, midi: 60 + n }));
        }
      });
    });
    song.drums.forEach((bar, b) => {
      for (let s = 0; s < 16; s++) if (bar[s] !== '.') drums.push({ at: b * 16 + s, kind: bar[s] });
    });
    return { lead, bass, arp, drums };
  }

  // ---------- sintetizador (som de console 8-bit) ----------
  function env(t, dur, a, d, sus, rel) {
    if (t < a) return t / a;
    if (t < dur) return t < a + d ? 1 - (1 - sus) * (t - a) / d : sus;
    const r = 1 - (t - dur) / rel;
    return r > 0 ? sus * r : 0;
  }
  function tri4(ph) {                                      // triângulo de 4 bits (igual ao NES)
    const v = ph < 0.5 ? ph * 4 - 1 : 3 - ph * 4;
    return Math.round((v + 1) * 7.5) / 7.5 - 1;
  }
  function lfsr(short) {                                   // ruído do NES: 15 bits
    let reg = 1;
    return () => {
      const bit = (reg ^ (reg >> (short ? 6 : 1))) & 1;
      reg = (reg >> 1) | (bit << 14);
      return reg & 1 ? 1 : -1;
    };
  }

  function addTone(out, sr, t0, dur, f, o) {
    const rel = o.rel || 0.03, start = Math.floor(t0 * sr), n = Math.ceil((dur + rel) * sr);
    let ph = 0;
    for (let i = 0; i < n && start + i < out.length; i++) {
      const t = i / sr;
      let ff = f;
      if (o.vib && t > 0.14) ff *= 1 + 0.006 * Math.sin(2 * Math.PI * 5.5 * t);
      if (o.sweep) ff = f * Math.pow(o.sweep, Math.min(1, t / dur));
      ph = (ph + ff / sr) % 1;
      const w = o.wave === 'tri' ? tri4(ph) : (ph < o.duty ? 1 : -1);
      out[start + i] += w * o.vol * env(t, dur, 0.004, o.dec || 0.08, o.sus, rel);
    }
  }
  function addNoise(out, sr, t0, dur, o) {
    const start = Math.floor(t0 * sr), n = Math.ceil(dur * sr), next = lfsr(o.short);
    let acc = 0, v = next();
    for (let i = 0; i < n && start + i < out.length; i++) {
      acc += o.rate / sr;
      while (acc >= 1) { v = next(); acc -= 1; }
      const k = 1 - i / n;
      out[start + i] += v * o.vol * k * k;
    }
  }

  /* Gera a música inteira: Float32Array mono no sampleRate pedido, de -1 a 1. */
  function render(song, sr) {
    const st = stepSec(song), total = Math.ceil(duration(song) * sr);
    const out = new Float32Array(total), lead = new Float32Array(total);
    const ev = events(song);
    for (const e of ev.lead) addTone(lead, sr, e.at * st, e.len * st - 0.01, freq(e.midi), { duty: 0.25, vol: 0.15, sus: 0.65, vib: true, rel: 0.05 });
    // eco curto de 3 passos: dá o "ar de praia" à melodia
    const echo = Math.round(3 * st * sr);
    for (let i = 0; i < total; i++) out[i] += lead[i] + (i >= echo ? lead[i - echo] * 0.28 : 0);
    for (const e of ev.arp) addTone(out, sr, e.at * st, e.len * st, freq(e.midi), { duty: 0.125, vol: 0.05, sus: 0.35, dec: 0.05, rel: 0.02 });
    for (const e of ev.bass) addTone(out, sr, e.at * st, e.len * st - 0.015, freq(e.midi), { wave: 'tri', vol: 0.32, sus: 0.9, rel: 0.02 });
    for (const e of ev.drums) {
      const t = e.at * st;
      if (e.kind === 'k') addTone(out, sr, t, 0.11, 150, { wave: 'tri', vol: 0.55, sus: 0.6, sweep: 0.28, rel: 0.02 });
      else if (e.kind === 's') { addNoise(out, sr, t, 0.13, { rate: 9000, vol: 0.2 }); addTone(out, sr, t, 0.05, 190, { wave: 'tri', vol: 0.2, sus: 0.4, rel: 0.02 }); }
      else if (e.kind === 'h') addNoise(out, sr, t, 0.03, { rate: 20000, vol: 0.07, short: true });
      else if (e.kind === 'c') addNoise(out, sr, t, 1.3, { rate: 14000, vol: 0.13 });
    }
    // passa-baixa leve (tira o chiado do quadrado) + saturação suave para nunca estourar
    let lp = 0;
    const a = 1 - Math.exp(-2 * Math.PI * 9000 / sr);
    for (let i = 0; i < total; i++) { lp += a * (out[i] - lp); out[i] = Math.tanh(lp * 1.1); }
    return out;
  }

  /* WAV 16 bits mono (para o vídeo). */
  function toWav(samples, sr) {
    const n = samples.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE');
    str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
    return new Uint8Array(buf);
  }

  /* No jogo: toca em tudo, menos com som desligado, carregando, pausado ou fim de jogo. */
  const SILENT = new Set(['loading', 'pause', 'gameover']);
  const deveTocar = (mode, muted) => !muted && !SILENT.has(mode);

  const api = { TEMA, noteMidi, chordNotes, validate, events, duration, render, toWav, deveTocar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Musica = api;
})(typeof window !== 'undefined' ? window : this);
