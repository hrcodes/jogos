/* Os bonecos do jogo, esculpidos por fórmula: cada parte é uma "distância até a superfície" que vira malha lisa.
 * Isto NÃO vai para o jogo: `node oficina/gera.mjs` esculpe tudo uma vez e grava src/modelos.js (pronto e leve).
 * Peça: [forma, canto mínimo, canto máximo, tamanho do grão, { cor | corF, brilha, faixa }]. Frente do boneco = +z. */
'use strict';
const { sin, cos, PI, sqrt, abs, min, max, floor, hypot, atan2, exp } = Math;
const V = (x, y, z) => new T.Vector3(x, y, z), cl = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }, smax = (a, b, k) => -smin(-a, -b, k);
// ---------- formas (distância até a superfície) ----------
const esf = (c, r) => p => hypot(p.x - c[0], p.y - c[1], p.z - c[2]) - r;
const elip = (c, e) => p => { const x = (p.x - c[0]) / e[0], y = (p.y - c[1]) / e[1], z = (p.z - c[2]) / e[2], k = hypot(x, y, z), k2 = hypot(x / e[0], y / e[1], z / e[2]); return k2 ? k * (k - 1) / k2 : -min(...e); };
function curva(pts, raios) {      // tubo macio de raio variável; guarda ângulo e posição ao longo (uv)
  const c = new T.CatmullRomCurve3(pts.map(p => V(...p))), N = 48, P = c.getPoints(N), lens = [0]; for (let i = 1; i <= N; i++) lens.push(lens[i - 1] + P[i].distanceTo(P[i - 1]));
  const R = t => { const f = t * (raios.length - 1), i = min(raios.length - 2, floor(f)), u = f - i, s = u * u * (3 - 2 * u); return mix(raios[i], raios[i + 1], s); };
  const perto = p => { let b = 1e9, bi = 0, bt = 0; for (let i = 0; i < N; i++) { const A = P[i], B = P[i + 1], dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, t = cl(((p.x - A.x) * dx + (p.y - A.y) * dy + (p.z - A.z) * dz) / (dx * dx + dy * dy + dz * dz)), d = hypot(p.x - A.x - dx * t, p.y - A.y - dy * t, p.z - A.z - dz * t); if (d < b) { b = d; bi = i; bt = t; } } return [b, bi, bt]; };
  const f = p => { const [d, i, t] = perto(p); return d - R((i + t) / N); };
  f.uv = p => { const [d, i, t] = perto(p), A = P[i], B = P[i + 1], tg = B.clone().sub(A).normalize(), q = A.clone().lerp(B, t), w = p.clone().sub(q), lado = V(1, 0, 0).addScaledVector(tg, -tg.x).normalize(), n = tg.clone().cross(lado), alem = i === N - 1 && t === 1 ? w.dot(tg) : i === 0 && t === 0 ? w.dot(tg) : 0; return [atan2(w.dot(lado), w.dot(n)) / (2 * PI) + .5, mix(lens[i], lens[i + 1], t) + alem]; };
  return f;
}
function caixa(c, h, r, ry = 0, rz = 0) { const C = cos(ry), S = sin(ry), c2 = cos(rz), s2 = sin(rz); return p => { let x = p.x - c[0], y = p.y - c[1], z = p.z - c[2];[x, z] = [x * C - z * S, x * S + z * C];[x, y] = [x * c2 + y * s2, -x * s2 + y * c2]; const a = abs(x) - h[0] + r, b = abs(y) - h[1] + r, d = abs(z) - h[2] + r; return hypot(max(a, 0), max(b, 0), max(d, 0)) + min(max(a, b, d), 0) - r; }; }
const grad = (f, p, e = .004) => V(f(V(p.x + e, p.y, p.z)) - f(V(p.x - e, p.y, p.z)), f(V(p.x, p.y + e, p.z)) - f(V(p.x, p.y - e, p.z)), f(V(p.x, p.y, p.z + e)) - f(V(p.x, p.y, p.z - e))).normalize();
// ---------- superfície → malha lisa (surface nets) ----------
function malhar(f, a, b, h) {
  const n = [0, 1, 2].map(i => Math.ceil((b[i] - a[i]) / h) + 1), [nx, ny, nz] = n, val = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), q = V(0, 0, 0);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) val[id(i, j, k)] = f(q.set(a[0] + i * h, a[1] + j * h, a[2] + k * h));
  const mapa = new Int32Array(nx * ny * nz).fill(-1), vs = [], ns = [], idx = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0; const v = m => val[id(i + (m & 1), j + (m >> 1 & 1), k + (m >> 2 & 1))];
    for (let m = 0; m < 8; m++) for (const bit of [1, 2, 4]) if (!(m & bit)) { const A = v(m), B = v(m | bit); if (A < 0 !== B < 0) { const t = A / (A - B); x += (m & 1) + (bit === 1 ? t : 0); y += (m >> 1 & 1) + (bit === 2 ? t : 0); z += (m >> 2 & 1) + (bit === 4 ? t : 0); c++; } }
    if (!c) continue; const p = V(a[0] + (i + x / c) * h, a[1] + (j + y / c) * h, a[2] + (k + z / c) * h);
    for (let r = 0; r < 2; r++) p.addScaledVector(grad(f, p), -cl(f(p), -h * .5, h * .5));
    mapa[id(i, j, k)] = vs.length; vs.push(p); ns.push(grad(f, p, h * .4));
  }
  const face = (A, B, C, D) => { if (min(A, B, C, D) < 0) return; const u = vs[B].clone().sub(vs[A]), w = vs[C].clone().sub(vs[A]); if (u.cross(w).dot(ns[A].clone().add(ns[C])) < 0) idx.push(A, C, B, A, D, C); else idx.push(A, B, C, A, C, D); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = val[id(i, j, k)] < 0, m = (x, y, z) => mapa[id(i - x, j - y, k - z)];
    if (s !== val[id(i + 1, j, k)] < 0) face(m(0, 0, 0), m(0, 1, 0), m(0, 1, 1), m(0, 0, 1)); if (s !== val[id(i, j + 1, k)] < 0) face(m(0, 0, 0), m(1, 0, 0), m(1, 0, 1), m(0, 0, 1)); if (s !== val[id(i, j, k + 1)] < 0) face(m(0, 0, 0), m(1, 0, 0), m(1, 1, 0), m(0, 1, 0)); }
  return { vs, ns, idx };
}
// ---------- ajudantes ----------
const curvaD = (a, b, r) => { const d = b.map((x, i) => x - a[i]), L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; return p => { const t = cl(((p.x - a[0]) * d[0] + (p.y - a[1]) * d[1] + (p.z - a[2]) * d[2]) / L); return hypot(p.x - a[0] - d[0] * t, p.y - a[1] - d[1] * t, p.z - a[2] - d[2] * t) - r; }; };
const uniao = (k, ...f) => p => f.map(g => g(p)).reduce((a, b) => smin(a, b, k));
const NOMES = ['vampiro', 'fantasma', 'mula', 'mumia', 'lobo', 'papao', 'abajur', 'soldado', 'urso'];
let feitos = 0, tudo = () => 9, ALTO = 0;
// sombra dos cantinhos, guardada na cor de cada ponto
const luzAO = (p, n) => { let o = 0, w = 1; for (const h of [.04, .1, .2, .36]) { const q = p.clone().addScaledVector(n, h); o += w * max(0, h - min(tudo(q), q.y + ALTO)) / h; w *= .8; } return cl(1 - o * .34); };
const mate = (cor, o = {}) => new T.MeshStandardMaterial({ color: cor, roughness: o.r ?? .82, vertexColors: !!o.v });
function peca(f, a, b, h, o, g) {
  const { vs, ns, idx } = malhar(f, a, b, h * GRAO), pos = [], nor = [], cor = [], faixa = [], sombra = new T.Color('#4a2038'), br = new T.Color('#fff');
  vs.forEach((p, i) => { pos.push(p.x, p.y, p.z); nor.push(ns[i].x, ns[i].y, ns[i].z); const c = sombra.clone().lerp(br, luzAO(p, ns[i])).multiply(new T.Color(o.corF ? o.corF(p, ns[i]) : o.cor || '#f1e4c3')); cor.push(c.r, c.g, c.b); if (o.faixa) faixa.push(o.faixa(p)); });
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); q.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); if (o.faixa) q.setAttribute('faixa', new T.Float32BufferAttribute(faixa, 1)); q.setIndex(idx);
  const m = new T.Mesh(q, mate('#fff', { v: true })); m.userData.brilha = o.brilha || 0; g.add(m);
}
function pers(x, y, z, ry, partes, extra) {
  if (NOMES[feitos++] !== SO) return;
  const g = new T.Group(); ALTO = y; const fs = partes.map(p => p[0]), cx = partes.map(p => [p[1], p[2]]);
  tudo = p => { let m = 9; for (let i = 0; i < fs.length; i++) { const [a, b] = cx[i], e = max(a[0] - p.x, p.x - b[0], a[1] - p.y, p.y - b[1], a[2] - p.z, p.z - b[2]); if (e > .25) continue; const d = fs[i](p); if (d < m) m = d; } return m; };
  for (const [f, a, b, h, o] of partes) peca(f, a, b, h, o, g);
  extra(g); SAIDA[SO] = g;
}
// pecinhas do rosto: lisas e brilhantes
const luzinha = (g, c, e, cor, rot = 0) => { const m = new T.Mesh(new T.SphereGeometry(1, 14, 10), mate(cor, { r: .2 })); m.position.set(...c); m.scale.set(...e); m.rotation.z = rot; g.add(m); return m; };
const brilho = (g, c, r) => { const m = new T.Mesh(new T.SphereGeometry(r, 8, 6), new T.MeshBasicMaterial({ color: '#fff' })); m.position.set(...c); g.add(m); };
const fundoBoca = (g, c, e) => { const m = new T.Mesh(new T.SphereGeometry(1, 18, 12), new T.MeshBasicMaterial({ color: '#4a0f2a', side: T.BackSide })); m.position.set(...c); m.scale.set(...e.map(v => v * .93)); g.add(m); };
const iris = (a, b, c) => [a, b, c];
// olho: anéis de cor (pupila, íris, contorno, branco) a partir do ponto para onde ele olha
function olho(g, c, r, olha, [a, b, borda]) {
  const pos = [], nor = [], cor = [], idx = [], N = 24, aneis = [[0, '#160d1a'], [.065, '#160d1a'], [.13, '#160d1a'], [.13, a], [.21, b], [.21, borda], [.232, borda], [.232, '#fffdf6'], [.3, '#fffdf6'], [.4, '#fffdf6'], [.52, '#fffdf6'], [.65, '#fffdf6']];
  const d = V(...olha).normalize(), q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d);
  aneis.forEach(([t, k], i) => { const C = new T.Color(k); for (let j = 0; j <= N; j++) { const w = j / N * 2 * PI, n = V(sin(t * PI) * cos(w), cos(t * PI), sin(t * PI) * sin(w)).applyQuaternion(q); nor.push(n.x, n.y, n.z); pos.push(c[0] + n.x * r, c[1] + n.y * r, c[2] + n.z * r); cor.push(C.r, C.g, C.b); if (i && j < N && aneis[i - 1][0] !== t) { const A = (i - 1) * (N + 1) + j, B = A + N + 1; idx.push(A, A + 1, B, B, A + 1, B + 1); } } });
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); G.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); G.setIndex(idx); g.add(new T.Mesh(G, mate('#fff', { v: true, r: .15 })));
  for (const [dx, dy, k] of [[-.26, .22, .17], [.2, -.22, .08]]) { const v = V(d.x + dx, d.y + dy, d.z).normalize().multiplyScalar(r * .97); brilho(g, [c[0] + v.x, c[1] + v.y, c[2] + v.z], r * k); }
}

