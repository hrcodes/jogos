/* Torre: desenho, telas e toque. As regras estão em logica.js; o "desafiar um amigo", em desafio.js. */
(function () {
  'use strict';
  const T = window.THREE, L = window.Logica, D = window.Desafio, Som = window.Som, $ = s => document.querySelector(s);
  const { min, max, sin, PI, exp, random } = Math, H = L.ALTO;
  const guarda = { le: k => { try { return localStorage.getItem('torre.' + k); } catch (e) { return null; } }, poe: (k, v) => { try { localStorage.setItem('torre.' + k, v); } catch (e) { /* sem storage */ } } };
  const mede = (ev, dados) => { try { if (window.umami) window.umami.track(`Torre: ${ev}`, dados); } catch (e) { /* sem analytics, o jogo segue */ } };
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const amigo = D.le(location.search);
  let recorde = +guarda.le('recorde') || 0, som = guarda.le('som') !== '0', ui = 'inicio', S = L.novo(), imagem = null, vez = 0;
  Som.liga(som);

  // ---------- 3D ----------
  const tela = $('#c'), r = new T.WebGLRenderer({ canvas: tela, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const cena = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 400), DIR = new T.Vector3(48, 42, 48);
  const sol = new T.DirectionalLight('#fff2dc', 2.6); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -0.0008; sol.shadow.normalBias = 0.02;
  Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 9, bottom: -9, near: 1, far: 40 }); cena.add(sol, sol.target, new T.HemisphereLight('#ffffff', '#ffb4a0', 1.9));

  const branco = new T.Color('#fff'), corAndar = i => new T.Color().setHSL((0.5 + i * 0.028) % 1, 0.62, 0.6);
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  // junta várias caixas coloridas numa malha só: um andar inteiro custa um desenho
  function caixas(lista) {
    const pos = [], nor = [], cor = [], idx = [];
    for (const { t, p, c, ry } of lista) {
      const g = new T.BoxGeometry(...t); if (ry) g.rotateY(ry); g.translate(...p);
      const de = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (const i of g.index.array) idx.push(de + i);
      for (let i = 0; i < g.attributes.position.count; i++) cor.push(c.r, c.g, c.b); g.dispose();
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.setIndex(idx);
    return g;
  }
  const ACESA = new T.Color('#fff0a8'), APAGADA = new T.Color('#4c5b8c');
  function andar(q, i) {
    const c = corAndar(i), l = [{ t: [q.w, H, q.d], p: [0, 0, 0], c }, { t: [q.w + 0.07, 0.09, q.d + 0.07], p: [0, H / 2 - 0.03, 0], c: c.clone().lerp(branco, 0.6) }];
    const nx = Math.floor((q.w - 0.2) / 0.56), nz = Math.floor((q.d - 0.2) / 0.56), luz = k => ((k * 7 + i * 5) % 6 ? ACESA : APAGADA);
    for (let k = 0; k < nx; k++) l.push({ t: [0.26, 0.36, 0.05], p: [(k - (nx - 1) / 2) * 0.56, -0.05, q.d / 2], c: luz(k) });
    for (let k = 0; k < nz; k++) l.push({ t: [0.05, 0.36, 0.26], p: [q.w / 2, -0.05, (k - (nz - 1) / 2) * 0.56], c: luz(k + 3) });
    const m = new T.Mesh(caixas(l), mat); m.castShadow = m.receiveShadow = true; return m;
  }
  const joga = m => { if (m) { m.removeFromParent(); m.geometry.dispose(); } };

  // ilha de onde a torre nasce
  const PISO = -4 * H, ilha = new T.Group(); cena.add(ilha);
  (function () {
    const poe = (g, c, x, y, z) => { const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; ilha.add(m); };
    poe(new T.CylinderGeometry(3.9, 3.7, 0.5, 40), '#7fd08a', 0, PISO - 0.25, 0); poe(new T.CylinderGeometry(3.7, 0.9, 3.4, 11), '#b98567', 0, PISO - 2.2, 0);
    for (const [x, z, e] of [[2.7, 1.5, 1], [1.3, 2.9, 0.8], [-2.9, 1.2, 0.9], [2.9, -1.1, 0.75], [2.2, 2.3, 0.6]]) { poe(new T.CylinderGeometry(0.08, 0.1, 0.5 * e, 6), '#8a5a44', x, PISO + 0.25 * e, z); poe(new T.ConeGeometry(0.42 * e, 1.1 * e, 9), '#3fa86b', x, PISO + 0.95 * e, z); }
  })();
  // nuvens: presas à tela, descem mais devagar que a torre e voltam por cima
  const matNuvem = new T.MeshLambertMaterial({ color: '#fff', emissive: '#ffd9c4', emissiveIntensity: 0.4 });
  const bola = new T.SphereGeometry(1, 18, 12), nuvens = [[-0.36, 0.1, 0.75], [0.4, 0.34, 0.9], [-0.42, 0.55, 1.05], [0.34, 0.74, 0.6], [-0.3, 0.92, 0.55]].map(([a, b, e]) => {
    const g = new T.Group(); for (const [x, y, z] of [[0, 0, 1], [0.8, -0.1, 0.7], [-0.8, -0.12, 0.65], [0.3, 0.3, 0.7]]) { const m = new T.Mesh(bola, matNuvem); m.position.set(x, y, 0); m.scale.set(z, z * 0.62, z); g.add(m); }
    g.scale.setScalar(e); g.userData = { a, b }; cena.add(g); return g;
  });

  // céu: do fim de tarde ao espaço, conforme a torre sobe
  const CEU = [[0, '#ff9e7d', '#ffe9c9'], [14, '#e77ba6', '#ffc7a8'], [28, '#5b4bb0', '#e58fb5'], [45, '#1c1f5e', '#6a55b8'], [70, '#070a24', '#1d2766']].map(([n, a, b]) => [n, new T.Color(a), new T.Color(b)]);
  function ceu(n) {
    let i = 0; while (i < CEU.length - 2 && n > CEU[i + 1][0]) i++;
    const [a, b] = [CEU[i], CEU[i + 1]], f = min(1, max(0, (n - a[0]) / (b[0] - a[0]))); return [1, 2].map(k => '#' + a[k].clone().lerp(b[k], f).getHexString());
  }
  let ceuFeito = '';
  function pintaCeu(n) { const c = ceu(n).join(','); if (c === ceuFeito) return; ceuFeito = c; document.body.style.background = `linear-gradient(${c})`; $('#estrelas').style.opacity = min(1, max(0, (n - 22) / 25)); }

  // ---------- partida ----------
  let malhas = [], movel = null, caindo = [], anel = null, sobe = 0, pousa = 1, fimEm = 0, altura = 0, zoom = 1, longe = 0;
  const y = n => n * H - H / 2;                                 // centro do andar n (o topo da base fica em 0)
  function poeMovel() { joga(movel); movel = andar(S.topo, S.n + 1); movel.position.y = y(S.n + 1) + 0.02; cena.add(movel); }
  function monta() {
    for (const m of [...malhas, movel, ...caindo.map(c => c.m)]) joga(m); malhas = []; caindo = []; movel = null; if (anel) { joga(anel); anel = null; }
    S = L.novo(); sobe = 0; altura = 0; zoom = 1; longe = 0; pousa = 1; imagem = null; vez++;
    for (let i = -3; i <= 0; i++) { const m = andar(S.topo, i + 40); m.position.y = y(i); cena.add(m); malhas.push(m); }
    $('#n').textContent = 0;
  }
  function comeca() {
    Som.acorda(); monta(); poeMovel(); vaiPara('jogo'); $('#dica').hidden = false; $('#alvo').hidden = !amigo; mede('começou');
  }
  let some = 0;
  function aviso(t) { const e = $('#aviso'); e.textContent = t; e.classList.remove('vai'); void e.offsetWidth; e.classList.add('vai'); clearTimeout(some); some = setTimeout(() => { e.textContent = ''; }, 1100); }
  function toca() {
    if (ui !== 'jogo' || S.acabou) return;
    const n = S.n + 1, q = L.solta(S); if (!q) return; $('#dica').hidden = true;
    if (q.tipo === 'errou') { caindo.push({ m: movel, v: 0, eixo: q.eixo, lado: Math.sign(movel.position[q.eixo] - S.topo[q.eixo]) || 1, corre: 0.4 }); movel = null; Som.errou(); return acaba(); }
    const m = andar(q.fica, n); m.position.set(q.fica.x, y(n), q.fica.z); cena.add(m); malhas.push(m); pousa = 0; $('#n').textContent = S.n;
    if (q.tipo === 'perfeito') {
      Som.perfeito(S.seguidos); joga(anel);
      const w = q.fica.w / 2 + 0.05, d = q.fica.d / 2 + 0.05; anel = new T.LineLoop(new T.BufferGeometry().setFromPoints([[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => new T.Vector3(a, 0, b))), new T.LineBasicMaterial({ color: '#fff', transparent: true }));
      anel.position.set(q.fica.x, y(n) - H / 2 + 0.02, q.fica.z); anel.userData.t = 0; cena.add(anel);
    } else {
      Som.cortou(); const s = andar(q.sobra, n); s.position.set(q.sobra.x, y(n), q.sobra.z); cena.add(s); caindo.push({ m: s, v: 0, eixo: q.eixo, lado: q.lado, corre: 0.8 });
    }
    if (navigator.vibrate) navigator.vibrate(q.tipo === 'perfeito' ? 18 : 8);
    if (amigo && S.n === amigo + 1) { aviso('Passou seu amigo! 🎉'); Som.recorde(); }
    else if (recorde && S.n === recorde + 1) { aviso('Novo recorde!'); Som.recorde(); }
    else if (q.tipo === 'perfeito') aviso(q.cresceu ? 'A torre cresceu!' : S.seguidos > 1 ? `Perfeito x${S.seguidos}` : 'Perfeito!');
    poeMovel();
  }
  function acaba() {
    const novo = S.n > recorde, eu = vez; if (novo) { recorde = S.n; guarda.poe('recorde', recorde); }
    ui = 'caindo'; fimEm = performance.now(); mede('fim', { andares: S.n, perfeitos: S.perfeitos });
    setTimeout(() => {
      if (eu !== vez) return;
      $('#fim-n').textContent = S.n; $('#fim-t').textContent = S.n === 1 ? 'andar' : 'andares';
      $('#fim-r').textContent = amigo && S.n > amigo ? `Passou seu amigo, que fez ${amigo}! 🎉` : amigo && S.n === amigo ? 'Empatou com seu amigo!' : novo && S.n ? '👑 Novo recorde!' : amigo ? `Seu amigo fez ${amigo}. Tente de novo!` : recorde ? `👑 Seu recorde: ${recorde}` : '';
      $('#manda').hidden = !S.n; preparaImagem(eu); vaiPara('fim');
    }, 1100);
  }

  // ---------- telas ----------
  const TELAS = ['inicio', 'pausa', 'fim'];
  function vaiPara(t) {
    ui = t; for (const x of TELAS) $('#' + x).hidden = x !== t; $('#hud').hidden = t !== 'jogo';
    // quem estava tocando rápido não aperta um botão sem querer
    const e = TELAS.includes(t) && $('#' + t); if (e) { e.style.pointerEvents = 'none'; setTimeout(() => { e.style.pointerEvents = ''; }, 350); const b = e.querySelector('button.ir'); if (b) b.focus({ preventScroll: true }); }
  }
  // quem sai no meio da partida não perde o recorde; a variável só muda no fim, para o "Novo recorde!" aparecer
  const pausa = () => { if (ui === 'jogo') { guarda.poe('recorde', max(recorde, S.n)); vaiPara('pausa'); } };
  const marcaSom = () => { $('#som').textContent = som ? '🔊 Som ligado' : '🔇 Som desligado'; };

  // ---------- desafiar um amigo ----------
  const logo = new Image(); logo.src = '../img/marca/logo.svg';
  function fotoTorre(l, a) {                                    // a torre de cima até onde couber, em fundo transparente
    const andares = min(S.n + 5, 17), alto = andares * H * 0.85 + 4.6, c = document.createElement('canvas'); c.width = l; c.height = a;
    const pr = r.getPixelRatio(), v = nuvens.map(g => g.visible); nuvens.forEach(g => { g.visible = false; }); const an = anel && anel.visible; if (anel) anel.visible = false; caindo.forEach(c => { c.m.visible = false; });
    r.setPixelRatio(1); r.setSize(l, a, false); mira(S.n * H - alto / 2 / 0.85 + 2.2, alto, l / a, 0); r.render(cena, cam); c.getContext('2d').drawImage(tela, 0, 0);
    nuvens.forEach((g, i) => { g.visible = v[i]; }); if (anel) anel.visible = an; caindo.forEach(c => { c.m.visible = true; }); r.setPixelRatio(pr); medidas(); quadro(0); return c;
  }
  function preparaImagem(eu) {                                  // já deixa pronta: o iPhone só compartilha logo depois do toque
    if (!S.n) return;
    try { D.desenha(document.createElement('canvas'), { n: S.n, recorde: S.n >= recorde, ceu: ceu(S.n), torre: fotoTorre, logo: logo.complete && logo.naturalWidth ? logo : null }).toBlob(b => { if (b && eu === vez) imagem = new File([b], `torre-${S.n}.jpg`, { type: 'image/jpeg' }); }, 'image/jpeg', 0.88); } catch (e) { /* sem imagem, vai só o texto */ }
  }
  let mandando = false, falhou = false;
  async function manda() {
    if (mandando) return; mandando = true; const b = $('#manda'); b.setAttribute('aria-busy', 'true');
    try { const como = await D.manda({ n: S.n, recorde: S.n >= recorde, pagina: location.href, imagem, nav: falhou ? {} : navigator, abre: u => window.open(u, '_blank', 'noopener') }); if (como === 'falhou') { falhou = true; b.textContent = 'Mandar pelo WhatsApp'; } else mede('desafiou um amigo', { como, andares: S.n }); }
    finally { mandando = false; b.removeAttribute('aria-busy'); }
  }

  // ---------- câmera e quadro ----------
  let lar = 1, alt = 1;
  function medidas() { lar = innerWidth; alt = innerHeight; r.setPixelRatio(min(2, devicePixelRatio || 1)); r.setSize(lar, alt, false); }
  function mira(cy, alto, prop, desce, lado = 0) {                        // alto: quanto do mundo cabe na altura da tela
    cam.top = alto / 2; cam.bottom = -alto / 2; cam.right = alto * prop * (0.5 + lado); cam.left = alto * prop * (lado - 0.5); cam.updateProjectionMatrix();
    cam.position.set(DIR.x, DIR.y + cy - desce, DIR.z); cam.lookAt(0, cy - desce, 0); cam.updateMatrixWorld();
  }
  function livre() {                                            // de onde até onde a torre cabe na tela final, em pixels
    if (ui !== 'fim' || (lar > alt && alt <= 620)) return [alt * 0.12, alt * 0.88];
    const de = $('#fim-r').getBoundingClientRect().bottom + 6, ate = $('#fim .dupla').getBoundingClientRect().top - 6; return ate - de > 70 ? [de, ate] : [alt * 0.2, alt * 0.55];
  }
  const v3 = new T.Vector3();
  function quadro(dt) {
    if (ui === 'jogo') L.passo(S, dt);
    if (movel) { const v = S.vez; movel.position.x = S.topo.x + (v.eixo === 'x' ? v.pos : 0); movel.position.z = S.topo.z + (v.eixo === 'z' ? v.pos : 0); }
    if (ui !== 'pausa') {
      altura += (S.n * H - altura) * (1 - exp(-dt * 7)); sobe += (S.n - sobe) * (1 - exp(-dt * 3));
      if (pousa < 1) { pousa = min(1, pousa + dt / 0.22); const m = malhas[malhas.length - 1]; if (!calmo) m.scale.y = 1 - 0.14 * sin(pousa * PI); }
      if (anel) { const t = anel.userData.t += dt; anel.scale.setScalar(1 + t * 0.7); anel.material.opacity = max(0, 1 - t / 0.6); if (t > 0.6) { joga(anel); anel = null; } }
      caindo = caindo.filter(c => { c.v += 22 * dt; c.m.position.y -= c.v * dt; c.m.position[c.eixo] += c.lado * c.corre * dt; c.m.rotation[c.eixo === 'x' ? 'z' : 'x'] += (c.eixo === 'x' ? -1 : 1) * c.lado * 2.2 * dt; if (c.v < 26) return true; joga(c.m); return false; });
    }
    // no fim, a câmera se afasta e põe a torre inteira no espaço livre entre o resultado e os botões
    const acabou = ui === 'fim' || ui === 'caindo', prop = lar / alt, base = max(9, min(19, 8.8 / prop)), torre = min(S.n, 40) * H + 7.4;
    const [de, ate] = livre(), vao = (ate - de) / alt, quer = acabou && performance.now() - fimEm > 500 ? max(1, (torre * 0.85 + 2) / (base * vao)) : 1, r7 = 1 - exp(-dt * 4);
    zoom += (quer - zoom) * r7; longe += ((quer > 1 ? 1 : 0) - longe) * r7;
    const alto = base * zoom; mira(altura - longe * torre / 2, alto, prop, alto * (0.06 * (1 - longe) + longe * (0.5 - (de + ate) / 2 / alt) / 0.85), lar > alt && alt <= 620 ? longe * 0.2 : 0);   // deitado, os botões ficam à direita
    sol.position.set(3, altura + 13, 7); sol.target.position.set(0, altura - 1, 0);
    nuvens.forEach(g => { const u = g.userData, k = ((u.b - sobe * 0.035) % 1 + 1) % 1; const some = min(1, max(0, (sobe - 25) / 25)); g.visible = some < 1; g.scale.setScalar(base * zoom * 0.045 * (0.7 + u.b * 0.6) * (1 - some) || 0.001); v3.set(u.a * min(prop, 1.5) * base * zoom, (k * 1.3 - 0.65) * base * zoom, -150).applyQuaternion(cam.quaternion).add(cam.position); g.position.copy(v3); g.quaternion.copy(cam.quaternion); });
    pintaCeu(sobe); r.render(cena, cam);
  }

  // ---------- liga tudo ----------
  addEventListener('resize', medidas); medidas();
  $('#inicio h1').textContent = amigo ? D.andares(amigo) : 'Torre';
  if (amigo) { $('#inicio').classList.add('desafio'); $('#sobre').textContent = 'Seu amigo fez'; $('#frase').textContent = 'Consegue passar?'; $('#joga').textContent = 'Aceitar o desafio'; $('#alvo b').textContent = amigo; addEventListener('load', () => mede('chegou por um desafio', { andares: amigo })); }   // no load: o Umami chega depois deste arquivo
  if (recorde) $('#inicio-r').textContent = `👑 Seu recorde: ${recorde}`;
  $('#joga').onclick = $('#denovo').onclick = comeca; $('#continua').onclick = () => { Som.acorda(); vaiPara('jogo'); }; $('#manda').onclick = manda;
  $('#som').onclick = () => { som = !som; Som.liga(som); guarda.poe('som', som ? '1' : '0'); marcaSom(); }; marcaSom();
  $('#pausa-b').addEventListener('pointerdown', e => { e.stopPropagation(); }); $('#pausa-b').onclick = pausa;
  $('#hud').addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); Som.acorda(); toca(); });
  addEventListener('keydown', e => { if (ui !== 'jogo' || e.repeat) return; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); toca(); } else if (e.code === 'Escape') pausa(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(); });
  monta();

  // ?demo no computador: fotos, vídeo e testes comandam o relógio
  if (['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('demo')) window.__torre = { L, toca, quadro, comeca, S: () => S, ui: () => ui, imagem: () => imagem, empilha: (n, erro = () => 0) => { for (let i = 0; i < n; i++) { S.vez.pos = erro(i); toca(); } altura = S.n * H; sobe = S.n; } };
  else { let antes = performance.now(); requestAnimationFrame(function roda(t) { const dt = min(0.05, max(0, (t - antes) / 1000)); antes = t; if (!document.hidden) quadro(dt); requestAnimationFrame(roda); }); }
})();
