/* Cenário 3D: o kit de peças que o tema usa (K), o quintal, a casa, a horta dos tomates,
 * a estrela de energia e as fotinhos das cartas. Tudo feito por código, sem arquivo de arte. */
'use strict';
(function () {
  const T = window.THREE, L = window.Logica;
  const { sin, cos, PI, random, max } = Math;
  const CEL = 2.0, PROF = 2.2;                           // tamanho de um quadrado do quintal (x, z)
  const wx = c => (c - (L.COLUNAS - 1) / 2) * CEL;       // coluna → x do mundo
  const wz = l => (l - (L.LINHAS - 1) / 2) * PROF;       // linha → z do mundo
  const entre = (a, b) => a + random() * (b - a);

  // ---------- kit de peças ----------
  const GEO = { bola: new T.SphereGeometry(1, 18, 12) };
  const cache = {};
  const geo = (k, f) => cache[k] || (cache[k] = f());
  function mat(cor, o = {}) {
    const op = o.opaco != null ? o.opaco : o.opacidade != null ? o.opacidade : 1;
    return new T.MeshStandardMaterial({
      color: cor, roughness: o.brilhoso ? 0.32 : 0.72, metalness: 0,
      emissive: o.brilho ? cor : '#000', emissiveIntensity: o.brilho || 0,
      transparent: op < 1, opacity: op, depthWrite: op >= 1,
    });
  }
  function malha(g, cor, pos = [0, 0, 0], rot, esc, o = {}) {
    const m = new T.Mesh(g, mat(cor, o));
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (esc) m.scale.set(...esc);
    m.castShadow = m.receiveShadow = !(o.opaco < 1);
    if (o.nome) m.name = o.nome;
    return m;
  }
  const K = {
    grupo(nome) { const g = new T.Group(); if (nome) g.name = nome; return g; },
    bola: (r, cor, pos, esc = [1, 1, 1], o, rot) => malha(GEO.bola, cor, pos, rot, esc.map(s => s * r), o || {}),
    cano: (rt, rb, h, cor, pos, rot, opac = 1, o = {}) => malha(geo(`c${rt},${rb},${h}`, () => new T.CylinderGeometry(rt, rb, h, 14)), cor, pos, rot, null, { ...o, opacidade: opac }),
    caixa: (w, h, d, cor, pos, rot, o) => malha(geo(`x${w},${h},${d}`, () => caixaRedonda(w, h, d, Math.min(w, h, d) * 0.22)), cor, pos, rot, null, o),
    cone: (r, h, cor, pos, rot, o) => malha(geo(`k${r},${h}`, () => new T.ConeGeometry(r, h, 12)), cor, pos, rot, null, o),
    // dois olhos na frente de uma cabeça de raio rc, na altura y
    olhos(rc, y, _cor, o = {}) {
      const g = K.grupo(), t = o.escala ? 0.22 * o.escala : 0.09, dx = rc * 0.36, z = Math.sqrt(rc * rc - dx * dx) * 0.93;
      for (const s of [-1, 1]) {
        g.add(K.bola(t, '#fff', [s * dx, y, z], [1, 1.15, 0.6]));
        g.add(K.bola(t * 0.55, '#1a1110', [s * dx + s * t * 0.1, y - t * 0.1, z + t * 0.4], [1, 1.1, 0.6]));
        g.add(K.bola(t * 0.18, '#fff', [s * dx - t * 0.15, y + t * 0.15, z + t * 0.62]));
        if (o.bravo) g.add(K.caixa(t * 1.6, t * 0.35, t * 0.4, '#3a0c09', [s * dx, y + t * 1.15, z + t * 0.2], [0, 0, s * 0.45]));
      }
      return g;
    },
  };
  // caixa de cantos redondos com o tamanho exato w × h × d (o chanfro cresce para fora, então o desenho começa menor)
  function caixaRedonda(w, h, d, r) {
    const a = w / 2 - r, b = h / 2 - r, s = new T.Shape();
    s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.lineTo(-a, -b);
    return new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelSize: r, bevelThickness: r, bevelSegments: 3 }).center();
  }

  // ---------- desempenho: juntar pecinhas ----------
  // Cada pecinha é um desenho por quadro (e outro para a sombra). funde() junta as peças comuns de cada
  // grupo numa malha só, com a cor guardada em cada vértice. Ficam separadas: as partes com nome
  // (animadas), as transparentes e as que brilham.
  const especial = m => m.isInstancedMesh || m.name || m.material.transparent || m.material.emissiveIntensity > 0;
  function funde(raiz) {
    raiz.updateMatrixWorld(true);
    const junta = g => {
      const baldes = {}, tira = [], inv = new T.Matrix4().copy(g.matrixWorld).invert();
      const anda = no => {
        for (const f of no.children) {
          if (f.isMesh) {
            if (especial(f)) continue;
            const k = (f.material.roughness < 0.5 ? 'brilha' : 'fosco') + (f.castShadow ? '+sombra' : '');
            (baldes[k] = baldes[k] || []).push({ g: f.geometry, m: new T.Matrix4().multiplyMatrices(inv, f.matrixWorld), c: f.material.color, rec: f.receiveShadow });
            tira.push(f);
          } else if (f.name) junta(f); else anda(f);
        }
      };
      anda(g);
      for (const f of tira) f.parent.remove(f);
      for (const [k, pecas] of Object.entries(baldes)) {
        const m = new T.Mesh(juntaGeo(pecas), new T.MeshStandardMaterial({ vertexColors: true, roughness: k.startsWith('brilha') ? 0.32 : 0.72 }));
        m.castShadow = k.endsWith('+sombra'); m.receiveShadow = pecas.some(p => p.rec);
        g.add(m);
      }
    };
    junta(raiz);
    return raiz;
  }
  function juntaGeo(pecas) {
    let n = 0;
    const gs = pecas.map(p => { const g = (p.g.index ? p.g.toNonIndexed() : p.g.clone()).applyMatrix4(p.m); n += g.attributes.position.count; return g; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cor = new Float32Array(n * 3);
    let o = 0;
    gs.forEach((g, i) => {
      const k = g.attributes.position.count, c = pecas[i].c;
      pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
      for (let j = 0; j < k; j++) { cor[(o + j) * 3] = c.r; cor[(o + j) * 3 + 1] = c.g; cor[(o + j) * 3 + 2] = c.b; }
      o += k; g.dispose();
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    g.setAttribute('color', new T.BufferAttribute(cor, 3));
    return g;
  }

  // monta um boneco do tema: o 1º de cada tipo é fundido e vira molde; os outros são cópias
  // (mesma geometria, materiais próprios para cada um poder piscar quando apanha)
  const moldes = new Map();
  function monta(fn) {
    if (!moldes.has(fn)) moldes.set(fn, funde(fn(K)));
    const g = moldes.get(fn).clone(true), mats = [];
    g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); mats.push(o.material); } });
    g.userData.mats = mats;
    return g;
  }

  // ---------- estrela de energia ----------
  let brilhoTex;
  function texBrilho() {
    if (brilhoTex) return brilhoTex;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, '#fff8c8ff'); gr.addColorStop(0.3, '#ffd23f99'); gr.addColorStop(1, '#ffd23f00');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    return (brilhoTex = new T.CanvasTexture(c));
  }
  function estrela(cor = '#ffd23f') {
    const s = new T.Shape();
    for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, r = i % 2 ? 0.32 : 0.75; i ? s.lineTo(cos(a) * r, sin(a) * r) : s.moveTo(cos(a) * r, sin(a) * r); }
    const g = K.grupo('gota');
    const corpo = new T.Mesh(geo('estrela', () => new T.ExtrudeGeometry(s, { depth: 0.18, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2 }).center()),
      new T.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 0.75, roughness: 0.3 }));
    corpo.castShadow = true; corpo.name = 'corpo';
    const halo = new T.Sprite(new T.SpriteMaterial({ map: texBrilho(), blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
    halo.scale.set(3.4, 3.4, 1);
    const alvo = new T.Mesh(geo('alvo', () => new T.SphereGeometry(1.25, 8, 6)), new T.MeshBasicMaterial({ visible: false }));
    g.add(corpo, halo, alvo);
    g.userData.alvo = alvo;
    return g;
  }

  // ---------- o mundo ----------
  function montaCena(cena) {
    cena.background = new T.Color('#a6dcf6');
    cena.fog = new T.Fog('#a6dcf6', 48, 95);
    cena.add(new T.HemisphereLight('#fff7e6', '#4f7d33', 1.05));
    const sol = new T.DirectionalLight('#fff0d0', 2.6);
    sol.position.set(-9, 22, 12); sol.target.position.set(0, 0, 0);
    sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -24, right: 24, top: 16, bottom: -16, near: 1, far: 60 });
    sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03;
    cena.add(sol, sol.target);

    const W = L.COLUNAS * CEL, D = L.LINHAS * PROF;
    const est = new T.Group();                          // tudo que não se mexe: é fundido no fim
    // chão de grama em volta
    const chao = new T.Mesh(new T.PlaneGeometry(140, 90), new T.MeshStandardMaterial({ color: '#6db34a', roughness: 1 }));
    chao.rotation.x = -PI / 2; chao.position.y = -0.32; chao.receiveShadow = true; est.add(chao);
    // canteiro: base de terra + quadrados de grama xadrez
    const base = K.caixa(W + 0.9, 0.7, D + 0.9, '#8a5a35', [0, -0.42, 0]); est.add(base);
    const casas = [];
    for (let l = 0; l < L.LINHAS; l++) for (let c = 0; c < L.COLUNAS; c++) {
      const claro = (l + c) % 2 === 0;
      const q = K.caixa(CEL - 0.1, 0.32, PROF - 0.1, claro ? '#7fd04f' : '#66b93d', [wx(c), -0.16, wz(l)]);
      q.material.color.offsetHSL(0, 0, (l % 2 ? -0.02 : 0.01) + entre(-0.01, 0.01));
      q.castShadow = false; est.add(q); casas.push(q);
    }
    // tufinhos de grama nos quadrados
    const tufoGeo = new T.ConeGeometry(0.05, 0.28, 4), tufoMat = new T.MeshStandardMaterial({ color: '#5aa83f', roughness: 1 });
    const tufos = new T.InstancedMesh(tufoGeo, tufoMat, 900), m4 = new T.Matrix4(), q4 = new T.Quaternion();
    for (let i = 0; i < 900; i++) {
      const dentro = i < 420;
      const x = dentro ? entre(-W / 2, W / 2) : entre(-30, 30), z = dentro ? entre(-D / 2, D / 2) : entre(-22, 20);
      if (!dentro && Math.abs(x) < W / 2 + 0.6 && Math.abs(z) < D / 2 + 0.6) { m4.makeScale(0, 0, 0); tufos.setMatrixAt(i, m4); continue; }
      q4.setFromEuler(new T.Euler(entre(-0.3, 0.3), entre(0, 6), entre(-0.3, 0.3)));
      m4.compose(new T.Vector3(x, dentro ? 0.1 : -0.2, z), q4, new T.Vector3(1, entre(0.6, 1.4), 1));
      tufos.setMatrixAt(i, m4);
    }
    est.add(tufos);

    // cerquinha branca no fundo
    const zc = -D / 2 - 1.5;
    for (let x = -W / 2 - 1; x <= W / 2 + 1.01; x += 0.9) {
      est.add(K.caixa(0.32, 1.5, 0.14, '#fbf6ea', [x, 0.4, zc]));
      est.add(K.cone(0.23, 0.3, '#fbf6ea', [x, 1.28, zc], [0, PI / 4, 0]));
    }
    est.add(K.caixa(W + 2.4, 0.16, 0.1, '#e9e1cf', [0, 0.85, zc - 0.1]), K.caixa(W + 2.4, 0.16, 0.1, '#e9e1cf', [0, 0.1, zc - 0.1]));

    // árvores e arbustos atrás
    const arvore = (x, z, s = 1) => {
      est.add(K.cano(0.25 * s, 0.35 * s, 2.4 * s, '#7a4b2a', [x, 0.9 * s, z]));
      const v = ['#4f9a35', '#5fae40', '#3f8a2c'];
      for (let i = 0; i < 4; i++) est.add(K.bola(entre(1, 1.5) * s, v[i % 3], [x + entre(-0.9, 0.9) * s, (2.6 + entre(0, 1.2)) * s, z + entre(-0.6, 0.6) * s]));
    };
    [[-14, -10, 1.3], [-6, -11.5, 1], [3, -12, 1.4], [11, -10.5, 1.1], [18, -9, 1.2], [-20, -6, 1.2], [21, -2, 1]].forEach(a => arvore(...a));
    for (let x = -W / 2; x < W / 2; x += 2.6) est.add(K.bola(entre(0.7, 1), entre(0, 1) > 0.5 ? '#4f9a35' : '#5fae40', [x + entre(-0.4, 0.4), 0.1, zc - 1.2], [1.3, 0.9, 1]));
    // florzinhas na frente
    const cores = ['#ff8fb1', '#fff', '#ffd23f', '#b48cff'];
    for (let i = 0; i < 46; i++) {
      const x = entre(-W / 2 - 2, W / 2 + 2), z = D / 2 + entre(1.1, 3.2);
      est.add(K.cano(0.02, 0.02, 0.35, '#3f8a2c', [x, -0.15, z]));
      est.add(K.bola(0.13, cores[i % 4], [x, 0.05, z], [1, 0.6, 1]));
    }

    // a casa (à esquerda): é o que os tomates querem invadir
    const casa = K.grupo(), xc = -W / 2 - 4.6;
    casa.add(K.caixa(5.2, 4.2, D + 3, '#fff1d6', [0, 1.8, 0]));
    for (const s of [-1, 1]) casa.add(K.caixa(3.9, 0.35, D + 3.8, '#d6453c', [s * 1.45, 4.8, 0], [0, 0, -s * 0.72]));
    casa.add(K.caixa(0.5, 5.6, D + 3.3, '#b83a32', [0, 4.25, 0], [0, 0, 0], {}));
    casa.add(K.caixa(0.2, 2.5, 1.5, '#7a4b2a', [2.62, 1.0, 0]));                       // porta
    casa.add(K.bola(0.08, '#ffd23f', [2.75, 1.0, 0.5]));
    for (const z of [-D / 2 + 0.6, -2.4, 2.4, D / 2 - 0.6]) {
      casa.add(K.caixa(0.16, 1.1, 1.2, '#8fd3ff', [2.62, 2.2, z], null, { brilhoso: true }));
      casa.add(K.caixa(0.22, 1.3, 0.12, '#fff', [2.66, 2.2, z]));
    }
    casa.add(K.caixa(1.4, 0.3, 2.6, '#c9b08a', [3.1, -0.15, 0]));                      // degrau
    casa.add(K.caixa(0.7, 1.2, 0.7, '#a84a3a', [-1.2, 5.6, -2]));                       // chaminé
    casa.position.set(xc, 0, 0); est.add(casa);

    // a horta dos tomates (à direita): de onde eles saem
    const xh = W / 2 + 2.6;
    est.add(K.caixa(4.2, 0.5, D + 4, '#7a4f2c', [xh + 1.6, -0.3, 0]));
    for (let l = 0; l < L.LINHAS; l++) {
      const z = wz(l);
      est.add(K.caixa(3.4, 0.35, 0.9, '#6b4226', [xh + 1.8, -0.05, z + 0.85]));
      est.add(K.cano(0.05, 0.05, 2.2, '#c9a06a', [xh + 2.8, 1, z + 0.85]));
      for (let i = 0; i < 3; i++) est.add(K.bola(0.45, '#4f9a35', [xh + 2.8 + entre(-0.3, 0.3), 0.6 + i * 0.5, z + 0.85 + entre(-0.2, 0.2)]));
      est.add(K.bola(0.18, '#e8322b', [xh + 2.55, 1.1, z + 1.15], [1, 1, 1], { brilhoso: true }));
    }
    // placa de perigo
    est.add(K.cano(0.08, 0.08, 1.8, '#7a4b2a', [xh + 0.4, 0.6, -D / 2 - 0.9]));
    est.add(K.caixa(1.5, 0.9, 0.12, '#ffe08a', [xh + 0.4, 1.45, -D / 2 - 0.85], [0, -0.3, 0.05]));
    est.add(K.bola(0.22, '#e8322b', [xh + 0.4, 1.45, -D / 2 - 0.75], [1, 1, 0.4], { brilhoso: true }));

    funde(est); cena.add(est);

    // marcador do quadrado sob o mouse
    const marca = new T.Mesh(new T.PlaneGeometry(CEL - 0.2, PROF - 0.2), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.35, depthWrite: false }));
    marca.rotation.x = -PI / 2; marca.position.y = 0.02; marca.visible = false; cena.add(marca);
    return { sol, marca, casas, W, D };
  }

  // fotinhos 3D dos bonecos, para as cartas
  function fotos(lista) {
    const r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    r.setSize(152, 152); r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping;
    const c = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 0.1, 60);
    c.add(new T.HemisphereLight('#fff', '#9a8a6a', 1.7));
    const d = new T.DirectionalLight('#fff', 2.2); d.position.set(3, 5, 6); c.add(d);
    const out = {};
    for (const [k, fn, giro] of lista) {
      const g = monta(fn); g.rotation.y = giro || 0.35; c.add(g);
      const b = new T.Box3().setFromObject(g), centro = b.getCenter(new T.Vector3()), tam = b.getSize(new T.Vector3());
      const h = max(tam.y, tam.x * 1.1);
      cam.position.set(centro.x + h * 0.3, centro.y + h * 0.25, centro.z + h * 2.35); cam.lookAt(centro);
      r.render(c, cam); out[k] = r.domElement.toDataURL(); c.remove(g);
    }
    r.dispose();
    return out;
  }

  window.Cenario = { K, monta, estrela, montaCena, fotos, CEL, PROF, wx, wz };
})();
