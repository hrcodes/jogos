/* Trilha original: caixinha de música na hora de dormir, travessura com pizzicato quando os monstros vêm, e um final alegre de manhã.
 * 20 compassos de 1,5 s, 8 passos cada (cada cena do vídeo tem 2 compassos) → public/trilha.wav
 * Os vídeos de rede social usam os mesmos compassos em outra ordem, com efeitos nos cortes (src/redes.json) → public/redes/<id>.wav */
import fs from 'node:fs';
const SR = 44100, P = 0.1875;
const A = ['76 . 72 . 69 . 72 .', '74 . 71 . 67 . . .', '69 . 72 . 76 . 75 76', '71 . . 68 71 . . .'];          // dormir, armário
const B = ['69 . 69 72 71 . 68 .', '69 71 72 . 76 . 75 76', '77 . 76 74 72 . 71 .', '68 . 71 . 76 . . .'];
const C = ['81 . 80 81 76 . 72 .', '77 . 76 77 74 . 69 .', '71 72 74 . 77 . 74 .', '76 . 75 76 80 . . .'];
const D = ['69 . 75 . 69 . 75 76', '77 . 76 75 74 . 71 .', '69 . 70 . 71 . 72 .', '74 . 75 . 76 . 80 .'];             // susto, Rei Papão
const F = ['79 . 76 79 84 . 83 84', '86 . 84 81 79 . 76 .', '77 . 81 . 79 . 83 .', '84 . 79 . 84 . . .'];          // manhã
const mel = [...A, ...B, ...C, ...D, ...F];
const Am = [45, 57, 60, 64], G = [43, 55, 59, 62], E = [40, 56, 59, 64], Dm = [38, 53, 57, 62], FF = [41, 53, 57, 60], Cm = [48, 55, 60, 64], B0 = [47, 53, 56, 62];
const ac = [Am, G, Am, E, Am, Am, Dm, E, Am, Dm, B0, E, Am, Dm, B0, E, Cm, FF, G, Cm];
const hz = m => 440 * 2 ** ((m - 69) / 12), seno = (f, t) => Math.sin(6.28318 * f * t);
function trilha(arquivo, compassos, efeitos) {
const N = Math.round(SR * 8 * P * compassos.length), L = new Float32Array(N), R = new Float32Array(N);
let s = 3; const ruido = () => { s = (s * 16807) % 2147483647; return s / 1073741823 - 1; };
function som(t, dur, v, pan, f) { const a = Math.round(t * SR), n = Math.min(N - a, Math.round(dur * SR)); for (let i = 0; i < n; i++) { const x = f(i / SR, i / n) * v; L[a + i] += x * (1 - pan); R[a + i] += x * (1 + pan); } }
const caixinha = (t, m, v, pan) => som(t, 1.8, v, pan, x => (seno(hz(m), x) + seno(hz(m) * 3, x) * 0.3 * Math.exp(-x * 9) + seno(hz(m) * 6.3, x) * 0.12 * Math.exp(-x * 22)) * Math.exp(-x * 2.8) * Math.min(1, x * 500));
const pizz = (t, m, v, pan) => som(t, 0.3, v, pan, x => (seno(hz(m), x) + seno(hz(m) * 2, x) * 0.45 * Math.exp(-x * 16) + seno(hz(m) * 3, x) * 0.2 * Math.exp(-x * 26)) * Math.exp(-x * 13) * Math.min(1, x * 500));
const pad = (t, m, d, v, pan) => som(t, d, v, pan, (x, k) => { let y = 0; for (let h = 1; h < 5; h++) y += seno(hz(m) * h * (1 + 0.003 * Math.sin(x * 5 + h)), x) / (h * h); return y * Math.min(1, x * 3) * Math.min(1, (1 - k) * 4); });
compassos.forEach((c, lugar) => {
  const cheio = c >= 4, medo = c >= 12 && c < 16, dia = c >= 16, notas = mel[c].split(' '), t0 = lugar * 8 * P;
  notas.forEach((n, i) => { if (n === '.') return; caixinha(t0 + i * P, +n + (cheio ? 0 : 12), cheio ? 0.15 : 0.13, -0.12); if (cheio) pizz(t0 + i * P, +n - 12, 0.13, 0.2); });
  for (const m of ac[c].slice(1)) pad(t0, m, 8 * P, cheio ? 0.03 : 0.022, 0.15);
  if (!cheio) { som(t0, 1.4, 0.12, 0, x => seno(hz(ac[c][0]), x) * Math.exp(-x * 2) * Math.min(1, x * 60)); if (c === 2) som(t0, 1.6, 0.05, 0.4, (x, k) => Math.sin(6.28318 * (95 * x + 9 * Math.sin(x * 6))) * Math.sin(k * 3.14) * (0.6 + 0.4 * Math.sin(x * 90))); return; }   // c 2: a porta do armário range
  for (const i of c === 19 ? [0] : [0, 3, 4, 6]) pizz(t0 + i * P, ac[c][0] + (i === 3 || i === 6 ? 7 : 0), 0.34, 0);
  if (c === 19) return;
  for (const i of medo ? [0, 2, 4, 6] : [0, 4]) som(t0 + i * P, 0.24, medo ? 0.5 : 0.4, 0, x => Math.sin(6.28318 * (48 * x + 8 * (1 - Math.exp(-x * 28)))) * Math.exp(-x * 14));
  for (const i of [2, 6]) { som(t0 + i * P, 0.12, dia ? 0.12 : 0.09, 0.05, x => ruido() * Math.exp(-x * 34)); for (const m of ac[c].slice(1)) pizz(t0 + i * P, m, 0.05, -0.2); }
  for (let i = 1; i < 8; i += 2) som(t0 + i * P, 0.04, 0.03, -0.2, x => ruido() * Math.exp(-x * 90));
});
const EFEITO = {
  foguete: t => som(t, 0.9, 0.09, 0.2, x => ruido() * Math.exp(-x * 4)),
  boom: t => som(t, 1.4, 0.8, 0, x => Math.sin(6.28318 * (38 * x + 7 * (1 - Math.exp(-x * 14)))) * Math.exp(-x * 3.4)),
  vush: t => { let y = 0; som(Math.max(0, t - 0.16), 0.36, 0.5, 0, (x, k) => { y += (ruido() - y) * (0.05 + 0.4 * Math.sin(k * 3.14)); return y * Math.sin(k * 3.14); }); },
  susto: t => { EFEITO.boom(t); for (const m of [57, 58, 63, 69]) som(t, 0.9, 0.1, 0, x => (seno(hz(m), x) + seno(hz(m) * 2.01, x) * 0.5 + seno(hz(m) * 3, x) * 0.3) * Math.exp(-x * 4)); },
  plim: t => pizz(t, 84, 0.3, 0),
};
for (const [nome, t] of efeitos) EFEITO[nome](t);
let pico = 0; for (let i = 0; i < N; i++) { const f = Math.min(1, (N - i) / (SR * 0.6), i / (SR * 0.05)); L[i] = Math.tanh(L[i] * 1.2) * f; R[i] = Math.tanh(R[i] * 1.2) * f; pico = Math.max(pico, Math.abs(L[i]), Math.abs(R[i])); }
const buf = Buffer.alloc(44 + N * 4); buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { buf.writeInt16LE(L[i] / pico * 29000 | 0, 44 + i * 4); buf.writeInt16LE(R[i] / pico * 29000 | 0, 46 + i * 4); }
fs.mkdirSync(new URL('../public/', import.meta.url), { recursive: true }); fs.writeFileSync(new URL('../public/' + arquivo, import.meta.url), buf); console.log(arquivo, 'ok');
}
const todos = Array.from({ length: 20 }, (_, c) => c);
trilha('trilha.wav', todos, [['foguete', 8 * 8 * P + 0.9]]);
fs.mkdirSync(new URL('../public/redes/', import.meta.url), { recursive: true });
for (const v of JSON.parse(fs.readFileSync(new URL('../src/redes.json', import.meta.url), 'utf8'))) trilha(`redes/${v.id}.wav`, v.compassos, v.efeitos.map(([n, q]) => [n, q / 30]));
