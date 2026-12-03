/* Peças 3D do Barquinho, todas feitas por código (sem arquivo de arte). */
'use strict';
const T = window.THREE;
const { sin, cos, abs, min, max, PI, hypot, atan2, random, floor } = Math;
const clamp = (v, a, b) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const suave = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const entre = (a, b) => a + random() * (b - a);
const V3 = T.Vector3, cor = c => new T.Color(c);

const matLiso = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: T.DoubleSide });
const matBarco = matLiso.clone(); // só o barco e o pato: brilham com a estrela
const matPedra = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true });
function peca(g, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  const m = new T.Matrix4().compose(new V3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new V3(...s));
  return { g: (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m), c };
}
function funde(pecas) {
  const pos = [], nor = [], col = [], k = new T.Color();
  for (const { g, c } of pecas) {
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 9) {
      if (!c.degrade) k.set(typeof c === 'function' ? c((p[i] + p[i+3] + p[i+6]) / 3, (p[i+1] + p[i+4] + p[i+7]) / 3, (p[i+2] + p[i+5] + p[i+8]) / 3, n[i+1]) : c);
      for (let j = 0; j < 9; j++) { pos.push(p[i+j]); nor.push(n[i+j]); }
      for (let j = 0; j < 9; j += 3) { if (c.degrade) k.set(c.degrade[0]).lerp(new T.Color(c.degrade[1]), suave(-.22, -.06, p[i+j+1])); col.push(k.r, k.g, k.b); }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  return g;
}
const malha = (g, m = matLiso) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
const bola = new T.SphereGeometry(1, 24, 16), tubo = (a, b, h, n = 20) => new T.CylinderGeometry(a, b, h, n, 8);
function caixa(w, h, d, r) {
  const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, q = r * .6;
  s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.quadraticCurveTo(x, -y, x, -y + q); s.lineTo(x, y - q); s.quadraticCurveTo(x, y, x - q, y);
  s.lineTo(-x + q, y); s.quadraticCurveTo(-x, y, -x, y - q); s.lineTo(-x, -y + q); s.quadraticCurveTo(-x, -y, -x + q, -y);
  return new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelSize: r, bevelThickness: r, bevelSegments: 3 }).center();
}