// ----- vampiro -----
{ const pele = '#e6d5fb', preto = '#352a5c', verm = '#e8304a';
  const cranio = elip([0, 1.86, 0], [.8, .7, .68]), boca = elip([0, 1.47, .58], [.25, .1, .22]);
  const cab = p => smin(cranio(p), elip([0, 1.52, .12], [.55, .36, .5])(p), .2);
  const orelha = s => curva([[s * .68, 1.84, 0], [s * .92, 1.98, -.02], [s * 1.12, 2.2, -.06]], [.19, .13, .015]);
  const oE = orelha(-1), oD = orelha(1);
  const cabeca = (p => { let d = smin(cab(p), min(oE(p), oD(p)), .1); d = smin(d, elip([0, 1.66, .68], [.075, .06, .08])(p), .05); return smax(d, -boca(p), .03); });
  const cabelo = (p => { const hl = 2.24 - .27 * exp(-Math.pow(p.x / .15, 2)) - .5 * Math.pow(max(0, abs(p.x) - .42), 1.2) * 1.5, rosto = max(.02 - p.z, p.y - hl); let d = smax(cab(p) - .065 - .012 * sin(atan2(p.x, p.y - 1.5) * 16) * cl((p.y - 2) * 2), -rosto, .05); return smax(d, 1.62 - p.y, .06); });
  const tronco = (uniao(.15, curvaD([0, .5, 0], [0, .62, 0], .4), curvaD([0, .8, 0], [0, 1.15, 0], .3)));
  const camisa = p => smax(abs(tronco(p)) - .03, max(abs(p.x) - .05 - .2 * cl((p.y - .6) * 1.3), .12 - p.z, .55 - p.y, p.y - 1.25), .03);
  const capa = off => (p => { const a = atan2(p.x, -p.z), y = p.y, R = mix(1.12, .4, Math.pow(cl((y - .1) / 1.1), .65)) + .05 * cos(a * 9) * cl(1 - y); const r = hypot(p.x, p.z); return smax(smax((abs(r - R - off) - .04) * .75, y - 1.2, .03), max(.1 + .06 * cos(a * 9) - y, p.z - .1 - .3 * cl(1 - y)), .04); });
  const gola = off => (p => { const y = p.y, R = mix(.36, 1.02, Math.pow(cl((y - 1.12) / .8), .8)), r = hypot(p.x, p.z); return smax(smax((abs(r - R - off) - .04) * .7, y - (1.45 + .52 * cl(abs(p.x) / .95)), .03), max(1.1 - y, p.z - .28), .04); });
  const laco = (p => { const x = abs(p.x); return smin(elip([.15, 1.13, .4], [.15, .1 , .07])({ x, y: p.y, z: p.z }), esf([0, 1.13, .43], .065)({ x: p.x, y: p.y, z: p.z }), .02); });
  const manga = s => curva([[s * .3, 1.0, .05], [s * .62, .8, .3], [s * .92, 1.02, .55]], [.15, .15, .19]);
  const mao = s => (p => { let d = esf([s * .96, 1.16, .62], .155)(p); for (const [dx, dz] of [[-.13, .03], [0, .06], [.13, .03]]) d = smin(d, curvaD([s * .96 + dx * .7, 1.24, .64], [s * .96 + dx * 1.35, 1.42, .72 + dz], .05)(p), .06); return smin(d, curvaD([s * .86, 1.12, .66], [s * .74, 1.18, .76], .05)(p), .05); });
  const pes = p => { const x = abs(p.x); return smax(elip([.23, .13, .14], [.21, .16, .32])({ x, y: p.y, z: p.z }), .01 - p.y, .04); };
  const O = [{ c: [-.3, 1.87, .52], r: .225 }, { c: [.3, 1.87, .52], r: .225 }];
  const palp = o => p => { const x = p.x - o.c[0], y = p.y - o.c[1], z = p.z - o.c[2], s = Math.sign(o.c[0]); return smax(abs(hypot(x, y, z) - o.r * 1.07) - .032, -(y - .5 * o.r - s * x * .32 + z * .12), .05); };
  const sobr = s => curva([[s * .1, 2.12, .72], [s * .3, 2.2, .71], [s * .52, 2.27, .56]], [.055, .06, .015]);
  const presa = s => curva([[s * .13, 1.545, .7], [s * .13, 1.47, .73], [s * .125, 1.36, .73]], [.055, .045, .006]);
  pers(0, 0, .25, .12, [
    [cabeca, [-1.25, 1.05, -.8], [1.25, 2.65, .9], .034, { cor: pele }], [cabelo, [-.95, 1.5, -.85], [.95, 2.75, .85], .032, { cor: preto }],
    [tronco, [-.55, 0, -.55], [.55, 1.55, .55], .034, { cor: '#4a3d80' }], [camisa, [-.35, .45, .05], [.35, 1.32, .52], .018, { cor: '#ffffff' }],
    [capa(0), [-1.3, 0, -1.3], [1.3, 1.3, .55], .026, { cor: '#fff', corF: (p, n) => n.x * p.x + n.z * p.z < 0 ? verm : preto }], 
    [gola(0), [-1.15, 1.0, -1.15], [1.15, 2.1, .4], .024, { cor: '#fff', corF: (p, n) => n.x * p.x + n.z * p.z < 0 ? verm : preto }], 
    [laco, [-.4, .95, .25], [.4, 1.3, .6], .018, { cor: verm }],
    ...[-1, 1].flatMap(s => { const b = (a, c) => s < 0 ? [-c, -a] : [a, c], [m0, m1] = b(.1, 1.25), [h0, h1] = b(.6, 1.35); return [[manga(s), [m0, .5, -.3], [m1, 1.35, .9], .028, { cor: '#4a3d80',  }], [mao(s), [h0, .85, .35], [h1, 1.6, 1.0], .022, { cor: pele }], [sobr(s), s < 0 ? [-.7, 2.0, .4] : [0, 2.0, .4], s < 0 ? [0, 2.4, .9] : [.7, 2.4, .9], .018, { cor: preto }], [presa(s), s < 0 ? [-.24, 1.28, .55] : [.04, 1.28, .55], s < 0 ? [-.04, 1.65, .85] : [.24, 1.65, .85], .014, { cor: '#fffdf4' }]]; }),
    [pes, [-.55, -.05, -.3], [.55, .4, .6], .026, { cor: '#2a2148' }],
    ...O.map(o => [palp(o), o.c.map(v => v - .36), o.c.map(v => v + .36), .018, { cor: '#b79be0' }]),
  ], g => { fundoBoca(g, [0, 1.47, .58], [.25, .1, .22]); const t = iris('#c2162f', '#ff8a3c', '#6b0d22'); for (const o of O) olho(g, o.c, o.r, [-o.c[0] * .35 - .04, -.03, 1], t); });
}
// ----- fantasma -----
{ const R = (y, a) => { const t = cl((1.6 - y) / 1.35); return .62 + .2 * Math.pow(t, 1.4) + .085 * t * sin(a * 7); };
  const lencol = p => { const a = atan2(p.x, p.z), r = hypot(p.x, p.z); const d = p.y > 1.6 ? hypot(p.x, (p.y - 1.6) * .92, p.z) - .62 : (r - R(p.y, a)) * .85; return smax(d, .3 + .1 * sin(a * 7 + 1.5) - p.y, .1); };
  const bE = curva([[-.45, 1.2, .15], [-.85, 1.22, .35], [-1.05, 1.52, .5]], [.2, .17, .13]), bD = curva([[.45, 1.2, .15], [.85, 1.22, .35], [1.05, 1.52, .5]], [.2, .17, .13]);
  const corpo = (p => { let d = smin(lencol(p), min(bE(p), bD(p)), .16); d = smin(d, curva([[0, 2.1, -.05], [.06, 2.32, -.1], [.22, 2.42, -.1]], [.2, .1, .03])(p), .12); return d; });
  pers(2.2, .32, .1, -.32, [[corpo, [-1.3, .1, -1], [1.3, 2.6, 1], .04, { cor: '#f7f4ff' }]], g => {
    for (const s of [-1, 1]) { luzinha(g, [s * .21, 1.72, .565], [.115, .175, .07], '#2a1f4e', -s * .12); brilho(g, [s * .21 - .035, 1.79, .632], .036); brilho(g, [s * .21 + .035, 1.65, .634], .018); const b = luzinha(g, [s * .4, 1.47, .5], [.1, .065, .04], '#ffa6c4'); b.rotation.y = s * .65; }
    luzinha(g, [0, 1.4, .615], [.12, .16, .06], '#2a1f4e'); luzinha(g, [0, 1.32, .652], [.075, .06, .03], '#ff7f98'); });
}
// ----- mula sem cabeça -----
{ const pelo = '#8a4b38', escuro = '#4a2430', fogo = '#ff7a1a', ama = '#ffd23a';
  const perna = (x, z, dz) => curva([[x, .95, z], [x * 1.1, .55, z + dz * .4], [x * 1.12, .16, z + dz]], [.24, .15, .15]);
  const P = [perna(-.27, .42, .08), perna(.27, .42, .08), perna(-.27, -.55, -.08), perna(.27, -.55, -.08)];
  const pesc = curva([[0, 1.2, .35], [0, 1.5, .62], [0, 1.78, .74]], [.4, .3, .29]);
  const corpo = (p => { let d = smin(elip([0, 1.12, -.08], [.52, .48, .82])(p), pesc(p), .22); for (const f of P) d = smin(d, f(p), .12); return smax(d, p.y + p.z * .3 - 2.08, .05); });
  const cascos = p => { let d = 9; for (const [x, z] of [[-.3, .5], [.3, .5], [-.3, -.63], [.3, -.63]]) { const r = hypot(p.x - x, p.z - z - .03), y = abs(p.y - .11) - .1; d = min(d, smax(r - .2 + (p.y) * .15, y, .05)); } return d; };
  const gargal = (p => { const q = V(p.x, p.y - 1.83, p.z - .77).applyAxisAngle(V(1, 0, 0), -.29); return hypot(hypot(q.x, q.z) - .29, q.y * .75) - .075; });
  const lab = (pts, r) => curva(pts, r);
  const chama = uniao(.14, lab([[0, 1.86, .78], [0, 2.2, .84], [.04, 2.6, .74], [-.06, 3.05, .6]], [.24, .42, .27, .015]), lab([[-.2, 2.1, .8], [-.42, 2.4, .72], [-.36, 2.78, .62]], [.2, .15, .01]), lab([[.2, 2.1, .8], [.45, 2.35, .72], [.44, 2.66, .62]], [.2, .15, .01]));
  const miolo = uniao(.1, lab([[0, 1.95, .96], [0, 2.15, 1.05], [.02, 2.42, .98], [0, 2.66, .84]], [.16, .27, .16, .01]));
  const cauda = uniao(.12, lab([[0, 1.32, -.82], [0, 1.62, -1.12], [0, 1.72, -1.45], [0, 2.1, -1.62]], [.12, .24, .2, .01]), lab([[0, 1.55, -1.1], [0, 1.4, -1.45], [0, 1.6, -1.75]], [.16, .13, .01]));
  const luz = k => ({ brilha: k });
  pers(-2.3, 0, .1, .72, [
    [corpo, [-.75, -.05, -1.1], [.75, 2.1, 1.2], .038, { cor: pelo }], [cascos, [-.6, -.05, -.95], [.6, .3, .85], .026, { cor: escuro }], [gargal, [-.5, 1.55, .3], [.5, 2.1, 1.25], .024, { cor: '#ffc53d' }],
    [chama, [-.8, 1.55, .2], [.8, 3.15, 1.4], .032, { cor: fogo, ...luz(.3) }], [miolo, [-.4, 1.7, .6], [.4, 2.75, 1.4], .026, { cor: ama, ...luz(.3) }], [cauda, [-.4, 1.1, -2.0], [.4, 2.2, -.65], .03, { cor: fogo, ...luz(.3) }],
  ], g => {  });
}
// ----- múmia -----
{   const uvB = p => p.y + p.x * .16 + p.z * .08, sulco = f => (p => f(p) + .012 * sin((p.y + p.x * .16 + p.z * .08) * 29.6));
  const corpo = sulco(p => { const q = { x: abs(p.x), y: p.y, z: p.z }; let d = smin(elip([0, 1.98, 0], [.66, .6, .58])(p), curvaD([0, .82, 0], [0, 1.2, 0], .56)(p), .1); d = smin(d, curvaD([.27, .2, .02], [.27, .6, 0], .23)(q), .1); return smax(d, .01 - p.y, .04); });
  const braco = s => sulco(curva([[s * .48, 1.3, .1], [s * .72, 1.28, .5], [s * .6, 1.36, 1.0]], [.2, .18, .2]));
  const ponta = curva([[.5, 1.0, -.3], [.85, .8, -.5], [.95, .5, -.45], [1.15, .4, -.6]], [.07, .08, .08, .05]), vao = elip([0, 2.03, .36], [.47, .15, .26]);
  pers(0, 0, 0, 0, [[corpo, [-.85, -.05, -.75], [.85, 2.7, .75], .036, { faixa: uvB }], ...[-1, 1].map(s => [braco(s), s < 0 ? [-1.05, 1.0, -.15] : [.2, 1.0, -.15], s < 0 ? [-.2, 1.65, 1.3] : [1.05, 1.65, 1.3], .032, { faixa: p => p.z * 1.1 + p.x * .2 }]),
    [vao, [-.55, 1.8, 0], [.55, 2.25, .7], .026, { cor: '#3a2740' }], [ponta, [.35, .25, -.75], [1.3, 1.15, -.15], .026, { cor: '#f1e4c3' }]],
    g => { for (const [x, r] of [[-.2, .1], [.2, .12]]) { luzinha(g, [x, 2.04, .6], [r, r, .06], '#d8ff4a'); luzinha(g, [x + .02, 2.03, .655], [r * .4, r * .5, .02], '#24123a'); } }); }
