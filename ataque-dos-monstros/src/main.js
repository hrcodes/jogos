/* O jogo: desenha o que a Logica diz, recebe os toques e cuida das telas.
 * ?demo=<1 a 6> abre direto numa partida montada (para fotos). */
'use strict';
(function () {
  const T = window.THREE, L = window.Logica, C = window.Cenario, TEMA = window.TEMA, Tut = window.Tutorial, Loja = window.Loja, Prog = window.Progresso, Anim = window.Animacoes, { SOM } = window.Som;
  const { sin, cos, PI, min, max, random, abs } = Math;
  const { wx, wz } = C, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const DEF = TEMA.DEFENSORES, INV = TEMA.INVASORES, AJU = TEMA.AJUDAS, TX = TEMA.TEXTOS, COR = TEMA.CORES;
  const URL_ = new URLSearchParams(location.search), LOCAL = ['localhost', '127.0.0.1', ''].includes(location.hostname);
  const DEMO = LOCAL && URL_.has('demo');
  const V = (x, y, z) => new T.Vector3(x, y, z);

  // ---------- 3D ----------
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: DEMO });
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1.1;
  const nomeBoneco = k => INV[k] ? INV[k].boneco || k : k;
  const fotos = C.fotos(renderer, [...Object.keys(DEF).flatMap(k => [k, ...(DEF[k].niveis || []).map((_, i) => C.noNivel(k, i + 2))].map(n => [n, n, 0.45])), ...Object.keys(INV).map(k => [nomeBoneco(k), k, INV[k].galopa ? -1 : -0.4, INV[k].chefe]), ...Object.keys(AJU).map(k => [k, k, 0.2])]);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  let px = min(devicePixelRatio, 1.75);                  // nitidez: baixa sozinha se o aparelho não der conta
  renderer.setPixelRatio(px);
  document.body.prepend(renderer.domElement);
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.5, 120), mundo = C.montaCena(cena);
  const ALVO = V(0.1, 0, -0.35), DIR = V(0, 1.02, 1).normalize();
  let dist = 28, tremor = 0;
  function ajusta() {
    renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight;
    const tv = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    dist = max(13.6 / 2 / tv, 25.6 / 2 / (tv * camera.aspect)); camera.updateProjectionMatrix();
  }
  addEventListener('resize', ajusta); ajusta();
  const vistaJogo = () => [ALVO.clone().addScaledVector(DIR, dist), ALVO.clone()];
  function poeCamera(dt, agora) {
    if (cine) return poeCine(dt);
    const parado = ui !== 'menu', ang = parado ? 0 : sin(agora * 0.25) * 0.08;
    camera.position.copy(ALVO).addScaledVector(DIR.clone().applyAxisAngle(V(0, 1, 0), ang), dist);
    if (tremor > 0) { tremor = max(0, tremor - dt); camera.position.x += (random() - 0.5) * tremor * 0.8; camera.position.y += (random() - 0.5) * tremor * 0.6; }
    camera.lookAt(ALVO); camera.updateMatrixWorld();
  }

  // ---------- bonecos na cena ----------
  const VIRA_DEF = 0.68, VIRA_INV = -0.62;
  const vis = new Map(), saindo = [], gotasVis = new Map();      // vis: id da lógica → { g, ... }
  const solta = g => { cena.remove(g); g.traverse(o => { if (o.isMesh && o.material.userData.u) o.material.dispose(); }); };
  const poe = (id, g, extra) => { cena.add(g); const v = { g, u: g.userData.u, t: random() * 10, pisca: 0, ...extra }; vis.set(id, v); return v; };
  function tira(id, some) { const v = vis.get(id); if (!v) return; vis.delete(id); if (some) saindo.push({ ...v, sai: 0, some }); else solta(v.g); }
  const pisca = (v, cor, forca = 0.5) => { if (!v) return; v.pisca = forca; const c = new T.Color(cor); v.u.uPisca.value.set(c.r, c.g, c.b, forca); };
  function criaDef(def, pronto) {
    const g = C.monta(C.noNivel(def.tipo, J.fase.nivel[def.tipo])), e = DEF[def.tipo].escala; g.rotation.y = VIRA_DEF; g.position.set(wx(def.c), 0, wz(def.l) + 0.1); g.scale.setScalar(pronto ? e : 0.01);
    if (!pronto) mundo.parts.espirra(V(wx(def.c), 0.2, wz(def.l)), COR.pano, 10, 2.5, 0.1);
    return poe(def.id, g, { tipo: 'def', def, e, nasce: pronto ? 1 : 0, tranco: 0 });
  }
  function criaInv(inv) {
    const d = INV[inv.tipo], g = C.monta(nomeBoneco(inv.tipo)); g.rotation.y = VIRA_INV; if (d.chefe) C.poeCoroa(g);
    return poe(inv.id, g, { tipo: 'inv', inv, d, e: d.escala, passo: random() * 6, apanha: 0, nasce: 0 });
  }
  const matRolha = C.monta('rolha').material, matForte = C.monta('rolha').material; matForte.userData.u.uPisca.value.set(1, 0.6, 0.05, 0.9);
  function criaTiro(tiro) { const g = new T.Mesh(C.geo('rolha'), tiro.forte ? matForte : matRolha); if (tiro.forte) g.scale.setScalar(1.7); g.position.set(wx(tiro.x), 0.95, wz(tiro.l) + 0.2); cena.add(g); vis.set(tiro.id, { tipo: 'tiro', g, tiro }); }
  function tiraTiro(id) { const v = vis.get(id); if (v) { cena.remove(v.g); vis.delete(id); } }
  function criaGota(gota, def) { const g = C.estrela(); g.userData.alvo.userData.id = gota.id; const v = { g, gota, de: def ? V(wx(def.c), 2.2, wz(def.l)) : null, t: random() * 6 }; cena.add(g); gotasVis.set(gota.id, v); posGota(v); }
  function tiraGota(id) { const v = gotasVis.get(id); if (v) { cena.remove(v.g); v.g.userData.corpo.material.dispose(); gotasVis.delete(id); } }
  function posGota(v) {
    const { gota } = v, x = wx(gota.x), z = wz(gota.l), k = min(1, gota.idade / gota.queda);
    if (v.de) v.g.position.set(v.de.x + (x - v.de.x) * k, v.de.y + sin(k * PI) * 1.8 + (0.9 - v.de.y) * k, v.de.z + (z - v.de.z) * k);
    else v.g.position.set(x + sin(gota.idade * 2) * 0.4 * (1 - k), 13 - 12.1 * k, z);
    if (k >= 1) v.g.position.y = 0.9 + sin(v.t * 3) * 0.12;
    const falta = gota.queda + TEMA.ENERGIA.some - gota.idade; v.g.visible = falta > 3 || sin(gota.idade * 18) > -0.2;
  }
  // prévia transparente de quem vai ser colocado
  const previa = {};
  for (const k in DEF) { const g = C.monta(k, { transparent: true, opacity: 0.55, depthWrite: false }); g.rotation.y = VIRA_DEF; g.scale.setScalar(DEF[k].escala); g.visible = false; cena.add(g); previa[k] = g; }

  // ---------- estado ----------
  const le = k => { try { return localStorage.getItem('monstros-' + k); } catch (e) { return null; } };
  const grava = (k, v) => { try { localStorage.setItem('monstros-' + k, v); } catch (e) { /* sem save */ } };
  let J = null, T_ = null, ui = 'menu', escolha = null, velocidade = 1, faseSel = 0, sobre = null, repetindo = false;
  const NIVEIS = TEMA.NIVEIS;
  let faseMax = Prog.le(le('fase'), TEMA.FASES.length);
  const aberta = f => f <= faseMax || Loja.livre();
  // progresso na nuvem (comum/nuvem.js): quem entrou na conta continua de onde parou em qualquer aparelho
  const N = window.Nuvem, ULTIMA = TEMA.FASES.length - 1, sbConta = Loja.conta && Loja.conta.sb;
  const nuvem = !DEMO && N && sbConta ? N.cria({ sb: sbConta, jogo: 'monstros',
    le: () => ({ fase: faseMax }),
    poe: d => { faseMax = Prog.le(d.fase, TEMA.FASES.length); grava('fase', faseMax); },
    junta: (a, b, tudo) => ({ fase: tudo ? ULTIMA : Math.min(ULTIMA, N.maior(a.fase, b.fase)) }),
  }) : null;
  if (nuvem) nuvem.aoMudar(() => { if (ui === 'menu') { faseSel = Prog.inicial(faseMax, Loja.travada); desenhaMenu(); } });
  const mede = (nome, dados) => { if (DEMO) return; try { if (window.umami) window.umami.track(nome, dados); } catch (e) { /* medir nunca atrapalha o jogo */ } };
  const conta = acao => { if (DEMO) return; try { if (window.umami) window.umami.track(`Monstros F${J.f + 1}: ${acao}`, { fase: J.f + 1 }); } catch (e) { /* idem */ } };
  function mostra(id) { if (id) $('#dica').hidden = true; for (const t of $$('.tela')) t.classList.toggle('some', t.id !== id); }
  function limpa() {
    fimCine(); for (const f of efeitos.splice(0)) f.fim();
    for (const [id, v] of [...vis]) v.tipo === 'tiro' ? tiraTiro(id) : tira(id);
    for (const s of saindo.splice(0)) solta(s.g);
    for (const id of [...gotasVis.keys()]) tiraGota(id);
    mundo.parts.limpa(); $('#chefe').hidden = true; $('#licao').hidden = true; T_ = null; reiCaiu = null;
  }

  // ---------- telas ----------
  function telaMenu() {
    ui = 'menu'; limpa(); J = null; escolhe(null); montaVitrine(); desenhaMenu(); mostra('menu'); $('#hud').classList.add('fora');
  }
  // 30 números; ao tocar num deles, aparecem em cima os monstros daquela fase. Dá para espiar até as que ainda não abriram
  function desenhaMenu() {
    $('#fases').replaceChildren(...TEMA.FASES.map((fa, f) => {
      const b = document.createElement('button'), paga = Loja.travada(f), vai = !paga && aberta(f); b.className = 'fase' + (vai ? '' : ' escura') + (fa.chefe ? ' rei' : '');
      b.innerHTML = `${f + 1}${paga ? '<i>🔒</i>' : ''}`; b.setAttribute('aria-label', `Fase ${f + 1}${paga ? ', jogo completo' : vai ? '' : ', ainda fechada'}`);
      b.onclick = () => { window.Som.acorda(); SOM.clique(); faseSel = f; montaVitrine(); marcaFase(); };
      return b;
    }));
    marcaFase();
  }
  function marcaFase() {
    const fa = TEMA.FASES[faseSel], b = Prog.botao(faseSel, aberta, Loja.travada); mundo.clima(TEMA.CLIMAS[fa.clima]);
    [...$('#fases').children].forEach((b, f) => { b.classList.toggle('on', f === faseSel); b.setAttribute('aria-pressed', f === faseSel); });
    const bichos = Prog.monstros(fa, TEMA.ESTREIAS); $('#bichos').style.setProperty('--n', bichos.length); $('#bichos').innerHTML = bichos.map(m => `<span${m === fa.novo || INV[m].chefe ? ' class="novo"' : ''} title="${INV[m].nome}"><img alt="${INV[m].nome}" src="${fotos[m]}"></span>`).join('');
    const j = $('#jogar'); j.textContent = { loja: `Jogo completo · ${Loja.preco()}`, joga: faseSel ? `Jogar fase ${faseSel + 1}` : 'Jogar', falta: `Vença a fase ${faseMax + 1}` }[b]; j.classList.toggle('fechado', b === 'falta');
  }
  // f: a fase que a pessoa quis jogar; é o monstro dela que sai do armário
  function telaLoja(f) {
    const fa = TEMA.FASES[f], d = INV[fa.monstro], g = C.monta(nomeBoneco(fa.monstro)); if (d.chefe) C.poeCoroa(g); escolhe(null); limpa(); J = null; for (const v of vitrine.splice(0)) solta(v); mundo.clima(TEMA.CLIMAS[fa.clima]); marcaLoja();
    ui = 'loja'; cine = { a: Anim.armario(cena, mundo, vistaJogo, g, d.escala * 1.15, [['bruxa', -2.3, 2.1], ['vampiro', 0.1, 2.6], ['franken', 1.7, 2.4], ['palhaco', 1.4, 0]].filter(c => c[0] !== fa.monstro).map(([m, z, y]) => [C.monta(m), z, y])), t: 0, som: 0, fim: null }; cineAtual = cine.a.anda(0);
    mede('Monstros: viu o jogo completo', { fase: f + 1 }); mostra('loja'); $('#hud').classList.add('fora'); lojaFase = f; if (Loja.venda() === 'semrede' && Loja.conta) Loja.conta.carregaVenda();
  }
  // a venda (e o preço) vem do banco; enquanto não chega, ou sem internet, a tela diz
  function marcaLoja() {
    const v = Loja.venda(); $('#compra').hidden = v !== 'aberta'; $('#ja-comprei').hidden = !Loja.conta || Loja.liberado(); $('#venda').hidden = v === 'aberta'; $('#venda').textContent = { carregando: 'Um instante…', fechada: 'Em breve!', semrede: 'Conecte à internet' }[v] || ''; $('#loja .preco').textContent = Loja.preco();
    $('#conta').hidden = !(Loja.conta && Loja.conta.email());
  }
  function montaLoja() {
    const novos = TEMA.FASES.slice(Loja.GRATIS).map(x => x.novo).filter(Boolean), fila = l => l.map(m => `<img alt="" src="${fotos[m]}">`).join('');
    $('#motivos').innerHTML = [[fila(['mumia', 'lobo', 'vampiro']), `${novos.length} monstros novos`], [fila(['abajur', 'soldado', 'urso'].map(k => C.noNivel(k, NIVEIS))), 'Brinquedos na versão final'], [fila(['rei']), 'E o Rei Papão']].map(([img, t]) => `<li><span>${img}</span>${t}</li>`).join('');
    $('#loja h1').innerHTML = `Faltam <span>${TEMA.FASES.length - Loja.GRATIS} fases</span>`; marcaLoja();
  }
  // na frente do menu: os brinquedos e os monstros da fase escolhida
  const vitrine = [];
  function montaVitrine() {
    for (const g of vitrine.splice(0)) solta(g);
    const m = TEMA.FASES[faseSel].monstro === 'rei' ? 'papao' : TEMA.FASES[faseSel].monstro;
    for (const [k, c, l] of [['abajur', 0, 0], ['abajur', 0, 2], ['abajur', 0, 4], ['soldado', 1, 1], ['soldado', 1, 3], ['urso', 2.2, 2], ['urso', 2.2, 4], [m, 6.6, 1], [m, 7.6, 3], [m, 5.8, 4]]) {
      const g = C.monta(DEF[k] ? C.noNivel(k, TEMA.FASES[faseSel].nivel[k]) : nomeBoneco(k)); g.rotation.y = DEF[k] ? VIRA_DEF : VIRA_INV; g.scale.setScalar((DEF[k] || INV[k]).escala); g.position.set(wx(c), 0, wz(l)); g.userData.inv = !DEF[k]; cena.add(g); vitrine.push(g);
    }
  }
  function telaCheia() {                                 // celular: tela cheia e deitada, se o navegador deixar
    if (!matchMedia('(pointer:coarse)').matches || document.fullscreenElement) return;
    const e = document.documentElement; if (e.requestFullscreen) e.requestFullscreen().then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {});
  }
  function vaiPara(f) {
    const vai = Prog.destino(f, TEMA.FASES[f], Loja.travada); if (vai === 'loja') return telaLoja(f); if (vai === 'jogo') return comeca(f); if (vai === 'abertura') return tocaAbertura();
    apresenta(f, Prog.novidades(TEMA.FASES[f]));
  }
  // uma tela por novidade: monstro, presente, brinquedo que evoluiu
  function apresenta(f, [[tipo, k], ...resto]) {
    const fa = TEMA.FASES[f], n = tipo === 'evolui' ? fa.nivel[k] : 1, d = tipo === 'evolui' ? L.ficha(DEF[k], n) : INV[k] || DEF[k] || AJU[k], fim = n === NIVEIS;
    ui = 'apresenta'; $('#hud').classList.add('fora'); mundo.clima(TEMA.CLIMAS[fa.clima]);
    const a = $('#apresenta'); a.querySelector('.selo').textContent = { chefe: 'O chefão!', monstro: 'Monstro novo!', presente: 'Presente!', evolui: 'Evoluiu!' }[tipo]; a.classList.toggle('presente', !INV[k]); a.querySelector('img').src = fotos[C.noNivel(k, n)];
    a.querySelector('h1').textContent = n > 1 && !fim ? `${d.nome} nível ${n}` : d.nome; a.querySelector('p').textContent = n > 1 && !fim ? d.fraseNivel : d.frase;
    const chegou = performance.now();                    // toque duplo não pula a tela seguinte
    a.querySelector('.botao').onclick = () => { if (performance.now() - chegou < 400) return; SOM.clique(); if (resto.length) apresenta(f, resto); else comeca(f, 'entrar'); }; INV[k] ? SOM.furia() : SOM.venceu(); mostra(null); void a.offsetWidth; mostra('apresenta');
  }
  // ensina: a fase 1 sempre começa pelo tutorial, e a fase de um presente, pela lição dele; ao tentar de novo, vai direto
  function comeca(f, como) {
    const ensina = Prog.ensina(f, TEMA.FASES[f], como, T_);
    const outra = !repetindo; repetindo = false;
    limpa(); semDica(); for (const g of vitrine.splice(0)) solta(g);
    faseSel = f; J = L.nova(TEMA, f, 1 + Math.floor(random() * 1e5)); escolhe(null); ui = 'jogo'; velocidade = 1; $('#rapido').classList.remove('on');
    mundo.clima(TEMA.CLIMAS[TEMA.FASES[f].clima]); mostra(null); $('#hud').classList.remove('fora'); $('#nome-fase').textContent = J.fase.nome; $('#prog img').src = fotos[J.fase.monstro]; montaCartas();
    energiaVista = -1; if (outra) conta('começou');
    if (ensina) { T_ = Tut.novo(J, TEMA.FASES[f].presente); trataEventos(T_.eventos); licaoVista = null; } else aviso('Boa noite!');
    if (emPe.matches) pausa(true);
  }
  function telaFinal(venceu) {
    ui = 'fim'; escolhe(null); $('#licao').hidden = true;
    const f = J.f, ultima = f === TEMA.FASES.length - 1; if (venceu) conta('venceu');
    if (venceu) { faseMax = Prog.aoVencer(f, faseMax, TEMA.FASES.length); grava('fase', faseMax); if (nuvem) nuvem.mudou(); faseSel = Prog.inicial(Math.min(f + 1, TEMA.FASES.length - 1), Loja.travada); }
    const t = venceu ? (ultima ? TX.venceuTudo : TX.venceu) : TX.perdeu; $('#fim h1').innerHTML = `${t[0]} <span>${t[1]}</span>`;
    $('#fim p').textContent = venceu ? (ultima ? TX.fraseVenceuTudo : TX.fraseVenceu) : TX.frasePerdeu;
    const s = $('#segue'); s.hidden = venceu && ultima; s.textContent = venceu ? 'Próxima fase' : 'Tentar de novo';
    s.onclick = () => { SOM.clique(); if (venceu) vaiPara(f + 1); else { repetindo = true; comeca(f, 'deNovo'); } };
    const partida = J; setTimeout(() => { if (J !== partida || ui !== 'fim') return; mostra('fim'); $('#hud').classList.add('fora'); $('#chefe').hidden = true; }, venceu ? 1100 : 1500);
    if (venceu && ultima && window.Convite) Convite.mostra(() => ui === 'fim' && J === partida);
  }
  function pausa(liga = ui === 'jogo') {
    if (liga && ui === 'jogo') { ui = 'pausa'; paraQue(); mostra('parado'); $('#licao').hidden = true; } else if (!liga && ui === 'pausa') { ui = 'jogo'; mostra(null); licaoVista = null; }
  }

  // ---------- historinhas ----------
  const emPe = matchMedia('(orientation:portrait) and (max-width:820px)');
  let cine = null, cineAtual = null, reiCaiu = null;
  function rodaCine(a, fim, fica) { ui = 'cinema'; $('#dica').hidden = true; escolhe(null); mostra(null); $('#hud').classList.add('fora'); $('#licao').hidden = true; $('#chefe').hidden = true; $('#cine').hidden = false; $('#aviso').className = ''; cine = { a, t: 0, som: 0, fim, fica }; cineAtual = a.anda(0); }
  function poeCine(dt) {
    if (!emPe.matches) cine.t += dt; const { a } = cine, acabou = cine.t >= a.dura;
    while (cine.som < a.sons.length && cine.t >= a.sons[cine.som][0]) { const [em, k] = a.sons[cine.som++]; if (cine.t - em < 0.6) SOM[k](); }
    camera.position.copy(cineAtual[0]); camera.lookAt(cineAtual[1]); camera.updateMatrixWorld();
    const b = $('#fala'), fala = a.balao && ui === 'cinema' && cine.t > a.balao[0]; if (b.hidden === !!fala) { b.hidden = !fala; if (fala) b.textContent = a.balao[1]; }
    if (fala) { const [x, y] = naTela(-10.72, 2.7, -0.55); b.style.left = max(170, x) + 'px'; b.style.top = max(96, y - 20) + 'px'; }
    if (acabou && cine.fim) { const f = cine.fim; cine.fim = null; $('#cine').hidden = true; if (!cine.fica) fimCine(); f(); }
  }
  function fimCine() { if (!cine) return; cine.a.fim(); cine = null; $('#cine').hidden = true; $('#fala').hidden = true; }
  function tocaAbertura() { limpa(); for (const g of vitrine.splice(0)) solta(g); mundo.clima(TEMA.CLIMAS[0]); rodaCine(Anim.abertura(cena, mundo, vistaJogo), () => comeca(0, 'entrar')); }
  function limpaAr() { for (const id of [...gotasVis.keys()]) tiraGota(id); for (const [id, v] of [...vis]) if (v.tipo === 'tiro') tiraTiro(id); }
  function tocaSusto(v) { limpaAr(); if (v) v.cena = true; const partida = J; rodaCine(Anim.susto(cena, mundo, vistaJogo, v && v.g), () => { if (J === partida) telaFinal(false); }, true); }
  function tocaManha() {
    limpaAr(); const rei = reiCaiu, partida = J; reiCaiu = null; rodaCine(Anim.manha(cena, mundo, vistaJogo, rei, [...vis.values()].filter(v => v.tipo === 'def').map(v => v.g), mundo.parts), () => { if (J === partida) telaFinal(true); }, true);
  }

  // ---------- ajudas e efeitos dos poderes ----------
  function usaAjuda(k) {
    if (ui !== 'jogo') return; const b = $('#ajuda-' + k); if (b.hidden) return;
    if ((T_ && !Tut.podeAjuda(T_, k)) || !L.usa(J, k)) return nega(b);
    SOM[k](); aviso(AJU[k].nome + '!'); const cor = k === 'pocao' ? '#a070ff' : '#ffd23a';
    for (const v of vis.values()) if (v.tipo === (k === 'pocao' ? 'inv' : 'def')) { pisca(v, cor, 0.8); mundo.parts.espirra(acima(v, 1), cor, 7, 2, 0.12, 1.6); }
    const t = $('#clarao'); t.style.background = cor; t.className = ''; void t.offsetWidth; t.className = 'vai';
  }
  function atualizaAjudas() {
    for (const k in AJU) { const b = $('#ajuda-' + k), n = J.restam[k], e = J.efeito[k], chegou = J.f + 1 >= AJU[k].desde; if (b.hidden === chegou) b.hidden = !chegou; b.classList.toggle('usando', e > 0); b.classList.toggle('acabou', !n && !e); b.style.setProperty('--falta', e / AJU[k].dura); const x = b.querySelector('b'); if (x.textContent !== '×' + n) x.textContent = '×' + n; }
  }
  const montaCartas = () => { for (const k in cartas) { const n = C.noNivel(k, J.fase.nivel[k]); cartas[k].hidden = J.f + 1 < (DEF[k].desde || 1); cartas[k].querySelector('img').src = fotos[n]; previa[k].geometry = C.geo(n); const d = J.fichas[k]; cartas[k].setAttribute('aria-label', `${d.nome}. ${d.dica} Custa ${d.custo}`); } $('#cartas').dataset.n = Object.values(cartas).filter(b => !b.hidden).length; };
  const efeitos = [];                                    // { anda(dt) → acabou?, fim() }
  const matFacho = new T.MeshBasicMaterial({ color: '#ffe88a', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide }), geoFacho = new T.PlaneGeometry(1, 1);
  function facho(v) {                                     // um facho por lanterna; se já existe, só renova
    if (v.facho) { v.facho.t = 0; return; } const m = new T.Mesh(geoFacho, matFacho.clone()); m.rotation.x = -PI / 2; const x0 = wx(v.def.c) + 0.7, x1 = wx(L.COLUNAS) - 0.4; m.scale.set(x1 - x0, 1.5, 1); m.position.set((x0 + x1) / 2, 0.75, wz(v.def.l) + 0.2); m.renderOrder = 6; cena.add(m);
    const f = v.facho = { t: 0, anda(dt) { f.t += dt; m.material.opacity = 0.34 * max(0, 1 - f.t / 0.8); return f.t > 0.8; }, fim() { cena.remove(m); m.material.dispose(); v.facho = null; } }; efeitos.push(f);
  }
  function decola(def) {
    const g = C.monta('foguete'), z = wz(def.l) + 0.1; g.scale.setScalar(DEF.foguete.escala); g.rotation.set(0, 0, -PI / 2); cena.add(g); let x = wx(def.c); SOM.foguete(); tremor = 0.5;
    efeitos.push({ anda(dt) { x += dt * 24; g.position.set(x, 0.95, z); for (let i = 0; i < 2; i++) mundo.parts.espirra(V(x - 0.6, 0.9, z), random() < 0.5 ? '#ffb43a' : '#ff5a2a', 2, 1, 0.2, 0.8); return x > 14; }, fim() { solta(g); } });
  }
  function raioDe(a, b, cor) { if (!a || !b) return; pisca(b, cor, 0.8); const p = acima(a, 1.4), q = acima(b, 1.2); for (let i = 0; i <= 9; i++) mundo.parts.espirra(p.clone().lerp(q, i / 9), cor, 1, 0.2, 0.13, 0.6); }

  // ---------- barra de cima ----------
  const cartas = {};
  Object.entries(DEF).forEach(([k, d], i) => {
    const b = document.createElement('button'); b.className = 'carta'; b.setAttribute('aria-label', `${d.nome}, ${d.oque}, custa ${d.custo}`);
    b.innerHTML = `<img alt="" src="${fotos[k]}"><span class="recarga"></span><span class="custo"><i class="estrela"></i>${d.custo}</span>${d.limite ? '<span class="resta"></span>' : ''}`; b.onclick = () => clicaCarta(k); $('#cartas').append(b); cartas[k] = b;
  });
  function nega(b) { b.classList.remove('nao'); void b.offsetWidth; b.classList.add('nao'); SOM.nao(); }
  function clicaCarta(k) {
    if (ui !== 'jogo') return; if (escolha === k) return escolhe(null);
    if (!(J.restam[k] > 0) || J.energia < DEF[k].custo || J.recarga[k] > 0 || (T_ && !Tut.pode(T_, k))) return nega(cartas[k]);
    SOM.clique(); escolhe(k);
  }
  function escolhe(k) { escolha = k; for (const n in cartas) cartas[n].classList.toggle('escolhida', n === k); $('#guardar').classList.toggle('escolhida', k === 'guardar'); renderer.domElement.style.cursor = k ? 'pointer' : ''; }
  let energiaVista = -1;
  function atualizaHud() {
    if (!J) return;
    if (J.energia !== energiaVista) { const b = $('#valor'); if (J.energia > energiaVista && energiaVista >= 0) { b.classList.remove('pulo'); void b.offsetWidth; b.classList.add('pulo'); } energiaVista = J.energia; b.textContent = J.energia; }
    for (const k in cartas) { const r = J.recarga[k]; cartas[k].classList.toggle('pobre', J.energia < DEF[k].custo || !(J.restam[k] > 0)); if (DEF[k].limite) { const n = '×' + J.restam[k], e = cartas[k].querySelector('.resta'); if (e.textContent !== n) e.textContent = n; } cartas[k].children[1].style.height = (r > 0 ? r / max(DEF[k].recarga, DEF[k].recargaInicial || 0) * 100 : 0) + '%'; }
    atualizaAjudas(); const p = L.progresso(J) * 100; $('#prog i').style.width = p + '%'; $('#prog img').style.left = p + '%';
    const rei = Prog.chefeVisivel(J, INV); if (rei) { $('#chefe').hidden = false; $('#chefe i').style.width = max(0, rei.vida / rei.max * 100) + '%'; $('#chefe span').textContent = Math.ceil(max(0, rei.vida)); } else if (!$('#chefe').hidden) $('#chefe').hidden = true;
  }
  let avisoT;
  function aviso(txt, perigo) { const a = $('#aviso'); a.textContent = txt; a.className = ''; void a.offsetWidth; a.className = 'vai' + (perigo ? ' perigo' : ''); clearTimeout(avisoT); avisoT = setTimeout(() => { a.className = ''; }, 1700); }
  function voa(pos) {                                    // a estrela pega voa até o contador
    const p = pos.clone().project(camera), alvo = $('#energia .estrela').getBoundingClientRect(), x = (p.x + 1) / 2 * innerWidth, y = (1 - p.y) / 2 * innerHeight, e = document.createElement('span');
    e.className = 'estrela voa'; e.style.left = x + 'px'; e.style.top = y + 'px'; document.body.append(e); e.getBoundingClientRect();
    e.style.transform = `translate(${alvo.left + alvo.width / 2 - x}px,${alvo.top + alvo.height / 2 - y}px) scale(.7)`; setTimeout(() => e.remove(), 560);
  }

  // ---------- tutorial na tela ----------
  let licaoVista = null;
  const naTela = (x, y, z) => { const p = V(x, y, z).project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; };
  const cerca = (...pts) => { const q = pts.map(p => naTela(...p)), xs = q.map(p => p[0]), ys = q.map(p => p[1]); return { x: min(...xs), y: min(...ys), w: max(...xs) - min(...xs), h: max(...ys) - min(...ys) }; };
  const doElemento = e => { const r = e.getBoundingClientRect(); return { x: r.left - 4, y: r.top - 4, w: r.width + 8, h: r.height + 8 }; };
  function casa(l0, c0, l1 = l0, c1 = c0) { const x0 = wx(c0) - 1, x1 = wx(c1) + 1, z0 = wz(l0) - 1.1, z1 = wz(l1) + 1.1; return cerca([x0, 0, z0], [x1, 0, z0], [x0, 0, z1], [x1, 0, z1]); }
  function focoDa(p) {
    if (p.so) return escolha === p.so.tipo ? casa(p.so.l, p.so.c) : doElemento(cartas[p.so.tipo]);
    if (p.foco === 'cama') return cerca([-12.2, 2.4, -2.9], [-9.3, 2.4, -2.9], [-12.2, -0.2, 2.7], [-9.3, -0.2, 2.7]);
    if (p.foco === 'gota') { const g = [...gotasVis.values()][0]; if (!g) return null; const [x, y] = naTela(g.g.position.x, g.g.position.y, g.g.position.z), r = innerHeight * 0.075; return { x: x - r, y: y - r, w: 2 * r, h: 2 * r }; }
    if (p.foco === 'tapete') return casa(0, 0, 4, 8);
    if (p.foco) return doElemento($('#' + p.foco));
    return null;
  }
  function desenhaLicao() {
    const cx = $('#licao'); if (!T_ || ui !== 'jogo' || Tut.acabou(T_)) { if (!cx.hidden) cx.hidden = true; return; }
    const p = Tut.passo(T_), b = cx.querySelector('.balao');
    const txt = p.texto2 && escolha ? p.texto2 : p.texto;
    if (licaoVista !== txt) {
      licaoVista = txt; cx.hidden = false; b.querySelector('span').textContent = txt; const bt = b.querySelector('.botao'); bt.hidden = !p.botao; bt.textContent = p.botao || '';
      b.classList.remove('novo'); void b.offsetWidth; b.classList.add('novo');
    }
    const r = focoDa(p), f = cx.querySelector('.foco'), m = cx.querySelector('.mao'); f.hidden = !r; m.hidden = !r || p.foco === 'cama' || p.foco === 'tapete';
    if (r) { Object.assign(f.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); Object.assign(m.style, { left: r.x + r.w / 2 + 'px', top: r.y + r.h * 0.62 + 'px' }); }
  }
  function andaLicao() {
    if (!T_) return; const antes = Tut.passo(T_), ev = Tut.avanca(T_, J); if (!ev) return;
    trataEventos(ev); if (antes.feito && antes.pausa) escolhe(null);
    if (Tut.acabou(T_)) fimLicao();
  }
  function fimLicao() { T_ = null; aviso('Boa noite!'); }
  $('#licao .botao').onclick = () => { SOM.clique(); if (T_) T_.ok = true; };
  $('#pular').onclick = () => { if (T_ && ui === 'jogo') { SOM.clique(); escolhe(null); trataEventos(Tut.pula(T_, J)); fimLicao(); } };

  // ---------- mouse e toque ----------
  const ray = new T.Raycaster(), pt = new T.Vector2(), chao = new T.Plane(V(0, 1, 0), 0), tela = renderer.domElement;
  const mira = e => { pt.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(pt, camera); };
  function quadradoDe(e) { mira(e); const p = ray.ray.intersectPlane(chao, V(0, 0, 0)); if (!p) return null; const c = Math.round(p.x / C.CEL + 4), l = Math.round(p.z / C.PROF + 2); return c >= 0 && c < L.COLUNAS && l >= 0 && l < L.LINHAS ? { l, c } : null; }
  // se tocar no corpo do boneco (que passa por cima do quadrado de trás), vale o quadrado dele
  function brinquedoEm(e) { mira(e); const ds = [...vis.values()].filter(v => v.tipo === 'def'), h = ray.intersectObjects(ds.map(v => v.g), false)[0], v = h && ds.find(v => v.g === h.object); return v ? { l: v.def.l, c: v.def.c } : null; }
  tela.addEventListener('pointermove', e => { sobre = quadradoDe(e); });
  tela.addEventListener('pointerleave', () => { sobre = null; });
  tela.addEventListener('contextmenu', e => { e.preventDefault(); escolhe(null); });
  function pega(e) {
    mira(e); const h = ray.intersectObjects([...gotasVis.values()].map(g => g.g.userData.alvo), false)[0]; if (!h) return false;
    const id = h.object.userData.id, g = gotasVis.get(id); if (!L.coleta(J, id)) return false;
    voa(g.g.position); mundo.parts.espirra(g.g.position, TEMA.ENERGIA.cor, 6, 2.5, 0.07); SOM.pega(); tiraGota(id); return true;
  }
  tela.addEventListener('pointerdown', e => {
    if (ui !== 'jogo' || e.button > 0) return;
    if (tela.hasPointerCapture && tela.hasPointerCapture(e.pointerId)) tela.releasePointerCapture(e.pointerId);
    const q = quadradoDe(e); sobre = q;
    const so = T_ && Tut.passo(T_).so;
    if (!(so && escolha) && pega(e)) return;             // na lição de colocar, a estrela não rouba o toque
    if (!escolha) return;
    if (escolha === 'guardar') {
      const a = brinquedoEm(e) || q, d = a && L.remove(J, a.l, a.c);
      if (d) { mundo.parts.espirra(V(wx(a.c), 0.6, wz(a.l)), COR.pano, 10, 3); tira(d.id, 'encolhe'); SOM.planta(); escolhe(null); } else SOM.nao();
      return;
    }
    if (!q || (T_ && !Tut.pode(T_, escolha, q.l, q.c))) return SOM.nao();
    const r = L.planta(J, escolha, q.l, q.c);
    if (r.ok) { criaDef(r.def); SOM.planta(); escolhe(null); } else SOM.nao();
  });
  addEventListener('keydown', e => {
    if (e.key === ' ' && (ui === 'jogo' || ui === 'pausa')) { e.preventDefault(); return pausa(); }
    if (e.key === 'Escape') return ui === 'pausa' ? pausa(false) : escolhe(null);
    if (ui !== 'jogo') return;
    if (e.key === 'f' || e.key === 'F') return $('#rapido').onclick(); if (e.key === 'g' || e.key === 'G') return $('#guardar').onclick();
    if (e.key === 'q' || e.key === 'Q') return usaAjuda('pocao'); if (e.key === 'e' || e.key === 'E') return usaAjuda('raio');
    const k = Object.keys(DEF)[+e.key - 1]; if (k && !cartas[k].hidden) clicaCarta(k);
  });
  $('#guardar').onclick = () => { if (ui !== 'jogo') return; if (T_) return SOM.nao(); SOM.clique(); escolhe(escolha === 'guardar' ? null : 'guardar'); };
  $('#rapido').onclick = () => { if (ui !== 'jogo') return; SOM.clique(); velocidade = velocidade === 1 ? 2 : 1; $('#rapido').classList.toggle('on', velocidade === 2); if (T_ && Tut.passo(T_).id === 'rapido') T_.ok = true; };
  $('#pausa').onclick = () => pausa(); $('#continua').onclick = () => { window.Som.acorda(); SOM.clique(); pausa(false); }; $('#denovo').onclick = () => { window.Som.acorda(); SOM.clique(); repetindo = true; comeca(J.f, 'recomecar'); };
  $('#jogar').onclick = () => { window.Som.acorda(); const b = Prog.botao(faseSel, aberta, Loja.travada); if (b === 'falta') return nega($('#jogar')); SOM.clique(); if (b === 'loja') return telaLoja(faseSel); telaCheia(); vaiPara(faseSel); };
  montaLoja();
  // conta e compra: a janela é comum/loja-tela.js. Liberou? Os cadeados somem e, se a pessoa estava na tela de pagar, a fase abre
  let lojaFase = Loja.GRATIS;
  const Tela = Loja.conta && window.LojaTela && LojaTela.cria({ conta: Loja.conta, jogo: Loja.conta && 'monstros', titulo: 'Jogo completo', liberou: '🎉 Compra confirmada! As 30 fases são suas.', aoFechar: liberou => {
    if (!liberou) return; const nova = Loja.GRATIS <= faseMax; if (ui === 'menu') { if (nova) faseSel = faseMax; montaVitrine(); desenhaMenu(); } else if (ui === 'loja') aberta(lojaFase) ? vaiPara(lojaFase) : (faseSel = faseMax, telaMenu()); } });
  if (Tela) {
    $('#compra').onclick = () => { SOM.clique(); mede('Monstros: tocou em comprar'); Tela.compra(); }; $('#ja-comprei').onclick = () => { SOM.clique(); Tela.jaComprei(); }; $('#conta').onclick = () => { SOM.clique(); Tela.minhaConta(); };
    let tinha = Loja.liberado(); Loja.conta.aoMudar(() => { marcaLoja(); if (Loja.liberado() && !tinha) { tinha = true; mede('Monstros: jogo completo liberado'); } if (ui === 'menu') marcaFase(); });
  }
  $('#como').onclick = () => { window.Som.acorda(); telaCheia(); comeca(0, 'entrar'); };
  for (const b of $$('.vai-menu')) b.onclick = () => { SOM.clique(); telaMenu(); };
  const mudaSom = v => { window.Som.ligado(v); for (const b of $$('.som')) { b.textContent = v ? '🔊' : '🔇'; b.setAttribute('aria-pressed', v); } };
  for (const b of $$('.som')) b.onclick = () => { const v = !window.Som.ligado(); mudaSom(v); grava('mudo', v ? '' : 1); SOM.clique(); };
  mudaSom(!le('mudo'));
  for (const k in AJU) $('#ajuda-' + k + ' img').src = fotos[k];
  for (const k in AJU) $('#ajuda-' + k).onclick = () => usaAjuda(k);
  // para que serve cada um: todos juntos na pausa; no mouse, também ao passar por cima (no toque não, cobria o jogo)
  const nomeNivel = k => { const d = J.fichas[k], n = J.fase.nivel[k]; return n > 1 && n < NIVEIS ? `${d.nome} nível ${n}` : d.nome; };
  function paraQue() {
    const l = [...Object.keys(cartas).filter(k => !cartas[k].hidden).map(k => [cartas[k], nomeNivel(k), J.fichas[k].dica]), ...Object.keys(AJU).filter(k => !$('#ajuda-' + k).hidden).map(k => [$('#ajuda-' + k), AJU[k].nome, AJU[k].dica])];
    $('#paraque').innerHTML = l.map(([b, nome, texto]) => `<li><img alt="" src="${b.querySelector('img').src}"><span><b>${nome}</b>${texto}</span></li>`).join('');
  }
  function dica(b, nome, texto) {
    const e = $('#dica'), r = b.getBoundingClientRect(), baixo = r.top > innerHeight / 2; e.querySelector('b').textContent = nome; e.querySelector('span').textContent = texto; e.hidden = false;
    const w = e.offsetWidth; e.style.left = max(8, min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; e.style.top = (baixo ? r.top - e.offsetHeight - 14 : r.bottom + 12) + 'px';
  }
  const semDica = () => { $('#dica').hidden = true; };
  function explica(b, quem) {
    const vai = () => { if (ui === 'jogo') dica(b, ...quem()); };
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') vai(); });
    b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') semDica(); });
  }
  for (const k in cartas) explica(cartas[k], () => [nomeNivel(k), J.fichas[k].dica]);
  for (const k in AJU) explica($('#ajuda-' + k), () => [AJU[k].nome, AJU[k].dica]);
  explica($('#guardar'), () => ['Guardar', 'Tira um brinquedo do tapete e libera o lugar.']);
  $('#cine').onclick = e => {                             // o susto só pula no botão: quem estava tocando nas estrelas não perde a cena
    if (!cine || (cine.a.soBotao && !e.target.closest('button'))) return;
    if (cine.a.aoPular && cine.som < cine.a.sons.length) SOM[cine.a.aoPular](); cine.t = Math.max(cine.t, cine.a.dura);
  };
  emPe.addEventListener('change', () => { if (emPe.matches) pausa(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
  addEventListener('blur', () => { sobre = null; pausa(true); });    // janela perdeu o foco

  // ---------- o que aconteceu na lógica vira efeito ----------
  const acima = (v, y) => v.g.position.clone().add(V(0, y, 0));
  function trataEventos(ev) {
    for (const e of ev) {
      const v = e.inv && vis.get(e.inv.id);
      if (e.tipo === 'surgiu') { criaInv(e.inv); mundo.parts.espirra(V(wx(e.inv.x), 0.5, wz(e.inv.l)), COR.suco, 6, 2, 0.16, 1.5); }
      else if (e.tipo === 'tiro') { criaTiro(e.tiro); const d = vis.get(e.def.id); if (d) d.tranco = 1; SOM.tiro(); }
      else if (e.tipo === 'acerto') { tiraTiro(e.tiro.id); if (v) { pisca(v, '#fff', 0.35); v.apanha = 1; mundo.parts.espirra(V(v.g.position.x - 0.4, 1, v.g.position.z + 0.2), COR.tiro, 3, 2.5, 0.07); } SOM.acerto(); }
      else if (e.tipo === 'morreu' && INV[e.inv.tipo].chefe) { reiCaiu = v ? { x: v.g.position.x, z: v.g.position.z } : { x: 0, z: 0 }; tira(e.inv.id); }
      else if (e.tipo === 'morreu') { if (v) { const g = v.d.chefe; mundo.parts.espirra(acima(v, 0.6), COR.fumaca, g ? 60 : 14, g ? 4 : 1.8, g ? 0.4 : 0.26, 1.6); mundo.parts.espirra(acima(v, 1), COR.suco, g ? 40 : 8, 3, 0.1); if (g) tremor = 0.8; } tira(e.inv.id, 'fumaca'); SOM.puf(); }
      else if (e.tipo === 'comido') { const d = vis.get(e.def.id); if (d) mundo.parts.espirra(acima(d, 0.8), COR.pano, 14, 3.5); tira(e.def.id, 'encolhe'); SOM.comido(); }
      else if (e.tipo === 'plantou') criaDef(e.def);
      else if (e.tipo === 'guardou') tira(e.def.id, 'encolhe');
      else if (e.tipo === 'tiroSumiu') tiraTiro(e.tiro.id);
      else if (e.tipo === 'gota') { criaGota(e.g, e.def); if (e.def) pisca(vis.get(e.def.id), '#ffb43a', 0.6); }
      else if (e.tipo === 'sumiu') tiraGota(e.g.id);
      else if (e.tipo === 'furia') { pisca(v, COR.raiva, 1); mundo.parts.espirra(acima(v, 2), COR.raiva, 10, 3, 0.1); SOM.furia(); }
      else if (e.tipo === 'chamou') { pisca(v, '#c14bff', 0.9); SOM.furia(); }
      else if (e.tipo === 'grande') { aviso(TX.ondaGrande, true); SOM.grande(); tremor = 0.4; }
      else if (e.tipo === 'perdeu') { tremor = 0.8; conta('perdeu'); tocaSusto(v); }
      else if (e.tipo === 'venceu') { if (reiCaiu) tocaManha(); else { SOM.venceu(); telaFinal(true); } }
      else if (e.tipo === 'soco') { const d = vis.get(e.def.id); if (d) d.tranco = 1; if (v) { pisca(v, '#fff', 0.6); v.apanha = 2; mundo.parts.espirra(acima(v, 1), '#ffd23a', 10, 3.5, 0.1); } SOM.soco(); }
      else if (e.tipo === 'facho') { const d = vis.get(e.def.id); if (d) facho(d); for (const i of e.invs) pisca(vis.get(i.id), '#fff3a0', 0.4); }
      else if (e.tipo === 'foguete') { tira(e.def.id); decola(e.def); for (const i of e.invs) pisca(vis.get(i.id), '#ffb43a', 1); }
      else if (e.tipo === 'caiu') { if (v) mundo.parts.espirra(acima(v, 0.8), '#f6f0dc', 14, 3, 0.14); SOM.comido(); }
      else if (e.tipo === 'remontou') { pisca(v, '#6affd0', 0.8); SOM.magia(); }
      else if (e.tipo === 'pulou') SOM.pula();
      else if (e.tipo === 'feitico') { raioDe(v, vis.get(e.def.id), '#d08aff'); SOM.magia(); }
      else if (e.tipo === 'benzeu') { pisca(v, '#6aff8a', 0.6); for (const i of e.invs) { const o = vis.get(i.id); pisca(o, '#6aff8a', 0.6); if (o) mundo.parts.espirra(acima(o, 1.2), '#8affa0', 6, 1, 0.1, 1.6); } SOM.magia(); }
    }
  }

  // ---------- movimento ----------
  let mexe = true;
  function anima(dt, agora) {
    const { sombras, clarao, parts, vida } = mundo; sombras.limpa(); clarao.limpa(); vida.limpa(); let abajures = 0;
    const lento = J && J.efeito.pocao > 0, forte = J && J.efeito.raio > 0, jogando = ui === 'jogo' || ui === 'pausa';
    for (let i = efeitos.length - 1; i >= 0; i--) if (efeitos[i].anda(dt)) { efeitos[i].fim(); efeitos.splice(i, 1); }
    const comidos = new Set(J ? J.invs.map(i => i.comendo).filter(Boolean) : []);
    for (const v of vis.values()) {
      if (v.tipo === 'tiro') { v.g.position.x = wx(v.tiro.x); v.g.rotation.x += dt * 9; sombras.poe(v.g.position.x, v.g.position.z, 0.6); continue; }
      v.t += dt;
      if (v.tipo === 'inv' && v.inv.furioso) { const f = 0.12 + abs(sin(v.t * 7)) * 0.16; v.u.uPisca.value.set(1, 0.08, 0.05, max(f, v.pisca)); v.pisca = max(0, v.pisca - dt * 2); }
      else if (v.tipo === 'inv' && lento && !v.d.imune && v.pisca <= 0) { v.u.uPisca.value.set(0.35, 0.1, 1, 0.3); v.tinto = 1; }
      else if (v.tipo === 'def' && v.def.dorme > 0) { v.u.uPisca.value.set(0.15, 0.1, 0.6, 0.35); v.tinto = 1; if (random() < dt * 2.5) parts.espirra(acima(v, 2), '#d8c4ff', 1, 0.3, 0.09, 1.5); }
      else if (v.tipo === 'def' && forte && (DEF[v.def.tipo].tiro || DEF[v.def.tipo].soco)) { v.u.uPisca.value.set(1, 0.7, 0.1, 0.18 + abs(sin(v.t * 8)) * 0.14); v.tinto = 1; }
      else if (v.tinto && v.pisca <= 0) { v.tinto = 0; v.u.uPisca.value.w = 0; }
      else if (v.pisca > 0) { v.pisca = max(0, v.pisca - dt * 2.6); v.u.uPisca.value.w = v.pisca; }
      const p = v.g.position;
      if (v.tipo === 'def') {
        v.nasce = min(1, v.nasce + dt * 4); v.tranco = max(0, v.tranco - dt * 4);
        const n = v.nasce, mola = n < 1 ? n * (1 + sin(n * PI) * 0.35) : 1, resp = sin(v.t * 2.4) * 0.018, tr = sin(v.tranco * PI);
        v.g.scale.set(v.e * mola * (1 - resp), v.e * mola * (1 + resp), v.e * mola);
        const apanha = comidos.has(v.def); p.x = wx(v.def.c) - tr * 0.16 + (apanha ? sin(v.t * 40) * 0.035 : 0); v.g.rotation.z = tr * 0.09 + (apanha ? 0.07 : 0) + (v.def.dorme > 0 ? 0.28 : 0); if (DEF[v.def.tipo].soco) p.x += tr * 0.5; if (DEF[v.def.tipo].lanca) p.x += sin(v.t * 50) * 0.03;
        if (jogando && v.def.vida < v.def.max) vida.poe(p.x, C.geo(C.noNivel(v.def.tipo, J.fase.nivel[v.def.tipo])).boundingBox.max.y * v.e + 0.25, p.z, 1.1, 0.13, max(0, v.def.vida / v.def.max), '#5ae08a', camera);
        sombras.poe(wx(v.def.c), p.z + 0.05, 2.1 * v.e * mola * 1.2);
        if (DEF[v.def.tipo].gera) { abajures++; const quase = v.def.espera < 1.2 ? 1.5 : 1; v.u.uBrilho.value += (quase - v.u.uBrilho.value) * min(1, dt * 5); clarao.poe(p.x, p.z + 0.1, 5.2, '#ff9a2e', 0.42 * mola * v.u.uBrilho.value); }
      } else {
        if (v.cena) { sombras.poe(p.x, p.z + 0.05, 2.3 * v.e); continue; }     // na historinha do susto, quem mexe nele é animacoes.js
        const i = v.inv, come = !!i.comendo, k = (i.furioso ? v.d.furia.vel : 1) * (lento && !v.d.imune ? AJU.pocao.fator : 1); v.nasce = min(1, v.nasce + dt * 2);
        if (!come && mexe) v.passo += dt * (v.d.voa ? 13 : v.d.flutua ? 3 : (v.d.galopa ? 20 : 26 * v.d.vel + 2) * k);
        v.u.uAnda.value.y = v.passo; v.u.uAnda.value.z = come ? 0.15 : 1; v.apanha = max(0, v.apanha - dt * 6);
        const bote = come ? abs(sin(v.t * 6)) : 0, sq = 1 + v.apanha * 0.07, e = v.e * (0.4 + 0.6 * v.nasce);
        p.set(wx(i.x) - bote * 0.28, v.d.flutua ? 0.3 + sin(v.t * 2.2) * 0.12 : come ? 0 : abs(cos(v.passo)) * (v.d.galopa ? 0.22 : 0.07), wz(i.l) + 0.1);
        v.g.scale.set(e * sq, e / sq, e * sq); v.g.rotation.z = (come ? bote * 0.2 : sin(v.passo) * (v.d.galopa ? 0.07 : 0.045)); v.g.rotation.y = VIRA_INV - (v.d.galopa ? 0.38 : 0);
        if (i.salto) p.y += sin(i.salto.t * PI) * 2.6;
        v.tombo = (v.tombo || 0) + ((i.caido > 0.35 ? 1 : 0) - (v.tombo || 0)) * min(1, dt * 9); if (v.tombo > 0.01) { v.g.scale.y *= 1 - 0.78 * v.tombo; v.g.scale.x *= 1 + 0.3 * v.tombo; v.g.rotation.y += v.tombo * 0.8; }
        sombras.poe(p.x, p.z + 0.05, 2.3 * e * (v.d.flutua ? 0.85 : 1.1));
        // vida: aparece no primeiro arranhão (no chefão, sempre)
        if (jogando && (i.vida < i.max || v.d.chefe) && i.vida > 0) { const f = i.vida / i.max; vida.poe(p.x, p.y + (C.geo(nomeBoneco(i.tipo)).boundingBox.max.y + (v.d.chefe ? 0.75 : 0)) * e * (1 - 0.6 * v.tombo) + 0.3, p.z, v.d.chefe ? 3 : v.d.vida > 800 ? 1.7 : 1.25, v.d.chefe ? 0.3 : 0.17, f, f > 0.5 ? '#ff6a8a' : f > 0.25 ? '#ff9a3a' : '#ffe04a', camera); }
        if (nomeBoneco(i.tipo) === 'mula') { v.u.uBrilho.value = 1.1 + sin(v.t * 17) * 0.2 + sin(v.t * 29) * 0.15; clarao.poe(p.x, p.z + 0.2, 4.4, '#ff6a1a', 0.5 + sin(v.t * 17) * 0.08); if (mexe && random() < dt * 7) parts.espirra(V(p.x - 0.4, 2.2, p.z), random() < 0.5 ? '#ff7a1a' : '#ffd23f', 1, 0.6, 0.09, 1.6); }
        if (come && random() < dt * 5) parts.espirra(V(p.x - 0.8, 0.8, p.z), COR.pano, 1, 1.6, 0.07);
      }
    }
    for (let i = saindo.length - 1; i >= 0; i--) {
      const s = saindo[i], e = s.e; s.sai += dt * (s.some === 'fumaca' ? 2.4 : 3.5); const k = max(0.01, 1 - s.sai);
      if (s.some === 'fumaca') { s.g.scale.set(e * k * 0.9, e * (1 + s.sai * 0.5) * (k ** 0.3), e * k * 0.9); s.g.position.y += dt * 2.5; s.g.rotation.y += dt * 10; } else s.g.scale.setScalar(e * k);
      if (s.sai >= 1) { solta(s.g); saindo.splice(i, 1); }
    }
    vitrine.forEach((g, i) => { const t = agora * 2.2 + i * 1.3, inv = g.userData.inv; g.position.y = inv ? 0.15 + sin(t) * 0.12 : abs(sin(t)) * 0.12; g.userData.u.uAnda.value.set(g.userData.u.uAnda.value.x, t * 2, 0.5); sombras.poe(g.position.x, g.position.z, 2); if (g.userData.nome.startsWith('abajur')) { abajures++; clarao.poe(g.position.x, g.position.z, 5.2, '#ff9a2e', 0.42); } });
    for (const v of gotasVis.values()) { v.t += dt; posGota(v); v.g.userData.corpo.rotation.set(-0.3, sin(v.t * 2) * 0.6, 0.1); if (v.g.visible) clarao.poe(v.g.position.x, v.g.position.z, 3.2, '#ffc23a', 0.45 * max(0, 1 - v.g.position.y / 9)); }
    sombras.fecha(); clarao.fecha(); vida.fecha(); parts.anda(dt); mundo.vive(agora, abajures, dt);
    // onde vai ficar
    const m = mundo.marca, so = T_ && Tut.passo(T_).so, q = sobre || (so && escolha ? { l: so.l, c: so.c } : null); m.visible = !!(q && escolha && ui === 'jogo');
    for (const k in previa) previa[k].visible = false;
    if (m.visible) {
      const ocupado = !!J.grade[q.l][q.c], ok = escolha === 'guardar' ? ocupado : !ocupado; m.position.x = wx(q.c); m.position.z = wz(q.l); m.material.color.set(ok ? '#fff' : '#ff4a6a'); m.material.opacity = 0.28 + sin(agora * 6) * 0.1;
      if (ok && previa[escolha]) { previa[escolha].visible = true; previa[escolha].position.set(wx(q.c), 0, wz(q.l) + 0.1); }
    }
  }

  // ---------- laço ----------
  let antes = performance.now(), somaQ = 0, nQ = 0;
  // a cada 2 s: abaixo de ~45 quadros por segundo, baixa a nitidez; se nem assim, desliga a sombra que se mexe
  function nitidez(bruto) {
    somaQ += bruto; nQ++; if (somaQ < 2) return;
    if (somaQ / nQ > 1 / 45) { if (px > 1) { px = max(1, px - 0.25); renderer.setPixelRatio(px); } else if (mundo.lua.castShadow) mundo.lua.castShadow = false; }
    somaQ = 0; nQ = 0;
  }
  function passoDoJogo(dt) {
    andaLicao(); const p = T_ && Tut.passo(T_); mexe = !(p && p.pausa);
    if (mexe) for (let k = 0; k < velocidade && ui === 'jogo'; k++) trataEventos(L.passo(J, dt));
    for (const [id, v] of vis) if (v.tipo === 'tiro' && !J.tiros.includes(v.tiro)) tiraTiro(id);
  }
  function quadro(agora) {
    const bruto = max(0, (agora - antes) / 1000), dt = min(0.05, bruto); antes = agora;
    if (!document.hidden && bruto < 0.5) nitidez(bruto);
    if (J && ui === 'jogo') passoDoJogo(dt);
    if (ui !== 'pausa') anima(dt * (ui === 'jogo' ? velocidade : 1), agora / 1000); if (cine) cineAtual = cine.a.anda(cine.t);
    atualizaHud(); poeCamera(dt, agora / 1000); if (LOCAL && window.__filma) window.__filma(camera); desenhaLicao(); renderer.render(cena, camera); requestAnimationFrame(quadro);
  }

  // ---------- começo ----------
  faseSel = Prog.inicial(faseMax, Loja.travada);
  if (DEMO) {
    const n = min(6, max(1, +URL_.get('demo') || 1)); comeca(n * 5 - 1, false); J.restam = { ...J.restam, robo: 3, lanterna: 3 }; $('#aviso').className = '';
    const pl = (k, l, c) => { J.energia += 999; J.recarga[k] = 0; const r = L.planta(J, k, l, c); if (r.ok) criaDef(r.def, true); };
    for (let l = 0; l < 5; l++) { pl('abajur', l, 0); pl('soldado', l, 1); } pl('soldado', 1, 2); pl('soldado', 3, 2); pl('urso', 0, 3); pl('urso', 2, 4); pl('urso', 4, 3); if (n > 1) pl('robo', 3, 3); if (n > 2) pl('lanterna', 2, 2);
    J.energia = 275; for (const k in J.recarga) J.recarga[k] = 0; J.fila = J.fila.filter(x => x.em > 100); J.nasceram = J.total - J.fila.length; J.t = 95; J.proxCeu = 999;
    const m = i => TEMA.ESTREIAS[max(0, min(14, n * 3 - 1) - i)], pm = (t, l, x) => criaInv(L.poeMonstro(J, t, l, x)).nasce = 1;
    pm(n === 6 ? 'rei' : m(0), 2, 6.4); pm(m(0), 1, 7.9); pm(m(1), 1, 5); pm(m(2), 3, 4.8); pm(m(1), 3, 8); pm('fantasma', 4, 6.6); pm(m(0), 4, 4.7); pm('fantasma', 0, 7.3); pm('fantasminha', 0, 5.2);
    for (const [x, l] of [[2.1, 2], [5.6, 3.05]]) { const g = L.soltaGota(J, x, l, 25, 'ceu'); g.idade = g.queda; criaGota(g); } J.invs.forEach((v, i) => { v.vida *= 1 - i * 0.09; });
  } else telaMenu();
  if (LOCAL) window.__jogo = { tocaAbertura, get J() { return J; }, get T() { return T_; }, get ui() { return ui; }, info: renderer.info, trataEventos, naTela, wx, wz, criaDef, comeca, telaFinal, vaiPara, px: () => px, usaAjuda, get cine() { return cine; }, tocaManha: () => { reiCaiu = { x: 1, z: 0 }; tocaManha(); } };
  requestAnimationFrame(t => { quadro(t); $('#carrega').classList.add('some'); });
})();
