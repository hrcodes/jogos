/* O Kraken desenhado: aparece no horizonte do 7º mar e vira chefão na chegada. As regras da luta estão em logica.js. */
'use strict';
const matKraken = matLiso.clone(), matTent = matLiso.clone();
const kraken = (() => {
  const g = new T.Group(), pele = (x, y, z) => (sin(x * 2.1 + 1) * sin(y * 1.7) * sin(z * 2.3) > .34 ? '#c06ad8' : y > 9 ? '#7a2f9a' : '#8e3fa8');
  const fina = new T.SphereGeometry(1, 36, 26);
  const ps = [peca(fina, pele, [0, 4.6, 0], [0, 0, 0], [5.2, 4.8, 4.4]), peca(fina, pele, [0, 9.6, -1.4], [-.15, 0, 0], [4.6, 5.4, 4.4])];
  for (const s of [-1, 1]) ps.push(peca(fina, '#ffe14a', [s * 2.15, 5.9, 3.55], [0, 0, 0], [1.5, 1.5, 1]), peca(bola, '#1a0f22', [s * 2, 5.8, 4.5], [0, 0, 0], [.34, .95, .2]), peca(bola, '#ffffff', [s * 2 + .35, 6.4, 4.5], [0, 0, 0], [.2, .2, .1]));
  const corpo = malha(funde(ps), matKraken); g.add(corpo);
  const palpebras = [-1, 1].map(s => { const m = malha(funde([peca(fina, '#6a2688', [0, 0, 0], [0, 0, 0], [1.75, 1.1, 1.25])]), matKraken); m.position.set(s * 2.15, 7.6, 3.6); m.rotation.z = s * .38; g.add(m); return m; });
  const boca = new T.Group(); boca.add(new T.Mesh(bola, new T.MeshBasicMaterial({ color: '#2a0a1e' })), new T.Mesh(bola, new T.MeshBasicMaterial({ color: '#ff7a1a' }))); boca.children[0].scale.set(1.7, 1.2, .6); boca.children[1].scale.set(1.15, .75, .65); boca.position.set(0, 2.7, 4.1); g.add(boca);
  const braco = (x, z, e, lado) => { const m = malha(gTentaculo, matTent); m.position.set(x, -1, z); m.scale.set(e * lado, e, e); g.add(m); return { m, x, lado, f: random() * 6 }; };
  const bracos = [braco(-6.5, 0, 2, 1), braco(6.5, 0, 2, -1), braco(-10, -2, 1.7, 1), braco(10, -2, 1.7, -1), braco(-4.5, -4, 2.6, 1), braco(4.5, -4, 2.6, -1)];
  const guarda = [braco(-4.2, 5.4, 1.55, 1), braco(4.2, 5.4, 1.55, -1)];
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); g.visible = false; cena.add(g);
  return { g, palpebras, boca, bracos, guarda, aberto: 0, dor: 0 };
})();

