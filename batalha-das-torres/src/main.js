/* Batalha das Torres: desenho 3D (Three.js), toque, efeitos e telas. Regras ficam em logica.js. */
(function () {
  'use strict';
  const L = window.Logica, T = THREE;
  const COR = { 0: 0x7f8a97, 1: 0x3d8bfd, 2: 0xff5a5f, 3: 0xa855f7, 4: 0xf5b301 };
  const CSS = { 0: '#7f8a97', 1: '#3d8bfd', 2: '#ff5a5f', 3: '#a855f7', 4: '#f5b301' };
  const ESCURO = { 0: '#6b737c', 1: '#1f5fd1', 2: '#c93439', 3: '#7a2fc4', 4: '#c48a00' };
  const $ = id => document.getElementById(id);
  const ESC = 1.12, ESC_T = 1.5;                    // escala dos prédios e das tropas (a câmera agora enche a tela)
  const guarda = { le: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, poe: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem storage */ } } };
  const salvo = () => +(guarda.le('torrinhas.fase') || 0);
  const Loja = window.Loja;                           // app Android (apps/batalha-das-torres) ou site com o pagamento ligado (src/loja-site.js)
  const ehApp = !!(Loja && !Loja.web);                // no app, links para fora abrem no Android; no site, numa aba nova
  const travada = f => !!(Loja && Loja.travada(f));
  // ajudas: cada uma vale uma vez por mundo. Gasta só ao vencer a fase em que foi usada (perdeu ou recomeçou: volta)
  const estrelas = () => { try { return JSON.parse(guarda.le('torrinhas.estrelas') || '{}'); } catch (e) { return {}; } };
  const gastas = () => { try { return JSON.parse(guarda.le('torrinhas.ajudas') || '{}'); } catch (e) { return {}; } };
  const sobram = f => L.sobram(gastas(), Biomas.bloco(f));
  const gasta = (f, usadas) => { if (usadas.length) guarda.poe('torrinhas.ajudas', JSON.stringify(L.anotaGastas(gastas(), Biomas.bloco(f), usadas))); };
  const timers = [];                                  // timeouts do fim de partida (cancelados ao recomeçar)
  // progresso na nuvem (comum/nuvem.js): quem entrou na conta continua de onde parou em qualquer aparelho
  const N = window.Nuvem, ULTIMA = L.FASES.length - 1;
  const nuvem = N && Loja && Loja.sb ? N.cria({ sb: Loja.sb, jogo: 'batalha',
    le: () => ({ fase: salvo(), estrelas: estrelas(), ajudas: gastas(), zerou: guarda.le('torrinhas.zerou') === '1' }),
    poe: d => { guarda.poe('torrinhas.fase', d.fase); guarda.poe('torrinhas.estrelas', JSON.stringify(d.estrelas)); guarda.poe('torrinhas.ajudas', JSON.stringify(d.ajudas)); if (d.zerou) guarda.poe('torrinhas.zerou', '1'); },
    junta: (a, b, tudo) => ({ fase: tudo ? ULTIMA : Math.min(ULTIMA, N.maior(a.fase, b.fase)), estrelas: N.melhores(a.estrelas, b.estrelas),
      ajudas: N.maior(b.fase) > a.fase ? b.ajudas || {} : a.ajudas, zerou: !!(a.zerou || b.zerou) }),
  }) : null;
  if (nuvem) {
    const poe0 = guarda.poe;
    guarda.poe = (k, v) => { poe0(k, v); if (k !== 'torrinhas.som') nuvem.mudou(); };
    nuvem.aoMudar(() => { if (!$('menu').hidden) menu(); });
  }
  const limpaTimers = () => { while (timers.length) clearTimeout(timers.pop()); };
  function libera(g) {                                // devolve geometrias, materiais e texturas à GPU
    g.traverse(o => {
      if (o.isInstancedMesh && o.parent !== cena) o.dispose();
      if (o.geometry && !o.geometry.userData.fixa) o.geometry.dispose();
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of ms) { if (m.userData && m.userData.fixa) continue; if (m.map && !m.map.userData.fixa) m.map.dispose(); m.dispose(); }
    });
  }

  // ---------- cena ----------
  const canvas = $('c');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const cena = new T.Scene();
  cena.background = new T.Color(0x1d8fa8);
  cena.fog = new T.Fog(0x1d8fa8, 30, 60);
  const cam = new T.PerspectiveCamera(34, 1, 0.1, 200);
  const hemi = new T.HemisphereLight(0xfff3dc, 0x3e7f88, 0.85); cena.add(hemi);
  const sol = new T.DirectionalLight(0xfff4e0, 2.7);
  sol.position.set(-6, 14, 8); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -10, right: 10, top: 12, bottom: -12, near: 1, far: 40 });
  sol.shadow.bias = -0.0008; sol.shadow.normalBias = 0.02;
  cena.add(sol);

  const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true, ...o });
  const M = {
    pedra: mat(0xd8cfbd), parede: mat(0xfbf3e4), escuro: mat(0x2e3442), madeira: mat(0xb07a4c), grama: mat(0xffffff),
    terra: mat(0xffffff), areia: mat(0xffffff), folha: mat(0x3f9d45), folha2: mat(0x62b84a), rocha: mat(0xb9b4ad), pele: mat(0xffd9b3), tinta: mat(0xffc928),
    folha3: mat(0x2f8a3a), neve: mat(0xffffff), janela: mat(0x2e3442), brilho: mat(0x6aff9a, { emissive: 0x6aff9a, emissiveIntensity: 1.4 }),
    dono: {}, donoClaro: {},
  };
  const fixa = m => { m.userData.fixa = true; return m; };
  for (const k in COR) { M.dono[k] = mat(COR[k], { side: T.DoubleSide }); M.donoClaro[k] = mat(new T.Color(COR[k]).lerp(new T.Color(0xffffff), 0.35)); }

  // ---------- texturas desenhadas no código (sem arquivos) ----------
  function textura(w, h, desenha, rep = [1, 1]) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
    let sd = 99; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    desenha(x, r, w, h);
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8;
    return t;
  }
  const TX = {
    grama: textura(512, 512, (x, r, w, h) => {
      x.fillStyle = '#5fb340'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) { x.fillStyle = r() < 0.5 ? 'rgba(80,160,50,.55)' : 'rgba(120,200,80,.45)'; x.beginPath(); x.ellipse(r() * w, r() * h, 20 + r() * 50, 12 + r() * 30, r() * 3, 0, 7); x.fill(); }
      for (let i = 0; i < 5000; i++) { const a = r() * w, b = r() * h, l = 3 + r() * 6; x.strokeStyle = ['#4a9a33', '#76c752', '#3f8a2c', '#8fd468'][(r() * 4) | 0]; x.lineWidth = 1.4; x.beginPath(); x.moveTo(a, b); x.lineTo(a + (r() - 0.5) * 3, b - l); x.stroke(); }
      for (let i = 0; i < 120; i++) { x.fillStyle = ['#fff6a8', '#ffffff', '#ffb3c7'][(r() * 3) | 0]; x.beginPath(); x.arc(r() * w, r() * h, 1.8, 0, 7); x.fill(); }
    }, [0.22, 0.22]),
    terra: textura(256, 256, (x, r, w, h) => {
      const cores = ['#a8693c', '#bb7a47', '#93592f', '#c98c58'];
      for (let y = 0; y < h; y += 16) { x.fillStyle = cores[(y / 16) % 4]; x.fillRect(0, y, w, 16); }
      for (let i = 0; i < 260; i++) { x.fillStyle = r() < 0.5 ? 'rgba(60,30,10,.35)' : 'rgba(255,220,180,.25)'; x.beginPath(); x.ellipse(r() * w, r() * h, 2 + r() * 5, 1.5 + r() * 3, 0, 0, 7); x.fill(); }
    }, [0.5, 0.5]),
    areia: textura(256, 256, (x, r, w, h) => {
      x.fillStyle = '#f1d496'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 2500; i++) { x.fillStyle = r() < 0.5 ? 'rgba(190,150,90,.35)' : 'rgba(255,250,230,.5)'; x.fillRect(r() * w, r() * h, 1.5, 1.5); }
    }, [0.3, 0.3]),
    tijolo: textura(256, 256, (x, r, w, h) => {
      x.fillStyle = '#b9b0a0'; x.fillRect(0, 0, w, h);
      const bh = 32, bw = 64;
      for (let y = 0, l = 0; y < h; y += bh, l++) for (let k = -1; k < w / bw + 1; k++) {
        const g = 225 + r() * 30 | 0; x.fillStyle = 'rgb(' + g + ',' + (g - 6) + ',' + (g - 16) + ')';
        x.fillRect(k * bw + (l % 2) * bw / 2 + 3, y + 3, bw - 6, bh - 6);
        x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(k * bw + (l % 2) * bw / 2 + 3, y + 3, bw - 6, 3);
      }
    }, [3, 2]),
    telha: textura(256, 256, (x, r, w, h) => {
      x.fillStyle = '#d9d9d9'; x.fillRect(0, 0, w, h);
      for (let y = 0, l = 0; y < h + 32; y += 28, l++) for (let k = -1; k < 10; k++) {
        const cx = k * 32 + (l % 2) * 16; const tg = 232 + r() * 23 | 0; x.fillStyle = 'rgb(' + tg + ',' + tg + ',' + tg + ')';
        x.beginPath(); x.arc(cx, y, 16, 0, Math.PI); x.fill(); x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 3; x.stroke();
      }
    }, [3, 2]),
    madeira: textura(128, 128, (x, r, w, h) => {
      x.fillStyle = '#e8cfae'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(120,70,30,.35)'; x.lineWidth = 1 + r() * 2; x.beginPath(); const a = r() * w; x.moveTo(a, 0); x.bezierCurveTo(a + 6, h / 3, a - 6, h * 2 / 3, a, h); x.stroke(); }
    }),
  };
  for (const k in TX) TX[k].userData.fixa = true;
  M.grama.map = TX.grama; M.terra.map = TX.terra; M.areia.map = TX.areia; M.parede.map = TX.tijolo; M.pedra.map = TX.tijolo; M.madeira.map = TX.madeira;
  for (const k in M.dono) M.dono[k].map = TX.telha;
  for (const k in M) { if (M[k].isMaterial) fixa(M[k]); else for (const d in M[k]) fixa(M[k][d]); }
  // mar: água rasa turquesa perto da ilha, espuma batendo na praia, reflexos e mar fundo longe (tudo no shader)
  const AGUA = { raso: new T.Color(0x5fe0d2), fundo: new T.Color(0x0f7f9c), longe: new T.Color(0x1d8fa8) };
  const marG = new T.PlaneGeometry(120, 120, 60, 60); marG.rotateX(-Math.PI / 2);
  const marM = new T.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uRaso: { value: AGUA.raso }, uFundo: { value: AGUA.fundo }, uLonge: { value: AGUA.longe }, uModo: { value: 0 }, uEsp: { value: 1 } },
    vertexShader: `uniform float uT; varying vec2 vP;
      void main(){ vec3 q = position; vP = q.xz;
        q.y += sin(q.x * 0.5 + uT * 1.1) * 0.07 + cos(q.z * 0.6 + uT * 0.9) * 0.07;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0); }`,
    fragmentShader: `uniform float uT, uModo, uEsp; uniform vec3 uRaso, uFundo, uLonge; varying vec2 vP;
      float sdRR(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
      void main(){
        float d = sdRR(vP, vec2(6.5, 9.0), 2.8);                         // distância até a praia
        vec3 c = mix(uRaso, uFundo, smoothstep(0.0, 5.5, d));
        float cau = sin(vP.x * 2.3 + uT * 1.3) * sin(vP.y * 1.9 - uT * 1.1) + sin((vP.x + vP.y) * 1.4 + uT * 0.8) * 0.6;
        c += vec3(0.10, 0.16, 0.14) * smoothstep(0.7, 1.5, cau) * (1.0 - smoothstep(0.0, 5.0, d));   // luz no fundo do raso
        float onda = smoothstep(0.82, 1.0, sin(d * 5.0 - uT * 2.0)) * (1.0 - smoothstep(0.2, 2.6, d));
        float praia = 1.0 - smoothstep(0.0, 0.45 + 0.12 * sin(uT * 1.7 + vP.x * 0.8 + vP.y * 0.5), d);
        c = mix(c, vec3(1.0), clamp(onda * 0.7 + praia * 0.9, 0.0, 1.0) * uEsp);
        float lis = sin(dot(vP, vec2(0.9, 0.45)) * 1.6 + uT * 0.7) + sin(dot(vP, vec2(-0.35, 0.95)) * 2.1 - uT * 0.5);
        c += vec3(0.05, 0.07, 0.08) * smoothstep(1.2, 1.9, lis) * smoothstep(1.5, 5.0, d);   // faixas de luz no mar aberto
        float br = sin(dot(vP, vec2(1.7, 0.6)) * 4.3 + uT * 2.1) * sin(dot(vP, vec2(-0.8, 1.5)) * 5.1 - uT * 1.7) * sin(vP.x * 1.3 - vP.y * 0.9 + uT * 0.6);
        c += pow(max(br, 0.0), 14.0) * 0.45 * smoothstep(2.0, 7.0, d);    // brilhinhos soltos
        if (uModo > 0.5 && uModo < 1.5) {                                // gelo: placas soltas boiando
          float pl = sin(vP.x * 2.9 + sin(vP.y * 1.7) * 1.5) * sin(vP.y * 2.3 + sin(vP.x * 1.3) * 1.5) + sin(vP.x * 5.3 - vP.y * 4.1) * 0.15;
          float placa = smoothstep(0.62, 0.68, pl) * smoothstep(0.8, 2.0, d) * (1.0 - smoothstep(6.0, 11.0, d));
          c = mix(c, vec3(0.9, 0.95, 1.0), placa * 0.9);
        }
        if (uModo > 1.5 && uModo < 2.5) {                                // lava: crosta escura com veios acesos que escorrem
          vec2 w = vP + vec2(sin(vP.y * 0.9 + uT * 0.2), cos(vP.x * 0.8 - uT * 0.15)) * 1.3;
          float f = sin(w.x * 2.2 + sin(w.y * 1.7) * 2.2 + uT * 0.3) * sin(w.y * 2.6 + sin(w.x * 1.3) * 2.2 - uT * 0.25);
          float g2 = sin(vP.x * 3.1 - uT * 0.5 + vP.y * 0.7) * sin(vP.y * 2.7 + uT * 0.4);
          vec3 brasa = mix(vec3(0.9, 0.18, 0.01), vec3(1.0, 0.55, 0.1), smoothstep(0.0, 0.06, 0.06 - abs(f)));
          float veio = 1.0 - smoothstep(0.015, 0.07, abs(f) + abs(g2) * 0.04);
          float calor = 0.5 + 0.5 * sin(vP.x * 0.6 + vP.y * 0.4 + uT * 0.5);
          c = mix(vec3(0.018, 0.008, 0.006) + vec3(0.05, 0.008, 0.0) * calor, brasa, veio * (0.5 + 0.5 * calor));
          c = mix(c, vec3(1.0, 0.35, 0.05), 1.0 - smoothstep(0.0, 0.45, d));
        }
        if (uModo > 2.5) {                                               // nuvens: chumaços brancos passando devagar
          float nv = sin(vP.x * 0.7 + uT * 0.15) * sin(vP.y * 0.6 - uT * 0.1) + sin((vP.x - vP.y) * 0.9 + uT * 0.12) * 0.7 + sin(vP.x * 2.1 + vP.y * 1.7 + uT * 0.2) * 0.25;
          c = mix(uFundo, vec3(1.0), smoothstep(0.15, 1.1, nv));
        }
        c = mix(c, uLonge, smoothstep(18.0, 40.0, length(vP)));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mar = new T.Mesh(marG, marM); mar.position.y = -0.9; cena.add(mar);
  function ondas(t) { marM.uniforms.uT.value = t; }

  // ---------- ambientes (um por bloco de 10 fases; ver src/biomas.js) ----------
  const TX0 = { ...TX }, M0 = {}, cacheTX = {};
  for (const k in M) if (M[k].isMaterial) M0[k] = M[k].color.getHex();
  let TX_LAVA = null, biomaAtual = Biomas.BIOMAS[0];
  function aplicaBioma(b) {
    biomaAtual = b;
    const v = (k, d) => b[k] ?? d;
    cena.background.setHex(v('fundo', 0x1d8fa8)); cena.fog.color.setHex(v('fundo', 0x1d8fa8));
    hemi.color.setHex(v('ceu', 0xfff3dc)); hemi.groundColor.setHex(v('chaoLuz', 0x3e7f88)); hemi.intensity = hemi.userData.base = v('amb', 0.85);
    sol.color.setHex(v('sol', 0xfff4e0)); sol.intensity = v('solI', 2.7); sol.position.set(...v('solP', [-6, 14, 8]));
    renderer.toneMappingExposure = v('exp', 1.05);
    const U = marM.uniforms; U.uRaso.value.setHex(v('raso', 0x5fe0d2)); U.uFundo.value.setHex(v('mar', 0x0f7f9c)); U.uLonge.value.setHex(v('fundo', 0x1d8fa8));
    U.uModo.value = v('modo', 0); U.uEsp.value = v('espuma', 1);
    for (const k in M0) M[k].color.setHex((b.m && b.m[k]) ?? M0[k]);
    const tx = k => {
      if (!b.tx || !b.tx[k]) return TX0[k];
      if (!cacheTX[b.id + k]) { cacheTX[b.id + k] = textura(...b.tx[k]); cacheTX[b.id + k].userData.fixa = true; }
      return cacheTX[b.id + k];
    };
    M.grama.map = tx('grama'); M.terra.map = tx('terra'); M.areia.map = tx('areia'); M.parede.map = M.pedra.map = tx('tijolo'); M.madeira.map = tx('madeira');
    for (const k in M.dono) M.dono[k].map = tx('telha');
    const [jc, ji] = b.janela || [0x000000, 0]; M.janela.emissive.setHex(jc); M.janela.emissiveIntensity = ji;   // janelas acesas à noite
    M.brilho.color.setHex(b.brilho || 0x6aff9a); M.brilho.emissive.setHex(b.brilho || 0x6aff9a);
    if (b.lavaPedra && !TX_LAVA) {                                            // rachaduras acesas nas paredes de pedra
      TX_LAVA = textura(256, 256, (x, r, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ff7a2a'; x.lineCap = 'round';
        for (let i = 0; i < 9; i++) { let a = r() * w, c = r() * h; x.lineWidth = 1.5 + r() * 2; x.beginPath(); x.moveTo(a, c); for (let s = 0; s < 5; s++) { a += (r() - 0.5) * 50; c += r() * 40; x.lineTo(a, c); } x.stroke(); } }, [3, 2]);
      TX_LAVA.userData.fixa = true;
    }
    for (const mt of [M.pedra, M.parede]) { mt.emissiveMap = b.lavaPedra ? TX_LAVA : null; mt.emissive.setHex(b.lavaPedra ? 0xff6a2a : 0x000000); mt.emissiveIntensity = 0.8; mt.needsUpdate = true; }
    for (const k in M) if (M[k].isMaterial) M[k].needsUpdate = true; else for (const d in M[k]) M[k][d].needsUpdate = true;
    semeiaClima(b.clima || null);
  }
  // clima: neve, chuva, brasas, folhas, pétalas, poeira ou vaga-lumes (partículas soltas sobre a ilha)
  const CLIMA_MAX = 500, climaP = new Float32Array(CLIMA_MAX * 3), climaV = new Float32Array(CLIMA_MAX * 3);
  const climaG = new T.BufferGeometry(); climaG.setAttribute('position', new T.BufferAttribute(climaP, 3));
  const TX_PONTO = textura(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  TX_PONTO.userData.fixa = true;
  const climaM = new T.PointsMaterial({ size: 0.1, map: TX_PONTO, transparent: true, depthWrite: false, color: 0xffffff });
  const clima = new T.Points(climaG, climaM); clima.frustumCulled = false; clima.renderOrder = 8; clima.visible = false; cena.add(clima);
  let climaCfg = null;
  function nasce(i, solto) {
    const t = climaCfg.tipo, j = i * 3, R = Math.random;
    climaP[j] = (R() - 0.5) * 15; climaP[j + 2] = (R() - 0.5) * 20;
    const cai = t === 'neve' || t === 'chuva' || t === 'folhas' || t === 'petalas';
    climaP[j + 1] = cai ? (solto ? R() * 9 : 9) : t === 'brasa' ? (solto ? R() * 6 : 0) : 0.2 + R() * 1.6;
    const vel = { neve: [0.25, -0.7], chuva: [-1.2, -11], folhas: [0.5, -0.8], petalas: [0.4, -0.55], brasa: [0.2, 1.1 + R() * 0.8], poeira: [0.9, 0.05], vagalume: [0.3, 0.1] }[t];
    climaV[j] = vel[0] * (0.6 + R() * 0.8) * (t === 'vagalume' ? (R() < 0.5 ? -1 : 1) : 1); climaV[j + 1] = vel[1] * (0.8 + R() * 0.4); climaV[j + 2] = (R() - 0.5) * 0.4;
  }
  function semeiaClima(c) {
    climaCfg = c; clima.visible = !!c; if (!c) return;
    climaG.setDrawRange(0, Math.min(CLIMA_MAX, c.n)); climaM.color.setHex(c.cor); climaM.size = c.tam;
    climaM.blending = c.tipo === 'vagalume' || c.tipo === 'brasa' ? T.AdditiveBlending : T.NormalBlending; climaM.needsUpdate = true;
    for (let i = 0; i < c.n; i++) nasce(i, true);
  }
  function animaClima(dt, t) {
    if (!climaCfg) return;
    const n = Math.min(CLIMA_MAX, climaCfg.n), tipo = climaCfg.tipo, balanca = tipo === 'folhas' || tipo === 'petalas' || tipo === 'neve';
    for (let i = 0; i < n; i++) {
      const j = i * 3;
      climaP[j] += (climaV[j] + (balanca ? Math.sin(t * 1.7 + i) * 0.5 : 0)) * dt; climaP[j + 1] += climaV[j + 1] * dt; climaP[j + 2] += (climaV[j + 2] + (tipo === 'vagalume' ? Math.cos(t + i * 1.3) * 0.4 : 0)) * dt;
      if (tipo === 'vagalume') climaP[j + 1] = 0.3 + 0.8 * (0.5 + 0.5 * Math.sin(t * 0.7 + i * 2.1)) + (i % 5) * 0.12;
      const y = climaP[j + 1];
      if (y < -0.2 || y > 7 || Math.abs(climaP[j]) > 8 || Math.abs(climaP[j + 2]) > 10.5) nasce(i, false);
    }
    climaM.opacity = tipo === 'vagalume' ? 0.55 + 0.45 * Math.sin(t * 2.3) : tipo === 'brasa' ? 0.75 + 0.25 * Math.sin(t * 9) : 0.9;
    climaG.attributes.position.needsUpdate = true;
    if (biomaAtual.raio) {                                                     // relâmpago: dois clarões curtos e trovão abafado (só com o jogo rodando)
      if (!rodando) { raioT = 0; hemi.intensity = hemi.userData.base; return; }
      if (raioT <= 0 && Math.random() < dt * 0.1) { raioT = 0.45; tom(55, 1.6, 'sine', 0.05, 0.35, 38, 0.25); }
      if (raioT > 0) { raioT -= dt; const on = raioT > 0.32 || (raioT > 0.12 && raioT < 0.2); hemi.intensity = hemi.userData.base + (on ? 2.6 : 0); }
    }
  }
  let raioT = 0;

  // ---------- ilha ----------
  let mundo = null;                                   // grupo de tudo que é da fase
  function retangulo(w, h, r) {
    const s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
  }
  function ilha(g, J) {
    const W = 11.4, H = 16.4;
    const topo = new T.ExtrudeGeometry(retangulo(W, H, 2.2), { depth: 1.3, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.18, bevelSegments: 2, curveSegments: 10 });
    topo.rotateX(-Math.PI / 2); topo.translate(0, -1.48, 0);
    const m = new T.Mesh(topo, [M.grama, M.terra]); m.receiveShadow = true; g.add(m);
    const praia = new T.Mesh(new T.ExtrudeGeometry(retangulo(W + 1.6, H + 1.6, 2.8), { depth: 0.4, bevelEnabled: false, curveSegments: 10 }), M.areia);
    praia.geometry.rotateX(-Math.PI / 2); praia.position.y = -1.05; praia.receiveShadow = true; g.add(praia);
    const esp = retangulo(W + 3.0, H + 3.0, 3.4); esp.holes.push(retangulo(W + 1.5, H + 1.5, 2.75));
    // pedras do mapa
    for (const r of J.pedras) {
      for (let i = 0; i < 4; i++) {
        const s = r.r * (0.45 + i * 0.12), a = i * 2.1;
        const pd = new T.Mesh(new T.DodecahedronGeometry(s, 0), M.rocha);
        pd.position.set(r.x + Math.cos(a) * r.r * 0.45 * (i ? 1 : 0), s * 0.55, r.z + Math.sin(a) * r.r * 0.45 * (i ? 1 : 0));
        pd.rotation.set(i, i * 2, 0); pd.castShadow = pd.receiveShadow = true; g.add(pd);
      }
    }
    // árvores e arbustos longe dos prédios e dos caminhos possíveis
    let s = 7 + J.f * 13, s0 = 11 + J.f * 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), r0 = () => ((s0 = (s0 * 48271) % 2147483647) / 2147483647);
    const P = J.predios, linhas = [];
    for (const a of P) for (const b of P) if (a.id < b.id && L.livre(J, a, b)) linhas.push([a, b]);
    const G = { tronco: new T.CylinderGeometry(0.06, 0.09, 0.35, 5), copa: new T.ConeGeometry(0.38, 0.8, 6), bola: new T.IcosahedronGeometry(0.28, 0),
      cone4: new T.ConeGeometry(1, 1, 4), cil: new T.CylinderGeometry(1, 1, 1, 7), semi: new T.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), pedra: new T.DodecahedronGeometry(1, 0) };
    // tufos de grama e flores (instanciados)
    const tufoG = new T.ConeGeometry(0.05, 0.2, 3), florG = new T.IcosahedronGeometry(0.045, 0);
    const tufos = new T.InstancedMesh(tufoG, M.folha2, 420), flores = new T.InstancedMesh(florG, new T.MeshStandardMaterial({ color: 0xffffff, flatShading: true }), 90);
    const mx = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), cf = new T.Color();
    let nt = 0, nf = 0;
    for (let i = 0; i < 900 && (nt < 420 || nf < 90); i++) {
      const x = (r0() - 0.5) * (W - 0.6), z = (r0() - 0.5) * (H - 0.6);
      if (P.some(p => Math.hypot(p.x - x, p.z - z) < 1.1)) continue;
      if (r0() < 0.82 && nt < 420) {
        for (let k = 0; k < 3 && nt < 420; k++) { e.set((r0() - 0.5) * 0.5, r0() * 6, (r0() - 0.5) * 0.5); q.setFromEuler(e); const sc = 0.7 + r0() * 0.7; mx.compose(new T.Vector3(x + (r0() - 0.5) * 0.12, 0.08 * sc, z + (r0() - 0.5) * 0.12), q, new T.Vector3(sc, sc, sc)); tufos.setMatrixAt(nt++, mx); }
      } else if (nf < 90) { mx.makeTranslation(x, 0.05, z); flores.setMatrixAt(nf, mx); flores.setColorAt(nf++, cf.setHex((biomaAtual.flores || [0xfff27a, 0xffffff, 0xff8fb1, 0xb8a4ff])[(r0() * 4) | 0])); }
    }
    tufos.count = nt; flores.count = nf; tufos.receiveShadow = true; g.add(tufos, flores);
    for (let n = 0, tent = 0; n < 34 && tent < 900; tent++) {
      const x = (rnd() - 0.5) * (W - 0.8), z = (rnd() - 0.5) * (H - 0.8);
      if (Math.abs(x) > W / 2 - 0.5 || Math.abs(z) > H / 2 - 0.5) continue;
      if (P.some(p => Math.hypot(p.x - x, p.z - z) < 1.5)) continue;
      if (J.pedras.some(r => Math.hypot(r.x - x, r.z - z) < r.r + 0.5)) continue;
      if (linhas.some(([a, b]) => L.distSeg(x, z, a.x, a.z, b.x, b.z) < 0.55)) continue;
      const arv = arvore(biomaAtual.arvore || 'normal', rnd, G); arv.position.set(x, 0, z);
      arv.traverse(o => { if (o.isMesh) o.castShadow = true; });
      arv.rotation.y = rnd() * 6; g.add(arv); n++;
    }
  }

  // árvores e enfeites de cada ambiente (geometrias da fase em G, liberadas junto com o mundo)
  function arvore(tipo, rnd, G) {
    const a = new T.Group(), k = 0.75 + rnd() * 0.5;
    const m = (geom, mt, x, y, z, sx, sy, sz, rx = 0, rz = 0) => { const o = new T.Mesh(geom, mt); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, 0, rz); a.add(o); return o; };
    const tronco = (h = 1) => m(G.tronco, M.madeira, 0, 0.17 * h, 0, 1, h, 1);
    if (tipo === 'cacto' && rnd() < 0.3) tipo = 'palmeira';                  // oásis de vez em quando
    if (tipo === 'morta' && rnd() < 0.45) tipo = 'cogumelo';
    if (tipo === 'pinheiro') {
      tronco();
      for (let i = 0; i < 3; i++) {
        const s = 1 - i * 0.24, y = 0.48 + i * 0.27;
        m(G.copa, M.folha, 0, y, 0, s, 0.72 * s + 0.2, s);
        if (biomaAtual.neveTeto) m(G.copa, M.neve, 0, y + 0.2 * s + 0.05, 0, s * 0.55, (0.72 * s + 0.2) * 0.5, s * 0.55);
      }
    } else if (tipo === 'cacto') {
      const h = 0.5 + rnd() * 0.35; m(G.cil, M.folha3, 0, h / 2, 0, 0.09, h, 0.09); m(G.semi, M.folha3, 0, h, 0, 0.09, 0.07, 0.09);
      for (const s of [-1, 1]) if (rnd() < 0.7) { const y = h * (0.35 + rnd() * 0.3); m(G.cil, M.folha3, s * 0.11, y, 0, 0.055, 0.14, 0.055, 0, Math.PI / 2); m(G.cil, M.folha3, s * 0.17, y + 0.1, 0, 0.055, 0.22, 0.055); m(G.semi, M.folha3, s * 0.17, y + 0.21, 0, 0.055, 0.05, 0.055); }
    } else if (tipo === 'palmeira') {
      let x = 0, y = 0; const inc = 0.12 + rnd() * 0.12;
      for (let i = 0; i < 4; i++) { m(G.cil, M.madeira, x, y + 0.11, 0, 0.045 - i * 0.004, 0.24, 0.045 - i * 0.004, 0, -inc * (i + 1) * 0.5); x += Math.sin(inc * (i + 1) * 0.5) * 0.24; y += 0.23; }
      for (let i = 0; i < 7; i++) { const f = new T.Group(); f.position.set(x, y, 0); f.rotation.y = i / 7 * Math.PI * 2; a.add(f); const o = new T.Mesh(G.cone4, M.folha2); o.scale.set(0.09, 0.5, 0.025); o.position.set(0, -0.02, 0.24); o.rotation.x = 1.95; f.add(o); }
      for (let i = 0; i < 3; i++) m(G.pedra, M.madeira, x + Math.cos(i * 2.1) * 0.05, y - 0.05, Math.sin(i * 2.1) * 0.05, 0.035, 0.035, 0.035);
    } else if (tipo === 'outono' || tipo === 'cerejeira') {
      tronco(tipo === 'cerejeira' ? 1.1 : 1.3);
      const mats = [M.folha, M.folha2, M.folha3], n = 2 + (rnd() * 2 | 0);
      for (let i = 0; i < n; i++) { const r = 0.9 + rnd() * 0.4; m(G.bola, mats[(rnd() * 3) | 0], (rnd() - 0.5) * 0.25, 0.5 + rnd() * 0.25, (rnd() - 0.5) * 0.25, r, r * 0.85, r); }
    } else if (tipo === 'morta') {
      m(G.cil, M.madeira, 0, 0.32, 0, 0.04, 0.64, 0.04, 0.08, 0.06);
      for (let i = 0; i < 3; i++) { const g = new T.Group(); g.position.y = 0.3 + i * 0.12; g.rotation.y = rnd() * 6; a.add(g); const o = new T.Mesh(G.cil, M.madeira); o.scale.set(0.018, 0.28, 0.018); o.position.set(0, 0.1, 0.08); o.rotation.x = 0.9; g.add(o); }
    } else if (tipo === 'cogumelo') {
      for (let i = 0; i < 3; i++) { const x = (rnd() - 0.5) * 0.3, z = (rnd() - 0.5) * 0.3, h = 0.08 + rnd() * 0.12, r = 0.06 + rnd() * 0.05; m(G.cil, M.parede, x, h / 2, z, 0.02, h, 0.02); m(G.semi, M.brilho, x, h, z, r, r * 0.7, r); }
    } else if (tipo === 'lava') {
      const n = 2 + (rnd() * 3 | 0);
      for (let i = 0; i < n; i++) { const h = 0.35 + rnd() * 0.5; m(G.cone4, M.rocha, (rnd() - 0.5) * 0.3, h / 2, (rnd() - 0.5) * 0.3, 0.09 + rnd() * 0.06, h, 0.09 + rnd() * 0.06, (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.3); }
      if (rnd() < 0.5) m(G.pedra, M.brilho, (rnd() - 0.5) * 0.3, 0.05, (rnd() - 0.5) * 0.3, 0.07, 0.05, 0.07);
    } else if (rnd() < 0.6) {                                                 // normal: pinheirinho ou moita
      tronco(); m(G.copa, rnd() < 0.5 ? M.folha : M.folha2, 0, 0.7, 0, 1, 1, 1);
    } else { m(G.bola, M.folha2, 0, 0.16, 0, 1.2, 0.8, 1); return a; }
    a.scale.setScalar(k); return a;
  }
  // neve nos telhados: um cone branco menor por cima de cada telhado da cor do time
  function neva(g) {
    const tetos = []; g.traverse(o => { if (o.isMesh && o.userData.cor === 'D' && (o.geometry === geo.cone4 || o.geometry === geo.cone8)) tetos.push(o); });
    for (const o of tetos) { const c = new T.Mesh(o.geometry, M.neve); c.position.copy(o.position); c.rotation.copy(o.rotation); c.scale.set(o.scale.x * 0.55, o.scale.y * 0.5, o.scale.z * 0.55); c.position.y += o.scale.y * 0.25; c.castShadow = true; o.parent.add(c); }
  }

  // ---------- prédios ----------
  const geo = {
    base: new T.CylinderGeometry(0.78, 0.9, 0.24, 10), caixa: new T.BoxGeometry(1, 1, 1), cil: new T.CylinderGeometry(1, 1, 1, 10),
    cone4: new T.ConeGeometry(1, 1, 4), cone8: new T.ConeGeometry(1, 1, 10), bandeira: new T.PlaneGeometry(0.36, 0.22, 4, 1), esfera: new T.SphereGeometry(1, 12, 8),
    arco: new T.CylinderGeometry(1, 1, 1, 14, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2),
  };
  for (const k in geo) geo[k].userData.fixa = true;
  function peca(g, geom, m, x, y, z, sx, sy, sz, cor) {
    const o = new T.Mesh(geom, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true;
    if (cor) o.userData.cor = cor; g.add(o); return o;
  }
  // fábrica de tanques: galpão de telhado em arco, portão de garagem, chaminé soltando fumaça e um tanque estacionado
  function modeloFabrica(e, dono) {
    const g = new T.Group(), D = M.dono[dono], C = M.donoClaro[dono];
    const em = (geom, m, ...a) => peca(g, geom, m === 'D' ? D : m === 'C' ? C : m, ...a.slice(0, 6), ...a.slice(6, 9), m === 'D' ? 'D' : m === 'C' ? 'C' : null);
    em(geo.base, M.pedra, 0, 0.12, 0, 1, 1, 1);
    const h = 0.42 + e * 0.1, larg = 0.62 + e * 0.04, y0 = 0.24;
    em(geo.caixa, M.parede, 0, y0 + h / 2, -0.05, larg * 2, h, 0.9);               // paredes
    em(geo.arco, 'D', 0, y0 + h, -0.05, larg, 0.42 + e * 0.04, 0.94);              // telhado em arco
    for (const z of [-0.36, 0.08]) em(geo.arco, 'C', 0, y0 + h, z, larg * 1.04, (0.42 + e * 0.04) * 1.04, 0.06); // nervuras do arco
    em(geo.caixa, M.janela, 0, y0 + h * 0.42, 0.405, larg * 1.25, h * 0.84, 0.03);  // portão
    for (let i = 1; i <= 4; i++) em(geo.caixa, M.madeira, 0, y0 + h * 0.84 * i / 5, 0.425, larg * 1.2, 0.025, 0.02); // lâminas do portão
    for (const s of [-1, 1]) em(geo.caixa, M.tinta, s * larg * 0.66, y0 + h * 0.42, 0.42, 0.05, h * 0.84, 0.03);    // faixas amarelas
    const est = em(geo.esfera, M.parede, 0, y0 + h + 0.18, 0.44, 0.13, 0.13, 0.02);  // estrela branca na frente do arco
    est.castShadow = false;
    em(geo.esfera, 'D', 0, y0 + h + 0.18, 0.455, 0.07, 0.07, 0.01);
    const ch = 0.95 + e * 0.15;                                                      // chaminé
    em(geo.cil, M.escuro, -larg * 0.7, y0 + ch / 2, -0.32, 0.1, ch, 0.1);
    em(geo.cil, 'D', -larg * 0.7, y0 + ch - 0.12, -0.32, 0.115, 0.08, 0.115);
    const chamines = [[-larg * 0.7, y0 + ch + 0.05, -0.32]];
    if (e >= 2) { em(geo.cil, M.escuro, larg * 0.7, y0 + ch * 0.4, -0.36, 0.085, ch * 0.8, 0.085); chamines.push([larg * 0.7, y0 + ch * 0.8 + 0.05, -0.36]); }
    // tanquinho estacionado na porta
    const tq = new T.Group(); tq.position.set(larg * 0.95, 0.24, 0.5); tq.rotation.y = -0.5; tq.scale.setScalar(1.25); g.add(tq);
    peca(tq, geo.caixa, M.escuro, -0.12, 0.05, 0, 0.07, 0.09, 0.34); peca(tq, geo.caixa, M.escuro, 0.12, 0.05, 0, 0.07, 0.09, 0.34);
    peca(tq, geo.caixa, D, 0, 0.1, 0, 0.19, 0.08, 0.3, 'D');
    peca(tq, geo.cil, D, 0, 0.17, -0.01, 0.075, 0.07, 0.075, 'D');
    peca(tq, geo.cil, M.escuro, 0, 0.175, 0.14, 0.017, 0.19, 0.017).rotation.x = Math.PI / 2;
    let topo = Math.max(y0 + h + 0.46, y0 + ch);
    if (e >= 1) {                                                                    // mastro com bandeira no telhado
      const ym = y0 + h + 0.3;
      em(geo.cil, M.madeira, larg * 0.35, ym + 0.28, -0.1, 0.018, 0.56, 0.018);
      const b = em(geo.bandeira, 'D', larg * 0.35 + 0.18, ym + 0.44, -0.1, 1, 1, 1);
      b.material = D; b.userData.bandeira = true; b.castShadow = false;
      topo = Math.max(topo, ym + 0.65);
    }
    g.userData.topo = topo; g.userData.chamines = chamines;
    return g;
  }
  // aviãozinho de enfeite (parado na base): fuselagem, asas, cauda e hélice
  function aviaozinho(pai, D, x, y, z, k = 1, ang = 0) {
    const a = new T.Group(); a.position.set(x, y, z); a.rotation.y = ang; a.scale.setScalar(k); pai.add(a);
    peca(a, geo.cil, D, 0, 0.07, 0, 0.065, 0.46, 0.065, 'D').rotation.x = Math.PI / 2;
    peca(a, geo.esfera, M.parede, 0, 0.07, 0.24, 0.065, 0.065, 0.06);
    peca(a, geo.caixa, D, 0, 0.07, 0.03, 0.56, 0.025, 0.12, 'D');
    peca(a, geo.caixa, D, 0, 0.08, -0.2, 0.2, 0.02, 0.07, 'D');
    peca(a, geo.caixa, D, 0, 0.13, -0.2, 0.02, 0.1, 0.07, 'D');
    peca(a, geo.caixa, M.escuro, 0, 0.07, 0.3, 0.2, 0.02, 0.02);
    return a;
  }
  // base aérea: pista com faixas, torre de controle com radar girando, biruta e um avião estacionado
  function modeloAeroporto(e, dono) {
    const g = new T.Group(), D = M.dono[dono], C = M.donoClaro[dono];
    peca(g, geo.base, M.pedra, 0, 0.12, 0, 1, 1, 1);
    peca(g, geo.caixa, M.escuro, 0.05, 0.25, 0.2, 1.45, 0.03, 0.42);
    for (let i = 0; i < 4; i++) peca(g, geo.caixa, M.parede, -0.5 + i * 0.36, 0.27, 0.2, 0.18, 0.012, 0.04);
    const h = 0.75 + e * 0.15;
    peca(g, geo.cil, M.parede, -0.45, 0.24 + h / 2, -0.32, 0.13, h, 0.13);
    peca(g, geo.cil, D, -0.45, 0.24 + h + 0.08, -0.32, 0.2, 0.16, 0.2, 'D');
    peca(g, geo.cil, M.escuro, -0.45, 0.24 + h + 0.08, -0.32, 0.17, 0.1, 0.17);
    const radar = new T.Group(); radar.position.set(-0.45, 0.24 + h + 0.2, -0.32); g.add(radar);
    peca(radar, geo.esfera, C, 0, 0.06, 0, 0.16, 0.04, 0.09, 'C');
    peca(g, geo.cil, M.madeira, 0.62, 0.55, -0.35, 0.015, 0.6, 0.015);
    peca(g, geo.cone8, M.tinta, 0.72, 0.8, -0.35, 0.05, 0.2, 0.05).rotation.z = Math.PI / 2;
    aviaozinho(g, D, 0.2, 0.27, 0.2, 1.25, Math.PI / 2);
    let topo = 0.24 + h + 0.4;
    if (e >= 1) {
      peca(g, geo.cil, M.madeira, 0.35, 0.6, -0.4, 0.018, 0.7, 0.018);
      const b = peca(g, geo.bandeira, D, 0.53, 0.82, -0.4, 1, 1, 1, 'D'); b.material = D; b.userData.bandeira = true; b.castShadow = false;
      topo = Math.max(topo, 1.05);
    }
    g.userData.topo = topo; g.userData.radar = radar;
    return g;
  }
  // navio (enfeite e tropa): casco com proa, cabine, chaminé e canhãozinho
  function navinho(pai, D, x, y, z, k = 1, ang = 0) {
    const a = new T.Group(); a.position.set(x, y, z); a.rotation.y = ang; a.scale.setScalar(k); pai.add(a);
    peca(a, geo.caixa, D, 0, 0.06, -0.02, 0.2, 0.09, 0.42, 'D');
    peca(a, geo.cone4, D, 0, 0.06, 0.25, 0.14, 0.12, 0.09, 'D').rotation.x = Math.PI / 2;
    peca(a, geo.caixa, M.parede, 0, 0.15, -0.06, 0.15, 0.09, 0.17);
    peca(a, geo.cil, M.escuro, 0, 0.24, -0.08, 0.035, 0.12, 0.035);
    return a;
  }
  // porto: cais de madeira saindo da base, farolzinho listrado com luz e um navio atracado
  function modeloPorto(e, dono) {
    const g = new T.Group(), D = M.dono[dono], C = M.donoClaro[dono];
    peca(g, geo.base, M.pedra, 0, 0.12, 0, 1, 1, 1);
    peca(g, geo.caixa, M.madeira, 0.2, 0.27, 0.1, 0.5, 0.05, 1.3);
    for (const [x, z] of [[0, -0.45], [0.4, -0.45], [0, 0.7], [0.4, 0.7]]) peca(g, geo.cil, M.madeira, x, 0.2, z, 0.04, 0.2, 0.04);
    navinho(g, D, -0.32, 0.27, 0.15, 1.4, 0);
    const h = 0.6 + e * 0.15;
    for (let i = 0; i < 3; i++) peca(g, geo.cil, i % 2 ? M.parede : C, 0.45, 0.24 + h * (i + 0.5) / 3, -0.45, 0.13, h / 3, 0.13, i % 2 ? null : 'C');
    peca(g, geo.esfera, M.tinta, 0.45, 0.3 + h, -0.45, 0.1, 0.1, 0.1);
    peca(g, geo.cone8, D, 0.45, 0.42 + h, -0.45, 0.14, 0.14, 0.14, 'D');
    g.userData.topo = 0.6 + h;
    return g;
  }
  // píer do porto: tábuas da borda da grama até a água, em estacas (lado = +1 embaixo, -1 em cima)
  function pier(g, lado) {
    const ini = 0.55, fim = L.PORTO.praiaZ - L.PORTO.borda + 0.15, alt = d => Math.max(0.12 - Math.max(0, d - (8.2 - L.PORTO.borda)) * 0.55, -0.68);
    for (let d = ini; d < fim; d += 0.22) peca(g, geo.caixa, M.madeira, 0, alt(d), lado * d, 0.55, 0.04, 0.2);
    for (let d = ini + 0.1; d < fim; d += 0.6) for (const x of [-0.24, 0.24]) peca(g, geo.cil, M.madeira, x, (alt(d) - 1.0) / 2, lado * d, 0.04, (alt(d) + 1.0) / 2, 0.04);
  }
  // artilharia: plataforma redonda com ameias, carreta que gira para o alvo e um tubo grosso inclinado para cima
  function modeloCanhao(dono, e = 0) {
    const g = new T.Group(), D = M.dono[dono], C = M.donoClaro[dono];
    peca(g, geo.cil, M.pedra, 0, 0.14, 0, 0.78, 0.28, 0.78);
    peca(g, geo.cil, M.parede, 0, 0.3, 0, 0.64, 0.06, 0.64);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; peca(g, geo.caixa, C, Math.cos(a) * 0.68, 0.37, Math.sin(a) * 0.68, 0.13, 0.13, 0.13, 'C'); }
    const cabeca = new T.Group(); cabeca.position.y = 0.33; g.add(cabeca);
    peca(cabeca, geo.caixa, D, 0, 0.12, 0, 0.42, 0.17, 0.46, 'D');
    for (const s of [-1, 1]) peca(cabeca, geo.cil, M.madeira, s * 0.25, 0.12, 0, 0.15, 0.06, 0.15).rotation.z = Math.PI / 2;
    const tubo = new T.Group(); tubo.position.set(0, 0.26, -0.02); tubo.rotation.x = -0.75; cabeca.add(tubo);
    const grosso = 0.13 + e * 0.015;
    const cano = peca(tubo, geo.cil, M.escuro, 0, 0, 0.22, grosso, 0.62 + e * 0.06, grosso); cano.rotation.x = Math.PI / 2;
    const boca = peca(tubo, geo.cil, e >= 3 ? M.tinta : C, 0, 0, 0.52 + e * 0.03, grosso * 1.25, 0.06, grosso * 1.25, e >= 3 ? null : 'C'); boca.rotation.x = Math.PI / 2;
    g.userData.cabeca = cabeca; g.userData.canos = [cano, boca]; g.userData.cano0 = 0.22; g.userData.boca0 = 0.52 + e * 0.03; g.userData.topo = 1.25;
    return g;
  }
  function modeloDe(p, e) {
    const g = p.tipo === 'torre' ? modeloTorre(p.dono, e) : p.tipo === 'canhao' ? modeloCanhao(p.dono, e) : modeloCasa(e, p.wt, p.dono);
    if (p.wt === 5) pier(g, Math.sign(p.z || 1));       // porto: píer de madeira da beira da ilha até a água
    if (biomaAtual.neveTeto) neva(g);
    return g;
  }
  function modeloCasa(e, wt, dono) {
    if (wt === 2) return modeloFabrica(e, dono);
    if (wt === 4) return modeloAeroporto(e, dono);
    if (wt === 5) return modeloPorto(e, dono);
    const g = new T.Group(), D = M.dono[dono], C = M.donoClaro[dono];
    const em = (geom, m, ...a) => peca(g, geom, m === 'D' ? D : m === 'C' ? C : m, ...a.slice(0, 6), ...a.slice(6, 9), m === 'D' ? 'D' : m === 'C' ? 'C' : null);
    em(geo.base, M.pedra, 0, 0.12, 0, 1, 1, 1);
    let topo;
    if (e === 0) {
      em(geo.caixa, M.parede, 0, 0.55, 0, 0.72, 0.62, 0.72);
      em(geo.cone4, 'D', 0, 1.14, 0, 0.62, 0.55, 0.62).rotation.y = Math.PI / 4;
      em(geo.caixa, M.janela, 0, 0.42, 0.37, 0.2, 0.3, 0.04);
      topo = 1.5;
    } else if (e < 3) {
      const h = e === 1 ? 1.05 : 1.45;
      em(geo.cil, M.parede, 0, 0.24 + h / 2, 0, 0.46, h, 0.46);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; em(geo.caixa, 'C', Math.cos(a) * 0.44, 0.3 + h, Math.sin(a) * 0.44, 0.15, 0.16, 0.15); }
      em(geo.cone8, 'D', 0, 0.62 + h, 0, 0.42, 0.62, 0.42);
      em(geo.caixa, M.janela, 0, 0.42, 0.44, 0.2, 0.32, 0.06);
      em(geo.caixa, M.janela, 0, 0.3 + h * 0.65, 0.45, 0.1, 0.16, 0.04);
      topo = h + 1.05;
      if (e === 2) {
        for (const lx of [-0.62, 0.62]) {
          em(geo.cil, M.parede, lx, 0.62, 0.1, 0.22, 0.8, 0.22);
          em(geo.cone8, 'D', lx, 1.25, 0.1, 0.27, 0.46, 0.27);
        }
      }
    } else {
      em(geo.cil, M.parede, 0, 1.15, 0, 0.5, 1.8, 0.5);
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; em(geo.caixa, 'C', Math.cos(a) * 0.48, 2.12, Math.sin(a) * 0.48, 0.15, 0.17, 0.15); }
      em(geo.cone8, 'D', 0, 2.5, 0, 0.46, 0.7, 0.46);
      for (const [lx, lz] of [[-0.66, 0.2], [0.66, 0.2], [0, -0.66]]) {
        em(geo.cil, M.parede, lx, 0.75, lz, 0.24, 1.05, 0.24);
        em(geo.cone8, 'D', lx, 1.5, lz, 0.29, 0.5, 0.29);
      }
      em(geo.caixa, M.janela, 0, 0.44, 0.5, 0.24, 0.36, 0.06);
      topo = 3.05;
    }
    // mastro e bandeira (a partir do estágio 1)
    if (e >= 1) {
      const y0 = topo - 0.2;
      em(geo.cil, M.madeira, 0, y0 + 0.28, 0, 0.018, 0.56, 0.018);
      const b = em(geo.bandeira, 'D', 0.18, y0 + 0.44, 0, 1, 1, 1);
      b.material = D; b.userData.bandeira = true; b.castShadow = false;
      topo += 0.35;
    }
    g.userData.topo = topo;
    return g;
  }
  // torre evolui em 3 passos (nível 10, 30 e máximo): mais alta, ameias, canos a mais e enfeite dourado no máximo
  function modeloTorre(dono, e = 0) {
    const g = new T.Group(), D = M.dono[dono], C = M.donoClaro[dono], h = 0.9 + e * 0.32;
    peca(g, geo.caixa, M.pedra, 0, 0.16, 0, 1.0 + e * 0.08, 0.32, 1.0 + e * 0.08);
    peca(g, geo.cil, M.pedra, 0, 0.3 + h / 2, 0, 0.36 + e * 0.03, h, 0.36 + e * 0.03);
    const yb = 0.3 + h;
    peca(g, geo.cil, M.parede, 0, yb + 0.02, 0, 0.44 + e * 0.04, 0.1, 0.44 + e * 0.04);
    if (e >= 1) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = 0.44 + e * 0.04; peca(g, geo.caixa, C, Math.cos(a) * r, yb + 0.12, Math.sin(a) * r, 0.12, 0.14, 0.12, 'C'); }
    if (e >= 2) for (const s of [-1, 1]) {                                         // estandartes nas laterais
      peca(g, geo.cil, M.madeira, s * 0.5, 0.75, 0.25, 0.02, 0.9, 0.02);
      const b = peca(g, geo.bandeira, D, s * 0.5 + 0.17, 1.05, 0.25, 0.9, 0.9, 1, 'D'); b.userData.bandeira = true; b.castShadow = false;
    }
    const cabeca = new T.Group(); cabeca.position.y = yb + 0.08; g.add(cabeca);
    peca(cabeca, geo.esfera, D, 0, 0.1, 0, 0.32 + e * 0.03, 0.26 + e * 0.02, 0.32 + e * 0.03, 'D');
    if (e >= 3) peca(cabeca, geo.cil, M.tinta, 0, 0.2, 0, 0.36, 0.05, 0.36);     // aro dourado no máximo
    const canos = [], xs = e >= 2 ? [-0.09, 0.09] : [0];
    for (const x of xs) { const c = peca(cabeca, geo.cil, M.escuro, x, 0.12, 0.3 + e * 0.04, 0.07, 0.42 + e * 0.08, 0.07); c.rotation.x = Math.PI / 2; canos.push(c); }
    g.userData.cabeca = cabeca; g.userData.canos = canos; g.userData.cano0 = 0.3 + e * 0.04; g.userData.topo = yb + 0.6;
    return g;
  }
  function pinta(g, dono) {
    g.traverse(o => { if (o.userData.cor === 'D') o.material = M.dono[dono]; if (o.userData.cor === 'C') o.material = M.donoClaro[dono]; });
  }

  // etiqueta com o nível
  function etiqueta() {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: false, transparent: true }));
    sp.renderOrder = 10; sp.scale.set(1.8, 0.9, 1); sp.userData.cv = cv; sp.userData.chave = '';
    return sp;
  }
  function desenhaEtiqueta(sp, nivel, dono, vagas, usadas, maximo, icone = null) {
    const chave = nivel + '|' + dono + '|' + vagas + '|' + usadas + '|' + maximo + '|' + icone; if (sp.userData.chave === chave) return;
    sp.userData.chave = chave;
    const cv = sp.userData.cv, x = cv.getContext('2d'); x.clearRect(0, 0, 256, 128);
    const w = 150, h = 72, l = (256 - w) / 2, t = 6;
    x.fillStyle = 'rgba(0,0,0,.18)'; rr(x, l, t + 7, w, h, 30); x.fill();
    x.fillStyle = ESCURO[dono]; rr(x, l, t + 4, w, h, 30); x.fill();
    x.fillStyle = CSS[dono]; rr(x, l, t, w, h, 30); x.fill();
    x.fillStyle = '#fff'; x.font = '900 54px ui-rounded, "Nunito", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (maximo) { x.lineWidth = 7; x.strokeStyle = '#ffd84d'; rr(x, l + 3, t + 3, w - 6, h - 6, 27); x.stroke(); x.font = '900 46px ui-rounded, "Nunito", system-ui, sans-serif'; }
    x.fillText(maximo ? 'MAX' : String(nivel), 128, t + h / 2 + 3);
    if (icone) {                                                // selo do tipo: tanque, avião ou mira (artilharia)
      const cx = l - 4, cy = t + h / 2 + 2;
      x.beginPath(); x.arc(cx, cy + 3, 31, 0, 7); x.fillStyle = 'rgba(0,0,0,.25)'; x.fill();
      x.beginPath(); x.arc(cx, cy, 31, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 5; x.strokeStyle = ESCURO[dono]; x.stroke();
    }
    if (icone === 'aviao') {
      const cx = l - 4, cy = t + h / 2 + 2; x.fillStyle = ESCURO[dono];
      rr(x, cx - 4, cy - 20, 8, 40, 4); x.fill(); rr(x, cx - 22, cy - 6, 44, 9, 4); x.fill(); rr(x, cx - 10, cy + 13, 20, 6, 3); x.fill();
    }
    if (icone === 'navio') {
      const cx = l - 4, cy = t + h / 2 + 2; x.fillStyle = ESCURO[dono];
      x.beginPath(); x.moveTo(cx - 22, cy + 2); x.lineTo(cx + 22, cy + 2); x.lineTo(cx + 13, cy + 16); x.lineTo(cx - 15, cy + 16); x.closePath(); x.fill();
      rr(x, cx - 9, cy - 10, 16, 12, 3); x.fill(); rr(x, cx - 2, cy - 20, 6, 12, 2); x.fill();
    }
    if (icone === 'mira') {
      const cx = l - 4, cy = t + h / 2 + 2; x.strokeStyle = '#e8562a'; x.lineWidth = 5;
      x.beginPath(); x.arc(cx, cy, 16, 0, 7); x.stroke(); x.beginPath(); x.arc(cx, cy, 5, 0, 7); x.fillStyle = '#e8562a'; x.fill();
      for (const [a, b] of [[0, -24], [0, 24], [-24, 0], [24, 0]]) { x.beginPath(); x.moveTo(cx + a * 0.55, cy + b * 0.55); x.lineTo(cx + a, cy + b); x.stroke(); }
    }
    if (icone === 'tanque') {
      const cx = l - 4, cy = t + h / 2 + 2;
      x.fillStyle = '#2e3442';
      rr(x, cx - 22, cy + 4, 44, 12, 6); x.fill();                                   // esteira
      x.fillStyle = ESCURO[dono]; rr(x, cx - 18, cy - 5, 36, 11, 3); x.fill();      // casco
      rr(x, cx - 10, cy - 15, 18, 11, 5); x.fill();                                  // torre
      x.fillRect(cx + 6, cy - 12, 18, 4);                                            // cano
    }
    if (vagas) for (let i = 0; i < vagas; i++) {             // pontinhos = estradas: claro = livre, escuro = em uso
      const cx = 128 + (i - (vagas - 1) / 2) * 34, cy = t + h + 20, livre = i >= usadas;
      x.beginPath(); x.arc(cx, cy, 12, 0, 7); x.fillStyle = livre ? '#ffffff' : ESCURO[dono]; x.fill();
      x.lineWidth = 4; x.strokeStyle = livre ? CSS[dono] : '#ffffff'; x.stroke();
    }
    sp.material.map.needsUpdate = true;
  }
  function rr(x, l, t, w, h, r) { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }

  // ---------- caminhos (faixa com setas andando) ----------
  const vert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
  const frag = `uniform vec3 uCor; uniform float uT, uLen, uA; varying vec2 vUv;
    void main(){
      float x = abs(vUv.x - 0.5) * 2.0;
      float y = fract(vUv.y * uLen / 0.42 - uT * 2.6);
      float seta = smoothstep(0.05, 0.0, abs(y - x * 0.38 - 0.25) - 0.12);
      float borda = smoothstep(1.0, 0.82, x);
      vec3 c = mix(uCor, vec3(1.0), seta * 0.75);
      gl_FragColor = vec4(c, (0.35 + seta * 0.6) * borda * uA);
    }`;
  function faixa(cor, largura = 0.34) {
    const m = new T.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false,
      uniforms: { uCor: { value: new T.Color(cor) }, uT: { value: 0 }, uLen: { value: 1 }, uA: { value: 0 } } });
    const g = new T.PlaneGeometry(largura, 1); g.rotateX(-Math.PI / 2);
    const me = new T.Mesh(g, m); me.renderOrder = 2; return me;
  }
  function poeFaixa(me, ax, az, bx, bz, y = 0.03) {
    const dx = bx - ax, dz = bz - az, len = Math.max(0.01, Math.hypot(dx, dz));
    me.position.set((ax + bx) / 2, y, (az + bz) / 2); me.scale.set(1, 1, len);
    me.rotation.y = Math.atan2(dx, dz) + Math.PI; me.material.uniforms.uLen.value = len;
  }

  // rota do navio: um pedaço de faixa por trecho (mar em volta da ilha, depois a pé da praia até o alvo)
  function poeRotaMar(g, c, k, a, agora) {
    const ate = c.len * k;
    g.children.forEach((s, i) => {
      const s0 = c.cum[i], s1 = Math.min(c.cum[i + 1], ate);
      s.visible = s0 < ate; if (!s.visible) return;
      const p0 = L.pontoRota(c, s0), p1 = L.pontoRota(c, s1), naAgua = s0 < c.sMar - 1e-6;
      poeFaixa(s, p0.x, p0.z, p1.x, p1.z, naAgua ? -0.82 : 0.03);
      s.material.uniforms.uA.value = a; s.material.uniforms.uT.value = agora;
    });
  }

  // ---------- tropas (instanciadas) ----------
  const MAX = 1400;
  // junta várias peças numa geometria só (posição + normal), cada uma já posicionada
  function junta(...gs) {
    const pos = [], nor = [];
    for (const g of gs) { const n = g.index ? g.toNonIndexed() : g; pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); }
    const r = new T.BufferGeometry(); r.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); r.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return r;
  }
  const peca3 = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };
  // soldado: homenzinho com corpo + braços (cor do time), cabeça e mãos (pele), rosto e botas (escuro), capacete
  const corpoG = junta(peca3(new T.CapsuleGeometry(0.075, 0.12, 3, 8), 0, 0.15, 0),
    peca3(new T.CapsuleGeometry(0.026, 0.07, 2, 6), -0.1, 0.17, 0, 0, 0, -0.35), peca3(new T.CapsuleGeometry(0.026, 0.07, 2, 6), 0.1, 0.17, 0, 0, 0, 0.35));
  const cabG = junta(peca3(new T.SphereGeometry(0.084, 14, 10), 0, 0.345, 0),
    peca3(new T.SphereGeometry(0.024, 6, 5), -0.118, 0.11, 0.01), peca3(new T.SphereGeometry(0.024, 6, 5), 0.118, 0.11, 0.01));
  // rosto na frente-de-cima da cabeça, virado para a câmera (que olha de cima)
  const olho = x => { const g = new T.SphereGeometry(0.016, 8, 6); g.scale(1, 1.4, 0.7); return peca3(g, x, 0.372, 0.072, -0.6); };
  const rostoG = junta(olho(-0.03), olho(0.03),
    peca3(new T.TorusGeometry(0.02, 0.0055, 4, 10, Math.PI), 0, 0.338, 0.083, -0.25, 0, Math.PI),
    peca3(new T.BoxGeometry(0.05, 0.04, 0.075), -0.035, 0.02, 0.012), peca3(new T.BoxGeometry(0.05, 0.04, 0.075), 0.035, 0.02, 0.012));
  // boné/capacete puxado para trás, deixando a cara à mostra
  const elmoG = junta(peca3(new T.SphereGeometry(0.089, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2.6), 0, 0.352, -0.012, -0.85),
    peca3(new T.CylinderGeometry(0.02, 0.02, 0.03, 6), 0, 0.43, -0.07, -0.85));
  // mini tanque: casco (cor do time), esteiras (escuro), torre que gira e cano que recua
  const tanqueG = junta(peca3(new T.BoxGeometry(0.19, 0.08, 0.3), 0, 0.105, 0), peca3(new T.BoxGeometry(0.17, 0.05, 0.08), 0, 0.105, 0.17, -0.6));
  const esteiraG = junta(peca3(new T.BoxGeometry(0.07, 0.085, 0.34), -0.12, 0.06, 0), peca3(new T.BoxGeometry(0.07, 0.085, 0.34), 0.12, 0.06, 0),
    ...[-0.12, 0.12].flatMap(x => [-0.11, 0, 0.11].map(z => peca3(new T.CylinderGeometry(0.035, 0.035, 0.08, 8), x * 1.04, 0.045, z, 0, 0, Math.PI / 2))));
  const torreG = junta(peca3(new T.CylinderGeometry(0.075, 0.085, 0.07, 10), 0, 0.18, -0.01), peca3(new T.CylinderGeometry(0.028, 0.028, 0.025, 8), 0.025, 0.225, -0.03));
  const canoG = junta(peca3(new T.CylinderGeometry(0.017, 0.017, 0.19, 8), 0, 0.185, 0.15, Math.PI / 2), peca3(new T.CylinderGeometry(0.024, 0.024, 0.035, 8), 0, 0.185, 0.24, Math.PI / 2));
  const inst = (g, m) => { const i = new T.InstancedMesh(g, m, MAX); i.instanceMatrix.setUsage(T.DynamicDrawUsage); i.castShadow = true; i.count = 0; i.frustumCulled = false; cena.add(i); return i; };
  const peitoG = new T.BoxGeometry(0.17, 0.14, 0.07); peitoG.translate(0, 0.17, 0.07);
  const ombroG = new T.SphereGeometry(0.05, 8, 6); ombroG.scale(3.4, 0.9, 1.7); ombroG.translate(0, 0.25, 0);
  const plumaG = new T.ConeGeometry(0.035, 0.16, 6); plumaG.rotateX(-0.5); plumaG.translate(0, 0.47, -0.03);
  const I = {
    corpo: inst(corpoG, mat(0xffffff)), cab: inst(cabG, M.pele), rosto: inst(rostoG, mat(0x2a2320, { roughness: 0.5 })), elmo: inst(elmoG, mat(0xffffff)),
    tanque: inst(tanqueG, mat(0xffffff, { metalness: 0.3, roughness: 0.6 })), esteira: inst(esteiraG, mat(0x33363d)),
    torreT: inst(torreG, mat(0xffffff, { metalness: 0.3, roughness: 0.6 })), cano: inst(canoG, mat(0x3b3f47, { metalness: 0.5, roughness: 0.45 })),
    peito: inst(peitoG, mat(0xdfe6ee, { metalness: 0.75, roughness: 0.25 })), ombro: inst(ombroG, mat(0xc9d2dc, { metalness: 0.75, roughness: 0.3 })),
    pluma: inst(plumaG, mat(0xffffff)),
  };
  const balasG = new T.SphereGeometry(0.07, 8, 6), balaM = new T.MeshBasicMaterial({ color: 0x2b2b2b });
  const balas = inst(balasG, balaM); balas.castShadow = false;
  const balasT = inst(new T.SphereGeometry(0.08, 8, 6), new T.MeshBasicMaterial({ color: 0xffa53a })); balasT.castShadow = false;   // tiro de tanque
  const aviaoG = junta(peca3(new T.CapsuleGeometry(0.05, 0.26, 3, 8), 0, 0, 0, Math.PI / 2), peca3(new T.BoxGeometry(0.42, 0.02, 0.1), 0, 0, 0.03),
    peca3(new T.BoxGeometry(0.16, 0.015, 0.06), 0, 0.01, -0.15), peca3(new T.BoxGeometry(0.015, 0.08, 0.06), 0, 0.045, -0.15));
  const heliceG = new T.CylinderGeometry(0.075, 0.075, 0.006, 14); heliceG.rotateX(Math.PI / 2); heliceG.translate(0, 0, 0.185);
  const sombraG = new T.CircleGeometry(0.16, 14); sombraG.rotateX(-Math.PI / 2); sombraG.scale(1.5, 1, 1.1);
  I.aviao = inst(aviaoG, mat(0xffffff, { metalness: 0.2, roughness: 0.5 }));
  const navioG = junta(peca3(new T.BoxGeometry(0.2, 0.09, 0.42), 0, 0.05, -0.02), peca3(new T.ConeGeometry(0.1, 0.14, 4), 0, 0.05, 0.25, Math.PI / 2, 0, Math.PI / 4),
    peca3(new T.BoxGeometry(0.15, 0.09, 0.17), 0, 0.14, -0.06), peca3(new T.CylinderGeometry(0.035, 0.035, 0.12, 8), 0, 0.24, -0.08));
  I.navio = inst(navioG, mat(0xffffff, { roughness: 0.6 }));
  const esteiraMarG = new T.PlaneGeometry(0.16, 0.5); esteiraMarG.rotateX(-Math.PI / 2); esteiraMarG.translate(0, 0, -0.38);
  I.espuma = inst(esteiraMarG, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false })); I.espuma.castShadow = false;
  // altura do navio: em terra (perto do porto e do alvo) anda no chão; no mar, na água
  const escNavio = new T.Vector3(ESC_T * 1.7, ESC_T * 1.7, ESC_T * 1.7), escNavioT = new T.Vector3(ESC_T * 2.1, ESC_T * 2.1, ESC_T * 2.1);
  const alturaMar = (x, z) => { const fora = Math.max(Math.abs(x) - 5.7, Math.abs(z) - 8.2); return fora <= 0 ? 0.03 : fora >= 1.1 ? -0.86 : 0.03 - 0.89 * fora / 1.1; };
  I.helice = inst(heliceG, new T.MeshBasicMaterial({ color: 0xdfe6ee, transparent: true, opacity: 0.45, depthWrite: false })); I.helice.castShadow = false;
  I.sombra = inst(sombraG, new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false })); I.sombra.castShadow = false;
  const misseis = inst(junta(peca3(new T.CapsuleGeometry(0.06, 0.14, 3, 8), 0, 0, 0, Math.PI / 2), peca3(new T.ConeGeometry(0.06, 0.08, 8), 0, 0, 0.14, Math.PI / 2)), mat(0x3b3f47, { metalness: 0.4 }));
  const ALTURA_MISSIL = 2.4;

  // ---------- efeitos ----------
  const parts = [], partG = new T.BoxGeometry(0.08, 0.08, 0.08), anelG = new T.RingGeometry(0.85, 1, 40); anelG.rotateX(-Math.PI / 2);
  const fumG = new T.IcosahedronGeometry(0.12, 0);
  const TETO = 260;                                   // limite de partículas vivas
  function confete(x, y, z, cor, n = 14, forca = 3) {
    n = Math.min(n, TETO - parts.length);
    for (let i = 0; i < n; i++) {
      const m = new T.Mesh(partG, new T.MeshStandardMaterial({ color: cor, flatShading: true, transparent: true }));
      m.position.set(x, y, z); cena.add(m);
      const a = Math.random() * Math.PI * 2, v = forca * (0.5 + Math.random() * 0.7);
      parts.push({ m, vx: Math.cos(a) * v * 0.5, vy: v * (0.8 + Math.random()), vz: Math.sin(a) * v * 0.5, vida: 0.9 + Math.random() * 0.4, t: 0, gira: Math.random() * 10 });
    }
  }
  function anel(x, z, cor, r = 1.6) {
    const m = new T.Mesh(anelG, new T.MeshBasicMaterial({ color: cor, transparent: true, depthWrite: false })); m.position.set(x, 0.05, z); cena.add(m);
    parts.push({ m, anel: r, vida: 0.6, t: 0 });
  }
  function fumaca(x, z, n = 3, y = 0.2, cor = 0xffffff) {
    n = Math.min(n, TETO - parts.length);
    for (let i = 0; i < n; i++) {
      const m = new T.Mesh(fumG, new T.MeshStandardMaterial({ color: cor, transparent: true, flatShading: true, depthWrite: false }));
      m.position.set(x + (Math.random() - 0.5) * 0.15, y, z + (Math.random() - 0.5) * 0.15); cena.add(m);
      parts.push({ m, fum: true, vy: 0.5 + Math.random() * 0.4, vida: 0.45, t: 0 });
    }
  }
  // casa ganhou mais uma estrada: coluna de luz, anel dourado, faíscas e "+1 estrada" subindo
  const colunaG = new T.CylinderGeometry(0.9, 0.9, 6, 24, 1, true); colunaG.translate(0, 3, 0);
  const TX_HALO = textura(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  TX_HALO.userData.fixa = true;
  function evolui(p, v, texto = '+1 estrada') {
    const m = new T.Mesh(colunaG, new T.MeshBasicMaterial({ color: 0xffc928, transparent: true, opacity: 0.45, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
    m.position.set(p.x, 0, p.z); cena.add(m); parts.push({ m, coluna: true, vida: 1.3, t: 0 });
    anel(p.x, p.z, 0xffd84d, 2.6); anel(p.x, p.z, 0xffffff, 1.8);
    confete(p.x, 2.2, p.z, 0xffe066, 30, 5);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const x = cv.getContext('2d');
    x.font = '900 40px ui-rounded, "Nunito", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 8; x.strokeStyle = '#7a5200'; x.strokeText(texto, 128, 34); x.fillStyle = '#ffe066'; x.fillText(texto, 128, 34);
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthTest: false })); sp.renderOrder = 12; sp.scale.set(2.4, 0.6, 1);
    sp.position.set(p.x, 3.2, p.z); cena.add(sp); parts.push({ m: sp, texto: true, vida: 1.8, t: 0 });
    const halo = new T.Sprite(new T.SpriteMaterial({ map: TX_HALO, color: 0xffd84d, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    halo.position.set(p.x, 1.3, p.z); cena.add(halo); parts.push({ m: halo, halo: true, vida: 1.6, t: 0 });
    sino(523, 0.8, 0.045); sino(659, 0.8, 0.04, 0.12); sino(784, 1.0, 0.04, 0.24);
  }
  function efeitos(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt; const k = p.t / p.vida;
      if (k >= 1) { cena.remove(p.m); if (p.m.material.map && !p.m.material.map.userData.fixa) p.m.material.map.dispose(); p.m.material.dispose(); parts.splice(i, 1); continue; }
      if (p.halo) { const b = (1 - k) * (0.75 + Math.sin(p.t * 18) * 0.25); p.m.material.opacity = b; p.m.scale.setScalar(3.2 + Math.sin(p.t * 9) * 0.3); continue; }
      if (p.coluna) { p.m.scale.set(1 - k * 0.6, 0.4 + k, 1 - k * 0.6); p.m.material.opacity = (1 - k) * 0.45; continue; }
      if (p.texto) { p.m.position.y += dt * 0.9; p.m.material.opacity = k > 0.6 ? (1 - k) / 0.4 : 1; p.m.scale.set(2.4 * Math.min(1, 0.4 + k * 4), 0.6 * Math.min(1, 0.4 + k * 4), 1); continue; }
      if (p.anel) { p.m.scale.setScalar(0.3 + k * p.anel); p.m.material.opacity = (1 - k) * 0.8; }
      else if (p.fum) { p.m.position.y += p.vy * dt; p.m.scale.setScalar(1 + k * 2.2); p.m.material.opacity = (1 - k) * 0.85; }
      else {
        p.vy -= 12 * dt; p.m.position.x += p.vx * dt; p.m.position.y = Math.max(0.04, p.m.position.y + p.vy * dt); p.m.position.z += p.vz * dt;
        p.m.rotation.x += p.gira * dt; p.m.rotation.z += p.gira * dt; p.m.material.opacity = k > 0.7 ? (1 - k) / 0.3 : 1;
      }
    }
  }

  // ---------- som (sintetizado) ----------
  const VOL = 0.7;
  let audio = null, saida = null, somLigado = guarda.le('torrinhas.som') !== '0', ultimoGolpe = 0, ultimoTiro = 0;
  function acordaAudio() {                            // iOS: o contexto só nasce/retoma dentro de um gesto
    if (!somLigado) return;
    try {
      if (!audio) {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();   // só vira `audio` com a cadeia pronta
        // cadeia calma: volume geral baixo → filtro que corta o agudo → saída, com um eco curto e discreto para dar ambiente
        const filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 2600; filtro.Q.value = 0.4;
        const g = ctx.createGain(); g.gain.value = VOL; g.connect(filtro); filtro.connect(ctx.destination);
        const eco = ctx.createDelay(1); eco.delayTime.value = 0.21; const volta = ctx.createGain(); volta.gain.value = 0.28; const molhado = ctx.createGain(); molhado.gain.value = 0.22;
        filtro.connect(eco); eco.connect(volta); volta.connect(eco); eco.connect(molhado); molhado.connect(ctx.destination);
        audio = ctx; saida = g;
      }
      if (audio.state === 'suspended') audio.resume();
    } catch (e) { /* sem áudio */ }
  }
  addEventListener('pointerdown', acordaAudio, true);
  // nota suave: entra devagar (ataque), some devagar; tipo seno ou triângulo, nada de quadrada/serrote
  function tom(f, d = 0.3, tipo = 'sine', vol = 0.05, quando = 0, f2, ataque = 0.02) {
    if (AB) return;                                   // a abertura é muda: os tiros da batalha de mentira não vazam para o menu
    if (!somLigado) return;
    try {
      if (!audio || audio.state !== 'running' || !saida) return;
      const t0 = audio.currentTime + quando, o = audio.createOscillator(), g = audio.createGain();
      o.type = tipo; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g).connect(saida); o.start(t0); o.stop(t0 + d + 0.05);
    } catch (e) { /* sem áudio */ }
  }
  // sininho: nota + oitava bem baixinha, como um sino de vento
  const sino = (f, d, vol, quando = 0) => { tom(f, d, 'sine', vol, quando); tom(f * 2, d * 0.6, 'sine', vol * 0.18, quando); };
  const som = {
    // escala pentatônica de dó (sem notas que brigam): dó 523, ré 587, mi 659, sol 784, lá 880
    liga: () => { sino(587, 0.45, 0.045); sino(880, 0.55, 0.035, 0.09); },
    corta: () => tom(520, 0.28, 'sine', 0.03, 0, 330, 0.03),
    captura: meu => meu ? [523, 659, 784].forEach((f, i) => sino(f, 0.7, 0.05, i * 0.11)) : [440, 349].forEach((f, i) => tom(f, 0.6, 'sine', 0.03, i * 0.16, null, 0.04)),
    golpe: () => { const t = performance.now(); if (t - ultimoGolpe > 140) { ultimoGolpe = t; tom(200 + Math.random() * 40, 0.09, 'sine', 0.012, 0, 150, 0.008); } },
    tiro: () => { const t = performance.now(); if (t - ultimoTiro > 220) { ultimoTiro = t; tom(330, 0.16, 'sine', 0.018, 0, 220, 0.01); } },
    canhao: () => tom(130, 0.22, 'sine', 0.03, 0, 75, 0.01),
    explode: () => { tom(90, 0.45, 'sine', 0.04, 0, 45, 0.01); tom(180, 0.25, 'triangle', 0.012, 0, 90, 0.01); },
    vence: () => [523, 587, 659, 784, 1046].forEach((f, i) => sino(f, 1.1, 0.05, i * 0.16)),
    perde: () => [659, 587, 523, 440].forEach((f, i) => tom(f, 0.9, 'sine', 0.035, i * 0.22, null, 0.05)),
  };

  // ---------- estado da partida ----------
  let J = null, V = null, rodando = false, faseAtual = 0, somTanque = 0, tut = null, TR = null;
  const ray = new T.Raycaster(), chao = new T.Plane(new T.Vector3(0, 1, 0), 0), ptr = new T.Vector2();

  // fases no Umami: começou / perdeu / venceu, a cada tentativa (dá a taxa de vitória por fase)
  function conta(acao) {
    const fase = faseAtual + 1;
    try { if (window.umami) window.umami.track(`Batalha das Torres F${fase}: ${acao}`, { fase, mundo: Biomas.bioma(faseAtual).nome }); } catch (_) { /* sem analytics, o jogo segue */ }
  }
  function comeca(f, direto = false) {
    if (travada(f)) { mostraLoja(f); return; }        // loja: das fases pagas em diante só depois da compra (site: 21; app: 12)
    // primeira fase de um mundo novo: o cenário do mundo anterior vira o novo antes de começar
    if (!direto && Biomas.abreMundo(f, blocoVisto)) { atravessa(f); return; }
    if (AB) { somAberturaDesliga(); AB = null; $('abertura').hidden = true; cam.fov = Abertura.LENTE.jogo; }    // jogar antes da abertura terminar
    TR = null; $('virada').hidden = true;
    faseAtual = f; J = L.nova(f, (Math.random() * 1e6) | 0, undefined, L.FASES[f].tutorial ? undefined : sobram(f));
    tut = J.fase.tutorial ? Tutorial.novo() : null; mostraTut();
    conta('começou');
    limpaTimers(); dedo = null; requestAnimationFrame(ajustaCamera);
    montaMundo(f);
    $('nome').textContent = `${f + 1}. ${J.fase.nome}`;
    $('hud').hidden = false; $('menu').hidden = true; $('fim').hidden = true;
    dica('');
    rodando = true; ajustaCamera();
    if (Biomas.bloco(f) !== blocoVisto) { blocoVisto = Biomas.bloco(f); if (!direto && !tut) mostraBloco(f); }   // no tutorial o cartão já fala   // só quando muda de bloco (recomeçar não repete)
    preparaProximo(f);
  }
  function limpaParts() {
    for (const q of parts) { cena.remove(q.m); if (q.m.material.map && !q.m.material.map.userData.fixa) q.m.material.map.dispose(); q.m.material.dispose(); }
    parts.length = 0;
  }
  // monta a ilha e os prédios da partida J (fase f dá o mundo: cores, clima e materiais)
  function montaMundo(f) {
    limpaParts();
    if (mundo) { cena.remove(mundo); libera(mundo); }
    aplicaBioma(Biomas.bioma(f)); raioT = 0;
    mundo = new T.Group(); cena.add(mundo); ilha(mundo, J);
    V = { predios: [], caminhos: new Map(), arraste: null, corte: null, intro: 0, fimT: 0, bomba: false, aviao: null };
    for (const p of J.predios) {
      const g = new T.Group(); g.position.set(p.x, 0, p.z); g.scale.setScalar(ESC); mundo.add(g);
      const v = { g, modelo: null, e: -1, dono: -1, sp: etiqueta(), pop: 0, treme: 0, anelR: null, sel: null };
      mundo.add(v.sp);
      if (p.tipo === 'canhao') { v.linhaMira = faixa(COR[p.dono], 0.14); v.linhaMira.visible = false; mundo.add(v.linhaMira); }
      if (p.tipo === 'torre' || p.tipo === 'canhao') {
        const ar = new T.Mesh(new T.RingGeometry(0.96, 1, 48), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
        ar.geometry.rotateX(-Math.PI / 2); ar.position.set(p.x, 0.02, p.z); mundo.add(ar); v.anelR = ar;
        if (p.tipo === 'torre') {                                // disco de dentro só na torre
          const dentro = new T.Mesh(new T.CircleGeometry(1, 48), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
          dentro.geometry.rotateX(-Math.PI / 2); dentro.position.set(p.x, 0.015, p.z); mundo.add(dentro); v.dentro = dentro;
        }
      }
      const sel = new T.Mesh(new T.RingGeometry(0.95, 1.12, 40), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      sel.geometry.rotateX(-Math.PI / 2); sel.position.set(p.x, 0.04, p.z); mundo.add(sel); v.sel = sel;
      V.predios.push(v);
    }
    V.previa = faixa(0xffffff, 0.3); V.previa.visible = false; mundo.add(V.previa);
    V.rastro = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xffffff, transparent: true })); V.rastro.renderOrder = 5; mundo.add(V.rastro);
  }

  // ---------- abertura: a câmera mergulha numa batalha de verdade (roteiro em abertura.js) e para na vista do menu ----------
  let AB = null, orbita0 = 0;                          // orbita0: de onde o giro do menu parte (continua o fim da abertura)
  function abertura() {
    J = L.nova(0, 7, Abertura.FASE, { bomba: false, reforco: false, congela: false });
    tut = null; montaMundo(0);
    for (const v of V.predios) { v.sp.visible = false; if (v.anelR) v.anelR.visible = false; if (v.dentro) v.dentro.visible = false; }   // sem plaquinhas e anéis: de perto ficariam enormes
    for (const [de, para, dono] of Abertura.ESTRADAS) L.cria(J, de, para, dono);
    for (let i = 0; i < Abertura.ANTES * 60; i++) L.passo(J, 1 / 60);   // já começa com tropa na estrada
    J.eventos.length = 0;
    AB = { t: 0 }; rodando = true;
    $('hud').hidden = true; $('menu').hidden = true; $('fim').hidden = true;
    const el = $('abertura'); el.hidden = false; el.classList.remove('sai'); animaAbertura();
    somAberturaLiga();
  }
  function animaAbertura() {
    const t = AB.t, q = Abertura.pose(t);
    cam.position.set(...q.pos); cam.lookAt(...q.alvo);
    if (cam.fov !== q.fov) { cam.fov = q.fov; cam.updateProjectionMatrix(); }
    const nv = Abertura.nuvens(t); $('abNuvens').style.opacity = nv; $('abNuvens').style.setProperty('--o', nv);
    $('abApresenta').style.opacity = Abertura.apresenta(t);
    $('abTitulo').style.opacity = Abertura.titulo(t);
    $('abVeu').style.opacity = Abertura.veu(t);
    somAbertura(t);
  }
  // som da abertura (direto na saída, sem o filtro que corta o agudo das espadas): vento + espadas batendo
  let SA = null;
  function somAberturaLiga() {
    $('abPula').textContent = 'Toque para pular';
    if (!somLigado) return;
    acordaAudio();
    if (!audio) return;
    try {
      const sr = audio.sampleRate, ruido = (seg, grave) => {
        const b = audio.createBuffer(1, Math.floor(sr * seg), sr), d = b.getChannelData(0);
        let m = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; m = grave ? 0.97 * m + 0.03 * w : w; d[i] = grave ? m * 5 : w; }
        return b;
      };
      const mestre = audio.createGain(); mestre.gain.value = 1; mestre.connect(audio.destination);
      const fonte = audio.createBufferSource(); fonte.buffer = ruido(2, true); fonte.loop = true;
      const filtro = audio.createBiquadFilter(); filtro.type = 'bandpass'; filtro.frequency.value = 400; filtro.Q.value = 0.8;
      const g = audio.createGain(); g.gain.value = 0;
      fonte.connect(filtro).connect(g).connect(mestre); fonte.start();
      SA = { mestre, fonte, filtro, g, estalo: ruido(0.06, false), ultima: 0, mudo: false };
      setTimeout(() => {                               // navegador sem gesto ainda (o app libera): o 1º toque liga o som, o 2º pula
        if (SA && AB && audio.state !== 'running') { SA.mudo = true; $('abPula').textContent = 'Toque para ouvir'; }
      }, 400);
    } catch (e) { SA = null; }
  }
  function somAbertura(t) {
    if (!SA) return;
    const v = Abertura.vento(t), agora = audio.currentTime;
    SA.g.gain.setTargetAtTime(v.vol, agora, 0.12); SA.filtro.frequency.setTargetAtTime(v.freq, agora, 0.12);
  }
  function espada(x, z) {                                // tlin metálico: parciais desafinadas que somem rápido + estalo do golpe
    if (!SA || audio.state !== 'running') return;
    const agora = audio.currentTime; if (agora - SA.ultima < 0.11) return; SA.ultima = agora;
    const vol = Abertura.espada(Math.hypot(cam.position.x - x, cam.position.y, cam.position.z - z)); if (vol <= 0.005) return;
    const t0 = agora + Math.random() * 0.03;
    for (const [f, d, k] of [[1870, 0.32, 1], [2790, 0.24, 0.6], [4130, 0.16, 0.45], [5310, 0.1, 0.3]]) {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = f * (0.96 + Math.random() * 0.08);
      g.gain.setValueAtTime(vol * k, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g).connect(SA.mestre); o.start(t0); o.stop(t0 + d + 0.02);
    }
    const s = audio.createBufferSource(), hp = audio.createBiquadFilter(), g = audio.createGain();
    s.buffer = SA.estalo; hp.type = 'highpass'; hp.frequency.value = 2500;
    g.gain.setValueAtTime(vol * 0.7, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
    s.connect(hp).connect(g).connect(SA.mestre); s.start(t0);
  }
  function somAberturaDesliga() {
    if (!SA) return;
    const { mestre, fonte } = SA; SA = null;
    try { mestre.gain.setTargetAtTime(0, audio.currentTime, 0.15); setTimeout(() => { try { fonte.stop(); mestre.disconnect(); } catch (e) { /* já parou */ } }, 900); } catch (e) { /* sem áudio */ }
  }

  function fimAbertura() {
    somAberturaDesliga();
    AB = null; rodando = false; J = null; V = null; limpaParts(); dica('');   // confete e fumaça da batalha de mentira não ficam por cima do menu
    cam.fov = Abertura.LENTE.jogo; cam.updateProjectionMatrix();
    for (const k in I) I[k].count = 0;                  // sem partida, as tropas da abertura não ficam paradas na ilha do menu
    balas.count = balasT.count = misseis.count = 0;
    cenario(0);
    orbita0 = Abertura.ORBITA.ang - performance.now() / 1000 * 0.2;
    const el = $('abertura'); el.classList.add('sai');   // o véu claro some devagar por cima do menu
    setTimeout(() => { if (!AB) el.hidden = true; }, 700);
    menu();
  }
  $('abertura').addEventListener('pointerdown', () => {
    if (!AB) return;
    if (SA && SA.mudo) { SA.mudo = false; $('abPula').textContent = 'Toque para pular'; return; }   // 1º toque só liga o som
    AB.t = Abertura.pula(AB.t);
  });
  let blocoVisto = -1;
  // gera com folga as texturas do próximo bloco, para a troca não travar
  function preparaProximo(f) {
    const b = Biomas.bioma(f + Biomas.POR_BLOCO); if (!b.tx) return;
    const faz = () => { for (const k in b.tx) if (!cacheTX[b.id + k]) { cacheTX[b.id + k] = textura(...b.tx[k]); cacheTX[b.id + k].userData.fixa = true; } };
    (window.requestIdleCallback || (fn => setTimeout(fn, 1500)))(faz);
  }
  // aviso grande ao entrar num bloco novo de fases
  let blocoT = 0;
  function mostraBloco(f, titulo = Biomas.bioma(f).nome, acima = `Mundo ${Biomas.bloco(f) + 1}`, segundos = 2.9) {
    const b = Biomas.bioma(f), el = $('faixaBloco');
    el.innerHTML = `<small>${acima}</small>${titulo}`; el.style.setProperty('--cor', b.cor); el.style.animationDuration = segundos + 's';
    el.classList.remove('some'); el.hidden = false; void el.offsetWidth; el.classList.add('mostra');
    clearTimeout(blocoT); blocoT = setTimeout(() => { el.classList.add('some'); }, 2400);
    el.addEventListener('animationend', () => { el.hidden = true; el.classList.remove('mostra'); }, { once: true });
  }


  // ---------- cenário parado (fundo do menu e começo da transição de mundo) ----------
  function cenario(f) {
    if (mundo) { cena.remove(mundo); libera(mundo); }
    const K = L.nova(f); mundo = new T.Group(); cena.add(mundo); ilha(mundo, K);
    for (const p of K.predios) { const m = modeloDe(p, p.tipo !== 'casa' ? L.estagioTorre(p) : Math.min(3, L.estagio(p.nivel))); m.position.set(p.x, 0, p.z); m.scale.setScalar(ESC); mundo.add(m); }
  }

  // ---------- transição de mundo: a ilha da última fase vai virando o mundo novo ----------
  // cores (céu, luz, mar e materiais) passam aos poucos; o clima novo começa a cair; no clarão troca para a fase nova
  function alvoCores(b) {
    const v = (k, d) => b[k] ?? d, m = {};
    for (const k in M0) m[k] = (b.m && b.m[k]) ?? M0[k];
    return { fundo: v('fundo', 0x1d8fa8), ceu: v('ceu', 0xfff3dc), chao: v('chaoLuz', 0x3e7f88), amb: v('amb', 0.85), sol: v('sol', 0xfff4e0), solI: v('solI', 2.7),
      exp: v('exp', 1.05), raso: v('raso', 0x5fe0d2), mar: v('mar', 0x0f7f9c), esp: v('espuma', 1), m };
  }
  const corB = new T.Color();
  function misturaCores(A, B, k) {
    const c = (alvo, a, b) => alvo.setHex(a).lerp(corB.setHex(b), k), n = (a, b) => a + (b - a) * k, U = marM.uniforms;
    c(cena.background, A.fundo, B.fundo); c(cena.fog.color, A.fundo, B.fundo); c(hemi.color, A.ceu, B.ceu); c(hemi.groundColor, A.chao, B.chao);
    hemi.intensity = hemi.userData.base = n(A.amb, B.amb); c(sol.color, A.sol, B.sol); sol.intensity = n(A.solI, B.solI); renderer.toneMappingExposure = n(A.exp, B.exp);
    c(U.uRaso.value, A.raso, B.raso); c(U.uFundo.value, A.mar, B.mar); c(U.uLonge.value, A.fundo, B.fundo); U.uEsp.value = n(A.esp, B.esp);
    for (const k in M0) c(M[k].color, A.m[k], B.m[k]);
  }
  const VIRADA = { cores: 2.6, clarao: 3.0, fim: 3.6 };            // segundos
  function atravessa(f) {
    limpaTimers(); dedo = null; tut = null; mostraTut();
    if (AB) { somAberturaDesliga(); AB = null; $('abertura').hidden = true; cam.fov = Abertura.LENTE.jogo; cam.updateProjectionMatrix(); }
    limpaParts();
    J = null; V = null; rodando = false; dica('');
    $('hud').hidden = true; $('menu').hidden = true; $('fim').hidden = true; $('geada').classList.remove('on');
    const de = Biomas.bioma(f - 1), para = Biomas.bioma(f);
    aplicaBioma(de); cenario(f - 1);
    semeiaClima(para.clima || null);                                // a neve (ou a chuva, as brasas…) já começa a cair no mundo velho
    const B = alvoCores(para); B.m.grama = new T.Color(para.cor).lerp(new T.Color(0xffffff), 0.45).getHex();
    TR = { f, t: 0, A: alvoCores(de), B, trocou: false };
    const el = $('virada'); el.style.setProperty('--cor', para.cor); el.className = ''; el.hidden = false;
    blocoVisto = Biomas.bloco(f);
    mostraBloco(f, Biomas.bemVindo(para), `Fase ${f + 1}`, VIRADA.fim + 1.4);
    sino(523, 1.4, 0.04); sino(659, 1.4, 0.035, 0.5); sino(784, 1.6, 0.035, 1.0); sino(1046, 2.0, 0.03, 1.6);
  }
  function animaVirada(dt) {
    TR.t += dt;
    const k = Math.min(1, TR.t / VIRADA.cores), suave = k * k * (3 - 2 * k), el = $('virada');
    if (!TR.trocou) misturaCores(TR.A, TR.B, suave);
    el.style.opacity = TR.trocou ? Math.max(0, 1 - (TR.t - VIRADA.clarao) / (VIRADA.fim - VIRADA.clarao)) : TR.t < VIRADA.cores ? suave * 0.75 : 1;
    if (TR.t >= VIRADA.cores && !el.classList.contains('clarao')) el.classList.add('clarao');
    if (TR.t >= VIRADA.clarao && !TR.trocou) { TR.trocou = true; const f = TR.f; comeca(f, true); TR = { f, t: VIRADA.clarao, trocou: true }; el.hidden = false; el.classList.add('clarao', 'sai'); }
    if (TR && TR.t >= VIRADA.fim) { TR = null; el.hidden = true; el.className = ''; el.style.opacity = ''; }
  }

  // ---------- tutorial (fase 1): cartão no alto, tela escura com destaque e mão mostrando o gesto ----------
  function mostraTut() {
    const el = $('tut');
    if (!tut) { el.hidden = true; return; }
    const p = Tutorial.passo(tut);
    if (Tutorial.final(tut)) { el.hidden = true; dica(p.texto, p.segundos || 4); return; }
    $('tutTexto').textContent = p.texto;
    $('tutOk').hidden = !p.botao; if (p.botao) $('tutOk').textContent = p.botao;
    el.classList.remove('novo'); void el.offsetWidth; el.classList.add('novo');
  }
  $('tutOk').onclick = () => { if (tut) { tut.ok = true; if (Tutorial.avanca(tut, J, 0)) mostraTut(); } };
  $('tutPula').onclick = () => {                         // já sabe jogar: vai direto para a fase 2
    tut = null; mostraTut(); conta('pulou tutorial');
    guarda.poe('torrinhas.fase', Math.max(salvo(), 1)); comeca(1);
  };
  const foco = $('foco'), fx = foco.getContext('2d'), mao = $('mao');
  function telaDe(x, y, z) {
    const v = new T.Vector3(x, y, z).project(cam), r = canvas.getBoundingClientRect();
    return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height];
  }
  function pontoFoco(alvo) {                               // [x, y, raio] na tela
    if (alvo === 'ajudas') {
      const so = Tutorial.passo(tut).so, b = (so && $('ajudas').querySelector(`[data-a="${so}"]`)) || $('ajudas'), r = b.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2, Math.max(r.width, r.height) / 2 + 12];
    }
    if (alvo === 'estrada') {
      const c = Tutorial.estrada(J); if (!c) return null;
      const [x, y] = telaDe((c.ax + c.bx) / 2, 0.1, (c.az + c.bz) / 2); return [x, y, 64];
    }
    const p = J.predios[alvo]; if (!p) return null;
    const topo = (V.predios[alvo].modelo ? V.predios[alvo].modelo.userData.topo : 1.5) * ESC;
    const [x0, y0] = telaDe(p.x, 0, p.z), [x1, y1] = telaDe(p.x, topo + 0.5, p.z), [x2] = telaDe(p.x + 1.1, 0, p.z);
    return [(x0 + x1) / 2, (y0 + y1) / 2, Math.max(48, Math.abs(y1 - y0) / 2 + 18, Math.abs(x2 - x0) + 10)];
  }
  function desenhaFoco(agora) {
    const ativo = !!(tut && rodando && J && !$('hud').hidden && !Tutorial.final(tut));
    if ($('tut').hidden === ativo) $('tut').hidden = !ativo;
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio, 2);
    if (foco.width !== Math.round(w * d) || foco.height !== Math.round(h * d)) { foco.width = Math.round(w * d); foco.height = Math.round(h * d); }
    fx.setTransform(d, 0, 0, d, 0, 0); fx.clearRect(0, 0, w, h);
    const p = ativo ? Tutorial.passo(tut) : null, pts = p && p.foco ? p.foco.map(pontoFoco).filter(Boolean) : [];
    if (p && pts.length && p.escuro !== false) {                          // tudo escuro menos os destaques
      fx.fillStyle = 'rgba(8,16,32,.66)'; fx.fillRect(0, 0, w, h);
      fx.globalCompositeOperation = 'destination-out';
      for (const [x, y, r] of pts) { const g = fx.createRadialGradient(x, y, r * 0.82, x, y, r * 1.12); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); fx.fillStyle = g; fx.beginPath(); fx.arc(x, y, r * 1.12, 0, 7); fx.fill(); }
      fx.globalCompositeOperation = 'source-over';
    }
    for (const [x, y, r] of pts) {                                        // anel pulsando em volta de cada destaque
      fx.strokeStyle = 'rgba(255,224,102,.95)'; fx.lineWidth = 4; fx.beginPath(); fx.arc(x, y, r * (1 + Math.sin(agora * 5) * 0.05), 0, 7); fx.stroke();
    }
    // mão: arrasta de um ponto ao outro (ou corta a estrada de lado a lado)
    let a = null, b = null;
    if (p && p.mao) {
      if (p.mao[0] === 'estrada') {
        const c = Tutorial.estrada(J), m = pontoFoco('estrada');
        if (c && m) { const [x0, y0] = telaDe(c.ax, 0, c.az), [x1, y1] = telaDe(c.bx, 0, c.bz), L2 = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L2 * 70, ny = (x1 - x0) / L2 * 70; a = [m[0] - nx, m[1] - ny]; b = [m[0] + nx, m[1] + ny]; }
      } else { const pa = pontoFoco(p.mao[0]), pb = pontoFoco(p.mao[1]); if (pa && pb) { a = pa; b = pb; } }
    }
    mao.hidden = !a;
    if (a) {
      const k = (agora % 1.9) / 1.9, u = Math.min(1, Math.max(0, (k - 0.15) / 0.55)), e = u * u * (3 - 2 * u);
      mao.style.transform = `translate(${a[0] + (b[0] - a[0]) * e}px, ${a[1] + (b[1] - a[1]) * e}px)`;
      mao.style.opacity = k < 0.08 ? k / 0.08 : k > 0.82 ? Math.max(0, (1 - k) / 0.18) : 1;
    }
  }

  let dicaT = 0;
  function dica(txt, segundos = 0) {
    const d = $('dica'); clearTimeout(dicaT);
    if (!txt) { d.classList.add('fora'); return; }
    d.textContent = txt; d.classList.remove('fora');
    if (segundos) dicaT = setTimeout(() => d.classList.add('fora'), segundos * 1000);
  }

  function sincroniza(dt, agora) {
    // prédios
    for (const p of J.predios) {
      const v = V.predios[p.id], e = p.tipo !== 'casa' ? L.estagioTorre(p) : Math.min(3, L.estagio(p.nivel));
      if (e !== v.e) {
        if (v.modelo) v.g.remove(v.modelo);
        v.modelo = modeloDe(p, e);
        v.g.add(v.modelo); if (v.e >= 0) v.pop = 1; v.e = e; v.dono = p.dono;
      }
      if (p.dono !== v.dono) { pinta(v.modelo, p.dono); v.dono = p.dono; }
      // animações: pulo ao mudar, tremida ao apanhar
      v.pop = Math.max(0, v.pop - dt * 2.2); v.treme = Math.max(0, v.treme - dt * 4);
      const s = 1 + Math.sin(v.pop * Math.PI * 3) * v.pop * 0.18;
      v.modelo.scale.set(s, 1 + (s - 1) * -1.2 + v.pop * 0.1, s);
      v.g.position.x = p.x + Math.sin(agora * 60) * v.treme * 0.05;
      v.modelo.traverse(o => { if (o.userData.bandeira) o.rotation.y = Math.sin(agora * 4 + p.id) * 0.3; });
      if (v.modelo.userData.chamines && p.dono !== L.NEUTRO) for (const [cx, cy, cz] of v.modelo.userData.chamines)
        if (parts.length < TETO * 0.6 && Math.random() < dt * 2.5) fumaca(p.x + cx * ESC, p.z + cz * ESC, 1, cy * ESC * v.modelo.scale.y, 0x8f8f8f);
      if (p.tipo === 'torre') {
        const c = v.modelo.userData.cabeca; let d = p.mira - c.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); c.rotation.y += d * Math.min(1, dt * 12);
        const R = L.raioTorre(p), on = p.dono !== L.NEUTRO;
        v.anelR.scale.setScalar(R); v.dentro.scale.setScalar(R);
        v.anelR.material.color.setHex(COR[p.dono]); v.dentro.material.color.setHex(COR[p.dono]);
        v.anelR.material.opacity = on ? 0.55 : 0.18; v.dentro.material.opacity = on ? 0.08 : 0;
        for (const c of v.modelo.userData.canos) c.position.z = v.modelo.userData.cano0 - Math.max(0, 0.15 - (p.tiro || 0)) * 0.6;
      }
      if (p.tipo === 'canhao') {
        const u = v.modelo.userData, c = u.cabeca; let d = (p.mira || 0) - c.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); c.rotation.y += d * Math.min(1, dt * 8);
        const recuo = Math.max(0, 0.2 - (p.tiro || 0)) * 0.5; u.canos[0].position.z = u.cano0 - recuo; u.canos[1].position.z = u.boca0 - recuo;
        const mirando = V.arraste && V.arraste.mira && V.arraste.de === p.id;
        v.anelR.scale.setScalar(L.ARTILHARIA.alcance); v.anelR.material.color.setHex(0xff8a3d); v.anelR.material.opacity = mirando ? 0.6 : 0;
        const a = p.alvo != null ? J.predios[p.alvo] : null, ativa = a && p.dono !== L.NEUTRO && a.dono !== p.dono && a.dono !== L.NEUTRO;
        v.linhaMira.visible = !!ativa;
        if (ativa) { poeFaixa(v.linhaMira, p.x, p.z, a.x, a.z, 0.05); v.linhaMira.material.uniforms.uCor.value.setHex(COR[p.dono]); v.linhaMira.material.uniforms.uA.value = 0.55; v.linhaMira.material.uniforms.uT.value = agora; }
      }
      if (v.modelo.userData.radar) v.modelo.userData.radar.rotation.y = agora * 1.6;
      const usadas = p.tipo === 'casa' && p.dono === L.JOGADOR ? L.saindo(J, p).length : 0;
      const icone = p.tipo === 'canhao' ? 'mira' : p.wt === 2 ? 'tanque' : p.wt === 4 ? 'aviao' : p.wt === 5 ? 'navio' : null;
      desenhaEtiqueta(v.sp, p.nivel, p.dono, p.tipo === 'casa' && p.dono === L.JOGADOR ? L.vagas(p.nivel) : 0, usadas, p.nivel >= p.max, icone);
      v.sp.position.set(p.x, v.modelo.userData.topo * v.modelo.scale.y * ESC + 0.4, p.z);
      // anel de seleção
      const bombavel = V.bomba && p.dono !== L.JOGADOR && p.dono !== L.NEUTRO;      // escolhendo o alvo do bombardeio
      const alvo = (V.arraste && (V.arraste.de === p.id || V.arraste.para === p.id)) || bombavel ? 0.9 : 0;
      v.sel.material.opacity += (alvo - v.sel.material.opacity) * Math.min(1, dt * 14);
      v.sel.material.color.setHex(bombavel ? 0xff8a3d : V.arraste && V.arraste.para === p.id && !V.arraste.ok ? 0xff4040 : 0xffffff);
      v.sel.scale.setScalar(1 + Math.sin(agora * 6) * 0.04);
    }
    // caminhos: cria, atualiza e some com fade
    const vivos = new Set();
    for (const c of J.caminhos) {
      vivos.add(c.id); let f = V.caminhos.get(c.id);
      if (!f && c.pts) {                                          // rota do navio: pelo mar em volta da ilha, depois a pé
        f = new T.Group(); f.userData.mar = true; f.userData.cresce = 0; f.userData.a = 1;
        for (let i = 1; i < c.pts.length; i++) f.add(faixa(COR[c.dono], 0.26));
        mundo.add(f); V.caminhos.set(c.id, f);
      }
      if (!f) {
        f = faixa(COR[c.dono]); poeFaixa(f, c.ax, c.az, c.bx, c.bz); mundo.add(f); f.userData.cresce = 0; V.caminhos.set(c.id, f);
        if (J.predios[c.de].wt === 4 && !AB) { f.material.depthTest = false; f.renderOrder = 6; }   // rota aérea: aparece por cima de prédio e pedra (na abertura não: de perto ficaria por cima de tudo)
      }
      const oposta = J.caminhos.some(o => o.de === c.para && o.para === c.de && o.dono !== c.dono);
      const meta = oposta ? 0.5 : 1; f.userData.cresce += (meta - f.userData.cresce) * Math.min(1, dt * 6);
      const k = f.userData.cresce;
      if (f.userData.mar) { poeRotaMar(f, c, k, 1, agora); continue; }
      const ex = c.ax + (c.bx - c.ax) * k, ez = c.az + (c.bz - c.az) * k;
      poeFaixa(f, c.ax, c.az, ex, ez);
      f.material.uniforms.uA.value = 1; f.material.uniforms.uT.value = agora;
    }
    for (const [id, f] of V.caminhos) if (!vivos.has(id)) {
      if (f.userData.mar) {                                       // rota do navio some junto, pedaço por pedaço
        f.userData.a -= dt * 4;
        for (const s of f.children) { s.material.uniforms.uA.value = Math.max(0, f.userData.a); s.material.uniforms.uT.value = agora; }
        if (f.userData.a <= 0) { mundo.remove(f); for (const s of f.children) { s.material.dispose(); s.geometry.dispose(); } V.caminhos.delete(id); }
        continue;
      }
      f.material.uniforms.uA.value -= dt * 4; f.material.uniforms.uT.value = agora;
      if (f.material.uniforms.uA.value <= 0) { mundo.remove(f); f.material.dispose(); f.geometry.dispose(); V.caminhos.delete(id); }
    }
    // tropas
    const mx = new T.Matrix4(), q = new T.Quaternion(), pos = new T.Vector3(), esc = new T.Vector3(1, 1, 1), up = new T.Vector3(0, 1, 0), cor = new T.Color(), escT = new T.Vector3(ESC_T, ESC_T, ESC_T), corOuro = new T.Color(0xffd84d), escTurbo = new T.Vector3(ESC_T * 1.25, ESC_T * 1.25, ESC_T * 1.25), qT = new T.Quaternion(), corT = new T.Color();
    let ns = 0, nt = 0, na = 0, nv = 0, nn = 0;
    const congelado = J.congela > 0;
    for (const t of J.tropas) {
      const p = L.posTropa(J, t), ang = Math.atan2(t.bx - t.ax, t.bz - t.az) + (t.volta ? Math.PI : 0);
      q.setFromAxisAngle(up, ang); cor.setHex(COR[t.dono]);
      if (congelado && t.dono !== L.JOGADOR) cor.lerp(COR_GELO, 0.65);             // congelados ficam azulados
      if (t.pts) q.setFromAxisAngle(up, L.pontoRota(t, t.s).ang + (t.volta ? Math.PI : 0));   // segue o trecho da rota
      if (t.tipo === 4 && L.noMar(t)) {
        const e4 = t.turbo ? escNavioT : escNavio;
        pos.set(p.x, -0.84 + Math.sin(agora * 2.5 + t.id) * 0.015, p.z); mx.compose(pos, q, e4);
        I.navio.setMatrixAt(nn, mx); I.navio.setColorAt(nn, cor); I.espuma.setMatrixAt(nn, mx); nn++;
        continue;
      }
      if (t.tipo === 3) {
        const e3 = t.turbo ? escTurbo : escT, alt = 0.85 + Math.sin(agora * 3 + t.id) * 0.05;
        pos.set(p.x, alt, p.z); mx.compose(pos, q, e3); I.aviao.setMatrixAt(nv, mx); I.aviao.setColorAt(nv, cor); I.helice.setMatrixAt(nv, mx);
        pos.set(p.x, 0.03, p.z); mx.compose(pos, q, e3); I.sombra.setMatrixAt(nv, mx); nv++;
        continue;
      }
      if (t.tipo === 2) {
        const e2 = t.turbo ? escTurbo : escT;
        pos.set(p.x, Math.abs(Math.sin(agora * 20 + t.id)) * 0.012, p.z); mx.compose(pos, q, e2);
        I.tanque.setMatrixAt(nt, mx); I.esteira.setMatrixAt(nt, mx); I.tanque.setColorAt(nt, cor);
        // a torre mira o alvo por 1 s depois do tiro; o cano recua logo após disparar
        const quer = t.mira != null && (t.tiro || 0) < 1 ? t.mira : ang, recuo = Math.max(0, 0.15 - (t.tiro || 0)) * 0.35;
        if (t._torre == null) t._torre = ang;                       // ângulo da torre só do desenho, gira suave
        const dA = Math.atan2(Math.sin(quer - t._torre), Math.cos(quer - t._torre)); t._torre += dA * Math.min(1, dt * 12);
        const mira = t._torre;
        qT.setFromAxisAngle(up, mira); mx.compose(pos, qT, e2);
        I.torreT.setMatrixAt(nt, mx); I.torreT.setColorAt(nt, corT.copy(cor).multiplyScalar(0.72));
        pos.x -= Math.sin(mira) * recuo * e2.x; pos.z -= Math.cos(mira) * recuo * e2.x; mx.compose(pos, qT, e2);
        I.cano.setMatrixAt(nt, mx); nt++;
      } else {
        const pulo = Math.abs(Math.sin(agora * 14 + t.id * 1.7)) * 0.07;
        const fuzileiro = !!t.pts;                                // desembarcou do navio: soldado com armadura, subindo da praia
        pos.set(p.x, (fuzileiro ? alturaMar(p.x, p.z) : 0) + pulo, p.z); mx.compose(pos, q, t.turbo || fuzileiro ? escTurbo : escT);
        I.corpo.setMatrixAt(ns, mx); I.cab.setMatrixAt(ns, mx); I.rosto.setMatrixAt(ns, mx); I.elmo.setMatrixAt(ns, mx);
        I.corpo.setColorAt(ns, cor); I.elmo.setColorAt(ns, t.turbo ? corOuro : cor.clone().multiplyScalar(0.8)); ns++;
        if (t.turbo || fuzileiro) { I.peito.setMatrixAt(na, mx); I.ombro.setMatrixAt(na, mx); I.pluma.setMatrixAt(na, mx); I.pluma.setColorAt(na, cor); na++; }
      }
    }
    for (const [k, n] of [['corpo', ns], ['cab', ns], ['rosto', ns], ['elmo', ns], ['tanque', nt], ['esteira', nt], ['torreT', nt], ['cano', nt], ['peito', na], ['ombro', na], ['pluma', na], ['aviao', nv], ['helice', nv], ['sombra', nv], ['navio', nn], ['espuma', nn]]) {
      I[k].count = n; I[k].instanceMatrix.needsUpdate = true; if (I[k].instanceColor) I[k].instanceColor.needsUpdate = true;
    }
    let nb = 0, nbt = 0;
    for (const b of J.balas) {
      pos.set(b.x, b.y, b.z); mx.compose(pos, q.identity(), esc);
      if (b.tanque) balasT.setMatrixAt(nbt++, mx); else balas.setMatrixAt(nb++, mx);
    }
    balas.count = nb; balas.instanceMatrix.needsUpdate = true; balasT.count = nbt; balasT.instanceMatrix.needsUpdate = true;
    let nm = 0; const alvoV = new T.Vector3();
    for (const m of J.misseis) {
      const u = Math.min(1, m.t / L.ARTILHARIA.voo), u2 = Math.min(1, u + 0.02);
      const arco = k => 0.7 + 4 * ALTURA_MISSIL * k * (1 - k);
      pos.set(m.x0 + (m.x1 - m.x0) * u, arco(u), m.z0 + (m.z1 - m.z0) * u);
      alvoV.set(m.x0 + (m.x1 - m.x0) * u2, arco(u2), m.z0 + (m.z1 - m.z0) * u2);
      mx.lookAt(alvoV, pos, up); q.setFromRotationMatrix(mx); mx.compose(pos, q, esc); misseis.setMatrixAt(nm++, mx);
      if (parts.length < TETO * 0.6 && Math.random() < 0.5) fumaca(pos.x, pos.z, 1, pos.y, 0xd9d9d9);
    }
    misseis.count = nm; misseis.instanceMatrix.needsUpdate = true;
  }

  // ---------- ajudas (cada uma uma vez por mundo) ----------
  const COR_GELO = new T.Color(0xc8eeff);
  const retoma = () => { if (emJogo() && $('menu').hidden && $('fim').hidden && (!$('loja') || $('loja').hidden)) rodando = true; };   // só volta a rodar se nada mais estiver por cima
  // as 3 ajudas ficam sempre à vista embaixo do placar: um toque usa (a bomba pede o alvo, com o jogo pausado)
  const tutBloqueia = tipo => !!tut && !Tutorial.final(tut) && Tutorial.passo(tut).so !== tipo;   // tutorial: só a ajuda da lição
  function usaAjuda(tipo) {
    if (!emJogo()) return;
    if (V.bomba) { V.bomba = false; retoma(); dica(''); if (tipo === 'bomba') return; }   // tocar na bomba de novo cancela
    if (!rodando || !J.ajudas[tipo] || tutBloqueia(tipo)) return;
    if (tipo === 'bomba') { if (V.arraste || V.corte) solta(null, true); V.bomba = true; rodando = false; dica('Toque num prédio inimigo'); return; }
    L.ajuda(J, tipo);
  }
  for (const b of $('ajudas').children) b.dataset.dica = b.title;
  $('ajudas').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { usaAjuda(b.dataset.a); mostraAjudas(); } });
  function mostraAjudas() {
    for (const b of $('ajudas').children) {
      const a = b.dataset.a, usada = J.usadas.includes(a), gasta = !J.ajudas[a] && !usada;   // gasta: já usada em outra fase deste mundo
      b.disabled = gasta || tutBloqueia(a); b.classList.toggle('usada', usada); b.classList.toggle('ativa', !!V.bomba && a === 'bomba');
      const txt = gasta ? 'Já usada neste mundo' : b.dataset.dica; if (b.title !== txt) b.title = txt;
      if (a === 'congela') { const txt = J.congela > 0 ? Math.ceil(J.congela) + ' s' : 'Congela'; if (b.lastChild.textContent !== txt) b.lastChild.textContent = txt; b.classList.toggle('gelo', J.congela > 0); }
    }
  }
  // avião grande cruza a ilha, solta a bomba no alvo e segue até sumir
  function bombardeiro(p) {
    const dx = 0.8, dz = -0.6, de = 12, x0 = p.x - dx * de, z0 = p.z - dz * de;
    const g = aviaozinho(mundo, M.dono[L.JOGADOR], x0, 2.8, z0, 3.4, Math.atan2(dx, dz));
    V.aviao = { g, p, x0, z0, dx, dz, de, t: 0, solta: false, bomba: null };
    tom(150, 1.6, 'triangle', 0.03, 0, 110, 0.5);
  }
  function voaAviao(dt) {
    const a = V.aviao; if (!a) return;
    if (rodando) a.t += dt;
    const voo = L.AJUDA.voo, s = a.t / voo * a.de;                          // chega no alvo em AJUDA.voo segundos
    a.g.position.set(a.x0 + a.dx * s, 2.8 + Math.sin(a.t * 3) * 0.06, a.z0 + a.dz * s);
    a.g.children[a.g.children.length - 1].rotation.z = a.t * 40;
    if (!a.solta && a.t >= voo - 0.45) {
      a.solta = true; a.bomba = new T.Mesh(geo.esfera, M.escuro); a.bomba.scale.set(0.16, 0.16, 0.26); mundo.add(a.bomba);
    }
    if (a.bomba) {
      const k = Math.min(1, (a.t - (voo - 0.45)) / 0.45);
      a.bomba.position.set(a.p.x - a.dx * (1 - k) * 0.8, 2.6 * (1 - k * k), a.p.z - a.dz * (1 - k) * 0.8);
      if (k >= 1) { mundo.remove(a.bomba); a.bomba = null; }
    }
    if (a.t > voo * 2.2) { mundo.remove(a.g); V.aviao = null; }
  }

  function trataEventos() {
    const JOG = AB ? -1 : L.JOGADOR;                    // na abertura as duas IAs jogam: ninguém é "você"
    const agoraS = performance.now() / 1000;
    for (const e of J.eventos) {
      const v = e.id != null ? V.predios[e.id] : null, p = e.id != null ? J.predios[e.id] : null;
      switch (e.tipo) {
        case 'captura':
          if (!p) break;
          v.pop = 1; confete(p.x, 1, p.z, COR[e.dono], 22, 4); anel(p.x, p.z, COR[e.dono], 2);
          som.captura(e.dono === JOG);
          if (p.tipo === 'canhao' && e.dono === JOG && !V.dicaCanhao) { V.dicaCanhao = true; dica('Arraste da artilharia até um prédio inimigo para mirar', 4); }
          break;
        case 'estagio': if (v) { v.pop = 1; confete(p.x, 1.4, p.z, e.sobe ? 0xffe066 : 0x999999, e.sobe ? 16 : 6, 3); }
          break;
        case 'vaga': if (v && e.dono === JOG) evolui(p, v); break;
        case 'alcance': if (v && e.dono === JOG) evolui(p, v, e.estagio >= 3 ? 'MAX!' : '+alcance'); else if (v) v.pop = 1; break;
        case 'missil': if (v) { confete(p.x, 0.9, p.z, 0xffb347, 4, 1.5); fumaca(p.x, p.z, 2, 0.8, 0xcfcfcf); som.canhao(); } break;
        case 'bombardeio': bombardeiro(J.predios[e.alvo]); dica(''); break;
        case 'bomba': if (e.perdida) { fumaca(e.x, e.z, 4, 0.4, 0xcfcfcf); dica('O alvo já não era inimigo: a ajuda voltou', 3); break; }
          confete(e.x, 0.6, e.z, 0xff8a3d, 30, 5); confete(e.x, 0.8, e.z, 0xffe066, 16, 4); fumaca(e.x, e.z, 10, 0.4, 0x8a8a8a);
          anel(e.x, e.z, 0xff8a3d, 2.4); anel(e.x, e.z, 0xffffff, 1.6); if (v) { v.pop = 1; v.treme = 1; } som.explode(); setTimeout(som.explode, 120); break;
        case 'reforco': for (const [id, ganho] of e.ids) evolui(J.predios[id], V.predios[id], '+' + ganho); break;
        case 'congela': dica('Inimigos congelados!', 2); sino(1047, 1.2, 0.035); sino(1319, 1.2, 0.03, 0.1); sino(1568, 1.4, 0.025, 0.2); break;
        case 'explode': confete(e.x, 0.4, e.z, 0xff8a3d, 10, 3); fumaca(e.x, e.z, 4, 0.3, 0x9a9a9a); anel(e.x, e.z, 0xff8a3d, 1.2); som.explode(); break;
        case 'mira': if (e.alvo != null && J.predios[e.id].dono === JOG) som.liga(); break;
        case 'tiroPredio': if (v) { confete(p.x, 1.6, p.z, 0xffb347, 3, 1.3); som.tiro(); } break;
        case 'maximo': if (v && e.dono === JOG && p.tipo === 'casa') evolui(p, v, 'MAX!'); else if (v && p.tipo === 'casa') { v.pop = 1; confete(p.x, 2, p.z, 0xffd84d, 14, 3); } break;
        case 'tiroTanque': confete(e.x, 0.42, e.z, 0xffb347, 2, 0.9); fumaca(e.x, e.z, 1, 0.38, 0xb8b8b8);
          if (agoraS - somTanque > 0.3) { somTanque = agoraS; som.canhao(); } break;
        case 'repasse': if (v && agoraS - (v.ultRepasse || 0) > 0.18) { v.ultRepasse = agoraS; confete(p.x, 1.8, p.z, 0xffd84d, 2, 1.6); } break;
        case 'cresce': if (v) v.pop = Math.max(v.pop, 0.25); break;
        case 'golpe': if (v) { v.treme = 1; som.golpe(); if (AB) espada(p.x, p.z); } break;
        case 'briga': if (AB) espada(e.x, e.z); fumaca(e.x, e.z, 2); confete(e.x, 0.2, e.z, COR[e.donos[0]], 2, 1.5); som.golpe(); break;
        case 'acerto': fumaca(e.x, e.z, 1); break;
        case 'morre': break;
        case 'tiro': if (v) { confete(p.x, 1.45, p.z, 0xffd166, 3, 1.2); som.tiro(); } break;
        case 'corte': confete(e.x, 0.15, e.z, COR[e.dono], e.f > 0 ? 10 : 0, 2); if (e.f > 0) som.corta(); break;
        case 'caminho': if (e.dono === JOG) som.liga(); break;
        case 'fim': if (!AB) termina(e.estado); break;
      }
    }
    J.eventos.length = 0;
  }

  function hud() {
    const f = L.forcas(J), tot = Object.values(f).reduce((a, b) => a + b, 0) || 1, el = $('forca');
    const donos = Object.keys(f).sort((a, b) => a - b);
    if (el.dataset.k !== donos.join()) { el.innerHTML = donos.map(d => `<i style="background:${CSS[d]}"></i>`).join(''); el.dataset.k = donos.join(); }
    [...el.children].forEach((i, k) => { i.style.flexGrow = f[donos[k]] / tot; });
    const pct = donos.map(d => `<b style="color:${CSS[d]}">${Math.round(f[d] / tot * 100)}%</b>`).join('');
    if ($('pct').innerHTML !== pct) $('pct').innerHTML = pct;
    mostraAjudas();
    $('geada').classList.toggle('on', J.congela > 0);
  }

  function termina(estado) {
    rodando = false; V.arraste = null; V.bomba = false; dica(''); $('geada').classList.remove('on'); tut = null; mostraTut();
    if (V.aviao) { mundo.remove(V.aviao.g); if (V.aviao.bomba) mundo.remove(V.aviao.bomba); V.aviao = null; }   // não deixa avião parado no ar atrás da tela de fim
    const venceu = estado === 'venceu';
    const ultima = faseAtual === L.FASES.length - 1;
    const est = venceu ? (J.t < 60 ? 3 : J.t < 150 ? 2 : 1) : 0;
    if (venceu) {
      guarda.poe('torrinhas.fase', Math.max(salvo(), Math.min(faseAtual + 1, L.FASES.length - 1)));
      if (!J.fase.tutorial) gasta(faseAtual, J.usadas);
      if (window.Final) guarda.poe('torrinhas.estrelas', JSON.stringify(window.Final.anotaEstrela(estrelas(), faseAtual, est)));
      if (ultima) guarda.poe('torrinhas.zerou', '1');
      som.vence(); conta('venceu');
      const rajadas = ultima ? 30 : 6;                                // fase 100: festa maior
      for (let i = 0; i < rajadas; i++) timers.push(setTimeout(() => confete((Math.random() - 0.5) * 8, 3, (Math.random() - 0.5) * 10, [0x3d8bfd, 0xffe066, 0xff5a5f, 0x7cc95e][i % 4], 26, 5), i * 160));
    } else { som.perde(); conta('perdeu'); }
    const mostraFim = () => {
      $('fimTitulo').textContent = venceu ? 'Vitória!' : 'Derrota';
      $('fimTitulo').style.color = venceu ? '#3d8bfd' : '#ff5a5f';
      $('fimEstrelas').innerHTML = venceu ? [0, 1, 2].map(i => `<span style="animation-delay:${0.15 + i * 0.15}s;opacity:${i < est ? 1 : 0.2}">★</span>`).join('') : '';
      $('fimTexto').textContent = venceu ? `Ilha conquistada em ${Math.round(J.t)} s` : 'Seus castelos caíram. Tente de novo!';
      $('bProxima').hidden = !venceu || ultima;
      $('fim').hidden = false;
    };
    const convite = () => { if (window.Convite) window.Convite.mostra(() => !$('fim').hidden && J && J.estado === 'venceu'); };   // site: convite para pedir um jogo
    timers.push(setTimeout(() => {
      if (venceu && ultima && window.Final) {                         // zerou: comemoração do final, depois a tela de vitória
        window.Final.mostra({ estrelas: window.Final.totalEstrelas(estrelas()), max: L.FASES.length * 3, app: ehApp,
          aoFechar: () => { mostraFim(); convite(); } });
      } else { mostraFim(); if (venceu && ultima) convite(); }
    }, venceu ? 1100 : 700));
  }

  // ---------- toque ----------
  function noChao(ev) {
    const r = canvas.getBoundingClientRect();
    ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, cam); const v = new T.Vector3(); ray.ray.intersectPlane(chao, v); return v;
  }
  function predioNaTela(ev, folgaPx = 30) {          // distância do dedo ao "tronco" do prédio (base→topo) na tela
    const r = canvas.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
    const tela = v => { v.project(cam); return [(v.x + 1) / 2 * r.width, (1 - v.y) / 2 * r.height]; };
    let melhor = null, md = Infinity;
    for (const p of J.predios) {
      const vp = V.predios[p.id], topo = (vp.modelo ? vp.modelo.userData.topo : 1.5) * ESC;
      const [ax, ay] = tela(new T.Vector3(p.x, 0, p.z)), [bx, by] = tela(new T.Vector3(p.x, topo, p.z));
      const [ex, ey] = tela(new T.Vector3(p.x + ESC * 0.85, 0, p.z));
      const larg = Math.abs(ex - ax) + folgaPx, d = L.distSeg(px, py, ax, ay, bx, by);
      if (d < larg && d < md) { md = d; melhor = p; }
    }
    return melhor;
  }
  function predioEm(x, z, raio = 1.05) {
    let melhor = null, md = raio;
    for (const p of J.predios) { const d = Math.hypot(p.x - x, p.z - z); if (d < md) { md = d; melhor = p; } }
    return melhor;
  }
  function segCruza(ax, az, bx, bz, cx, cz, dx, dz) {          // devolve fração no segmento c-d ou -1
    const r1 = bx - ax, s1 = bz - az, r2 = dx - cx, s2 = dz - cz, den = r1 * s2 - s1 * r2;
    if (Math.abs(den) < 1e-9) return -1;
    const u = ((cx - ax) * s2 - (cz - az) * r2) / den, w = ((cx - ax) * s1 - (cz - az) * r1) / den;
    return u >= 0 && u <= 1 && w >= 0 && w <= 1 ? w : -1;
  }
  let dedo = null;                                    // só o primeiro dedo vale
  canvas.addEventListener('pointerdown', ev => {
    if (V && V.bomba && dedo === null) {                                  // escolhendo o alvo do bombardeio (jogo pausado)
      const p = predioNaTela(ev, 22);
      if (p && L.ajuda(J, 'bomba', p.id)) { V.bomba = false; mostraAjudas(); retoma(); }
      else { if (p) V.predios[p.id].treme = 0.6; dica('Toque num prédio inimigo'); }
      return;
    }
    if (!rodando || dedo !== null) return; dedo = ev.pointerId; canvas.setPointerCapture(ev.pointerId);
    const v = noChao(ev), p = predioNaTela(ev, 14);
    if (p && p.dono === L.JOGADOR && p.tipo === 'casa' && L.semVaga(J, p)) {   // casa cheia: avisa e deixa cortar
      V.predios[p.id].treme = 1; dica('Corte uma estrada para puxar outra', 2.5); tom(294, 0.35, 'sine', 0.03, 0, 262, 0.03);
      V.corte = { pts: [v.clone()], ult: v.clone() };
    } else if (p && p.dono === L.JOGADOR && p.tipo === 'casa') { V.arraste = { de: p.id, para: null, ok: false, x: v.x, z: v.z }; V.previa.visible = true; }
    else if (p && p.dono === L.JOGADOR && p.tipo === 'canhao') { V.arraste = { de: p.id, para: null, ok: false, x: v.x, z: v.z, mira: true }; V.previa.visible = true; }
    else V.corte = { pts: [v.clone()], ult: v.clone() };
  });
  canvas.addEventListener('pointermove', ev => {
    if (!rodando || ev.pointerId !== dedo) return;
    const v = noChao(ev);
    if (V.arraste) {
      const a = V.arraste, de = J.predios[a.de], p = predioNaTela(ev, 22);
      a.para = p && p.id !== a.de ? p.id : null;
      a.ok = a.para != null && (a.mira ? p.dono !== L.JOGADOR && p.dono !== L.NEUTRO && Math.hypot(p.x - de.x, p.z - de.z) <= L.ARTILHARIA.alcance : L.podeCriar(J, de, p, L.JOGADOR));
      a.x = v.x; a.z = v.z;
    } else if (V.corte) {
      const c = V.corte, ult = c.ult;
      for (const k of J.caminhos.slice()) {
        if (k.dono !== L.JOGADOR) continue;
        const w = segCruza(ult.x, ult.z, v.x, v.z, k.ax, k.az, k.bx, k.bz);
        if (w >= 0) L.corta(J, k, w);
      }
      c.pts.push(v.clone()); if (c.pts.length > 14) c.pts.shift(); c.ult = v.clone();
    }
  });
  const solta = (ev, cancelou) => {
    if (ev && ev.pointerId !== dedo) return; dedo = null;
    if (V && V.arraste) {
      const a = V.arraste;
      if (a.para != null && a.ok && !cancelou) { if (a.mira) L.mira(J, a.de, a.para); else L.cria(J, a.de, a.para, L.JOGADOR); }
      else if (a.para != null) { V.predios[a.para].treme = 0.6; }
      V.arraste = null; V.previa.visible = false;
    }
    if (V && V.corte) { V.corte.solto = 0.25; }
  };
  canvas.addEventListener('pointerup', ev => solta(ev, false)); canvas.addEventListener('pointercancel', ev => solta(ev, true));
  addEventListener('blur', () => { if (V) solta(null, true); });     // janela perdeu o foco (convite aberto, troca de aba): solta o arraste

  function rastro(pts) {                              // geometria nova a cada quadro: o three r170 não muda o tamanho da que já existe
    V.rastro.geometry.dispose(); V.rastro.geometry = new T.BufferGeometry().setFromPoints(pts.map(p => new T.Vector3(p.x, 0.12, p.z)));
  }
  function desenhaToque(dt) {
    if (V.arraste) {
      const a = V.arraste, de = J.predios[a.de], alvo = a.para != null ? J.predios[a.para] : null;
      const bx = alvo ? alvo.x : a.x, bz = alvo ? alvo.z : a.z;
      const d = Math.hypot(bx - de.x, bz - de.z) || 1, ux = (bx - de.x) / d, uz = (bz - de.z) / d;
      poeFaixa(V.previa, de.x + ux * 0.6, de.z + uz * 0.6, bx - (alvo ? ux * 0.6 : 0), bz - (alvo ? uz * 0.6 : 0), 0.06);
      V.previa.material.uniforms.uCor.value.setHex(alvo && !a.ok ? 0xff4d4d : alvo ? (a.mira ? 0xff8a3d : 0x3d8bfd) : 0xffffff);
      V.previa.material.uniforms.uA.value = 1; V.previa.material.uniforms.uT.value = performance.now() / 1000;
    }
    const c = V.corte;
    if (c) {
      rastro(c.pts);
      if (c.solto != null) { c.solto -= dt; V.rastro.material.opacity = Math.max(0, c.solto / 0.25); if (c.solto <= 0) { V.corte = null; rastro([]); } }
      else V.rastro.material.opacity = 1;
    }
  }

  // ---------- câmera ----------
  // a ilha ocupa o máximo da área abaixo das ajudas: projeta os cantos da ilha (e o topo dos prédios do fundo),
  // procura a menor distância em que tudo cabe e centraliza na vertical (a câmera inclinada deixava sobra em cima e embaixo)
  const CANTOS = [];
  // na largura vale a área dos prédios (a borda de areia pode cortar um pouco); no comprimento, a ilha toda
  for (const x of [-5.3, 5.3]) for (const z of [-8.4, 8.4]) CANTOS.push(new T.Vector3(x, 0, z));
  for (const x of [-4.3, 4.3]) CANTOS.push(new T.Vector3(x, 3.3 * ESC, -6.6));   // topo das etiquetas de nível
  const camTeste = new T.PerspectiveCamera(), FOLGA = 0.96;          // FOLGA: margem nas bordas (1 = encostado)
  function enquadra(w, hUtil, ang, alvo) {
    const dir = new T.Vector3(0, Math.sin(ang), Math.cos(ang));
    camTeste.fov = cam.fov; camTeste.aspect = w / hUtil; camTeste.near = cam.near; camTeste.far = cam.far; camTeste.updateProjectionMatrix();
    const mede = dist => {
      camTeste.position.copy(dir).multiplyScalar(dist).add(alvo); camTeste.lookAt(alvo); camTeste.updateMatrixWorld();
      let x = 0, y0 = Infinity, y1 = -Infinity;
      for (const c of CANTOS) { const p = c.clone().project(camTeste); x = Math.max(x, Math.abs(p.x)); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
      return { x, y0, y1 };
    };
    let a = 4, b = 90;
    for (let i = 0; i < 32; i++) { const m = (a + b) / 2, r = mede(m); if (r.x <= FOLGA && r.y1 - r.y0 <= 2 * FOLGA) b = m; else a = m; }
    const r = mede(b); return { dist: b, meio: (r.y0 + r.y1) / 2, alto: (r.y1 - r.y0) / (2 * FOLGA) };
  }
  function ajustaCamera() {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false);
    // a barra do topo (nome, força e ajudas) fica por cima: a ilha é enquadrada só na área abaixo dela
    const hud = $('hud').hidden ? 0 : $('ajudas').getBoundingClientRect().bottom + 4, hUtil = h - hud; cam.aspect = w / hUtil;
    document.documentElement.style.setProperty('--hudBaixo', hud + 'px');
    // tela em pé: a largura limita e sobra altura; a câmera vai ficando mais de cima (até 76°) para a ilha encher a altura
    const alvo = new T.Vector3(0, 0, 0.35);
    let ang = T.MathUtils.degToRad(65), e = enquadra(w, hUtil, ang, alvo);
    for (let g = 66; g <= 76 && e.alto < 0.97; g++) { ang = T.MathUtils.degToRad(g); e = enquadra(w, hUtil, ang, alvo); }
    const { dist, meio } = e;
    cam.setViewOffset(w, hUtil, 0, -hud - meio * hUtil / 2, w, h);
    cena.fog.near = dist + 6; cena.fog.far = dist + 45;
    cam.userData.final = new T.Vector3(0, Math.sin(ang) * dist, Math.cos(ang) * dist).add(alvo); cam.userData.alvo = alvo;
    cam.updateProjectionMatrix();
  }
  addEventListener('resize', ajustaCamera);

  // ---------- telas ----------
  const emJogo = () => J && J.estado === 'jogando';
  function menu() {
    limpaTimers(); dedo = null; requestAnimationFrame(ajustaCamera);
    if (V) solta(null, true);                              // cancela arraste/corte pela metade (a partida pode continuar)
    if (V) V.bomba = false; $('geada').classList.remove('on');
    rodando = false; $('hud').hidden = true; $('bContinua').hidden = !emJogo(); $('fim').hidden = true; $('menu').hidden = false; dica('');
    if (TR) { if (!TR.trocou) { aplicaBioma(Biomas.bioma(TR.f - 1)); blocoVisto = -1; } TR = null; $('virada').hidden = true; }
    const s = salvo(), zerou = guarda.le('torrinhas.zerou') === '1' && s >= L.FASES.length - 1;   // "zerou" antigo (8 fases) não vale
    $('fases').innerHTML = L.FASES.map((F, i) => (i % Biomas.POR_BLOCO === 0 ? `<div class="bloco"><i style="background:${Biomas.bioma(i).cor}"></i>${Biomas.bloco(i) + 1}. ${Biomas.bioma(i).nome}</div>` : '') +
      `<button data-f="${i}" class="${i < s || zerou ? 'feita' : ''}" ${i > s || travada(i) ? 'disabled' : ''} title="${F.nome}">${travada(i) ? '🔒' : i + 1}</button>`).join('');
    $('bJogar').textContent = s ? `Jogar fase ${s + 1}` : 'Jogar';
    $('bJogar').classList.toggle('cinza', emJogo());                 // com partida pausada, o destaque é o "Continuar"
    if (Loja) {
      const conta = Loja.web && Loja.email();                    // site: quem entrou acha a conta (e o Sair) no menu
      $('bLibera').hidden = conta ? false : Loja.liberado() || !cartaoLoja().compra;   // edição de teste do app: não tem compra
      $('bLibera').textContent = conta && Loja.liberado() ? '👤 Minha conta' : '🔓 Liberar todas as fases';
    }
    const atual = $('fases').querySelector(`button[data-f="${s}"]`); if (atual) $('fases').scrollTop = atual.offsetTop - $('fases').offsetTop - 70;
  }
  $('fases').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) comeca(+b.dataset.f); });
  $('bJogar').onclick = () => comeca(salvo());
  $('bMenu').onclick = menu;
  $('bContinua').onclick = () => {                       // volta para a partida pausada, sem recomeçar
    if (!emJogo()) return;
    $('menu').hidden = true; $('hud').hidden = false; rodando = true; ajustaCamera();
  };
  $('bReinicia').onclick = () => comeca(faseAtual);
  $('bProxima').onclick = () => comeca(Math.min(faseAtual + 1, L.FASES.length - 1));
  $('bDeNovo').onclick = () => comeca(faseAtual);
  $('bVoltaMenu').onclick = menu;
  // "Siga a gente": Instagram, YouTube e TikTok da HRO Games X no alto do menu; abrem só depois da trava para adultos (Final.portao)
  if (window.Final) {
    const ICONE = {
      insta: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" fill="#fff" stroke="none"/></svg>',
      youtube: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M9.5 7.5v9l7.5-4.5z"/></svg>',
      tiktok: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M16.6 3c.4 2 1.7 3.4 3.9 3.6v3a7 7 0 0 1-3.9-1.2v6.3a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v3.1a2.6 2.6 0 1 0 1.8 2.5V3z"/></svg>',
    };
    const redes = [['rInsta', 'Instagram da HRO Games X', ICONE.insta, Final.INSTAGRAM], ['rYoutube', 'YouTube da HRO Games X', ICONE.youtube, Final.YOUTUBE], ['rTiktok', 'TikTok da HRO Games X', ICONE.tiktok, Final.TIKTOK]].filter(r => r[3]);
    $('redes').innerHTML = '<span class="siga">Siga a gente</span>' + redes.map(([id, nome, svg]) => `<button id="${id}" aria-label="${nome}" title="${nome}">${svg}</button>`).join('');
    for (const [id, , , url] of redes) $(id).onclick = () => Final.portao(url, ehApp);
  }

  // ---------- loja (só no app Android) ----------
  let pedida = null;
  function mostraLoja(f) {
    pedida = f; $('fim').hidden = true; $('menu').hidden = true; $('hud').hidden = true; rodando = false;
    $('lojaMsg').textContent = ''; for (const id of ['lojaEntrar', 'lojaEmail', 'lojaCodigo']) if ($(id)) $(id).hidden = true; rotLoja(); $('loja').hidden = false;
  }
  // texto do cartão vem da loja do app (edição da loja ou de teste); loja antiga sem cartao() fica com o texto padrão
  function cartaoLoja() { return Loja && Loja.cartao ? Loja.cartao() : { titulo: 'A aventura continua!', texto: 'Uma cobrança única libera o jogo todo, até a fase 100. Sem anúncios.', compra: true }; }
  function rotLoja() {
    if (!Loja) return;
    const c = cartaoLoja(), p = Loja.preco();
    $('lojaTitulo').textContent = c.titulo; $('lojaTexto').textContent = c.texto;
    $('bCompra').hidden = $('bRestaura').hidden = !c.compra;
    $('bLojaVolta').textContent = c.compra ? 'Agora não' : 'Voltar';
    $('bCompra').textContent = Loja.web ? `Pagar ${p} (Pix ou cartão)` : p ? `Liberar tudo por ${p}` : 'Liberar tudo';
    if (Loja.web) {                                       // site: mostra com que e-mail entrou
      const e = Loja.email();
      if (Loja.liberado()) {                                 // já comprou: a loja vira "minha conta"
        $('lojaTitulo').textContent = 'Jogo completo!'; $('lojaTexto').textContent = 'As 100 fases estão liberadas nesta conta.';
        $('bCompra').hidden = $('bRestaura').hidden = true; $('bLojaVolta').textContent = 'Voltar';
      }
      $('bRestaura').textContent = 'Já comprei';
      $('lojaQuem').hidden = !e; $('lojaQuem').textContent = e ? `Entrou como ${e}` : '';
      $('bSair').hidden = !e;
      if (e && $('lojaNova').hidden) { $('lojaEntrar').hidden = true; $('lojaEmail').hidden = true; $('lojaCodigo').hidden = true; }
      if (['lojaEntrar', 'lojaEmail', 'lojaCodigo', 'lojaNova'].some(id => !$(id).hidden)) $('bCompra').hidden = $('bRestaura').hidden = true;
    }
  }
  if (Loja) {
    const div = document.createElement('div');
    div.className = 'tela'; div.id = 'loja'; div.hidden = true;
    div.innerHTML = `<div class="cartao"><h2 id="lojaTitulo"></h2>
      <p class="sub" id="lojaTexto"></p>
      <button class="btn" id="bCompra">Liberar tudo</button>
      <button class="btn cinza" id="bRestaura">Já comprei</button>
      <div id="lojaEntrar" hidden>
        <p class="sub" style="margin:12px 0 6px">Entre para comprar. Já comprou? Entre do mesmo jeito e as fases voltam.</p>
        <button class="btn" id="bGoogle">Entrar com o Google</button>
        <button class="btn cinza" id="bComEmail">Entrar com e-mail e senha</button></div>
      <div id="lojaEmail" hidden>
        <p class="sub" style="margin:12px 0 2px">Entre com qualquer e-mail.</p>
        <input class="campo" id="lEmail" type="email" inputmode="email" placeholder="Seu e-mail" autocomplete="email" autocapitalize="off" spellcheck="false" aria-label="Seu e-mail">
        <input class="campo" id="lSenha" type="password" placeholder="Senha (6 ou mais)" autocomplete="current-password" aria-label="Senha">
        <button class="btn" id="bEntrar">Entrar</button>
        <p class="sub" style="margin:8px 0 0"><button class="link" id="bCriar" type="button">Criar conta</button> · <button class="link" id="bEsqueci" type="button">Esqueci a senha</button></p>
        <button class="link" id="bEmailVolta" type="button">Entrar com o Google</button></div>
      <div id="lojaCodigo" hidden>
        <p class="sub" id="lojaCodigoTexto" style="margin:12px 0 6px"></p>
        <input class="campo" id="lCodigo" inputmode="numeric" autocomplete="one-time-code" placeholder="Código" aria-label="Código do e-mail" maxlength="10">
        <button class="btn" id="bCodigo">Confirmar código</button></div>
      <div id="lojaNova" hidden>
        <p class="sub" style="margin:12px 0 6px">Escolha uma senha nova.</p>
        <input class="campo" id="lNova" type="password" placeholder="Senha nova (6 ou mais)" autocomplete="new-password" aria-label="Senha nova">
        <button class="btn" id="bNova">Salvar senha</button></div>
      <button class="btn cinza" id="bLojaVolta">Agora não</button>
      <p class="sub" id="lojaQuem" hidden style="margin:10px 0 0;font-size:13px"></p>
      <button class="link" id="bSair" type="button" hidden>Sair</button>
      <p class="sub" id="lojaMsg" style="margin:12px 0 0"></p></div>`;
    document.body.appendChild(div);
    if (Loja.web) {                                    // site: entra (Google ou qualquer e-mail), paga no Mercado Pago e as fases chegam do banco
      const css = document.createElement('style');
      css.textContent = '#loja .campo{display:block;width:100%;margin-top:8px;padding:12px;border-radius:14px;border:2px solid #22304a33;font:700 17px system-ui,sans-serif;text-align:center;color:#22304a;background:#fff;user-select:text;-webkit-user-select:text;touch-action:auto}#loja .link{margin-top:8px;border:0;background:none;color:#22304a;font:700 15px system-ui,sans-serif;text-decoration:underline;cursor:pointer;padding:8px}';
      document.head.appendChild(css);
      const msg = t => { $('lojaMsg').textContent = t; };
      const so = id => { for (const p of ['lojaEntrar', 'lojaEmail', 'lojaCodigo', 'lojaNova']) $(p).hidden = p !== id; rotLoja(); };
      let tipoCodigo = 'login';
      // o que a pessoa queria ao entrar (comprar ou "já comprei"): guardado porque o Google recarrega a página
      const INTENCAO = 'batalha.lojaIntencao';
      const intencao = { poe: v => { try { sessionStorage.setItem(INTENCAO, v); } catch (e) { /* sem storage */ } },
        tira: () => { let v = null; try { v = sessionStorage.getItem(INTENCAO); sessionStorage.removeItem(INTENCAO); } catch (e) { /* sem storage */ } return v; } };
      Loja.mostraEntrar = quer => { intencao.poe(quer || 'compra'); so('lojaEntrar'); };
      // depois de entrar: diz claramente se achou a compra ou não
      const depoisDeEntrar = async quer => {
        if (!Loja.email()) return;
        if (quer === 'restaura') {
          msg('Procurando sua compra…');
          if (await Loja.restaura()) { msg('Compra encontrada! As fases 21 a 100 estão liberadas.'); setTimeout(fecha, 1800); return; }
          msg(`Não achamos compra no e-mail ${Loja.email()}. Se você pagou com outro e-mail, toque em Sair e entre com ele.`);
        } else if (!Loja.liberado()) msg('Pronto! Agora é só pagar.');
        rotLoja();
      };
      Loja.depoisDeEntrar = quer => { intencao.tira(); return depoisDeEntrar(quer); };
      const pedeCodigo = (tipo, texto) => { tipoCodigo = tipo; so('lojaCodigo'); $('lojaCodigoTexto').textContent = texto; $('lCodigo').value = ''; $('lCodigo').focus(); };
      const ERROS = { email: 'Confira o e-mail digitado.', curta: 'A senha precisa ter 6 ou mais letras ou números.', senha: 'E-mail ou senha não conferem.',
        existe: 'Esse e-mail já tem conta. Clique em Entrar.', naoexiste: 'Não achei conta com esse e-mail. Clique em Criar conta.', codigo: 'Código errado ou vencido. Confira o e-mail.', erro: 'Não deu certo agora. Tente de novo.' };
      const ocupado = async (botao, f) => { botao.disabled = true; try { return await f(); } finally { botao.disabled = false; } };
      $('bGoogle').onclick = async () => { msg('Abrindo o Google…'); try { await Loja.entraGoogle(); } catch (e) { msg(ERROS.erro); } };
      $('bComEmail').onclick = () => { so('lojaEmail'); msg(''); $('lEmail').focus(); };
      $('bEmailVolta').onclick = () => { so('lojaEntrar'); msg(''); };
      $('bSair').onclick = async () => { await Loja.sai(); window.location.reload(); };   // recarrega para tirar as fases pagas da memória
      $('bEntrar').onclick = () => ocupado($('bEntrar'), async () => {
        const r = await Loja.entraSenha($('lEmail').value, $('lSenha').value);
        if (r === 'ok') { msg(''); so(null); await depoisDeEntrar(intencao.tira()); return; }
        if (r === 'confirmar') { pedeCodigo('cadastro', `Falta confirmar o e-mail. Mandamos um código para ${$('lEmail').value.trim()}.`); msg(''); return; }
        msg(ERROS[r] || ERROS.erro);
      });
      $('bCriar').onclick = () => ocupado($('bCriar'), async () => {
        const r = await Loja.criaConta($('lEmail').value, $('lSenha').value);
        if (r === 'ok') { msg(''); so(null); await depoisDeEntrar(intencao.tira()); return; }
        if (r === 'codigo') { pedeCodigo('cadastro', `Mandamos um código para ${$('lEmail').value.trim()}. Digite aqui para confirmar.`); msg('Não achou? Olhe também no spam.'); return; }
        msg(ERROS[r] || ERROS.erro);
      });
      $('bEsqueci').onclick = () => ocupado($('bEsqueci'), async () => {
        const r = await Loja.esqueci($('lEmail').value);
        if (r === 'codigo') { pedeCodigo('senha', `Mandamos um código para ${$('lEmail').value.trim()}. Com ele você entra e escolhe uma senha nova.`); msg('Não achou? Olhe também no spam.'); return; }
        msg(r === 'email' ? 'Digite seu e-mail acima e clique em Esqueci a senha.' : ERROS[r] || ERROS.erro);
      });
      $('bCodigo').onclick = () => ocupado($('bCodigo'), async () => {
        const r = await Loja.confirmaCodigo($('lEmail').value, $('lCodigo').value, tipoCodigo);
        if (r !== 'ok') { msg(ERROS.codigo); return; }
        if (tipoCodigo === 'senha') { so('lojaNova'); $('lNova').focus(); msg(''); } else { so(null); msg(''); await depoisDeEntrar(intencao.tira()); }
      });
      $('bNova').onclick = () => ocupado($('bNova'), async () => {
        const r = await Loja.novaSenha($('lNova').value);
        if (r === 'ok') { so(null); msg('Senha nova salva.'); await depoisDeEntrar(intencao.tira()); } else msg(ERROS[r] || ERROS.erro);
      });
      for (const id of ['lEmail', 'lSenha', 'lCodigo', 'lNova'])                     // tecla no campo não vira comando do jogo
        $(id).addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') ({ lEmail: $('bEntrar'), lSenha: $('bEntrar'), lCodigo: $('bCodigo'), lNova: $('bNova') })[id].click(); });
      // pagar: abre o Mercado Pago direto; ao voltar, o jogo confere sozinho
      Loja.pagaSite = async () => {
        if (!Loja.email()) { Loja.mostraEntrar('compra'); return; }
        $('bCompra').disabled = true; msg('Preparando o pagamento…');
        const r = await Loja.linkPagamento();
        $('bCompra').disabled = false;
        if (r.ja) { msg(''); fecha(); return; }
        if (r.link) {
          msg('Depois de pagar, volte para o jogo. As fases abrem sozinhas.');
          const aba = window.open(r.link, '_blank'); if (aba) aba.opener = null; else { location.href = r.link; return; }   // aba bloqueada: vai na mesma
          if (await Loja.esperaPagamento()) { msg(''); fecha(); }
          return;
        }
        msg(r.erro === 'venda_fechada' ? 'A venda abre em breve!' : 'Não deu certo agora. Tente de novo.');
      };
    }
    const menuLibera = document.createElement('button');
    menuLibera.className = 'btn'; menuLibera.id = 'bLibera'; menuLibera.textContent = '🔓 Liberar todas as fases';
    $('bSom').before(menuLibera);
    menuLibera.onclick = () => mostraLoja(null);
    const fecha = () => { $('loja').hidden = true; if (pedida !== null && !travada(pedida)) comeca(pedida); else menu(); };
    $('bLojaVolta').onclick = () => { pedida = null; fecha(); };
    $('bCompra').onclick = async () => {
      if (Loja.web) { Loja.pagaSite(); return; }
      $('bCompra').disabled = true; $('lojaMsg').textContent = 'Abrindo o Google Play…';
      try {
        const r = await Loja.compra();
        if (r === 'ok') { $('lojaMsg').textContent = ''; fecha(); }
        else if (r === 'pendente') $('lojaMsg').textContent = 'Pagamento pendente. Os mundos abrem assim que o Google confirmar.';
        else $('lojaMsg').textContent = '';
      } catch (e) { $('lojaMsg').textContent = /cancel/i.test(String(e && e.message)) ? 'Compra cancelada.' : 'Não deu certo agora. Tente de novo.'; }
      $('bCompra').disabled = false;
    };
    $('bRestaura').onclick = async () => {
      if (Loja.web) {
        if (!Loja.email()) { $('lojaMsg').textContent = ''; Loja.mostraEntrar('restaura'); return; }
        $('lojaMsg').textContent = 'Procurando sua compra…';
        if (await Loja.restaura()) { fecha(); return; }
        $('lojaMsg').textContent = `Não achamos compra no e-mail ${Loja.email()}. Se você pagou com outro e-mail, toque em Sair e entre com ele.`;
        rotLoja(); return;
      }
      $('lojaMsg').textContent = 'Procurando sua compra…';
      $('lojaMsg').textContent = (await Loja.restaura()) ? '' : 'Não achei compra nesta conta do Google.';
      if (Loja.liberado()) fecha();
    };
    let jaLiberado = Loja.liberado();
    const comemora = () => {                                     // a compra caiu: avisa com festa, em qualquer tela
      const v = document.createElement('div');
      v.setAttribute('role', 'status');
      v.style.cssText = 'position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:60;max-width:90vw;padding:14px 20px;border-radius:18px;background:#3d8bfd;color:#fff;font:800 18px/1.3 system-ui,sans-serif;text-align:center;box-shadow:0 8px 24px #0005';
      v.textContent = '🎉 Compra confirmada! As fases 21 a 100 estão liberadas.';
      document.body.appendChild(v); setTimeout(() => v.remove(), 6000);
    };
    Loja.aoMudar(() => {
      rotLoja(); if (!$('menu').hidden) menu();
      if (Loja.liberado() && !jaLiberado) comemora();
      jaLiberado = Loja.liberado();
    });
    if (Loja.web && Loja.pronto) Loja.pronto.then(() => {        // voltou do Google: abre a loja e diz o que aconteceu
      let quer = null; try { quer = sessionStorage.getItem('batalha.lojaIntencao'); } catch (e) { /* sem storage */ }
      if (!quer) return;
      mostraLoja(null);
      if (!Loja.email()) { try { sessionStorage.removeItem('batalha.lojaIntencao'); } catch (e) { /* sem storage */ }
        $('lojaMsg').textContent = 'Não deu para entrar. Tente de novo.'; Loja.mostraEntrar(quer); return; }
      Loja.depoisDeEntrar(quer);
    });
  }
  const rotSom = () => {
    $('bSom').textContent = 'Som: ' + (somLigado ? 'ligado' : 'desligado');
    $('bSomJ').textContent = somLigado ? '🔊' : '🔇'; $('bSomJ').setAttribute('aria-label', somLigado ? 'Desligar som' : 'Ligar som');
  };
  const trocaSom = () => {
    somLigado = !somLigado; guarda.poe('torrinhas.som', somLigado ? '1' : '0'); acordaAudio(); rotSom();
    if (saida) saida.gain.setTargetAtTime(somLigado ? VOL : 0, audio.currentTime, 0.04);     // desligar cala também o que já estava tocando
  };
  if (window.Instalar) Instalar.botao($('bInstala'));      // site: instalar como app (no app Android o botão fica escondido)
  $('bSom').onclick = trocaSom; $('bSomJ').onclick = trocaSom;       // no menu e na barra do jogo (sem pausar)
  rotSom();

  // ---------- laço ----------
  let antes = performance.now(), acum = 0;
  function quadro(agoraMs) {
    requestAnimationFrame(quadro);
    const dt = Math.min(0.05, (agoraMs - antes) / 1000), agora = agoraMs / 1000; antes = agoraMs;
    ondas(agora); animaClima(dt, agora);
    if (J) {
      if (rodando) {
        if (tut && Tutorial.passo(tut).pausa) acum = 0;
        else { acum += dt; while (acum >= 1 / 60) { L.passo(J, 1 / 60); acum -= 1 / 60; } }
        if (tut && Tutorial.avanca(tut, J, dt)) mostraTut();
        trataEventos(); hud();
      }
      sincroniza(dt, agora); desenhaToque(dt); voaAviao(dt);
      if (AB) { AB.t += dt; animaAbertura(); }
      else {
        // câmera: entra de cima e respira de leve
        V.intro = Math.min(1, V.intro + dt * 0.9);
        const k = 1 - Math.pow(1 - V.intro, 3), f = cam.userData.final;
        cam.position.set(f.x + Math.sin(agora * 0.3) * 0.08, f.y + (1 - k) * 8, f.z + (1 - k) * -3);
        cam.lookAt(cam.userData.alvo);
      }
    } else {
      cam.position.set(...Abertura.orbita(orbita0 + agora * 0.2)); cam.lookAt(...Abertura.ORBITA.alvo);   // menu: a ilha girando devagar
    }
    if (TR) animaVirada(dt);
    efeitos(dt); desenhaFoco(agora);
    renderer.render(cena, cam);
    if (AB && AB.t >= Abertura.DURACAO) fimAbertura();
  }
  ajustaCamera();
  if (Abertura.toca(matchMedia('(prefers-reduced-motion: reduce)').matches)) abertura();
  else { menu(); cenario(0); }                         // fundo do menu: a ilha da fase 1 girando devagar
  requestAnimationFrame(quadro);
  // modelos para o ícone do app (video/scripts/icone.mjs) e para a captura do vídeo
  const modelo = (tipo, dono, e, wt = 1) => modeloDe({ tipo, dono, wt }, e);
  window.__torrinhas = { get J() { return J; }, get V() { return V; }, comeca, L, T, M, modelo, ESC, tela: (x, z) => { const v = new T.Vector3(x, 0, z).project(cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; } };
})();
