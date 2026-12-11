/* O jogo: desenha o que a Logica diz, recebe os cliques e cuida das telas.
 * ?demo na URL abre direto numa partida já montada (para fotos e para testar o visual). */
'use strict';
(function () {
  const T = window.THREE, L = window.Logica, C = window.Cenario, TEMA = window.TEMA;
  const { sin, cos, PI, min, max, random, abs } = Math;
  const { wx, wz } = C;
  const $ = s => document.querySelector(s);
  const DEMO = new URLSearchParams(location.search).has('demo');

  // ---------- 3D ----------
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: DEMO });
  renderer.setPixelRatio(min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.96;
  document.body.prepend(renderer.domElement);
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(34, 1, 0.1, 200);
  const mundo = C.montaCena(cena);
  const ALVO = new T.Vector3(0.9, 0, 0.2), DIR = new T.Vector3(0, 1.08, 1).normalize();
  let dist = 30, tremor = 0, menuGiro = 0;
  function ajusta() {
    renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight;
    const tv = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    dist = max(14.5 / 2 / tv, 23.5 / 2 / (tv * camera.aspect));
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', ajusta); ajusta();
  function poeCamera(dt) {
    const emJogo = ui === 'jogo' || ui === 'pausa';
    menuGiro += dt * (emJogo ? 0 : 0.25);
    const ang = emJogo ? 0 : sin(menuGiro) * 0.12, d = dist * (emJogo ? 1 : 1.04);
    const dir = DIR.clone().applyAxisAngle(new T.Vector3(0, 1, 0), ang);
    camera.position.copy(ALVO).addScaledVector(dir, d);
    if (tremor > 0) { tremor = max(0, tremor - dt); camera.position.x += (random() - 0.5) * tremor * 1.4; camera.position.y += (random() - 0.5) * tremor; }
    camera.lookAt(ALVO);
  }

  // ---------- som (bipes gerados, sem arquivo) ----------
  let audio = null, somLigado = true;
  function bip(f, dur = 0.12, tipo = 'sine', vol = 0.12, ate) {
    if (!somLigado) return;
    try {
      audio = audio || new AudioContext();
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
      o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
    } catch (e) { /* sem som, sem problema */ }
  }
  const SOM = {
    planta: () => { bip(320, 0.12, 'triangle', 0.15, 620); },
    tiro: () => bip(700, 0.07, 'square', 0.03, 400),
    acerto: () => bip(160, 0.1, 'sawtooth', 0.05, 80),
    pega: () => { bip(880, 0.1, 'sine', 0.1); setTimeout(() => bip(1320, 0.14, 'sine', 0.08), 60); },
    morreu: () => bip(240, 0.25, 'triangle', 0.12, 60),
    comido: () => bip(120, 0.3, 'sawtooth', 0.08, 50),
    grande: () => { bip(220, 0.5, 'sawtooth', 0.08, 180); setTimeout(() => bip(165, 0.7, 'sawtooth', 0.08, 120), 350); },
    nao: () => bip(140, 0.12, 'square', 0.05),
  };

  // ---------- bonecos ----------
  const fotosCartas = C.fotos([
    ...Object.entries(TEMA.DEFENSORES).map(([k, d]) => [k, d.modelo, 0.5]),
    ['_invasor', Object.values(TEMA.INVASORES)[0].modelo, -0.4],
  ]);
  const VIRA_DEF = 0.55, VIRA_INV = -PI / 2 + 0.6;    // defensores olham para a direita, invasores para a casa
  const vis = new Map();                           // id da lógica → { g, ... }
  const saindo = [];                                  // bonecos derrotados encolhendo
  function novoVis(id, g, extra) { cena.add(g); const v = { g, pisca: 0, nasce: 0, t: random() * 10, ...extra }; vis.set(id, v); return v; }
  function tiraVis(id, anima) {
    const v = vis.get(id); if (!v) return; vis.delete(id);
    if (anima) saindo.push({ ...v, sai: 0 }); else cena.remove(v.g);
  }
  function pisca(v, cor = '#ffffff') { if (!v) return; v.pisca = 1; v.piscaCor = cor; }
  function atualizaPisca(v, dt) {
    if (!v.g.userData.mats) return;
    const k = v.pisca; v.pisca = max(0, v.pisca - dt * 5);
    if (k <= 0 && !v.piscou) return;
    v.piscou = k > 0;
    for (const m of v.g.userData.mats) {
      if (m.userData.e0 === undefined) { m.userData.e0 = m.emissive.clone(); m.userData.i0 = m.emissiveIntensity; }
      if (k > 0) { m.emissive.set(v.piscaCor); m.emissiveIntensity = k * 0.6; } else { m.emissive.copy(m.userData.e0); m.emissiveIntensity = m.userData.i0; }
    }
  }

  // fantasma: prévia transparente do que vai ser plantado
  const fantasmas = {};
  for (const [k, d] of Object.entries(TEMA.DEFENSORES)) {
    const g = C.monta(d.modelo); g.rotation.y = VIRA_DEF; g.visible = false;
    for (const m of g.userData.mats) { m.transparent = true; m.opacity = 0.5; m.depthWrite = false; }
    g.traverse(o => { o.castShadow = false; });
    cena.add(g); fantasmas[k] = g;
  }

  // partículas e manchas
  const geoP = new T.SphereGeometry(1, 8, 6), matsP = {}, parts = [], manchas = [];
  const matP = cor => matsP[cor] || (matsP[cor] = new T.MeshStandardMaterial({ color: cor, roughness: 0.5, emissive: cor, emissiveIntensity: 0.15 }));
  function espirra(p, cor, n = 8, forca = 4, tam = 0.12) {
    for (let i = 0; i < n; i++) {
      const m = new T.Mesh(geoP, matP(cor)); m.position.copy(p); m.scale.setScalar(tam * (0.6 + random() * 0.8));
      const a = random() * PI * 2, s = forca * (0.4 + random() * 0.6);
      parts.push({ m, v: new T.Vector3(cos(a) * s, 2 + random() * forca, sin(a) * s), vida: 0.6 + random() * 0.4 });
      cena.add(m);
    }
  }
  function mancha(x, z, cor, r = 1) {
    const m = new T.Mesh(new T.CircleGeometry(r, 18), new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.75, depthWrite: false }));
    m.rotation.x = -PI / 2; m.rotation.z = random() * 6; m.position.set(x, 0.015 + random() * 0.01, z); m.scale.set(1, 0.7 + random() * 0.4, 1);
    cena.add(m); manchas.push({ m, vida: 5 });
  }

  // ---------- partida ----------
  // progresso salvo por tema; navegador que bloqueia o armazenamento só não guarda
  const CHAVE = 'fase-' + (TEMA.id || 'tema');
  function guardado() { try { return +(localStorage.getItem(CHAVE) || 0); } catch (e) { return 0; } }
  function guarda(f) { try { localStorage.setItem(CHAVE, f); } catch (e) { /* sem save */ } }
  const TX = TEMA.TEXTOS, COR = TEMA.CORES;
  const titulo = ([a, b]) => `${a}<span>${b}</span>`;
  document.title = TEMA.nome;
  let J = null, ui = 'menu', escolha = null, velocidade = 1, faseMax = guardado(), faseSel = 0;
  const gotasVis = new Map();
  function limpa() {
    for (const id of [...vis.keys()]) tiraVis(id);
    for (const s of saindo.splice(0)) cena.remove(s.g);
    for (const p of parts.splice(0)) cena.remove(p.m);
    for (const m of manchas.splice(0)) { cena.remove(m.m); m.m.geometry.dispose(); m.m.material.dispose(); }
    for (const g of gotasVis.values()) cena.remove(g.g);
    gotasVis.clear();
  }
  // no menu: alguns bonecos pulando no quintal, só de enfeite
  const vitrine = [];
  function montaVitrine() {
    if (vitrine.length) return;
    const d = Object.values(TEMA.DEFENSORES), v = Object.values(TEMA.INVASORES);
    for (const [m, l, c, vira] of [[d[0], 0, 0, VIRA_DEF], [d[1 % d.length], 4, 1, VIRA_DEF], [d[2 % d.length], 0, 2, VIRA_DEF], [d[1 % d.length], 2, 0.4, VIRA_DEF],
      [v[0], 1, 7.4, VIRA_INV], [v[1 % v.length], 3, 8.2, VIRA_INV], [v[2 % v.length], 4, 7, VIRA_INV], [v[0], 0, 8.5, VIRA_INV]]) {
      const g = C.monta(m.modelo); g.rotation.y = vira; g.position.set(wx(c), 0, wz(l)); cena.add(g); vitrine.push(g);
    }
  }
  function tiraVitrine() { for (const g of vitrine.splice(0)) cena.remove(g); }
  function pulaVitrine(agora) { vitrine.forEach((g, i) => { g.position.y = abs(sin(agora * 2.2 + i * 1.3)) * 0.35; g.scale.y = 1 - abs(cos(agora * 2.2 + i * 1.3)) * 0.05; }); }

  function comeca(f) {
    limpa(); tiraVitrine(); energiaMostrada = -1; faseSel = f; J = L.nova(TEMA, f, 7 + Math.floor(random() * 1000));
    escolhe(null); ui = 'jogo'; velocidade = 1; $('#rapido').classList.remove('on');
    $('#tela').classList.add('some'); $('#hud').classList.remove('fora');
    $('#nome-fase').textContent = J.fase.nome;
    montaProgresso();
    aviso('Prepare-se!'); setTimeout(() => J && J.t < 5 && aviso('Defenda!'), 1700);
  }

  // ---------- HUD ----------
  const cartas = {};
  Object.entries(TEMA.DEFENSORES).forEach(([k, d], i) => {
    const b = document.createElement('button');
    b.className = 'carta'; b.title = `${d.nome} (${i + 1})`; b.setAttribute('aria-label', d.nome);
    b.innerHTML = `<img alt="" src="${fotosCartas[k]}"><span class="tecla">${i + 1}</span><span class="recarga"></span><span class="custo"><i class="estrela"></i>${d.custo}</span>`;
    b.onclick = () => clicaCarta(k);
    $('#cartas').append(b); cartas[k] = b;
  });
  function clicaCarta(k) {
    if (ui !== 'jogo') return;
    if (escolha === k) return escolhe(null);
    const d = TEMA.DEFENSORES[k];
    if (J.energia < d.custo || J.recarga[k] > 0) { const b = cartas[k]; b.classList.remove('nao'); void b.offsetWidth; b.classList.add('nao'); SOM.nao(); return; }
    escolhe(k);
  }
  function escolhe(k) {
    escolha = k;
    for (const [n, b] of Object.entries(cartas)) b.classList.toggle('escolhida', n === k);
    $('#pa').classList.toggle('escolhida', k === 'pa');
    for (const g of Object.values(fantasmas)) g.visible = false;
    renderer.domElement.style.cursor = k ? 'pointer' : '';
  }
  $('#pa').onclick = () => ui === 'jogo' && escolhe(escolha === 'pa' ? null : 'pa');
  function montaProgresso() {
    const p = $('#prog'); p.querySelectorAll('img,.bandeira').forEach(e => e.remove());
    const g = J.fila.findIndex(n => n.grande);
    if (g >= 0) { const b = document.createElement('span'); b.className = 'bandeira'; b.style.left = (g / J.total * 100) + '%'; p.append(b); }
    const img = document.createElement('img'); img.src = fotosCartas._invasor; img.alt = ''; p.append(img);
  }
  let energiaMostrada = -1;
  function atualizaHud() {
    if (!J) return;
    if (J.energia !== energiaMostrada) {
      const b = $('#valor'); if (J.energia > energiaMostrada && energiaMostrada >= 0) { b.classList.remove('pulo'); void b.offsetWidth; b.classList.add('pulo'); }
      energiaMostrada = J.energia; b.textContent = J.energia;
    }
    for (const [k, b] of Object.entries(cartas)) {
      const d = TEMA.DEFENSORES[k], r = J.recarga[k];
      b.classList.toggle('pobre', J.energia < d.custo);
      b.querySelector('.recarga').style.height = (r > 0 ? r / max(d.recarga, d.recargaInicial || 0) * 100 : 0) + '%';
    }
    const p = L.progresso(J) * 100;
    $('#prog i').style.width = p + '%'; const img = $('#prog img'); if (img) img.style.left = p + '%';
  }
  let avisoTimer;
  function aviso(txt, perigo) {
    const a = $('#aviso'); a.textContent = txt; a.className = ''; void a.offsetWidth; a.className = 'vai' + (perigo ? ' perigo' : '');
    clearTimeout(avisoTimer); avisoTimer = setTimeout(() => (a.className = ''), 1700);
  }
  function telaFinal(venceu) {
    ui = 'fim'; escolhe(null);
    const ultima = J.f === TEMA.FASES.length - 1;
    if (venceu && J.f + 1 > faseMax) { faseMax = min(J.f + 1, TEMA.FASES.length - 1); guarda(faseMax); }
    $('#titulo').innerHTML = titulo(venceu ? (ultima ? TX.venceuTudo : TX.venceu) : TX.perdeu);
    $('#frase').textContent = venceu ? TX.fraseVenceu : TX.frasePerdeu;
    $('#jogar').textContent = venceu ? (ultima ? 'Jogar de novo' : 'Próxima fase') : 'Tentar de novo';
    $('#jogar').onclick = () => comeca(venceu && !ultima ? J.f + 1 : venceu ? 0 : J.f);
    $('#menu').hidden = false; $('#fases').hidden = true;
    setTimeout(() => { $('#tela').classList.remove('some'); $('#hud').classList.add('fora'); }, venceu ? 900 : 1300);
  }
  function telaMenu() {
    ui = 'menu'; limpa(); J = null; escolhe(null); montaVitrine();
    $('#titulo').innerHTML = titulo(TX.titulo);
    $('#frase').textContent = TX.frase;
    $('#jogar').textContent = 'Jogar'; $('#jogar').onclick = () => comeca(faseSel);
    $('#menu').hidden = true; $('#fases').hidden = false;
    const fs = $('#fases'); fs.innerHTML = '';
    TEMA.FASES.forEach((f, i) => {
      const b = document.createElement('button'); b.textContent = i + 1; b.title = f.nome; b.disabled = i > faseMax;
      b.classList.toggle('on', i === faseSel); b.onclick = () => { faseSel = i; telaMenu(); };
      fs.append(b);
    });
    $('#tela').classList.remove('some'); $('#hud').classList.add('fora');
  }
  $('#menu').onclick = telaMenu;
  function pausa() {
    if (ui === 'jogo') { ui = 'pausa'; $('#pausa').classList.add('on'); aviso('Pausa'); }
    else if (ui === 'pausa') { ui = 'jogo'; $('#pausa').classList.remove('on'); }
  }
  $('#pausa').onclick = pausa;
  $('#rapido').onclick = () => { velocidade = velocidade === 1 ? 2 : 1; $('#rapido').classList.toggle('on', velocidade === 2); };

  // estrela voando até o contador
  function voaProContador(pos) {
    const p = pos.clone().project(camera), alvo = $('#energia .estrela').getBoundingClientRect();
    const x = (p.x + 1) / 2 * innerWidth, y = (1 - p.y) / 2 * innerHeight;
    const e = document.createElement('span'); e.className = 'estrela voa';
    e.style.left = x + 'px'; e.style.top = y + 'px'; document.body.append(e);
    requestAnimationFrame(() => requestAnimationFrame(() => { e.style.transform = `translate(${alvo.left + alvo.width / 2 - x}px,${alvo.top + alvo.height / 2 - y}px) scale(.7)`; }));
    setTimeout(() => e.remove(), 600);
  }

  // ---------- mouse / toque ----------
  const ray = new T.Raycaster(), ponteiro = new T.Vector2(), planoChao = new T.Plane(new T.Vector3(0, 1, 0), 0);
  let sobre = null; // { l, c } do quadrado sob o mouse
  function miraDe(e) {
    ponteiro.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ponteiro, camera);
    const p = ray.ray.intersectPlane(planoChao, new T.Vector3());
    if (!p) return null;
    const c = Math.round(p.x / C.CEL + (L.COLUNAS - 1) / 2), l = Math.round(p.z / C.PROF + (L.LINHAS - 1) / 2);
    return c >= 0 && c < L.COLUNAS && l >= 0 && l < L.LINHAS ? { l, c } : null;
  }
  renderer.domElement.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') sobre = miraDe(e); });
  renderer.domElement.addEventListener('pointerleave', () => { sobre = null; });
  renderer.domElement.addEventListener('contextmenu', e => { e.preventDefault(); escolhe(null); });
  renderer.domElement.addEventListener('pointerdown', e => {
    if (ui !== 'jogo' || e.button > 0) return;
    sobre = e.pointerType === 'mouse' ? sobre : miraDe(e);
    // 1) pegar estrela tem prioridade
    ponteiro.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ponteiro, camera);
    const alvos = [...gotasVis.values()].map(g => g.g.userData.alvo);
    const hit = ray.intersectObjects(alvos, false)[0];
    if (hit) { const id = hit.object.userData.id, g = gotasVis.get(id); if (L.coleta(J, id)) { voaProContador(g.g.position); SOM.pega(); cena.remove(g.g); gotasVis.delete(id); } return; }
    // 2) plantar ou tirar
    let q = miraDe(e);
    if (escolha === 'pa') {
      const defs = [...vis.values()].filter(v => v.tipo === 'def');
      const h = ray.intersectObjects(defs.map(v => v.g), true)[0];
      if (h) { const v = defs.find(v => { let o = h.object; while (o && o !== v.g) o = o.parent; return o === v.g; }); if (v) q = { l: v.def.l, c: v.def.c }; }
    }
    if (!q || !escolha) return;
    if (escolha === 'pa') {
      const d = L.remove(J, q.l, q.c);
      if (d) { espirra(new T.Vector3(wx(q.c), 0.6, wz(q.l)), COR.terra, 10, 3); tiraVis(d.id, true); SOM.planta(); escolhe(null); }
      return;
    }
    const r = L.planta(J, escolha, q.l, q.c);
    if (r.ok) { criaDef(r.def); SOM.planta(); escolhe(null); }
    else SOM.nao();
  });
  addEventListener('keydown', e => {
    if ((e.key === ' ' || e.key === 'Escape') && ui === 'pausa' || e.key === ' ' && ui === 'jogo') { e.preventDefault(); pausa(); return; }
    if (e.key === 'Escape') return escolhe(null);
    if (e.key === 'f' || e.key === 'F') return $('#rapido').onclick();
    if (e.key === 'p' || e.key === 'P') return $('#pa').onclick();
    const k = Object.keys(TEMA.DEFENSORES)[+e.key - 1]; if (k) clicaCarta(k);
  });

  // ---------- criar / mexer bonecos ----------
  function criaDef(def) {
    const g = C.monta(TEMA.DEFENSORES[def.tipo].modelo);
    g.rotation.y = VIRA_DEF; g.position.set(wx(def.c), 0, wz(def.l)); g.scale.setScalar(0.01);
    espirra(new T.Vector3(wx(def.c), 0.2, wz(def.l)), COR.terra, 8, 2.5, 0.1);
    return novoVis(def.id, g, { tipo: 'def', def, tranco: 0, braco: g.getObjectByName('braco'), corpo: g.getObjectByName('corpo'), luz: g.getObjectByName('brilho') });
  }
  function criaInv(inv) {
    const g = C.monta(TEMA.INVASORES[inv.tipo].modelo);
    g.rotation.y = VIRA_INV; g.position.set(wx(inv.x), 0, wz(inv.l));
    return novoVis(inv.id, g, { tipo: 'inv', inv, nasce: 1, corpo: g.getObjectByName('corpo'), pes: [g.getObjectByName('pe-e'), g.getObjectByName('pe-d')] });
  }
  function criaTiro(tiro) {
    const g = C.monta(TEMA.DEFENSORES[tiro.tipo].projetil);
    g.position.set(wx(tiro.x), 1.35, wz(tiro.l));
    return novoVis(tiro.id, g, { tipo: 'tiro', tiro, nasce: 1 });
  }
  function criaGota(gota, def) {
    const g = C.estrela(TEMA.ENERGIA.cor); g.userData.alvo.userData.id = gota.id; g.scale.setScalar(0.85);
    const v = { g, gota, de: def ? new T.Vector3(wx(def.c), 2.2, wz(def.l)) : null, t: random() * 6 };
    cena.add(g); gotasVis.set(gota.id, v); posGota(v);
  }
  function posGota(v) {
    const { gota } = v, x = wx(gota.x), z = wz(gota.l), k = min(1, gota.idade / gota.queda);
    if (v.de) { // pula da coletora
      v.g.position.set(v.de.x + (x - v.de.x) * k, v.de.y + sin(k * PI) * 1.8 + (0.9 - v.de.y) * k, v.de.z + (z - v.de.z) * k);
    } else v.g.position.set(x + sin(gota.idade * 2) * 0.4 * (1 - k), 15 - (15 - 0.9) * k, z);
    if (k >= 1) v.g.position.y = 0.9 + sin(v.t * 3) * 0.12;
    const falta = gota.queda + TEMA.ENERGIA.some - gota.idade;
    v.g.visible = falta > 3 || sin(gota.idade * 18) > -0.2;    // pisca antes de sumir
  }

  function trataEventos(ev) {
    for (const e of ev) {
      if (e.tipo === 'surgiu') criaInv(e.inv);
      else if (e.tipo === 'tiro') { criaTiro(e.tiro); const v = vis.get(e.def.id); if (v) v.tranco = 1; SOM.tiro(); }
      else if (e.tipo === 'acerto') {
        tiraVis(e.tiro.id);
        const v = vis.get(e.inv.id);
        pisca(v, '#ffffff');
        if (v) { v.apanha = 1; espirra(v.g.position.clone().add(new T.Vector3(0.3, 0.9, 0)), COR.suco, 6, 3, 0.1); espirra(v.g.position.clone().add(new T.Vector3(0.3, 1, 0)), COR.tiro, 3, 2, 0.08); }
        SOM.acerto();
      }
      else if (e.tipo === 'morreu') {
        const v = vis.get(e.inv.id);
        if (v) { espirra(v.g.position.clone().add(new T.Vector3(0, 0.8, 0)), COR.suco, 22, 5, 0.16); espirra(v.g.position.clone().add(new T.Vector3(0, 1.4, 0)), COR.folha, 6, 3, 0.12); mancha(v.g.position.x, v.g.position.z, COR.mancha, 0.9 + random() * 0.4); }
        tiraVis(e.inv.id, true); SOM.morreu();
      }
      else if (e.tipo === 'comido') { const v = vis.get(e.def.id); if (v) espirra(v.g.position.clone().add(new T.Vector3(0, 1, 0)), COR.terra, 14, 3.5); tiraVis(e.def.id, true); SOM.comido(); }
      else if (e.tipo === 'gota') { criaGota(e.g, e.def); if (e.def) { const v = vis.get(e.def.id); pisca(v, TEMA.ENERGIA.cor); } }
      else if (e.tipo === 'sumiu') { const g = gotasVis.get(e.g.id); if (g) { cena.remove(g.g); gotasVis.delete(e.g.id); } }
      else if (e.tipo === 'grande') { aviso(TX.ondaGrande, true); SOM.grande(); tremor = 0.5; }
      else if (e.tipo === 'perdeu') { tremor = 1; SOM.comido(); telaFinal(false); }
      else if (e.tipo === 'venceu') { aviso('Venceu!'); telaFinal(true); }
    }
  }

  function anima(dt, agora) {
    for (const v of vis.values()) {
      v.t += dt; atualizaPisca(v, dt);
      if (v.tipo === 'def') {
        const s = min(1, v.g.scale.x + dt * 5);
        v.g.scale.setScalar(s < 1 ? s * (1 + sin(s * PI) * 0.25) : 1);
        if (v.corpo) v.corpo.scale.y = 1 + sin(v.t * 2.4) * 0.025;
        v.tranco = max(0, v.tranco - dt * 4);
        if (v.braco) v.braco.rotation.x = -sin(v.tranco * PI) * 0.35;
        if (v.corpo) v.corpo.rotation.z = sin(v.tranco * PI) * 0.06;
        if (v.luz) v.luz.material.emissiveIntensity = 1 + sin(v.t * 3) * 0.5;
        // apanhando: treme
        const comido = J && J.invs.some(i => i.comendo === v.def);
        v.g.position.x = wx(v.def.c) + (comido ? sin(v.t * 40) * 0.04 : 0);
      } else if (v.tipo === 'inv') {
        const i = v.inv, come = !!i.comendo;
        v.g.position.set(wx(i.x), 0, wz(i.l));
        const passo = v.t * (come ? 0 : 32 * TEMA.INVASORES[i.tipo].vel);
        if (v.pes[0]) { v.pes[0].rotation.x = sin(passo) * 0.6; v.pes[1].rotation.x = -sin(passo) * 0.6; }
        if (v.corpo) {
          v.corpo.rotation.z = come ? 0 : sin(passo) * 0.1;
          v.corpo.rotation.x = come ? 0.25 + abs(sin(v.t * 9)) * 0.25 : 0.05;
          v.corpo.position.y = come ? 0 : abs(cos(passo)) * 0.12;
        }
        v.apanha = max(0, (v.apanha || 0) - dt * 6);
        const sq = 1 + v.apanha * 0.12; v.g.scale.set(sq, 1 / sq, sq);
        if (come && random() < dt * 4) espirra(v.g.position.clone().add(new T.Vector3(-0.8, 0.7, 0)), COR.terra, 1, 1.5, 0.07);
      } else if (v.tipo === 'tiro') {
        v.g.position.x = wx(v.tiro.x); v.g.rotation.z -= dt * 12;
      }
    }
    for (let i = saindo.length - 1; i >= 0; i--) {
      const s = saindo[i]; s.sai += dt * 3;
      s.g.scale.set(1 + s.sai * 0.6, max(0.01, 1 - s.sai), 1 + s.sai * 0.6);
      if (s.sai >= 1) { cena.remove(s.g); saindo.splice(i, 1); }
    }
    for (const v of gotasVis.values()) { v.t += dt; posGota(v); v.g.getObjectByName('corpo').rotation.y += dt * 2.2; }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.vida -= dt; p.v.y -= 18 * dt; p.m.position.addScaledVector(p.v, dt);
      if (p.m.position.y < 0.05) { p.m.position.y = 0.05; p.v.multiplyScalar(0.5); p.v.y = 0; }
      if (p.vida <= 0) { cena.remove(p.m); parts.splice(i, 1); }
    }
    for (let i = manchas.length - 1; i >= 0; i--) {
      const m = manchas[i]; m.vida -= dt; m.m.material.opacity = min(0.75, m.vida / 2);
      if (m.vida <= 0) { cena.remove(m.m); m.m.geometry.dispose(); m.m.material.dispose(); manchas.splice(i, 1); }
    }
    // prévia de onde vai plantar
    const marca = mundo.marca;
    marca.visible = !!(sobre && escolha && ui === 'jogo');
    for (const [k, g] of Object.entries(fantasmas)) g.visible = false;
    if (marca.visible) {
      const ocupado = J.grade[sobre.l][sobre.c];
      const ok = escolha === 'pa' ? !!ocupado : !ocupado;
      marca.position.x = wx(sobre.c); marca.position.z = wz(sobre.l);
      marca.material.color.set(escolha === 'pa' ? '#ffb347' : ok ? '#ffffff' : '#ff4a3d');
      marca.material.opacity = 0.28 + sin(agora * 6) * 0.1;
      const f = fantasmas[escolha];
      if (f && ok) { f.visible = true; f.position.set(wx(sobre.c), 0, wz(sobre.l)); }
    }
  }

  // ---------- laço ----------
  let antes = performance.now();
  function quadro(agora) {
    const dt = min(0.05, max(0, (agora - antes) / 1000)); antes = agora; // o 1º quadro pode vir "antes" do relógio
    if (J && ui === 'jogo') {
      for (let k = 0; k < velocidade; k++) trataEventos(L.passo(J, dt));
      for (const t of [...vis.values()].filter(v => v.tipo === 'tiro' && !J.tiros.includes(v.tiro))) tiraVis(t.tiro.id);
    }
    if (ui !== 'pausa') anima(dt * (ui === 'jogo' ? velocidade : 1), agora / 1000);
    if (vitrine.length) pulaVitrine(agora / 1000);
    atualizaHud();
    poeCamera(dt);
    renderer.render(cena, camera);
    requestAnimationFrame(quadro);
  }

  // ---------- começo ----------
  if (DEMO) {
    comeca(0);
    // usa a ordem do tema: 1º defensor = gerador, 2º = atirador, 3º = barreira; invasores na ordem do tema
    const D = Object.keys(TEMA.DEFENSORES), I = Object.keys(TEMA.INVASORES), d = i => D[i % D.length], inv = i => I[i % I.length];
    const planta = [[d(0), 0, 0], [d(0), 1, 0], [d(0), 2, 0], [d(0), 3, 0], [d(0), 4, 0],
      [d(1), 0, 1], [d(1), 1, 1], [d(1), 2, 1], [d(1), 3, 1], [d(1), 4, 1], [d(1), 2, 2], [d(1), 1, 2], [d(2), 2, 4], [d(2), 3, 3]];
    for (const [k, l, c] of planta) { J.energia += 999; J.recarga[k] = 0; const r = L.planta(J, k, l, c); if (r.ok) { criaDef(r.def).g.scale.setScalar(1); } }
    J.energia = 275; for (const k in J.recarga) J.recarga[k] = k === d(2) ? 9 : 0;
    const poe = (tipo, l, x) => { const dd = TEMA.INVASORES[tipo]; const v = { id: J.id++, tipo, l, x, vida: dd.vida, max: dd.vida, comendo: null }; J.invs.push(v); criaInv(v); };
    poe(inv(0), 0, 7.2); poe(inv(2), 2, 4.55); poe(inv(1), 1, 6.1); poe(inv(0), 3, 8.4); poe(inv(0), 4, 5.8); poe(inv(1), 4, 8.9); poe(inv(0), 1, 9.3);
    J.t = 95; J.nasceram = 12; J.fila = J.fila.filter(n => n.em > 120); J.proxCeu = 999;
    for (const [x, l, idade] of [[3.3, 0.3, 5], [6.4, 3.1, 1.7], [2.4, 3.3, 5]]) { const g = { id: J.id++, x, l, valor: 25, idade, deOnde: 'ceu', queda: 3.2 }; J.gotas.push(g); criaGota(g); }
    escolhe(d(1)); sobre = { l: 3, c: 2 };
    $('#aviso').textContent = '';
  } else telaMenu();
  requestAnimationFrame(quadro);
})();