// ----- lobo mau -----
{ const pelo = '#6f7fa8', claro = '#cfd8ee', sh = '#7a4a2e';
  const tufo = s => uniao(.05, curva([[s * .4, 1.75, .05], [s * .7, 1.68, 0], [s * .92, 1.72, -.05]], [.2, .15, .01]), curva([[s * .4, 1.55, .05], [s * .65, 1.4, 0], [s * .82, 1.34, -.05]], [.2, .14, .01]));
  const orelha = s => curva([[s * .44, 2.05, 0], [s * .66, 2.42, 0], [s * .8, 2.86, .02]], [.25, .2, .015]);
  const T1 = tufo(-1), T2 = tufo(1), O1 = orelha(-1), O2 = orelha(1), foc = elip([0, 1.64, .58], [.27, .2, .36]), boca = elip([0, 1.47, .72], [.2, .09, .3]);
  const topete = uniao(.04, curva([[0, 2.2, .1], [.05, 2.42, .2], [.16, 2.55, .3]], [.18, .12, .01]), curva([[-.12, 2.2, .1], [-.14, 2.4, .2], [-.08, 2.5, .3]], [.15, .1, .01]));
  const cab = (p => { let d = elip([0, 1.82, .02], [.62, .56, .54])(p); d = smin(d, foc(p), .12); for (const f of [T1, T2, O1, O2]) d = smin(d, f(p), .06); return smax(d, -boca(p), .03); });
  const corF = p => (foc(p) < .05 && p.z > .45) || (O1({ x: p.x, y: p.y, z: p.z - .1 }) < -.02 && p.z > .08 && p.y > 2.25) || (O2({ x: p.x, y: p.y, z: p.z - .1 }) < -.02 && p.z > .08 && p.y > 2.25) ? claro : pelo;
  const tronco = (uniao(.16, curvaD([0, .75, 0], [0, 1.1, .05], .43), curvaD([.24, .3, 0], [.24, .55, 0], .2), curvaD([-.24, .3, 0], [-.24, .55, 0], .2), curva([[0, .7, -.35], [.2, .75, -.75], [.35, 1.15, -1.0]], [.14, .24, .02])));
  const calca = (p => { const a = atan2(p.x, p.z), t = cl((1.3 - p.y) / 1.05); return smax((hypot(p.x, p.z) - mix(.36, .68, Math.pow(t, .8)) - .03 * t * sin(a * 9)) * .85, max(.24 - p.y, p.y - 1.34), .08); });
  const babado = (p => { const a = atan2(p.x, p.z), y = p.y - 2.26 - .07 * cos(a) - .035 * sin(a * 12); return hypot(hypot(p.x, p.z + .12) - .42, y * 1.1) - .075; }), touca = (p => elip([0, 2.38, -.2], [.4, .27, .38])(p) + .008 * sin(atan2(p.x, p.z) * 12)), barra = p => { const a = atan2(p.x, p.z); return (hypot(hypot(p.x, p.z) - .7 - .03 * sin(a * 9), p.y - .27) - .075) * .9; };
  const braco = s => (curva([[s * .38, 1.15, .05], [s * .8, 1.02, .25], [s * 1.0, 1.4, .55]], [.18, .16, .2])), garra = s => p => { let d = 9; for (const x of [-.14, 0, .14]) d = min(d, curva([[s * 1.0 + x, 1.52, .66], [s * 1.0 + x * 1.3, 1.66, .8], [s * 1.0 + x * 1.4, 1.74, .95]], [.06, .045, .008])(p)); return d; };
  const G1 = garra(-1), G2 = garra(1), pes = p => smax(elip([.27, .13, .16], [.22, .17, .34])({ x: abs(p.x), y: p.y, z: p.z }), .01 - p.y, .04);
  const dente = s => curva([[s * .13, 1.55, .85], [s * .13, 1.47, .87], [s * .13, 1.36, .87]], [.05, .04, .006]);
  pers(0, 0, 0, 0, [[cab, [-1.05, 1.1, -.65], [1.05, 3.0, 1.05], .034, { cor: '#fff', corF }], [tronco, [-.65, 0, -1.1], [.65, 1.6, .6], .036, { cor: '#fff', corF: p => elip([0, 1.0, .5], [.27, .36, .25])(p) < 0 ? claro : pelo }], [calca, [-.85, .1, -.85], [.85, 1.45, .85], .034, { cor: '#f58fb8' }], [barra, [-.9, .1, -.9], [.9, .45, .9], .032, { cor: '#fff4f8' }], [babado, [-.8, 1.95, -.8], [.8, 2.5, .8], .03, { cor: '#fff4f8' }], [touca, [-.65, 2.1, -.75], [.65, 2.9, .5], .034, { cor: '#f58fb8' }], [pes, [-.6, -.05, -.25], [.6, .4, .6], .03, { cor: pelo }],
    ...[-1, 1].flatMap(s => [[braco(s), s < 0 ? [-1.3, .75, -.2] : [.15, .75, -.2], s < 0 ? [-.15, 1.7, .85] : [1.3, 1.7, .85], .034, { cor: pelo }], [s < 0 ? G1 : G2, s < 0 ? [-1.3, 1.4, .5] : [.7, 1.4, .5], s < 0 ? [-.7, 1.85, 1.05] : [1.3, 1.85, 1.05], .024, { cor: '#fff6dc' }], [dente(s), s < 0 ? [-.22, 1.3, .7] : [.04, 1.3, .7], s < 0 ? [-.04, 1.65, 1.0] : [.22, 1.65, 1.0], .016, { cor: '#fffdf4' }]])],
    g => { fundoBoca(g, [0, 1.47, .72], [.2, .09, .3]); luzinha(g, [0, 1.76, .9], [.12, .085, .08], '#24182f'); const t = iris('#d98a12', '#ffe24a', '#5a3408'); for (const s of [-1, 1]) { olho(g, [s * .25, 1.96, .42], .17, [-s * .1, -.03, 1], t); luzinha(g, [s * .27, 2.15, .55], [.2, .045, .07], '#3d4a75', s * .38); const a = new T.Mesh(new T.TorusGeometry(.2, .03, 10, 32), new T.MeshBasicMaterial({ color: '#ffd23a' })); a.position.set(s * .25, 1.92, .6); a.rotation.y = s * .18; g.add(a); } }); }