function fazCasco() {
  const N = 26, M = 22, larg = t => 1.12 * (1 - t ** 3.4) * (.84 + .16 * sin(min(t * 3.2, PI / 2))), alto = t => .72 + .62 * t * t, zz = t => 2.3 - 5 * t;
  const p = [], ix = [];
  for (let i = -1; i <= N; i++) for (let j = 0; j <= M; j++) {
    const t = max(i, 0) / N, a = j / M * PI, quilha = -.55 + .5 * t ** 5;
    p.push(i < 0 ? 0 : cos(a) * larg(t), alto(t) - sin(a) ** .75 * (alto(t) - quilha), zz(t));
  }
  for (let i = 0; i <= N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const casco = new T.BufferGeometry(); casco.setAttribute('position', new T.Float32BufferAttribute(p, 3)); casco.setIndex(ix); casco.computeVertexNormals();
  return { casco, N, larg, alto, zz };
}
function fazBarco() {
  const { casco, N, larg, alto, zz } = fazCasco();
  const dp = [], di = [];
  for (let i = 0; i <= N; i++) { const t = i / N; dp.push(-larg(t) * .97, .5 + .5 * t * t, zz(t), larg(t) * .97, .5 + .5 * t * t, zz(t)); if (i < N) di.push(i*2, i*2+1, i*2+2, i*2+1, i*2+3, i*2+2); }
  const deque = new T.BufferGeometry(); deque.setAttribute('position', new T.Float32BufferAttribute(dp, 3)); deque.setIndex(di); deque.computeVertexNormals();
  const borda = []; for (let i = 0; i <= N; i++) borda.push(new V3(-larg(i / N), alto(i / N), zz(i / N))); for (let i = N - 1; i >= 0; i--) borda.push(new V3(larg(i / N), alto(i / N), zz(i / N)));
  const pecas = [
    peca(casco, (x, y, z) => { const t = clamp((2.3 - z) / 5, 0, 1), s = (alto(t) - y) / (alto(t) + .55 - .5 * t ** 5); return s < .232 ? '#fff1d2' : s > .63 ? '#173e5c' : '#dc2f2a'; }),
    peca(deque, (x, y, z) => floor((x + 5) * 4.4) % 2 ? '#d99a5b' : '#c98748'),
    peca(new T.TubeGeometry(new T.CatmullRomCurve3(borda, true), 120, .085, 8, true), '#8c4f2b'),
    peca(caixa(1.25, .95, 1.35, .1), '#fff4dc', [0, 1.02, -.5]), peca(caixa(1.55, .17, 1.7, .07), '#1d9aaa', [0, 1.55, -.45]),
    peca(tubo(.2, .24, .75), (x, y) => floor((y - 1.605) / .09375) >> 1 === 2 ? '#fff4dc' : '#dc2f2a', [0, 1.98, -.7]), peca(new T.TorusGeometry(.2, .05, 8, 20), '#173e5c', [0, 2.36, -.7], [PI / 2, 0, 0]),
    peca(tubo(.035, .035, 1.3, 8), '#8c4f2b', [-.6, 2.2, -1.1]),
    peca(new T.TorusGeometry(.3, .075, 10, 24), '#8c4f2b', [0, 1.12, .38]), peca(tubo(.05, .05, .6, 8), '#8c4f2b', [0, .85, .36])
  ];
  for (const s of [-1, 1]) {
    pecas.push(peca(caixa(.06, .42, .42, .02), '#2b6f8e', [s * .63, 1.12, -.8]), peca(caixa(.42, .4, .06, .02), '#2b6f8e', [s * .3, 1.12, -1.18]));
    pecas.push(peca(new T.TorusGeometry(.2, .07, 10, 24), (x, y, z) => (atan2(y - 1.1, z + .2) + 4) % 1.57 < .8 ? '#ffffff' : '#dc2f2a', [s * .66, 1.1, -.2], [0, PI / 2, 0]));
  }
  const g = new T.Group(); g.add(malha(funde(pecas), matBarco));
  const pano = new T.Mesh(new T.PlaneGeometry(.95, .5, 10, 1).translate(.475, 0, 0), new T.MeshStandardMaterial({ color: '#ffc52e', side: T.DoubleSide }));
  pano.position.set(-.6, 2.58, -1.1); pano.rotation.y = -PI / 2; pano.castShadow = true; g.add(pano);
  return { g, pano };
}
function fazPato() {
  const am = '#ffc928', corpo = [
    peca(bola, am, [0, .42, .05], [0, 0, 0], [.46, .42, .54]), peca(new T.ConeGeometry(.2, .42, 14), am, [0, .62, .56], [.9, 0, 0]),
    peca(bola, am, [0, 1.05, -.12], [0, 0, 0], [.37, .36, .36]), peca(bola, '#ff8126', [0, .98, -.5], [0, 0, 0], [.19, .07, .2]),
    peca(tubo(.34, .27, .2), '#ffffff', [0, 1.44, -.1], [-.06, 0, 0]), peca(tubo(.28, .28, .1), '#173e5c', [0, 1.32, -.1], [-.06, 0, 0]),
    peca(bola, '#173e5c', [0, 1.29, -.3], [.2, 0, 0], [.25, .03, .2]), peca(bola, '#ffc928', [0, 1.43, -.41], [0, 0, 0], [.06, .06, .03])];
  for (const s of [-1, 1]) corpo.push(peca(bola, '#1c2733', [s * .18, 1.12, -.41], [0, 0, 0], [.055, .075, .04]), peca(bola, '#fff', [s * .17, 1.15, -.448], [0, 0, 0], [.02, .025, .01]), peca(bola, '#ff9d7a', [s * .27, 1.0, -.35], [0, 0, 0], [.06, .04, .03]));
  const g = new T.Group(); g.add(malha(funde(corpo), matBarco));
  const asas = [-1, 1].map(s => { const a = malha(funde([peca(bola, '#f5b313', [s * .05, -.16, .06], [0, 0, 0], [.1, .25, .3])])); a.position.set(s * .43, .6, 0); g.add(a); return a; });
  return { g, asas };
}
const fazPedras = ([topo, molhada, media, seca]) => [0, 1, 2, 3].map(s => {
  const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + .2 * sin(v.x * 3.1 + s * 2) * sin(v.y * 2.6 + s) + .15 * sin(v.z * 4.3 + s * 3 + v.x * 2) + .06 * sin(v.y * 11 + v.z * 7);
    p.setXYZ(i, v.x * k, max(v.y * k * (1.15 + s * .14), -.8), v.z * k);
  }
  g.computeVertexNormals();
  return funde([peca(g, (x, y, z, n) => n > .55 && y > .62 ? topo : y < .2 ? molhada : y < .34 ? media : seca)]);
});
const gPalma = (() => {
  const tronco = new T.TubeGeometry(new T.QuadraticBezierCurve3(new V3(), new V3(.1, 1.6, 0), new V3(.9, 3, 0)), 12, .13, 7), ps = [peca(tronco, (x, y) => floor(y * 5) % 2 ? '#a9713f' : '#8f5a30')];
  for (let i = 0; i < 8; i++) {
    const f = new T.PlaneGeometry(1.9, .62, 8, 2).rotateX(-PI / 2).translate(.95, 0, 0), p = f.attributes.position;
    for (let j = 0; j < p.count; j++) { const x = p.getX(j), z = p.getZ(j) * sin(min(1, x / 1.9 + .12) * PI) * 1.1; p.setXYZ(j, x, .35 * sin(x * 1.5) - x * x * .27 - abs(z) * .5, z); }
    f.computeVertexNormals(); ps.push(peca(f, i % 2 ? '#3fa34a' : '#5cbb4c', [.9, 3, 0], [0, i * PI / 4, 0]));
  }
  for (let i = 0; i < 3; i++) ps.push(peca(bola, '#6d4022', [.9 + cos(i * 2.1) * .2, 2.82, sin(i * 2.1) * .2], [0, 0, 0], [.15, .16, .15]));
  return funde(ps);
})();
const gBoia = funde([peca(new T.ConeGeometry(.5, 1.5, 16, 6), (x, y) => y > .85 && y < 1.35 ? '#fff4dc' : '#ff7a2f', [0, .85, 0]), peca(bola, '#ff7a2f', [0, .12, 0], [0, 0, 0], [.72, .36, .72])]);
const gFarol = funde([peca(tubo(1.3, 2, 11), (x, y) => floor(y / 1.375) % 2 ? '#fff4dc' : '#dc2f2a', [0, 5.5, 0]), peca(tubo(1.75, 1.75, .35), '#173e5c', [0, 11.1, 0]), peca(tubo(.9, .9, 1.7), '#ffe27a', [0, 12, 0]), peca(new T.ConeGeometry(1.5, 1.4, 20), '#dc2f2a', [0, 13.5, 0])]);
const gGolfinho = (() => {
  const perfil = [[0, -1.75], [.09, -1.7], [.12, -1.42], [.33, -1.15], [.46, -.5], [.41, .3], [.2, 1.1], [.07, 1.6], [0, 1.65]].map(a => new T.Vector2(...a));
  const ps = [peca(new T.LatheGeometry(new T.SplineCurve(perfil).getPoints(30), 18).rotateX(PI / 2), { degrade: ['#f2fbff', '#4f9fc4'] }), peca(new T.ConeGeometry(.2, .55, 10), '#3f8db3', [0, .55, .1], [.55, 0, 0], [.35, 1, 1])];
  for (const s of [-1, 1]) ps.push(peca(bola, '#3f8db3', [s * .33, 0, 1.7], [0, s * -.5, 0], [.42, .05, .18]), peca(bola, '#3f8db3', [s * .5, -.2, -.45], [0, s * -.6, s * -.5], [.36, .05, .15]), peca(bola, '#142a38', [s * .3, .08, -1.12], [0, 0, 0], [.05, .05, .05]));
  const g = funde(ps), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - .1 * p.getZ(i) ** 2); return g;
})();

