/* As peças que cada brinquedo ganha ao evoluir. soldado3 é só o que entra no nível 3: o jogo soma por cima do boneco (cenario.js). */
{ const ouro = '#ffc83a', aco = '#b9c6e6', roxo = '#7a4fe0', verm = '#ef3340';
  const M = (g, geo, cor, pos, o = {}) => { const m = new T.Mesh(geo, mate(cor, { r: o.r ?? .35 })); m.position.set(...pos); if (o.rot) m.rotation.set(...o.rot); if (o.e) m.scale.set(...o.e); if (o.luz) m.userData.brilha = o.luz; g.add(m); return m; };
  const bola = (g, r, cor, pos, o) => M(g, new T.SphereGeometry(r, 14, 10), cor, pos, o), anel = (g, r, t, cor, pos, o) => M(g, new T.TorusGeometry(r, t, 8, 32), cor, pos, o);
  const cano = (g, pts, r, cor) => M(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 12, r, 8), cor, [0, 0, 0]);
  const estrela5 = (g, r, cor, pos, o = {}) => M(g, new T.ExtrudeGeometry(estrelaForma(r, r * .5), { depth: r * .2, bevelSize: r * .12, bevelThickness: r * .12, bevelSegments: 2 }).center(), cor, pos, o);
  const roda = (n, f) => { for (let i = 0; i < n; i++) f(i / n * PI * 2, i); };
  const braco = (g, a) => { const s = sin(a), c = cos(a); cano(g, [[s * .3, .55, c * .3], [s * .75, .42, c * .75], [s * 1.02, .72, c * 1.02]], .05, ouro); bola(g, .17, '#fff0a0', [s * 1.02, .92, c * 1.02], { luz: .9, e: [1, 1.25, 1] }); M(g, new T.CylinderGeometry(.13, .08, .1, 14), ouro, [s * 1.02, .74, c * 1.02]); };
  // abajur → lustre
  solta('abajur2', g => roda(16, a => bola(g, .075, ouro, [sin(a) * .87, .98, cos(a) * .87])));
  solta('abajur3', g => { M(g, new T.CylinderGeometry(.06, .06, .16, 10), ouro, [0, 2.14, 0]); estrela5(g, .3, '#ffe04a', [0, 2.46, 0], { luz: .6 }); });
  solta('abajur4', g => { anel(g, .5, .07, ouro, [0, .12, 0], { rot: [PI / 2, 0, 0] }); anel(g, .43, .05, ouro, [0, .56, 0], { rot: [PI / 2, 0, 0] }); });
  solta('abajur5', g => { for (const s of [-1, 1]) braco(g, s * PI / 2); });
  solta('abajur6', g => { for (const a of [.75, -.75, PI]) braco(g, a); anel(g, .56, .07, ouro, [0, 2.06, 0], { rot: [PI / 2, 0, 0] }); roda(8, a => M(g, new T.OctahedronGeometry(.1), '#c8f4ff', [sin(a) * .9, .8, cos(a) * .9], { r: .1, luz: .35, e: [1, 1.5, 1] })); });
  // soldadinho → capitão
  solta('soldado2', g => { M(g, new T.CylinderGeometry(.07, .09, .12, 12), ouro, [0, 2.56, -.06]); bola(g, .17, verm, [0, 2.78, -.06], { r: .8, e: [1, 1.5, 1] }); });
  solta('soldado3', g => { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = s * (PI / 2) + (i - 2) * .55; bola(g, .055, ouro, [s * .42 + sin(a) * .19, 1.04, cos(a) * .19]); } M(g, new T.BoxGeometry(.09, .14, .03), '#4aa3ff', [-.2, 1.1, .37], { rot: [0, -.45, 0] }); bola(g, .075, ouro, [-.2, .98, .4], { e: [1, 1, .4] }); });
  solta('soldado4', g => { bola(g, 1, roxo, [0, .72, -.42], { r: .8, e: [.52, .62, .1], rot: [.16, 0, 0] }); for (const s of [-1, 1]) bola(g, .08, ouro, [s * .32, 1.2, -.2]); });
  solta('soldado5', g => { for (const z of [.62, .9, 1.16]) anel(g, .17, .045, verm, [.16, .98, z]); anel(g, .25, .06, ouro, [.16, .98, 1.5]); });
  solta('soldado6', g => { M(g, new T.CylinderGeometry(.15, .15, 1.05, 18).rotateX(PI / 2), '#ffb02e', [.52, .98, .88]); anel(g, .17, .06, '#18b8a6', [.52, .98, 1.42]); bola(g, .13, '#c98a52', [.52, .98, 1.46]); anel(g, .46, .055, ouro, [0, 1.99, -.05], { rot: [PI / 2, 0, 0] }); estrela5(g, .22, '#ffe04a', [0, 2.2, .42], { rot: [-.25, 0, 0], luz: .3 }); });
  // urso → cavaleiro (o escudo fica em .72, 1, 1.16)
  const X = .72, Y = 1, Z = 1.16;
  solta('urso2', g => roda(8, a => bola(g, .075, ouro, [X + sin(a) * .56, Y + cos(a) * .56, Z - .04])));
  solta('urso3', g => { for (const s of [-1, 1]) { bola(g, 1, aco, [s * .74, 1.32, .12], { e: [.32, .24, .32], rot: [0, 0, -s * .5] }); bola(g, .07, ouro, [s * .82, 1.5, .2]); } });
  solta('urso4', g => { M(g, new T.SphereGeometry(1, 28, 12, 0, PI * 2, 0, PI / 2), aco, [0, 2.2, -.04], { e: [.6, .42, .54] }); anel(g, .57, .06, ouro, [0, 2.21, -.04], { rot: [PI / 2, 0, 0], e: [1, .9, 1] }); });
  solta('urso5', g => { bola(g, 1, aco, [0, .8, .16], { e: [.72, .6, .56] }); anel(g, .7, .07, ouro, [0, .5, .08], { rot: [PI / 2, 0, 0], e: [1, .9, 1] }); });
  solta('urso6', g => { roda(8, a => M(g, new T.ConeGeometry(.12, .34, 10), ouro, [X + sin(a) * .92, Y + cos(a) * .92, Z - .16], { rot: [0, 0, -a] })); anel(g, .78, .07, ouro, [X, Y, Z - .13]); cano(g, [[0, 2.58, .1], [0, 2.95, -.05], [0, 2.9, -.45], [0, 2.55, -.7]], .13, verm); bola(g, .1, ouro, [0, 2.62, .12]); });
}