// ----- bicho-papão -----
{ const cor = '#8a3fc4', boca = elip([0, 1.0, .72], [.74, .36, .5]);
  const base = p => { const a = atan2(p.x, p.z), y = p.y; let d = elip([0, 1.35, 0], [1.12, 1.35, .92])(p) - .05 * abs(sin(a * 5 + y * 2.5)) * cl(1.6 - abs(y - 1.1)); return d; };
  const chifre = s => curva([[s * .62, 2.25, 0], [s * 1.0, 2.55, .02], [s * 1.02, 3.05, .08]], [.25, .19, .015]), topete = uniao(.05, ...[[-.2, 0], [0, .12], [.2, 0]].map(([x, h]) => curva([[x, 2.5, 0], [x * 1.3, 2.75 + h, .05], [x * 1.9 + .05, 2.95 + h, .1]], [.2, .13, .01])));
  const braco = s => (uniao(.08, curva(s < 0 ? [[-.9, 1.5, .1], [-1.4, 1.55, .35], [-1.5, 2.1, .55]] : [[.9, 1.4, .1], [1.4, 1.2, .35], [1.35, .8, .75]], [.28, .25, .32]))), mao = s => s < 0 ? [-1.5, 2.1, .55] : [1.35, .8, .75];
  const garras = s => { const m = mao(s), dir = s < 0 ? 1 : -.6, f = [-.2, 0, .2].map(x => curva([[m[0] + x, m[1] + dir * .22, m[2] + .16], [m[0] + x * 1.25, m[1] + dir * .4, m[2] + .28], [m[0] + x * 1.3, m[1] + dir * .5, m[2] + .42]], [.085, .06, .01])); return p => min(...f.map(k => k(p))); };
  const corpo = (p => smax(smax(smin(base(p), topete(p), .1), -boca(p), .05), .1 - p.y, .1));
  const dC = [-.5, -.25, 0, .25, .5].map(x => curva([[x, 1.33 - x * x * .35, 1.12 - x * x * .5], [x, 1.2 - x * x * .35, 1.15 - x * x * .5], [x, 1.02 - x * x * .2, 1.13 - x * x * .5]], [.09, .075, .01])), dB = [-.38, -.13, .13, .38].map(x => curva([[x, .69 + x * x * .35, 1.08 - x * x * .45], [x, .8 + x * x * .35, 1.12 - x * x * .45], [x, .95 + x * x * .35, 1.12 - x * x * .45]], [.085, .07, .01]));
  const dentes = p => min(...dC.map(f => f(p)), ...dB.map(f => f(p))), pes = p => smax(elip([.48, .2, .35], [.36, .27, .5])({ x: abs(p.x), y: p.y, z: p.z }), .01 - p.y, .05);
  const zebra = C => p => floor(C.uv(p)[1] * 7.6) % 2 ? '#ffb04a' : '#fff0c4', C1 = chifre(-1), C2 = chifre(1), G1 = garras(-1), G2 = garras(1);
  const O = [{ c: [-.36, 1.86, .66], r: .29 }, { c: [.38, 1.82, .66], r: .24 }], palp = o => p => { const x = p.x - o.c[0], y = p.y - o.c[1], z = p.z - o.c[2], s = Math.sign(o.c[0]); return smax(abs(hypot(x, y, z) - o.r * 1.07) - .038, -(y - .4 * o.r - s * x * .4 + z * .12), .05); };
  pers(0, 0, 0, 0, [[corpo, [-1.35, 0, -1.15], [1.35, 3.2, 1.2], .046, { cor: '#fff', corF: p => p.y > 2.45 ? '#6a2aa6' : cor }], [pes, [-.95, -.05, -.25], [.95, .55, .95], .04, { cor: '#4fc7d9' }],
    [C1, [-1.35, 2.0, -.3], [-.35, 3.15, .35], .032, { cor: 0, corF: zebra(C1) }], [C2, [.35, 2.0, -.3], [1.35, 3.15, .35], .032, { cor: 0, corF: zebra(C2) }],
    [braco(-1), [-1.95, 1.1, -.3], [-.6, 2.55, 1.0], .042, { cor }], [braco(1), [.6, .35, -.3], [1.8, 1.8, 1.2], .042, { cor }], [G1, [-1.9, 2.15, .55], [-1.1, 2.75, 1.1], .026, { cor: '#fff0c4' }], [G2, [.95, .35, .75], [1.75, .85, 1.3], .026, { cor: '#fff0c4' }],
    [dentes, [-.65, .55, .8], [.65, 1.5, 1.28], .024, { cor: '#fffdf4' }], ...O.map(o => [palp(o), o.c.map(v => v - .4), o.c.map(v => v + .4), .026, { cor: '#6a2aa6' }])],
    g => { fundoBoca(g, [0, 1.0, .72], [.74, .36, .5]); luzinha(g, [0, .76, .8], [.4, .12, .24], '#ff5f86'); const t = iris('#2f9e2f', '#c8ff4a', '#144a1c'); for (const o of O) olho(g, o.c, o.r, [-o.c[0] * .3, -.05, 1], t); }); }
