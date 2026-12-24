/* O desenho: monta os bonecos prontos (modelos.js), o quarto à noite, as luzes e os efeitos.
 * Tudo usa um shader só: cor, brilho e aspereza vêm em cada vértice; cada boneco é um desenho por quadro. */
(function () {
  'use strict';
  const T = window.THREE, L = window.Logica;
  const { sin, cos, PI, min, max, random } = Math;
  const CEL = 2, PROF = 2.2;
  const wx = c => (c - (L.COLUNAS - 1) / 2) * CEL, wz = l => (l - (L.LINHAS - 1) / 2) * PROF;

  // ---------- bonecos ----------
  const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  const linear = Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  const geos = {};
  // 'soldado@3' = o soldado mais as peças dos níveis 2 e 3, numa malha só
  function soma(nome, base, n) {
    const partes = [geo(base)]; for (let i = 2; i <= n; i++) partes.push(geo(base + i));
    const g = new T.BufferGeometry(), idx = []; let v = 0;
    for (const k of ['position', 'normal', 'color', 'aux']) { const a = new Float32Array(partes.reduce((s, p) => s + p.attributes[k].array.length, 0)); let i = 0; for (const p of partes) { a.set(p.attributes[k].array, i); i += p.attributes[k].array.length; } g.setAttribute(k, new T.BufferAttribute(a, 3)); }
    for (const p of partes) { for (const i of p.index.array) idx.push(i + v); v += p.attributes.position.count; }
    g.setIndex(new T.BufferAttribute(new Uint16Array(idx), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return (geos[nome] = g);
  }
  const noNivel = (nome, n) => n > 1 ? nome + '@' + n : nome;
  function geo(nome) {
    if (geos[nome]) return geos[nome];
    if (nome.includes('@')) { const [base, n] = nome.split('@'); return soma(nome, base, +n); }
    const M = window.MODELOS[nome], g = new T.BufferGeometry();
    const p16 = new Int16Array(bytes(M.p).buffer), n8 = new Int8Array(bytes(M.n).buffer), c8 = bytes(M.c), m8 = bytes(M.m), f16 = M.f ? new Int16Array(bytes(M.f).buffer) : null;
    const pos = Float32Array.from(p16, v => v * M.e), nor = Float32Array.from(n8, v => v / 127), cor = Float32Array.from(c8, v => linear[v]), aux = new Float32Array(M.v * 3);
    for (let i = 0; i < M.v; i++) { aux[i * 3] = m8[i * 2] / 255; aux[i * 3 + 1] = m8[i * 2 + 1] / 255; aux[i * 3 + 2] = f16 ? f16[i] / 1000 : -9; }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    g.setAttribute('color', new T.BufferAttribute(cor, 3)); g.setAttribute('aux', new T.BufferAttribute(aux, 3));
    g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(M.i).buffer), 1));
    g.computeBoundingBox(); g.computeBoundingSphere();
    return (geos[nome] = g);
  }
  // jeito de andar: 1 = duas pernas, 2 = quatro patas, 3 = barra de pano balançando, 4 = asas
  const ANDAR = { fantasma: 3, vampiro: 1, mula: 2, mumia: 1, lobo: 1, papao: 1, abobora: 1, esqueleto: 1, aranha: 2, bruxa: 3, cuca: 3, palhaco: 1, franken: 1, crianca: 1, morcego: 4 };
  function pele(nome, o = {}) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, ...o });
    const u = m.userData.u = { uPisca: { value: new T.Vector4(1, 1, 1, 0) }, uBrilho: { value: 1 }, uAnda: { value: new T.Vector3(ANDAR[nome] || 0, 0, 0) } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = 'attribute vec3 aux; varying vec3 vAux; uniform vec3 uAnda;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vAux = aux;
        if (uAnda.x > 3.5) { float k = max(0., abs(position.x) - .4); transformed.y += sin(uAnda.y) * .62 * k; transformed.x -= sign(position.x) * (1. - cos(uAnda.y)) * .12 * k; }
        else if (uAnda.x > 2.5) { float k = smoothstep(1.3, 0., position.y); transformed.x += sin(uAnda.y + position.z * 4.) * .09 * k; transformed.z += cos(uAnda.y * .8 + position.x * 4.) * .07 * k; }
        else if (uAnda.x > .5) { float k = smoothstep(.85, .1, position.y) * smoothstep(0., .14, abs(position.x)) * uAnda.z, lado = sign(position.x) * (uAnda.x > 1.5 ? sign(position.z) : 1.), a = uAnda.y + (lado > 0. ? 0. : 3.14159);
          transformed.z += sin(a) * .26 * k; transformed.y += max(0., cos(a)) * .16 * k; }`);
      s.fragmentShader = 'varying vec3 vAux; uniform vec4 uPisca; uniform float uBrilho;\n' + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n if (vAux.z > -8.) diffuseColor.rgb *= mix(.66, 1., smoothstep(.1, .24, abs(fract(vAux.z * 4.7) - .1)));')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vAux.x;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vAux.y * uBrilho + uPisca.rgb * uPisca.a;');
    };
    m.customProgramCacheKey = () => 'boneco';
    return m;
  }
  function monta(nome, o) {
    const m = new T.Mesh(geo(nome), pele(nome, o)); m.castShadow = !(o && o.transparent); m.receiveShadow = false; m.userData.u = m.material.userData.u; m.userData.nome = nome;
    return m;
  }

  // ---------- texturas simples ----------
  function tela(w, fn) { const c = document.createElement('canvas'); c.width = c.height = w; fn(c.getContext('2d'), w); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
  const redondo = (...paradas) => tela(128, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2 - 1); paradas.forEach(([p, c]) => g.addColorStop(p, c)); x.fillStyle = g; x.fillRect(0, 0, w, w); });
  const texSombra = redondo([0, '#120a30cc'], [0.55, '#120a3066'], [1, '#120a3000']);
  const texLuz = redondo([0, '#ffffffaa'], [0.45, '#ffffff44'], [1, '#ffffff00']);
  const texZ = tela(128, k => { const f = () => { k.beginPath(); k.moveTo(30, 28); k.lineTo(98, 28); k.lineTo(32, 100); k.lineTo(100, 100); k.stroke(); }; k.lineJoin = k.lineCap = 'round'; k.lineWidth = 40; k.strokeStyle = '#2b2068'; f(); k.lineWidth = 20; k.strokeStyle = '#fff'; f(); });

  // muitos discos no chão num desenho só (sombras de contato e clarões)
  const M4 = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), E = new T.Vector3(), COR = new T.Color();
  const DEITA = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -PI / 2);
  function discos(n, tex, aditivo, y) {
    const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: aditivo ? T.AdditiveBlending : T.NormalBlending, toneMapped: false }), n);
    m.frustumCulled = false; m.renderOrder = aditivo ? 2 : 1; let k = 0;
    if (aditivo) m.setColorAt(0, COR.set('#fff'));
    return { m, limpa() { k = 0; }, poe(x, z, s, cor, forca = 1) { if (k >= n) return; m.setMatrixAt(k, M4.compose(P.set(x, y, z), DEITA, E.set(s, s, s))); if (cor) m.setColorAt(k, COR.set(cor).multiplyScalar(forca)); k++; }, fecha() { m.count = k; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } };
  }
  // fagulhas e fumaça: também um desenho só
  function particulas(n) {
    const m = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: 0.9 }), n), vivas = [];
    m.frustumCulled = false; m.count = 0; m.setColorAt(0, COR.set('#fff'));
    return {
      m, limpa() { vivas.length = 0; },
      espirra(p, cor, q = 8, forca = 4, tam = 0.12, sobe = 0) { for (let i = 0; i < q && vivas.length < n; i++) { const a = random() * PI * 2, s = forca * (0.4 + random() * 0.6), t = 0.5 + random() * 0.4; vivas.push({ x: p.x, y: p.y, z: p.z, vx: cos(a) * s, vy: (sobe || 2) + random() * forca, vz: sin(a) * s, g: sobe ? 1 : 18, tam: tam * (0.6 + random() * 0.8), t, max: t, cor: new T.Color(cor) }); } },
      anda(dt) {
        for (let i = vivas.length - 1; i >= 0; i--) { const p = vivas[i]; p.t -= dt; if (p.t <= 0) { vivas.splice(i, 1); continue; } p.vy -= p.g * dt; if (p.g < 5) { p.vx *= 1 - 3 * dt; p.vz *= 1 - 3 * dt; } p.x += p.vx * dt; p.y = max(0.05, p.y + p.vy * dt); p.z += p.vz * dt; }
        vivas.forEach((p, i) => { const s = p.tam * min(1, p.t / p.max * 1.6); m.setMatrixAt(i, M4.compose(P.set(p.x, p.y, p.z), Q.identity(), E.set(s, s, s))); m.setColorAt(i, p.cor); });
        m.count = vivas.length; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
      },
    };
  }

  // barrinhas de vida: sempre viradas para a câmera, dois desenhos para todas (fundo e vida)
  function barras(n) {
    const faz = ordem => { const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ depthTest: false, depthWrite: false, transparent: true, toneMapped: false }), n); m.frustumCulled = false; m.renderOrder = ordem; m.setColorAt(0, COR.set('#fff')); return m; };
    const fundo = faz(20), vida = faz(21); let k = 0;
    return { malhas: [fundo, vida], limpa() { k = 0; }, poe(x, y, z, w, h, f, cor, cam) {
      if (k >= n) return; const lado = P.set(1, 0, 0).applyQuaternion(cam.quaternion).clone();
      fundo.setMatrixAt(k, M4.compose(P.set(x, y, z), cam.quaternion, E.set(w + 0.1, h + 0.1, 1))); fundo.setColorAt(k, COR.set('#1a1244'));
      vida.setMatrixAt(k, M4.compose(P.set(x, y, z).addScaledVector(lado, -w * (1 - f) / 2), cam.quaternion, E.set(max(0.001, w * f), h, 1))); vida.setColorAt(k, COR.set(cor)); k++;
    }, fecha() { for (const m of [fundo, vida]) { m.count = k; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } } };
  }

  // ---------- o quarto ----------
  function caixa(w, h, d, r) { const a = w / 2 - r, b = h / 2 - r, s = new T.Shape(); s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.lineTo(-a, -b); return new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelSize: r, bevelThickness: r, bevelSegments: 2 }).center(); }
  function montaCena(cena) {
    cena.background = new T.Color('#141033');
    const quarto = monta('quarto'); quarto.receiveShadow = true; cena.add(quarto);
    // a cama tem duas peças que se mexem: a criança dormindo e a coberta, que estica a partir dos pés
    const dorminhoco = monta('dorminhoco'), coberta = monta('coberta'); for (const p of [dorminhoco, coberta]) { p.scale.setScalar(0.6); p.position.set(-10.72, -0.27, -0.1); p.receiveShadow = true; cena.add(p); } coberta.position.z += 3.85 * 0.6;
    const tapete = new T.InstancedMesh(caixa(CEL - 0.05, 0.24, PROF - 0.05, 0.07), new T.MeshStandardMaterial({ roughness: 0.75 }), L.LINHAS * L.COLUNAS);
    for (let l = 0, i = 0; l < L.LINHAS; l++) for (let c = 0; c < L.COLUNAS; c++, i++) { tapete.setMatrixAt(i, M4.makeTranslation(wx(c), -0.13, wz(l))); tapete.setColorAt(i, COR.set('#fff')); }
    tapete.receiveShadow = true; tapete.frustumCulled = false; cena.add(tapete);

    // luar com sombra + contraluz + um pouco de tudo
    const lua = new T.DirectionalLight('#9db0ff', 1.15); lua.position.set(-9, 17, 11); lua.castShadow = true; lua.shadow.mapSize.set(1024, 1024);
    Object.assign(lua.shadow.camera, { left: -16, right: 16, top: 13, bottom: -11, near: 1, far: 50 }); lua.shadow.radius = 5; lua.shadow.bias = -0.0008; lua.shadow.normalBias = 0.05;
    const contra = new T.DirectionalLight('#7f9bff', 1.6); contra.position.set(9, 9, -7);
    const ceu = new T.HemisphereLight('#cfd0ff', '#7a68e0', 0.9); cena.add(lua, contra, ceu);
    const NOITE = { lua: new T.Color('#9db0ff'), ceu: new T.Color('#cfd0ff'), chao: new T.Color('#7a68e0'), fundo: new T.Color('#141033') }, DIA = { lua: new T.Color('#ffe2ae'), ceu: new T.Color('#fff4e0'), chao: new T.Color('#e8b89a'), fundo: new T.Color('#a8d8ff') };
    const CLARO = new T.Color(1.7, 1.5, 1.35);
    let luzes = 1, sono = true, claro = 0, tom = '#ffffff';
    // a luz quente dos abajures (cresce com cada um) e a luz estranha do armário
    const quentes = [-2.6, 4.2].map(z => { const p = new T.PointLight('#ffa63d', 0, 15, 1.5); p.position.set(wx(0) + 1.4, 2.7, z); cena.add(p); return p; });
    const armario = new T.PointLight('#8dff5a', 55, 13, 1.5); armario.position.set(10.2, 3, 0); cena.add(armario);
    // Zzz da criança
    const zzz = [0, 1, 2].map(i => { const s = new T.Sprite(new T.SpriteMaterial({ map: texZ, depthTest: false, transparent: true, toneMapped: false })); s.renderOrder = 9; s.userData.i = i; cena.add(s); return s; });
    const sombras = discos(120, texSombra, false, 0.012), clarao = discos(60, texLuz, true, 0.02), parts = particulas(260), vida = barras(60);
    cena.add(sombras.m, clarao.m, parts.m, ...vida.malhas);
    const marca = new T.Mesh(new T.PlaneGeometry(CEL - 0.2, PROF - 0.2), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.35, depthWrite: false }));
    marca.rotation.x = -PI / 2; marca.position.y = 0.03; marca.visible = false; cena.add(marca);

    return {
      lua, marca, sombras, clarao, parts, quarto, vida,
      cama(k, dormindo) { dorminhoco.visible = dormindo; coberta.visible = k > 0.02; coberta.scale.z = 0.6 * max(0.02, k); },
      zzz(v) { sono = v; }, escuro(v) { luzes = v; },
      dia(k) { claro = k; lua.color.copy(NOITE.lua).lerp(DIA.lua, k); lua.intensity = 1.15 + 1.9 * k; ceu.color.copy(NOITE.ceu).lerp(DIA.ceu, k); ceu.groundColor.copy(NOITE.chao).lerp(DIA.chao, k); ceu.intensity = 0.9 + 1.0 * k; contra.intensity = 1.6 * (1 - k); cena.background.copy(NOITE.fundo).lerp(DIA.fundo, k); quarto.material.color.set(tom).lerp(CLARO, k); },
      clima(k) {
        for (let l = 0, i = 0; l < L.LINHAS; l++) for (let c = 0; c < L.COLUNAS; c++, i++) tapete.setColorAt(i, COR.set(k.tapete[(l + c) % 2 ? 0 : 1]));
        tapete.instanceColor.needsUpdate = true; armario.color.set(k.armario); quarto.material.color.set(tom = k.parede);
      },
      vive(agora, abajures, dt) {
        if (!claro) { lua.intensity = 1.15 * luzes; ceu.intensity = 0.9 * luzes; contra.intensity = 1.6 * luzes; }
        const alvo = (abajures ? 9 + abajures * 5.2 : 0) * (1 - claro);
        for (const p of quentes) p.intensity += (alvo - p.intensity) * min(1, dt * 3);
        armario.intensity = (55 + sin(agora * 1.7) * 9 + sin(agora * 4.3) * 4) * (1 - claro);
        for (const s of zzz) { const t = (agora * 0.28 + s.userData.i / 3) % 1; s.position.set(-10.9 - t * 1.3, 2.2 + t * 1.3, -2.2 - t * 1.2 + sin(agora * 2 + s.userData.i) * 0.08); s.scale.setScalar(0.35 + t * 0.5); s.visible = sono; s.material.opacity = min(1, t * 5, (1 - t) * 3); }
      },
    };
  }

  // halo e alvo do toque são os mesmos para todas as estrelas
  const matHalo = new T.SpriteMaterial({ map: texLuz, color: '#ffc23a', blending: T.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }), geoAlvo = new T.SphereGeometry(1.15, 8, 6), matAlvo = new T.MeshBasicMaterial({ visible: false });
  function estrela() {
    const g = new T.Group(), corpo = monta('estrela'); corpo.scale.setScalar(1.15); corpo.castShadow = false; corpo.material.userData.u.uBrilho.value = 1.5;
    const halo = new T.Sprite(matHalo); halo.scale.setScalar(2.8);
    const alvo = new T.Mesh(geoAlvo, matAlvo);
    g.add(corpo, halo, alvo); g.userData = { corpo, alvo }; return g;
  }

  // retratos para as cartas e a tela de noites, feitos com o próprio renderer antes do jogo começar
  function fotos(r, lista) {
    const c = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 0.1, 50), out = {}, d = new T.DirectionalLight('#fff', 2.6), k = new T.DirectionalLight('#a78bff', 1.6);
    d.position.set(-2, 5, 6); k.position.set(4, 3, -5); c.add(d, k, new T.HemisphereLight('#fff', '#8a78e8', 1.5));
    r.setPixelRatio(1); r.setSize(220, 220, false); r.setClearColor(0, 0);
    for (const [nome, chave, giro, coroa] of lista) {
      const g = monta(nome); g.rotation.y = giro; if (coroa) poeCoroa(g); c.add(g);
      const b = geo(nome).boundingBox, h = max(b.max.y + (coroa ? 0.5 : 0), 2.2, nome.startsWith('urso') ? 3.1 : 0); cam.position.set(0, h * 0.75, h * 2.75); cam.lookAt(0, h * 0.5, 0);
      r.render(c, cam); out[chave] = r.domElement.toDataURL(); c.remove(g);
    }
    return out;
  }
  function poeCoroa(g) { const k = monta('coroa'); k.position.set(0, geo(g.userData.nome).boundingBox.max.y - 0.12, 0); k.rotation.x = -0.06; k.scale.setScalar(1.15); g.add(k); return g; }

  window.Cenario = { monta, montaCena, estrela, fotos, poeCoroa, noNivel, geo, CEL, PROF, wx, wz };
})();
