/* Trilha do vídeo (30 s) com as melodias do jogo: lê as melodias (MEL, BASS...) de ../src/main.js e
 * sintetiza do mesmo jeito que o jogo (quadrada na melodia, triangular no baixo, bumbo, caixa e
 * chimbal de ruído). Passo fixo de 0,1875 s: 8 passos = 1 compasso = 1,5 s = 45 quadros.
 *   compassos 1–3   final feliz (piquenique)       → MEL_FIM, calmo
 *   compassos 4–14  tema da fase (transformação e montagem) → MEL
 *   compassos 15–17 Hebizō                          → MEL_HEBI
 *   compassos 18–20 final feliz                     → MEL_FIM
 * Saída: public/trilha.wav */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const MAIN = fs.readFileSync(path.join(AQUI, '..', '..', 'src', 'main.js'), 'utf8');
const arr = nome => {
  const m = MAIN.match(new RegExp(`const ${nome} = \\[([\\s\\S]*?)\\];`));
  if (!m) throw new Error(`não achei ${nome} no main.js`);
  const a = m[1].split(',').map(s => s.trim()).filter(Boolean).map(Number);
  const tam = nome.startsWith('MEL') ? 64 : 16;
  if (a.length !== tam || a.some(Number.isNaN)) throw new Error(`${nome} no main.js mudou de formato (esperava ${tam} números)`);
  return a;
};
const T = {
  fase: { mel: arr('MEL'), bass: arr('BASS') },
  hebi: { mel: arr('MEL_HEBI'), bass: arr('BASS_HEBI') },
  fim: { mel: arr('MEL_FIM'), bass: arr('BASS_FIM'), calm: true },
};
const PLANO = [['fim', 3], ['fase', 11], ['hebi', 3], ['fim', 3]];   // [trilha, compassos]

const SR = 44100, PASSO = 0.1875, TOTAL = 30 + 1.2;   // +1,2 s de cauda (o vídeo corta em 30 s)
const buf = new Float32Array(Math.ceil(SR * TOTAL));
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
let semente = 7;
const ruido = () => { semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0; return semente / 2147483648 - 1; };

function onda(tipo, fase) {
  const p = fase - Math.floor(fase);
  return tipo === 'square' ? (p < 0.5 ? 1 : -1) : tipo === 'triangle' ? 4 * Math.abs(p - 0.5) - 1 : Math.sin(2 * Math.PI * p);
}
// note(): volume parado até 70% e queda exponencial até 0,0005 no fim (igual ao jogo)
function nota(f, t, d, tipo, vol) {
  const i0 = Math.round(t * SR), n = Math.round(d * SR);
  let fase = 0;
  for (let i = 0; i < n && i0 + i < buf.length; i++) {
    const x = i / n, g = x < 0.7 ? vol : vol * Math.pow(0.0005 / vol, (x - 0.7) / 0.3);
    fase += f / SR;
    buf[i0 + i] += onda(tipo, fase) * g;
  }
}
function bumbo(t) {                     // seno de 150 → 45 Hz em 0,12 s
  const i0 = Math.round(t * SR), d = 0.12, n = Math.round(d * SR);
  let fase = 0;
  for (let i = 0; i < n && i0 + i < buf.length; i++) {
    const x = i / n;
    fase += 150 * Math.pow(45 / 150, x) / SR;
    buf[i0 + i] += Math.sin(2 * Math.PI * fase) * 0.06 * Math.pow(0.0005 / 0.06, x) * 2.2;
  }
}
// ruído com filtro biquad (RBJ): caixa = passa-faixa 1800 Hz, chimbal = passa-alta 7000 Hz
function ruidoFiltrado(t, d, tipo, f0, vol) {
  const w = 2 * Math.PI * f0 / SR, cs = Math.cos(w), al = Math.sin(w) / (2 * 0.707);
  let b0, b1, b2;
  if (tipo === 'bp') { b0 = al; b1 = 0; b2 = -al; } else { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = (1 + cs) / 2; }
  const a0 = 1 + al, a1 = -2 * cs, a2 = 1 - al;
  const i0 = Math.round(t * SR), n = Math.round(d * SR);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < n && i0 + i < buf.length; i++) {
    const x = ruido() * (1 - i / n);
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    buf[i0 + i] += y * vol;
  }
}

let passo = 0;
for (const [nome, compassos] of PLANO) {
  const tr = T[nome];
  for (let k = 0; k < compassos * 8; k++, passo++) {
    const i = k % 64, t = passo * PASSO;
    if (tr.mel[i]) nota(midi(tr.mel[i]), t, PASSO * 0.9, 'square', 0.03);
    if (i % 4 === 0) nota(midi(tr.bass[(i / 4) | 0]), t, PASSO * 1.8, 'triangle', 0.09);
    const b = i % 8;
    if (tr.calm) { if (b === 0) bumbo(t); if (b === 4) ruidoFiltrado(t, 0.03, 'hp', 7000, 0.05); }
    else {
      if (b === 0 || b === 4 || (nome !== 'fase' && b % 2 === 0)) bumbo(t);
      if (b === 2 || b === 6) ruidoFiltrado(t, 0.1, 'bp', 1800, 0.12);
      if (b % 2 === 1) ruidoFiltrado(t, 0.03, 'hp', 7000, 0.05);
    }
  }
}
// acorde final segurado no último compasso (nota de chegada)
nota(midi(74), 29.25, 1.9, 'square', 0.03); nota(midi(43), 29.25, 1.9, 'triangle', 0.09);

let pico = 0;
for (const v of buf) pico = Math.max(pico, Math.abs(v));
const ganho = 0.89 / pico;
const pcm = Buffer.alloc(44 + buf.length * 2);
pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + buf.length * 2, 4); pcm.write('WAVE', 8);
pcm.write('fmt ', 12); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22);
pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 2, 28); pcm.writeUInt16LE(2, 32); pcm.writeUInt16LE(16, 34);
pcm.write('data', 36); pcm.writeUInt32LE(buf.length * 2, 40);
buf.forEach((v, i) => pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * ganho)) * 32767), 44 + i * 2));
const out = path.join(AQUI, '..', 'public', 'trilha.wav');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, pcm);
console.log(`ok: public/trilha.wav (${TOTAL} s, ${passo} passos)`);