/* ---------- golpes, tiros e o canhão do barco ---------- */
const pilha = (n, faz) => Array.from({ length: n }, () => { const m = faz(); m.visible = false; cena.add(m); return m; });
const tintasM = pilha(14, () => { const g = new T.Group(), a = new T.Mesh(bola, new T.MeshBasicMaterial({ color: '#b9ff3d' })), b = new T.Mesh(bola, new T.MeshBasicMaterial({ color: '#3d8a1a', transparent: true, opacity: .5, depthWrite: false })); a.scale.setScalar(.8); b.scale.setScalar(1.15); g.add(a, b); return g; });
const balasM = pilha(10, () => { const m = new T.Mesh(bola, new T.MeshStandardMaterial({ color: '#2a2c38', emissive: '#ffb52e', emissiveIntensity: .5 })); m.scale.setScalar(.55); return m; });
const patadasM = pilha(4, () => {
  const g = new T.Group(), faixa = new T.Mesh(new T.PlaneGeometry(3.6, 30).rotateX(-PI / 2).translate(0, 0, -9), new T.MeshBasicMaterial({ color: '#ff2a1f', transparent: true, opacity: .45, depthWrite: false, depthTest: false, toneMapped: false })), braco = malha(gTentaculo, matTent);
  faixa.renderOrder = 2; braco.scale.setScalar(3.1); braco.position.z = -17; g.add(faixa, braco); return g;
});
const escudosM = pilha(3, () => { const g = new T.Group(); g.add(malha(gPoder.escudo, matLiso), new T.Mesh(bola, new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#bfeaff', emissiveIntensity: .4, transparent: true, opacity: .28, depthWrite: false }))); g.children[1].scale.setScalar(1.5); return g; });

function desenhaKraken(J, modo, dt, tempoTela) {
  const K = J.K, aparece = !!FASES[J.f].chefe && modo !== 'menu' && !(modo === 'festa' && tempoTela > .5);
  kraken.g.visible = aparece; for (const l of [tintasM, balasM, patadasM, escudosM]) for (const m of l) m.visible = false;
  if (!aparece) return 0;
  // longe: some e volta no horizonte, sempre à vista; na chegada, fica a poucos metros do barco
  const resta = J.nivel.fim + L.LONGE - J.d, dist = K ? L.LONGE : min(resta, mix(215, 135, J.d / J.nivel.fim)), x = K ? K.x : 0, z = -(J.d + dist), morre = K && K.vida <= 0 ? 1 - max(0, K.fim) / 2.6 : 0;
  const aberto = K && K.aberto ? 1 : 0; kraken.aberto += (aberto - kraken.aberto) * min(1, dt * 7); kraken.dor = max(0, kraken.dor - dt * 5); const a = kraken.aberto;
  kraken.g.position.set(x + sin(tempo * 40) * kraken.dor * .4, sin(tempo * 1.2) * .5 - 1 - morre * 17, z); kraken.g.scale.setScalar(mix(.84, 1.75, suave(60, 200, dist))); kraken.g.rotation.set(-.04 + kraken.dor * -.12, sin(tempo * .7) * .06, sin(tempo * .9) * .04 + morre * .5);
  matKraken.emissive.set('#ff3a2a'); matKraken.emissiveIntensity = kraken.dor * .8;
  for (const p of kraken.palpebras) p.position.y = mix(6.75, 7.7, a);
  kraken.boca.scale.set(1, mix(.22, 1.1 + sin(tempo * 9) * .1, a), 1);
  for (const b of kraken.bracos) b.m.rotation.set(sin(tempo * 1.3 + b.f) * .12, 0, sin(tempo * 1.7 + b.f) * .2 + b.lado * .12);
  for (const b of kraken.guarda) { b.m.rotation.set(0, 0, -b.lado * mix(.5, -.75, a) + sin(tempo * 3 + b.f) * .05); b.m.position.x = b.x * mix(.95, 1.6, a); }
  if (morre && random() < dt * 22) { const ex = x + entre(-6, 6), ey = entre(1, 12); for (let i = 0; i < 9; i++) gotas.solta(ex, ey, z + 5, entre(-8, 8), entre(-2, 9), entre(-2, 8) - J.vel, .8, .34, ['#ffb52e', '#ff5a1a', '#ffffff'][i % 3], 4); }
  if (!K) return dist;
  K.golpes.forEach((() => { let t = 0, p = 0; return g => {
    if (g.tipo === 'tinta') { const m = tintasM[t++], q = L.tintaEm(g, K.t); if (!m) return; m.visible = true; m.position.set(q.x, 1.1 + sin(clamp(q.u, 0, 1) * PI) * 2.4 + (1 - clamp(q.u, 0, 1)) * 2, -(J.d + q.f)); m.scale.setScalar(1 + sin(tempo * 18) * .08); return; }
    const m = patadasM[p++]; if (!m) return; const i = K.t - g.t0, cai = suave(g.aviso - .16, g.aviso, i), volta = suave(g.aviso + .45, g.aviso + .9, i);
    m.visible = true; m.position.set(g.x, .35, -J.d); m.children[0].visible = i < g.aviso; m.children[0].material.opacity = .32 + .2 * sin(i * 20);
    m.children[1].position.y = -14 * (1 - suave(0, .5, i)) - volta * 14; m.children[1].rotation.x = cai * 1.5 - .25 * suave(0, g.aviso * .8, i) * (1 - cai);
  }; })());
  K.tiros.forEach((b, i) => { const m = balasM[i]; if (m) { m.visible = true; m.position.set(b.x, 1.8 + sin(b.f / L.LONGE * PI) * 2.2 + b.f / L.LONGE * 2, -(J.d + b.f)); } });
  K.itens.forEach((p, i) => { const m = escudosM[i]; if (m) { m.visible = true; m.position.set(p.x, 1.9 + sin(tempo * 2.4) * .2, -(J.d + p.f)); m.children[0].rotation.y = sin(tempo * 1.8) * .7; } });
  return dist;
}