// ========== brinquedos ==========
// ----- abajur (gera luz) -----
{ const cup = p => { const t = cl((p.y - 1.05) / 1.05), r = mix(.86, .5, t) + .018 * cos(atan2(p.x, p.z) * 14); return smax((hypot(p.x, p.z) - r) * .92, max(p.y - 2.1, 1.05 - p.y), .1); };
  const pe = (uniao(.08, elip([0, .1, 0], [.5, .13, .5]), elip([0, .56, 0], [.42, .4, .42]), curvaD([0, .9, 0], [0, 1.15, 0], .12))), aro = p => { const r = hypot(p.x, p.z); return min(hypot(r - .87, p.y - 1.1), hypot(r - .51, p.y - 2.07)) - .06; }, puxa = p => min(curvaD([.55, 1.1, .5], [.55, .72, .5], .02)(p), esf([.55, .66, .5], .08)(p));
  pers(0, 0, 0, 0, [[cup, [-1, .95, -1], [1, 2.2, 1], .038, { cor: '#ffd84d', brilha: .5 }], [pe, [-.6, -.05, -.6], [.6, 1.3, .6], .034, { cor: '#18b8a6' }], [aro, [-1, 1.0, -1], [1, 2.2, 1], .034, { cor: '#ff8a3c' }], [puxa, [.4, .5, .35], [.7, 1.2, .65], .02, { cor: '#ff5f86' }]],
    g => { for (const s of [-1, 1]) { luzinha(g, [s * .24, 1.62, .68], [.095, .14, .05], '#3a1c40', 0); brilho(g, [s * .24 - .03, 1.68, .735], .032); luzinha(g, [s * .46, 1.42, .62], [.1, .06, .04], '#ff9a6a').rotation.y = s * .5; } luzinha(g, [0, 1.42, .755], [.1, .06, .03], '#8a2340'); }); }