/* ---------- perigos que se mexem ---------- */
const gTora = funde([peca(new T.CylinderGeometry(.66, .62, 3.9, 14, 1), (x, y, z) => abs(x) > 1.93 ? '#e8c088' : floor(atan2(y, z) * 3.2 + 20) % 2 ? '#8a5730' : '#744626', [0, 0, 0], [0, 0, PI / 2]),
  peca(new T.CylinderGeometry(.12, .18, .8, 8), '#744626', [.7, .7, 0], [0, 0, -.4]), peca(bola, '#5cbb4c', [.95, 1.12, 0], [0, 0, 0], [.32, .1, .2]), peca(new T.CylinderGeometry(.36, .36, 3.94, 12), '#c98f56', [0, 0, 0], [0, 0, PI / 2])]);
const gTubarao = (() => {
  const perfil = [[0, -1.9], [.2, -1.75], [.46, -1.2], [.62, -.3], [.5, .6], [.22, 1.5], [.1, 1.95], [0, 2]].map(a => new T.Vector2(...a)), c = '#56708a';
  const ps = [peca(new T.LatheGeometry(new T.SplineCurve(perfil).getPoints(30), 18).rotateX(PI / 2), { degrade: ['#eef5f7', c] }),
    peca(new T.ConeGeometry(.55, 1.15, 12), c, [0, .95, .15], [.45, 0, 0], [.2, 1, 1]), peca(new T.ConeGeometry(.42, 1.2, 10), c, [0, .42, 2.15], [.7, 0, 0], [.18, 1, 1]), peca(new T.ConeGeometry(.3, .7, 10), c, [0, -.3, 2.05], [2.4, 0, 0], [.18, 1, 1])];
  for (const s of [-1, 1]) ps.push(peca(bola, c, [s * .75, -.15, -.2], [0, s * -.6, s * -.3], [.55, .06, .24]), peca(bola, '#ffffff', [s * .42, .2, -1.2], [0, 0, 0], [.11, .13, .13]), peca(bola, '#14202b', [s * .5, .2, -1.25], [0, 0, 0], [.06, .07, .08]), peca(caixa(.3, .07, .1, .02), '#3a4f63', [s * .42, .36, -1.22], [0, 0, s * -.5]));
  return funde(ps);
})();
const gTentaculo = (() => {
  const dobra = (g, ox) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 5.5, k = max(0, y); p.setXYZ(i, p.getX(i) + sin(k * 4.6) * .55 + k * k * k * 1.3, p.getY(i) - k * k * k * .9, p.getZ(i) + (ox || 0)); } g.computeVertexNormals(); return g; };
  const ps = [peca(dobra(new T.CylinderGeometry(.02, .95, 7.4, 18, 34).translate(0, 1.9, 0)), (x, y) => floor(y * 1.6 + 20) % 3 ? '#8e3fa8' : '#c06ad8')];
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const y = .3 + i * .56, r = .95 - (y + 1.8) / 7.4 * .93, k = y / 5.5; ps.push(peca(bola, '#ffb3d1', [sin(k * 4.6) * .55 + k ** 3 * 1.3, y - k ** 3 * .9, r * .9 * s], [0, 0, 0], [r * .36, r * .36, .13])); }
  return funde(ps);
})();
const gNavio = (() => {
  const { casco, alto } = fazCasco(), ps = [peca(casco, (x, y, z) => { const t = clamp((2.3 - z) / 5, 0, 1), s = (alto(t) - y) / (alto(t) + .55 - .5 * t ** 5); return s < .232 ? '#d9a441' : '#5b3a2a'; }), peca(caixa(1.9, .7, 1.1, .08), '#7a4d33', [0, .95, 1.65])];
  for (const [z, h] of [[.5, 3.6], [-1.1, 3]]) {
    ps.push(peca(tubo(.06, .08, h, 8), '#3c261b', [0, h / 2 + .4, z]));
    const v = new T.PlaneGeometry(2.1, h * .5, 10, 6), p = v.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -.45 * cos(p.getX(i) * 1.2) * cos(p.getY(i) * 1.1)); v.computeVertexNormals();
    ps.push(peca(v, (x) => floor((x + 5) * 2.4) % 2 ? '#e9dcc4' : '#b3262a', [0, h * .62 + .4, z]));
  }
  ps.push(peca(caixa(.9, .55, .03, .01), '#15151c', [.48, 4.1, .5]), peca(bola, '#ffffff', [.48, 4.15, .5], [0, 0, 0], [.14, .14, .05]), peca(caixa(.5, .05, .07, .01), '#ffffff', [.48, 3.95, .5], [0, 0, .5]), peca(caixa(.5, .05, .07, .01), '#ffffff', [.48, 3.95, .5], [0, 0, -.5]));
  return funde(ps);
})();

