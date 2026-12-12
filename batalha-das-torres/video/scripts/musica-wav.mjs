/* Trilha original (sinos e marimba, escala pentatônica, no clima calmo do jogo): 20 compassos de 1,5 s, 8 passos → public/trilha.wav */
import fs from 'node:fs';
const SR = 44100, P = 0.1875, N = Math.round(SR * 30), L = new Float32Array(N), R = new Float32Array(N);
const A = ['72 . 76 79 . 76 74 72', '74 . 79 . 76 . 74 .', '72 . 69 72 76 . 79 81', '79 . 76 . 74 . . .'];
const B = ['81 . 79 76 79 . 81 84', '84 . 81 79 76 . 79 .', '76 . 79 81 84 . 86 84', '81 . 79 . 76 . . .'];
const C = ['69 . 72 76 . 74 72 69', '67 . 72 . 74 . 76 .', '77 . 76 74 72 . 74 76', '79 . . 81 79 . . .'];   // lava e tempestade
const F = ['84 . 81 79 81 . 84 86', '88 . 86 84 81 . 84 .', '86 . 84 81 79 . 76 79', '84 . 79 . 84 . . .'];
const mel = [...A, ...A, ...B, ...C, ...F];
const Cm = [48, 55, 60, 64], Am = [45, 57, 60, 64], F_ = [41, 53, 57, 60], G = [43, 55, 59, 62], Dm = [38, 53, 57, 62], E = [40, 52, 56, 59];
const ac = [Cm, Am, F_, G, Cm, Am, F_, G, F_, G, Cm, Am, Dm, Am, F_, E, F_, G, Cm, Cm];
const hz = m => 440 * 2 ** ((m - 69) / 12);
let s = 3; const ruido = () => { s = (s * 16807) % 2147483647; return s / 1073741823 - 1; };
function som(t, dur, v, pan, f) { const a = Math.round(t * SR), n = Math.min(N - a, Math.round(dur * SR)); for (let i = 0; i < n; i++) { const x = f(i / SR, i / n) * v; L[a + i] += x * (1 - pan); R[a + i] += x * (1 + pan); } }
const seno = (f, t) => Math.sin(6.28318 * f * t);
const sino = (t, m, v, pan) => som(t, 1.6, v, pan, x => (seno(hz(m), x) + seno(hz(m) * 2.76, x) * 0.25 * Math.exp(-x * 6) + seno(hz(m) * 5.4, x) * 0.08 * Math.exp(-x * 14)) * Math.exp(-x * 2.6) * Math.min(1, x * 300));
const marimba = (t, m, v, pan) => som(t, 0.55, v, pan, x => (seno(hz(m), x) + seno(hz(m) * 4, x) * 0.28 * Math.exp(-x * 22)) * Math.exp(-x * 7) * Math.min(1, x * 400));
const pad = (t, m, d, v, pan) => som(t, d, v, pan, (x, k) => { let y = 0; for (let h = 1; h < 5; h++) y += seno(hz(m) * h * (1 + 0.003 * Math.sin(x * 5 + h)), x) / (h * h); return y * Math.min(1, x * 3) * Math.min(1, (1 - k) * 4); });
for (let c = 0; c < 20; c++) {
  const cheio = c >= 4, notas = mel[c].split(' '), t0 = c * 8 * P, ult = c === 19;
  notas.forEach((n, i) => { if (n !== '.') { sino(t0 + i * P, +n, 0.16, -0.12); if (cheio) marimba(t0 + i * P, +n - 12, 0.07, 0.2); } });
  for (const m of ac[c].slice(1)) pad(t0, m, 8 * P, 0.035, 0.15);
  for (const i of [0, 4]) som(t0 + i * P, 0.6, 0.3, 0, x => (seno(hz(ac[c][0]), x) + 0.3 * seno(hz(ac[c][0]) * 2, x)) * Math.exp(-x * 4) * Math.min(1, x * 200));
  if (cheio && !ult) {
    for (const i of c > 11 && c < 16 ? [0, 3, 4, 6] : [0, 4]) som(t0 + i * P, 0.22, 0.42, 0, x => Math.sin(6.28318 * (50 * x + 8 * (1 - Math.exp(-x * 28)))) * Math.exp(-x * 15));
    for (const i of [2, 6]) som(t0 + i * P, 0.12, 0.1, 0.05, x => ruido() * Math.exp(-x * 34));
    for (let i = 1; i < 8; i += 2) som(t0 + i * P, 0.04, 0.035, -0.2, x => ruido() * Math.exp(-x * 90));
  }
}
let pico = 0; for (let i = 0; i < N; i++) { const f = Math.min(1, (N - i) / (SR * 0.6), i / (SR * 0.05)); L[i] = Math.tanh(L[i] * 1.2) * f; R[i] = Math.tanh(R[i] * 1.2) * f; pico = Math.max(pico, Math.abs(L[i]), Math.abs(R[i])); }
const buf = Buffer.alloc(44 + N * 4); buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { buf.writeInt16LE(L[i] / pico * 29000 | 0, 44 + i * 4); buf.writeInt16LE(R[i] / pico * 29000 | 0, 46 + i * 4); }
fs.mkdirSync(new URL('../public/', import.meta.url), { recursive: true }); fs.writeFileSync(new URL('../public/trilha.wav', import.meta.url), buf); console.log('trilha.wav ok');