// ----- soldadinho de rolha (atira) -----
{ const pele = '#ffd0a8', verm = '#ef3340', azul = '#2c5be0', q = p => ({ x: abs(p.x), y: p.y, z: p.z });
  const cab = (p => smin(elip([0, 1.62, 0], [.5, .44, .46])(p), esf([0, 1.56, .46], .07)(p), .04)), chapeu = (p => smax(elip([0, 2.1, -.06], [.45, .46, .43])(p), 1.9 - p.y, .08)), aba = p => smax(elip([0, 1.92, .22], [.38, .05, .32])(p), 0 - p.z, .03);
  const jaq = (uniao(.1, curvaD([0, .72, 0], [0, 1.0, 0], .39))), cinto = p => { const r = hypot(p.x, p.z); return hypot(max(abs(r - .4) - .02, 0), max(abs(p.y - .62) - .05, 0)) - .03; };
  const perna = p => curvaD([.19, .22, 0], [.19, .55, 0], .18)(q(p)), bota = p => smax(elip([.2, .13, .1], [.2, .19, .3])(q(p)), .01 - p.y, .03), ombro = p => smax(elip([.42, 1.12, 0], [.19, .08, .19])(q(p)), 1.08 - p.y, .02);
  const bD = curva([[.38, 1.02, .05], [.58, .82, .22], [.4, .84, .52]], [.13, .125, .12]), bE = curva([[-.38, 1.02, .05], [-.52, .86, .4], [-.06, .86, .8]], [.13, .125, .12]), maos = p => min(esf([.33, .86, .6], .14)(p), esf([.02, .86, .9], .14)(p));
  const cano = curvaD([.16, .98, .3], [.16, .98, 1.35], .15), boca = p => { const r = hypot(p.x - .16, p.y - .98); return hypot(max(abs(r - .17) - .02, 0), max(abs(p.z - 1.45) - .07, 0)) - .035; }, rolha = curvaD([.16, .98, 1.45], [.16, .98, 1.58], .13), coronha = caixa([.16, .9, .2], [.09, .16, .24], .07);
  pers(0, 0, 0, 0, [[cab, [-.6, 1.1, -.6], [.6, 2.1, .65], .032, { cor: pele }], [chapeu, [-.65, 1.7, -.65], [.65, 2.95, .6], .034, { cor: '#2d2450' }], [aba, [-.55, 1.7, -.1], [.55, 1.95, .75], .024, { cor: '#ffc83a' }], [jaq, [-.5, .25, -.5], [.5, 1.5, .5], .032, { cor: verm }], [cinto, [-.55, .5, -.55], [.55, .75, .55], .026, { cor: '#fff' }], [perna, [-.45, 0, -.25], [.45, .8, .25], .032, { cor: azul }], [bota, [-.45, -.05, -.25], [.45, .36, .45], .028, { cor: '#2d2450' }], [ombro, [-.7, 1.0, -.25], [.7, 1.25, .25], .026, { cor: '#ffc83a' }],
    [bD, [.15, .6, -.15], [.8, 1.25, .75], .028, { cor: verm }], [bE, [-.75, .6, -.15], [.15, 1.25, 1.0], .028, { cor: verm }], [maos, [-.2, .65, .4], [.55, 1.05, 1.1], .026, { cor: '#fff' }], [cano, [-.05, .75, .1], [.38, 1.2, 1.55], .028, { cor: '#ffb02e' }], [boca, [-.12, .7, 1.3], [.44, 1.26, 1.62], .024, { cor: '#18b8a6' }], [rolha, [-.02, .8, 1.3], [.34, 1.16, 1.76], .024, { cor: '#c98a52' }], [coronha, [0, .65, -.1], [.32, 1.1, .5], .024, { cor: '#9a5a34' }]],
    g => { for (const s of [-1, 1]) { luzinha(g, [s * .18, 1.65, .43], [.07, .1, .04], '#2a1738'); brilho(g, [s * .18 - .02, 1.69, .472], .025); luzinha(g, [s * .32, 1.5, .36], [.08, .05, .04], '#ff9a8a'); } luzinha(g, [0, 1.42, .435], [.09, .03, .02], '#b04a4a'); luzinha(g, [0, 2.14, .37], [.11, .11, .04], '#ffc83a'); for (const y of [.8, 1.0, 1.15]) luzinha(g, [-.0, y, .39], [.04, .04, .03], '#ffc83a'); }); }
