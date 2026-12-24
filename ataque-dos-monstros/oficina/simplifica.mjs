// Tira triângulos de onde não fazem falta (erro quádrico): junta dois pontos vizinhos onde a forma e a cor quase não mudam.
// Pontos da borda de cada peça ficam no lugar, para não abrir buraco.
export function simplifica(P, C, tri, alvo) {
  const n = P.length / 3, Q = new Float64Array(n * 10), viz = Array.from({ length: n }, () => new Set()), T = []; let vivos = 0;
  const pl = (a, b, c) => { const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2]; const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1e-12; return [x / l, y / l, z / l, l]; };
  const arestas = new Map(), ch = (a, b) => a < b ? a * n + b : b * n + a;
  for (let i = 0; i < tri.length; i += 3) {
    const t = [tri[i], tri[i + 1], tri[i + 2]], id = T.length, [x, y, z, l] = pl(...t), d = -(x * P[t[0] * 3] + y * P[t[0] * 3 + 1] + z * P[t[0] * 3 + 2]); T.push(t); vivos++;
    const q = [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d];
    for (const v of t) { viz[v].add(id); for (let k = 0; k < 10; k++) Q[v * 10 + k] += q[k] * l; }
    for (const [a, b] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) arestas.set(ch(a, b), (arestas.get(ch(a, b)) || 0) + 1);
  }
  const preso = new Uint8Array(n); for (const [k, c] of arestas) if (c === 1) { preso[k % n] = 1; preso[Math.floor(k / n)] = 1; }
  // fila de prioridade simples
  const H = [], sobe = x => { let i = H.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= x[0]) break; H[i] = H[p]; i = p; } H[i] = x; }, tira = () => { const r = H[0], x = H.pop(); if (H.length) { let i = 0; for (;;) { let f = 2 * i + 1; if (f >= H.length) break; if (f + 1 < H.length && H[f + 1][0] < H[f][0]) f++; if (H[f][0] >= x[0]) break; H[i] = H[f]; i = f; } H[i] = x; } return r; };
  const ver = new Uint32Array(n);
  const custo = (a, b) => { const [x, y, z] = [P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], q = k => Q[a * 10 + k] + Q[b * 10 + k]; const e = q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9); const c = Math.hypot(C[a * 3] - C[b * 3], C[a * 3 + 1] - C[b * 3 + 1], C[a * 3 + 2] - C[b * 3 + 2]), l = Math.hypot(P[a * 3] - x, P[a * 3 + 1] - y, P[a * 3 + 2] - z); return Math.max(0, e) + c * c * l * l * .06 + l * l * l * l * .004; };
  const poe = (a, b) => { if (!preso[a]) sobe([custo(a, b), a, b, ver[a], ver[b]]); if (!preso[b]) sobe([custo(b, a), b, a, ver[b], ver[a]]); };
  for (const k of arestas.keys()) poe(Math.floor(k / n), k % n);
  while (vivos > alvo && H.length) {
    const [, a, b, va, vb] = tira(); if (ver[a] !== va || ver[b] !== vb || !viz[a].size) continue;
    let ok = true; const va2 = new Set(), vb2 = new Set(); for (const t of viz[a]) for (const v of T[t]) va2.add(v); for (const t of viz[b]) for (const v of T[t]) vb2.add(v); let comuns = 0; for (const v of va2) if (v !== a && v !== b && vb2.has(v)) comuns++; if (comuns > 2) continue;
    for (const t of viz[a]) { if (T[t].includes(b)) continue; const A = pl(...T[t]), B = pl(...T[t].map(v => v === a ? b : v)); if (A[0] * B[0] + A[1] * B[1] + A[2] * B[2] < .35 || B[3] < 1e-9) { ok = false; break; } }
    if (!ok) continue;
    for (const t of [...viz[a]]) { if (T[t].includes(b)) { for (const v of T[t]) viz[v].delete(t); T[t] = null; vivos--; } else { T[t] = T[t].map(v => v === a ? b : v); viz[b].add(t); } }
    viz[a].clear(); ver[a]++; ver[b]++; for (let k = 0; k < 10; k++) Q[b * 10 + k] += Q[a * 10 + k];
    const vz = new Set(); for (const t of viz[b]) for (const v of T[t]) if (v !== b) vz.add(v); for (const v of vz) poe(b, v);
  }
  return T.filter(Boolean).flat();
}