const gJato = funde([peca(new T.CylinderGeometry(.5, .95, 6, 12, 6).translate(0, 3, 0), (x, y, z) => (floor(y * 1.3 + atan2(z, x) * 1.3 + 20) % 2 ? '#ff6a1a' : '#ffb52e')), peca(bola, '#ffe27a', [0, 6, 0], [0, 0, 0], [1.1, .5, 1.1]), ...[0, 1, 2, 3, 4].map(i => peca(bola, '#ff8a2a', [cos(i * 1.257) * .95, 5.6, sin(i * 1.257) * .95], [0, 0, 0], [.42, .42, .42]))]);
const gVulcao = funde([peca(new T.CylinderGeometry(.32, 1.5, 2.2, 11, 5), (x, y) => (y > .75 ? '#ff7a2e' : floor(atan2(x, y + 3) * 9 + y * 2 + 30) % 3 ? '#4a2c38' : '#5f3a42'), [0, 1, 0]), peca(bola, '#ffd04a', [0, 2.08, 0], [0, 0, 0], [.28, .08, .28])]);

/* ---------- moeda e poderes ---------- */
function estrela(R, r, esp) { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5, k = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](sin(a) * k, cos(a) * k); } return new T.ExtrudeGeometry(s, { depth: esp, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }).center(); }
const gMoeda = funde([peca(new T.CylinderGeometry(.62, .62, .15, 22), '#ffad14', [0, 0, 0], [PI / 2, 0, 0]), peca(new T.CylinderGeometry(.5, .5, .19, 22), '#ffd84a', [0, 0, 0], [PI / 2, 0, 0]), peca(estrela(.3, .14, .16), '#fff3b8')]);
const gPoder = {
  estrela: funde([peca(estrela(.95, .45, .3), '#ffd23f')]),
  escudo: (() => { const f = k => { const s = new T.Shape(); s.moveTo(0, .95 * k); s.quadraticCurveTo(.4 * k, .7 * k, .8 * k, .68 * k); s.quadraticCurveTo(.85 * k, -.4 * k, 0, -.95 * k); s.quadraticCurveTo(-.85 * k, -.4 * k, -.8 * k, .68 * k); s.quadraticCurveTo(-.4 * k, .7 * k, 0, .95 * k); return s; }; const g = (k, d) => new T.ExtrudeGeometry(f(k), { depth: d, bevelSize: .04, bevelThickness: .04, bevelSegments: 2 }).center(); return funde([peca(g(1, .22), '#ffffff'), peca(g(.76, .34), '#2f8df0')]); })(),
  ima: funde([peca(new T.TorusGeometry(.55, .22, 12, 24, PI), '#e8322d'), ...[-1, 1].flatMap(s => [peca(tubo(.22, .22, .5, 14), '#e8322d', [s * .55, -.25, 0]), peca(tubo(.22, .22, .28, 14), '#ffffff', [s * .55, -.6, 0])])]),
};