// ----- urso (segura) -----
{ const m = '#c8834a', c = '#f6dcb0', q = p => ({ x: abs(p.x), y: p.y, z: p.z }), foc = elip([0, 1.72, .5], [.26, .2, .2]);
  const cab = (p => { const k = q(p); return smin(smin(elip([0, 1.88, 0], [.7, .6, .56])(p), elip([.52, 2.36, -.02], [.24, .24, .14])(k), .06), foc(p), .06); }), tr = elip([0, .85, 0], [.74, .78, .62]);
  const corpo = (p => { const k = q(p); let d = tr(p); d = smin(d, p.x < 0 ? bE(p) : bD(p), .08); d = smin(d, curvaD([.4, .3, .25], [.55, .3, .72], .27)(k), .1); return smax(d, .02 - p.y, .05); });
  const bE = curva([[-.58, 1.15, .1], [-.98, 1.15, .35], [-1.08, 1.5, .6]], [.22, .22, .24]), bD = curva([[.58, 1.12, .1], [.98, .98, .4], [.86, .98, .86]], [.22, .22, .22]);
  const EC = [.72, 1.0, 1.16], esc = p => { const x = p.x - EC[0], y = p.y - EC[1], z = p.z - EC[2]; return smax(abs(hypot(x, y, z + 1.6) - 1.6) - .05, hypot(x, y) - .72, .04); }, aroE = p => { const x = p.x - EC[0], y = p.y - EC[1], z = p.z - EC[2] + .165; return hypot(hypot(x, y) - .72, z) - .085; };
  const solas = p => elip([.57, .32, .97], [.18, .2, .06])(q(p)), laco = p => { const k = q(p); return smin(elip([.22, 1.3, .55], [.21, .15, .09])(k), esf([0, 1.3, .59], .09)(p), .02); }, remendo = p => smax(abs(corpo(p)) - .03, caixa([-.4, .72, .45], [.17, .17, .3], .04)(p), .02);
  pers(0, 0, 0, 0, [[cab, [-.9, 1.2, -.65], [.9, 2.7, .8], .036, { cor: '#fff', corF: p => (foc(p) < .045 && p.z > .44) || (p.z > .06 && hypot(abs(p.x) - .52, p.y - 2.36) < .14) ? c : m }], [corpo, [-1.4, -.05, -.75], [1.4, 1.85, 1.1], .042, { cor: '#fff', corF: p => p.z > .25 && hypot(p.x / .44, (p.y - .82) / .5) < 1 ? c : m }], [solas, [-.8, .05, .85], [.8, .6, 1.1], .026, { cor: c }], [laco, [-.5, 1.1, .4], [.5, 1.5, .75], .026, { cor: '#ef3340' }], [remendo, [-.65, .5, .2], [-.15, .95, .8], .022, { cor: '#4aa3ff' }], [esc, [-.1, .15, .75], [1.55, 1.85, 1.35], .034, { cor: '#2f74ea' }], [aroE, [-.2, .1, .8], [1.65, 1.95, 1.2], .032, { cor: '#ffc83a' }]],
    g => { const s5 = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + PI / 2, r = i % 2 ? .19 : .4; s5[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } s5.closePath(); const mE = mate('#ffd83a'); const es = new T.Mesh(new T.ExtrudeGeometry(s5, { depth: .04, bevelSize: .03, bevelThickness: .03, bevelSegments: 3 }), mE); es.position.set(EC[0], EC[1], EC[2] + .03); g.add(es); for (const s of [-1, 1]) { luzinha(g, [s * .27, 1.97, .5], [.085, .11, .05], '#2a1738'); brilho(g, [s * .27 - .025, 2.01, .55], .03); } luzinha(g, [0, 1.81, .69], [.1, .07, .05], '#4a2430'); luzinha(g, [0, 1.62, .695], [.08, .02, .02], '#4a2430'); }); }
