/* Trilha original (cantiga de marujo): 20 compassos de 1,5 s, 8 passos por compasso → public/trilha.wav */
import fs from 'node:fs';
const SR = 44100, P = 0.1875, N = Math.round(SR * 30), L = new Float32Array(N), R = new Float32Array(N);
const A = ['74 . 69 74 78 . 76 74', '76 . 73 69 76 . 74 73', '71 . 74 79 . 78 76 74', '69 . 71 73 74 . . .'];
const B = ['78 . 78 79 81 . 78 74', '79 . 76 73 69 . 73 76', '71 74 79 83 81 . 79 78', '76 . 73 76 74 . . .'];
const C = ['71 . 74 78 . 76 74 73', '71 . 67 71 74 . 73 71', '76 . 79 76 71 . 73 74', '73 . 70 73 78 . . .'];   // piratas e Kraken
const F = ['78 . 78 79 81 . 78 74', '79 . 76 79 81 . 83 85', '86 . 81 78 79 . 76 73', '74 . 81 . 86 . . .'];
const mel = [...A, ...A, ...B, ...C, ...F];
const D = [50, 57, 62, 66], La = [45, 57, 61, 64], G = [43, 55, 59, 62], Bm = [47, 54, 59, 62], Em = [40, 55, 59, 64], Fs = [42, 54, 58, 61];
const ac = [D, La, G, D, D, La, G, D, D, La, G, D, Bm, G, Em, Fs, D, La, G, D];
const hz = m => 440 * 2 ** ((m - 69) / 12);
let s = 3; const ruido = () => { s = (s * 16807) % 2147483647; return s / 1073741823 - 1; };
function som(t, dur, v, pan, f) { const a = Math.round(t * SR), n = Math.min(N - a, Math.round(dur * SR)); for (let i = 0; i < n; i++) { const x = f(i / SR, i / n) * v; L[a + i] += x * (1 - pan); R[a + i] += x * (1 + pan); } }
const seno = (f, t) => Math.sin(6.28318 * f * t);
const marimba = (t, m, v, pan) => som(t, 0.55, v, pan, x => (seno(hz(m), x) + seno(hz(m) * 4, x) * 0.28 * Math.exp(-x * 22)) * Math.exp(-x * 7) * Math.min(1, x * 400));
const sanfona = (t, m, d, v, pan) => som(t, d, v, pan, (x, k) => { let y = 0; for (let h = 1; h < 7; h++) y += seno(hz(m) * h * (1 + 0.002 * Math.sin(x * 34)), x) / h; return y * Math.min(1, x * 30) * Math.min(1, (1 - k) * 8); });
for (let c = 0; c < 20; c++) {
  const cheio = c >= 4, notas = mel[c].split(' '), t0 = c * 8 * P;
  notas.forEach((n, i) => {
    if (n === '.') return; let d = 1; while (notas[i + d] === '.') d++;
    marimba(t0 + i * P, +n, 0.2, -0.15); if (cheio) sanfona(t0 + i * P, +n - (c > 11 && c < 16 ? 12 : 0), d * P * 0.95, 0.07, 0.2);
  });
  const ult = c === 19;
  for (const i of ult ? [0, 4] : [0, 4]) som(t0 + i * P, 0.5, 0.34, 0, x => (seno(hz(ac[c][0]), x) + 0.3 * seno(hz(ac[c][0]) * 2, x)) * Math.exp(-x * 5) * Math.min(1, x * 200));
  for (const i of ult ? [2] : [2, 6]) for (const m of ac[c].slice(1)) marimba(t0 + i * P, m + 12, 0.07, 0.25);
  if (cheio && !ult) {
    for (const i of c > 11 && c < 16 ? [0, 3, 4, 7] : [0, 4]) som(t0 + i * P, 0.22, 0.5, 0, x => Math.sin(6.28318 * (48 * x + 9 * (1 - Math.exp(-x * 28)))) * Math.exp(-x * 15));
    for (const i of [2, 6]) som(t0 + i * P, 0.13, 0.16, 0.05, x => ruido() * Math.exp(-x * 30));
    for (let i = 1; i < 8; i += 2) som(t0 + i * P, 0.05, 0.05, -0.2, x => ruido() * Math.exp(-x * 80));
  }
}
let pico = 0; for (let i = 0; i < N; i++) { const f = Math.min(1, (N - i) / (SR * 0.4)); L[i] = Math.tanh(L[i] * 1.3) * f; R[i] = Math.tanh(R[i] * 1.3) * f; pico = Math.max(pico, Math.abs(L[i]), Math.abs(R[i])); }
const buf = Buffer.alloc(44 + N * 4); buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { buf.writeInt16LE(L[i] / pico * 29000 | 0, 44 + i * 4); buf.writeInt16LE(R[i] / pico * 29000 | 0, 46 + i * 4); }
fs.mkdirSync(new URL('../public/', import.meta.url), { recursive: true }); fs.writeFileSync(new URL('../public/trilha.wav', import.meta.url), buf); console.log('trilha.wav ok');
