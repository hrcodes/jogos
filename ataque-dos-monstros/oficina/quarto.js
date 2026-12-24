/* O quarto (parado) e as peças soltas: estrela de luz, rolha e a coroa do chefão. Ver bonecos.js. */
function gcaixa(w, h, d, r) { const a = w / 2 - r, b = h / 2 - r, s = new T.Shape(); s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.lineTo(-a, -b); return new T.ExtrudeGeometry(s, { depth: max(.001, d - 2 * r), bevelSize: r, bevelThickness: r, bevelSegments: 3, curveSegments: 3 }).center(); }
function solta(nome, fn) { if (nome !== SO) return; const g = new T.Group(); fn(g); SAIDA[nome] = g; }
solta('quarto', cena => {
let PAI = cena;
const CX = 2, CZ = 2.2;
const cx = (w, h, d, cor, pos, o = {}) => { const m = new T.Mesh(gcaixa(w, h, d, o.r ?? min(w, h, d) * .2), mate(cor)); m.position.set(...pos); m.rotation.set(...(o.rot || [0, 0, 0])); PAI.add(m); };
const el = (e, cor, pos) => { const m = new T.Mesh(new T.SphereGeometry(1, 28, 18).scale(...e), mate(cor)); m.position.set(...pos); PAI.add(m); };
// piso de madeira e tapete de encaixe
const madeira = ['#5b4a9c', '#6352a6', '#544392']; for (let i = -9; i < 11; i++) cx(34, .3, 1.06, madeira[(i + 9) % 3], [0, -.42, i * 1.1], { r: .04 });
cx(9 * CX + .5, .2, 5 * CZ + .5, '#f7a8c4', [0, -.17, 0], { r: .08 });
// parede, rodapé, janela com lua
cx(40, 12, .4, '#4b45a8', [0, 5.6, -8.3], { r: .05 }); cx(40, .8, .3, '#d9d2ff', [0, .1, -8.0], { r: .08 });
for (let i = 0; i < 14; i++) { const m = new T.Mesh(new T.CircleGeometry(.16, 5), new T.MeshBasicMaterial({ color: '#7d76dc' })); m.position.set(-15 + i * 2.35, i % 2 ? 1.5 : 3, -8.08); cena.add(m); }
// tapetinho de brinquedos: blocos, bola, lápis no chão da frente
cx(.9, .9, .9, '#ff5f6e', [-6.8, .2, 7.0], { rot: [0, .4, 0] }); cx(.9, .9, .9, '#ffc83a', [-5.6, .2, 7.3], { rot: [0, -.2, 0] }); cx(.8, .8, .8, '#35cfa0', [-6.25, 1.06, 7.1], { rot: [0, .15, 0] }); el([.6, .6, .6], '#ff8a3c', [6.3, .3, 7.1]);
// cama com a criança (esquerda)
{ const g = new T.Group(); g.position.set(-10.72, -.27, -.1); g.scale.setScalar(.6); cena.add(g); PAI = g;
  cx(4.0, .9, 8.2, '#c97a4a', [0, .45, 0]); cx(3.8, .7, 7.9, '#fff6ea', [0, 1.15, 0], { r: .3 }); cx(4.3, 3.3, .5, '#b5673c', [0, 1.6, -4.2], { r: .24 }); cx(4.3, 2.0, .5, '#b5673c', [0, .95, 4.2], { r: .24 }); cx(3.3, .7, 2.0, '#ffffff', [0, 1.75, -2.75], { r: .33, rot: [.14, 0, 0] });
  PAI = cena; el([.3, .16, .42], '#7fd0ff', [-10.2, -.1, 3.5]); el([.3, .16, .42], '#7fd0ff', [-9.75, -.1, 3.8]); }
// armário de onde eles saem (direita)
{ const x = 12.4; cx(2.6, 6.2, 11.0, '#8a4a7a', [x + .9, 3.0, -.2]); cx(3.0, .5, 11.5, '#a85c92', [x + .8, 6.2, -.2]); const v = new T.Mesh(new T.PlaneGeometry(9.8, 5.2), new T.MeshBasicMaterial({ color: '#1d0f33' })); v.rotation.y = -PI / 2; v.position.set(x - .47, 2.7, -.2); cena.add(v);
  cx(.3, 5.4, 2.7, '#b56aa0', [x - 1.35, 2.7, -6.1], { rot: [0, 1.0, 0] }); cx(.3, 5.4, 2.7, '#b56aa0', [x - 1.0, 2.7, 6.0], { rot: [0, -1.25, 0] }); for (const [y, z] of [[4.1, -3.2], [3.3, -.6], [4.3, 2.0]]) for (const s of [-.2, .2]) { const e = new T.Mesh(new T.SphereGeometry(.13, 16, 12), new T.MeshBasicMaterial({ color: '#f6ff5a' })); e.scale.set(.4, 1.25, 1); e.position.set(x - .55, y, z + s); cena.add(e); } }
});
// a coberta (nasce nos pés, z = 3.85) e a criança dormindo: mesma medida da cama (o jogo usa escala .6)
const loja_ = g => { const cx = (w, h, d, cor, pos, o = {}) => { const m = new T.Mesh(gcaixa(w, h, d, o.r ?? min(w, h, d) * .2), mate(cor)); m.position.set(...pos); m.rotation.set(...(o.rot || [0, 0, 0])); g.add(m); }, el = (e, cor, pos) => { const m = new T.Mesh(new T.SphereGeometry(1, 28, 18).scale(...e), mate(cor)); m.position.set(...pos); g.add(m); }; return { cx, el }; };
solta('coberta', fora => { const g = new T.Group(); g.position.z = -3.85; fora.add(g); const { cx, el } = loja_(g);
  cx(4.05, .95, 4.7, '#ff6f91', [0, 1.4, 1.5], { r: .42 }); cx(4.15, 1.05, .9, '#ffe3ea', [0, 1.48, -.7], { r: .42 }); el([1.35, .5, 2.1], '#ff6f91', [0, 1.72, 1.2]);
  for (const [a, z] of [[-1.45, 3.2], [1.45, 3.0], [1.5, .9], [-1.5, 1.0], [0, 3.4]]) { const s = new T.Mesh(new T.CircleGeometry(.26, 24), new T.MeshBasicMaterial({ color: '#ffd0dc' })); s.rotation.x = -PI / 2; s.position.set(a, 1.9, z); g.add(s); }
});
solta('dorminhoco', g => { const { el } = loja_(g);
  el([1.12, .95, 1.05], '#ffd0a8', [0, 2.75, -2.1]); el([1.2, .8, 1.05], '#5a3324', [0, 3.12, -2.5]); for (const s of [-1, 1]) { el([.2, .24, .16], '#ffd0a8', [s * 1.1, 2.7, -2.1]); el([.3, .24, .3], '#ffd0a8', [s * .85, 2.05, -.55]); el([.34, .3, .6], '#7fd0ff', [s * 1.15, 1.95, -.95]);
    const o = new T.Mesh(new T.TorusGeometry(.2, .05, 8, 20, PI), new T.MeshBasicMaterial({ color: '#4a2430' })); o.position.set(s * .42, 2.95, -1.1); o.rotation.set(-.35, s * .3, PI); g.add(o); const b = new T.Mesh(new T.CircleGeometry(.17, 20), new T.MeshBasicMaterial({ color: '#ff9a8a' })); b.position.set(s * .64, 2.6, -1.16); b.rotation.set(-.1, s * .55, 0); g.add(b); }
  { const m = new T.Mesh(new T.CircleGeometry(.1, 20), new T.MeshBasicMaterial({ color: '#b04a4a' })); m.position.set(0, 2.5, -1.03); g.add(m); }
});
const estrelaForma = (f, r) => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + PI / 2, k = i % 2 ? r : f; s[i ? 'lineTo' : 'moveTo'](cos(a) * k, sin(a) * k); } s.closePath(); return s; };
solta('estrela', g => { const m = new T.Mesh(new T.ExtrudeGeometry(estrelaForma(.5, .27), { depth: .1, bevelSize: .1, bevelThickness: .1, bevelSegments: 3 }).center(), mate('#ffd83a')); m.userData.brilha = .55; g.add(m); });
solta('rolha', g => { const m = new T.Mesh(new T.CapsuleGeometry(.13, .22, 4, 12).rotateZ(PI / 2), mate('#d99a5e')); g.add(m); });
solta('coroa', g => { const ouro = '#ffc83a', b = new T.Mesh(new T.CylinderGeometry(.5, .44, .26, 20), mate(ouro, { r: .35 })); g.add(b); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, c = new T.Mesh(new T.ConeGeometry(.16, .42, 8), mate(ouro, { r: .35 })), j = new T.Mesh(new T.SphereGeometry(.08, 10, 8), mate(i % 2 ? '#ff4a6a' : '#4aa3ff', { r: .15 })); c.position.set(sin(a) * .42, .3, cos(a) * .42); j.position.set(sin(a) * .42, .54, cos(a) * .42); g.add(c, j); } });
solta('pocao', g => { const b = new T.Mesh(new T.SphereGeometry(.8, 28, 20), mate('#9a5cff', { r: .2 })); b.position.y = .85; b.userData.brilha = .25; const c = new T.Mesh(new T.CylinderGeometry(.27, .33, .7, 20), mate('#c9a8ff', { r: .2 })), a = new T.Mesh(new T.TorusGeometry(.3, .08, 10, 24).rotateX(PI / 2), mate('#e9dcff', { r: .2 })), r = new T.Mesh(new T.CylinderGeometry(.25, .22, .36, 16), mate('#c98a52')); c.position.y = 1.75; a.position.y = 2.08; r.position.y = 2.26; g.add(b, c, a, r); for (const [x, y, z, t] of [[-.3, 1.2, .62, .13], [.25, .75, .74, .17], [-.12, .6, .76, .1], [.38, 1.15, .6, .08]]) { const o = new T.Mesh(new T.SphereGeometry(t, 12, 8), mate('#e6d0ff', { r: .2 })); o.position.set(x, y, z); g.add(o); } });
solta('raio', g => { const s = new T.Shape(); [[.15, 2.4], [-.75, 1.05], [-.12, 1.05], [-.35, 0], [.75, 1.45], [.1, 1.45], [.55, 2.4]].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .3, bevelSize: .12, bevelThickness: .12, bevelSegments: 3 }).translate(0, 0, -.15), mate('#ffd23a', { r: .35 })); m.userData.brilha = .4; g.add(m); });
