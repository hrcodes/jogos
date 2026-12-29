/* Liga tudo: tela de início, pausa (fases, cenas, resumo e poderes), progresso salvo, história, controles, som e a partida. */
{
  const $ = s => document.querySelector(s), C = window.CENAS, G = window.Logica, H = window.Historia, calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const guarda = { le(k, p) { try { return JSON.parse(localStorage.getItem('ninja.' + k)) ?? p; } catch (_) { return p; } }, poe(k, v) { try { localStorage.setItem('ninja.' + k, JSON.stringify(v)); } catch (_) { /* sem armazenamento */ } } };
  let S = null, desenho = null, r2 = null, atual = 0, conto = null, tempoFala = 0, pausa = false, mudou = 0;
  const ICONE = { espada: 'M4 20l3-3M5.500 15l3.500 3.500M8 16L19 5l1-1-1 5L10 18', shuriken: 'M12 2l2.500 7.500L22 12l-7.500 2.500L12 22l-2.500-7.500L2 12l7.500-2.500z', raio: 'M13 2L5 14h6l-1 8 9-13h-6z', kunai: 'M14 3l7 7-9 3-1-1zM11 13l-5 5M4 17l3 3', fogo: 'M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z', trovao: 'M5 20L16 9M13 6l5 5M19 3l-3 5h4l-3 5', bomba: 'M12 6l1.500 4.500L18 12l-4.500 1.500L12 18l-1.500-4.500L6 12l4.500-1.500zM12 1v2M12 21v2M1 12h2M21 12h2M4 4l2 2M18 18l2 2M20 4l-2 2M6 18l-2 2', lunar: 'M8 3c9 1 12 9 7 18 1-8-1-13-7-18z', clone: 'M9 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-5 3-7 6-7s6 2 6 7M16 5a3 3 0 010 6M18 13c2 1 3 3 3 7', forca: 'M4 14c2-6 5-9 8-9l1 4-3 1c0 2 2 3 4 2 3-1 6 1 6 4s-3 5-7 5H7z', passo: 'M4 18h9l7-2c0-3-4-3-6-5l-2-5H8v7H4z', ima: 'M5 4v8a7 7 0 0014 0V4h-4v8a3 3 0 01-6 0V4zM5 8h4M15 8h4', cura: 'M5 9h12v5a6 6 0 01-12 0zM17 10h3v4h-3M9 6c0-2 2-1 2-3M13 6c0-2 2-1 2-3' };
  // ---------- progresso: fase = quantas da jornada já foram vencidas; armas[n] = o que Ren leva para a fase n ----------
  const FIM = 15, J = G.jornada(guarda.le('jornada', null)); let teste = !window.Loja.site && guarda.le('teste', false), escolhidos = null;
  const salva = () => { if (!teste) { guarda.poe('jornada', J); if (nuvem) nuvem.mudou(); } };
  // quem entrou na conta continua de onde parou em qualquer aparelho; junta com o que já está aqui
  const nuvem = window.Loja.progresso({ le: () => G.jornada(J), poe: d => { fasePrep = Math.min(J.fase, FIM - 1); if (JSON.stringify(G.jornada(J)) === JSON.stringify(d)) return; Object.assign(J, d); guarda.poe('jornada', J); trocou = true; }, junta: G.junta,
    dono: id => id ? guarda.poe('dono', id) : guarda.le('dono', ''), limpa: () => { Object.assign(J, G.jornada(null)); guarda.poe('jornada', J); guarda.poe('vistos', []); if (S) fecha(); } });
  let fasePrep = 0; if (nuvem) nuvem.aoMudar(() => { const c = C[Math.min(J.fase, FIM - 1)]; if (prep && livre() && S.c.n === fasePrep && c.n > fasePrep && vale(c)) vaiPara(c, 'menu'); else refaz(); });   // a conta estava adiante da fase que ia começar
  const aberta = c => teste || (c.n < FIM ? c.n <= J.fase : !!J.final);
  const tem = () => G.temPoder(J, teste), usa = c => G.usaPoder(J, c.n, teste, escolhidos), carga = c => G.carga(J, c.n, teste, escolhidos);
  const CADEADO = '<svg viewBox="0 0 24 24"><path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3"/></svg>';
  // poder que a pessoa ainda não viu na aba Poderes: bolinha vermelha na aba e nele (no modo de teste, vale só até recarregar)
  let vistosTeste = []; const BOLA = '<i class="bola" role="img" aria-label="novo"></i>', vistos = () => teste ? vistosTeste : guarda.le('vistos', []), novos = () => Object.keys(tem()).filter(k => !vistos().includes(k));
  const viuPoderes = () => { const l = Object.keys(tem()); if (teste) vistosTeste = l; else guarda.poe('vistos', l); };
  const fichas = c => Object.keys(DOM).filter(k => tem()[k]).map(k => { const n = tem()[k], u = usa(c).includes(k); return `<button class="ficha" data-p="${k}" aria-pressed="${u}" title="${G.DONS[k].texto}"><svg viewBox="0 0 24 24"><path d="${DOM[k]}"/></svg>${G.DONS[k].nome}${n > 1 ? ' ' + n : ''}${novos().includes(k) ? BOLA : ''}</button>`; }).join('');
  const conta = c => `${usa(c).length} de ${G.LEVA}`;
  function troca(k) { const l = usa(C[atual]), i = l.indexOf(k); if (i >= 0) l.splice(i, 1); else if (l.length < G.LEVA) l.push(k); else return false; trocou = true; if (teste) escolhidos = l; else { J.usa = l; salva(); } return true; }
  // um toque num poder: põe ou tira; com cinco escolhidos, avisa que é preciso tirar um
  function tocaFicha(e, onde) { const b = e.target.closest('[data-p]'); if (!b) return; const k = b.dataset.p, ok = troca(k), z = onde.querySelector('.cinco'); onde.querySelector('.fichas').innerHTML = fichas(C[atual]); z.textContent = ok ? conta(C[atual]) : 'Tire um antes'; const n = onde.querySelector(`[data-p="${k}"]`); if (n) n.focus(); }
  function inicio() {
    const novo = !J.fase, fim = !!J.final;
    $('#comeca').textContent = novo ? 'Jogar' : fim ? 'Continuar' : `Continuar: fase ${J.fase + 1}`;
    $('#lema').textContent = fim ? 'A vila voltou a acender.' + (J.secreto ? ' E agora são duas espadas.' : ' Mas o trono ainda guarda um segredo.') : 'A própria sombra de Ren levou Aya, sua irmã. Agora é um ninja contra milhares.';
    $('#teste').setAttribute('aria-pressed', teste); $('#teste').textContent = teste ? 'Modo de teste ligado' : 'Modo de teste'; $('#apaga').hidden = novo; $('#apaga').textContent = 'Apagar progresso'; delete $('#apaga').dataset.certeza;
  }
  // mudou a compra ou o progresso: redesenha a tela de início ou a pausa, a que estiver aberta
  // (não mexe se houver algo por cima da pausa, nem se nada mudou: tiraria o foco e a rolagem de quem está lendo)
  const livre = () => pausa && !conto && $('#abre').hidden && $('#oferta').hidden && !$('#caixa [data-v="p"]');
  const refaz = () => { if (fora) return; if (!S && !conto) inicio(); else if (livre() && menu() !== desenhado) caixa(); };
  // ---------- compra: depois da fase 5, um segundo papel oferece o jogo completo; quem escolhe uma fase paga na pausa cai nele também ----------
  const Loja = window.Loja; let depoisDaOferta = null;
  function oferta(segue) { depoisDaOferta = segue; const o = $('#oferta');  const l = o.querySelector('.lanca'); l.querySelector('small').textContent = Loja.LANCAMENTO; l.querySelector('span').textContent = `Jogo completo + progresso salvo: ${Loja.preco()}`; l.querySelector('p').textContent = Loja.DEPOIS && `Depois: ${Loja.DEPOIS}`; $('[data-q=teste]').hidden = !teste; o.querySelector('[role=status]').textContent = ''; o.hidden = false; o.scrollTop = 0; document.body.style.overflow = 'hidden'; $('[data-q=compra]').focus({ preventScroll: true }); }
  const seguePago = () => { const f = depoisDaOferta; depoisDaOferta = null; $('#oferta').hidden = true; if (f) f(); };
  if (window.Instalar) Instalar.botao($('#instala'));
  if (Loja.site) { $('#teste').hidden = true; $('#conta').hidden = !window.LojaConta; $('#conta').onclick = () => Loja.minhaConta(); }
  $('#oferta').onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; const q = b.dataset.q; if (q === 'teste') return seguePago(); if (q === 'depois') { depoisDaOferta = null; $('#oferta').hidden = true; return pausa ? caixa() : vaiPara(C[Loja.GRATIS - 1], 'menu'); } $('#oferta [role=status]').textContent = q === 'compra' ? Loja.compra() : Loja.jaComprei(); };
  Loja.aoMudar(pago => { if (pago && !$('#oferta').hidden) seguePago(); else refaz(); });
  $('#teste').onclick = () => { teste = !teste; escolhidos = null; guarda.poe('teste', teste); inicio(); };
  $('#apaga').onclick = e => { const b = e.currentTarget; if (b.dataset.certeza) { Object.assign(J, G.jornada({ vez: J.vez + 1 })); guarda.poe('jornada', J); guarda.poe('vistos', []); if (nuvem) nuvem.mudou(); inicio(); return; } b.dataset.certeza = 1; b.textContent = 'Apagar tudo mesmo?'; setTimeout(() => { if (b.dataset.certeza) { delete b.dataset.certeza; b.textContent = 'Apagar progresso'; } }, 4000); };
  // ---------- som ----------
  const som = window.Som, acorda = () => som.liga(); som.mudo = guarda.le('mudo', false);
  const pintaSom = () => { $('#som').setAttribute('aria-pressed', !som.mudo); $('#som .on').style.display = som.mudo ? 'none' : ''; }; $('#som').onclick = () => { som.mudo = !som.mudo; guarda.poe('mudo', som.mudo); pintaSom(); }; pintaSom();
  const endereco = h => { if (location.hash !== h) try { history.replaceState(null, '', h || location.pathname + location.search); } catch (_) { /* moldura não deixa */ } };
  const relogio = s => { s = Math.max(0, Math.ceil(s)); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
  $('#mais1').onclick = e => { e.currentTarget.blur(); if (S && S.fase === 'jogando') { G.adianta(S, 60); hud(); } };
  $('#mais2').onclick = e => { e.currentTarget.blur(); if (S && S.fase === 'jogando') { G.adianta(S, Math.max(1, G.TEMPO_CHEFE - 12 - S.t)); hud(); } };
  // ---------- partida ----------
  // modo: 'menu' mostra a fase parada, com a pausa por cima; 'segue' entra direto, contando por que Ren está ali
  function abre(id, antes, modo) {
    window.Abertura.cala(); acorda(); pausa = prep = trocou = false; fila = []; $('#jogo').classList.remove('cine'); $('#aviso').classList.remove('vai'); $('#vem').classList.remove('vai'); atual = Math.max(0, C.findIndex(c => c.id === id)); const c = C[atual]; conto = null; $('#conto').hidden = true; $('#jogo').hidden = false; document.body.style.overflow = 'hidden'; S = null; solta();
    $('#caixa').hidden = true; $('#carga').hidden = false; $('#carga').textContent = c.nome; endereco('#' + c.id);
    setTimeout(() => {                                       // deixa o nome aparecer antes de montar o cenário
      if (C[atual] !== c || $('#jogo').hidden) return;
      try {
        if (desenho) desenho.fecha(true);
        desenho = r2 = r2 || window.Render2D($('#t2'));
        S = G.novo(c, antes || carga(c), (Math.random() * 1e9) | 0); if (matchMedia('(pointer:coarse)').matches) S.max = 380; desenho.abre(c, S);
      } catch (erro) { console.error(erro); S = null; $('#carga').innerHTML = '<p></p><button class="v">Voltar</button>'; $('#carga button').onclick = fecha; $('#carga p').textContent = erro.message === 'sem-webgl2' ? 'Este navegador não tem o recurso de vídeo que o jogo usa (WebGL 2). Atualize o navegador ou ligue a aceleração gráfica.' : 'Não deu para abrir este cenário. Recarregue a página.'; return; }
      $('#hud').dataset.teste = teste ? 1 : ''; $('#cf b').textContent = c.nomeChefe; $('#carga').hidden = true;
      if (modo === 'menu') { pausa = prep = true; hud(); caixa(); } else entra(modo === 'segue');
    }, 60);
  }
  // começa a fase: a história dela (quando a tela de apresentação não contou) e depois a dica; na 13, as espadas acendem antes
  let prep = false, trocou = false, fila = [];
  // Umami: até onde as pessoas chegam. Tentar de novo não conta como novo começo; o modo de teste não conta nada
  const comecou = new Set(), mede = acao => { if (teste) return; try { if (window.umami) window.umami.track(`Ninja F${S.c.n + 1}: ${acao}`, { fase: S.c.n + 1 }); } catch (e) { /* medir nunca atrapalha o jogo */ } };
  function entra(conta) { const c = S.c, h = H.HISTORIA[c.id]; prep = false; if (!comecou.has(c.n)) { comecou.add(c.n); mede('começou'); } fila = [[c.nome, c.frase, 6]]; if (conta && h) fila.unshift([h[0], h[1], 8]); if (c.n === 12 && !viuAzul && !calmo) { S.cine = 0; $('#jogo').classList.add('cine'); $('#fala').style.opacity = tempoFala = 0; } else diz(...fila.shift()); }
  const diz = (a, b, t) => { $('#fala').innerHTML = `<b>${a}</b>${b}`; $('#fala').style.opacity = 1; tempoFala = t; };
  // ---------- bônus: o galinheiro, para quem termina a história; a fase em 3D com a Aya, para quem vence o trono sem poderes ----------
  const temAya = () => (teste || !!J.secreto) && vale(C[FIM - 1]), quadroAya = presa => quadroDe('data-aya="1"' + (presa ? ' class="paga"' : ''), 'aya-lanternas', 'Aya: A noite das lanternas', presa ? CADEADO : ''); let fora = null;
  function fechaAya() { const f = fora; fora = null; if (f) { f.caixa.close(); f.caixa.remove(); if (f.p) f.p.some(); } som.quadro(null); guarda.poe('mudo', som.mudo); pintaSom(); mudou = 1; document.body.style.overflow = $('#jogo').hidden ? '' : 'hidden'; refaz(); const b = $('#caixa:not([hidden]) [data-aya]') || $('#comeca'); b.focus({ preventScroll: true }); }
  async function jogaAya() {
    if (fora) return; acorda(); solta(); som.quadro(null); const caixa3 = Object.assign(document.createElement('dialog'), { id: 'aya3d', innerHTML: '<div class="espera"><p role="status">Acendendo a vila…</p><button class="v">Voltar</button></div>' }), f = fora = { caixa: caixa3 }; caixa3.setAttribute('aria-label', 'Aya: A noite das lanternas'); caixa3.onclose = e => { if (e.target === caixa3 && fora === f) fechaAya(); }; document.body.append(caixa3); caixa3.showModal(); document.body.style.overflow = 'hidden'; const b = caixa3.querySelector('button'); b.onclick = fechaAya; b.focus();
    let m = null; try { m = await import('../bonus-3d/fase.js'); const p = await m.abreFase(caixa3, () => { if (fora === f) fechaAya(); }); if (fora !== f) return p.some(); caixa3.querySelector('.espera').remove(); f.p = p; f.jogo = p.jogo; p.comeca(); }
    catch (e) { console.error(e); if (fora === f) { caixa3.querySelector('p').textContent = 'Não deu para abrir esta fase. Confira a internet e tente de novo.'; if (!m) { b.textContent = 'Recarregar'; b.onclick = () => location.reload(); } } }
  }
  function fecha() { S = null; pausa = prep = false; if (desenho) desenho.fecha(); desenho = null; conto = null; $('#jogo').hidden = $('#conto').hidden = true; document.body.style.overflow = ''; endereco(''); inicio(); }
  $('#sai').onclick = () => S ? para() : fecha();
  // pausa: botão, Esc, ou sair da janela no meio da luta
  function para() { if (!S || S.fase !== 'jogando' || pausa || S.final) return; pausa = true; S.ev = []; caixa(); }
  function segueJogo() { const p = prep; if (p && trocou) return abre(S.c.id); pausa = false; $('#caixa').hidden = true; solta(); if (p) entra(); }
  // ---------- pausa: continuar, e o que já foi aberto: fases, cenas, resumo da história e poderes ----------
  let aba = 'fases', desenhado = '';
  const venci = c => teste || J.fase > c.n, vale = c => teste || !Loja.paga(c.n);
  const quadroDe = (attr, img, nome, x = '') => `<button ${attr}><span><img src="img/${img}.jpg" alt="" loading="lazy">${x}</span>${nome}</button>`;
  const PAINEL = {
    fases: ['Fases', () => `<div class="quadros">${C.map(c => quadroDe(`data-f="${c.id}"${c === S.c ? ' aria-current="true"' : ''}${vale(c) && aberta(c) ? '' : ' class="paga"'}`, c.id, (c.n < FIM ? c.n + 1 + '. ' : '') + c.nome, vale(c) && aberta(c) ? '' : CADEADO)).join('')}${quadroAya(!temAya())}</div>`],
    cenas: ['Cenas', () => `<div class="quadros">${[quadroDe('data-c="abertura"', 'cena-abertura', 'Abertura'), ...C.filter(c => venci(c) && vale(c) && H.depois(c.id).length).map(c => quadroDe(`data-c="${c.id}"`, 'cena-' + c.id, `Fase ${c.n + 1}`)), ...((teste || J.final) && vale(C[FIM - 1]) ? [quadroDe('data-c="final"', 'cena-final', 'O final')] : []), ...(J.secreto && vale(C[FIM - 1]) ? [quadroDe('data-c="secreto"', 'cena-final', 'Final secreto')] : [])].join('')}</div>`],
    historia: ['História', () => { const n = teste ? FIM : J.fase; return `<div class="resumo">${H.RESUMO.slice(0, n + 1).filter(Boolean).map(x => `<p>${x}</p>`).join('')}${n < FIM ? `<small>Vença a fase ${n + 1} para saber mais.</small>` : J.secreto ? '' : '<small>Dizem que há outro final para quem vence o trono sem usar nenhum poder.</small>'}</div>`; }],
    poderes: ['Poderes', () => `<div class="leva"><b>Ren leva <span class="cinco">${conta(C[atual])}</span></b><div class="fichas">${fichas(C[atual])}</div>${prep ? '' : '<small>A troca vale ao recomeçar.</small>'}</div>`],
  };
  function menu() {
    const c = S.c, h = prep && H.HISTORIA[c.id] || [], abas = Object.keys(PAINEL).filter(k => k !== 'poderes' || Object.keys(tem()).length); if (!abas.includes(aba)) aba = 'fases';
    return `<div class="lado"><small>${c.n < FIM ? `Fase ${c.n + 1} de ${FIM}` : 'Bônus'}</small><h2>${prep ? h[0] || c.nome : 'Pausa'}</h2><p>${prep ? h[1] || c.frase : c.nome}</p><button class="v" data-v="c">${prep ? 'Jogar' : 'Continuar'}</button><div class="l">${prep ? '' : '<button class="n" data-v="0">Recomeçar</button>'}<button class="n" data-v="i">Início</button></div>${nuvem && nuvem.conectado() ? '<p class="salvo">Progresso salvo na sua conta</p>' : ''}</div>`
      + `<div><div class="abas" role="tablist">${abas.map(k => `<button role="tab" data-aba="${k}" aria-selected="${k === aba}">${PAINEL[k][0]}${k === 'poderes' && k !== aba && novos().length ? BOLA : ''}</button>`).join('')}</div><div class="painel" role="tabpanel">${PAINEL[aba][1]()}</div></div>`;
  }
  // no meio da luta, trocar de fase pede um segundo toque
  const rotula = (b, x) => { $('#caixa').querySelectorAll('.certo').forEach(x => { x.classList.remove('certo'); x.lastChild.textContent = x.dataset.nome; }); b.dataset.nome = b.lastChild.textContent; b.classList.add('certo'); b.lastChild.textContent = x; };
  // todas aparecem desde o começo, com cadeado; tocar numa que ainda não abriu diz o que falta
  function tocaFase(b) { const c = C.find(c => c.id === b.dataset.f); if (!aberta(c)) return rotula(b, `Vença a fase ${c.n}`); if (c === S.c && prep) return segueJogo(); if (!prep && vale(c) && !b.classList.contains('certo')) return rotula(b, 'Sair desta luta?'); comeca(c); }
  // rever uma cena por cima da pausa e voltar para ela
  function verCena(k) {
    const volta = () => { conto = null; $('#conto').hidden = true; $('#jogo').hidden = false; document.body.style.overflow = 'hidden'; mudou = 1; caixa(); };
    if (k === 'abertura') return abertura(volta, 'Fim'); if (k === 'final') return final(false, volta); if (k === 'secreto') return conta1([H.SECRETO], volta, 'Fim');
    const l = H.depois(k), escrita = () => { volta(); const x = $('#caixa'); x.className = ''; x.innerHTML = papel(k, l) + '<button class="v" data-v="p">Ok</button>'; x.scrollTop = 0; x.querySelector('.v').focus({ preventScroll: true }); };
    if (calmo || !window.Abertura.FASES[k]) return escrita(); window.Abertura.fase($('#abre'), k, l.map(x => x.replace(/^!/, '')), { fim: volta, falha: escrita });
  }
  const papel = (id, l) => { const f = H.imagem[id]; return `<div class="papel${f ? ' foto' : ''}">${f ? `<img src="${f[0]}" alt="${f[1]}">` : ''}<div>${l.map(x => x[0] === '!' ? `<p class="d">${x.slice(1)}</p>` : `<p>${x}</p>`).join('')}</div></div>`; };
  const DOM = { mukade: 'M4 21L15 8M15 8C12 3 6 2 2 5c5-1 8 1 9 5M17 13a2 2 0 103 2M20 17a2 2 0 102 3', akagane: 'M7 10V6a2 2 0 014 0V5a2 2 0 014 0v1a2 2 0 013 1v5c0 3-2 5-5 5h-2c-3 0-4-3-4-7M3 21l4-2 3 2 4-2 3 2 4-2', kuragari: 'M8 21c-2-4-5-6-5-9 2 0 3 1 4 3V6c0-2 3-2 3 0v5-7c0-2 3-2 3 0v7-5c0-2 3-2 3 0v6-3c0-2 3-2 3 0v5c0 3-2 5-3 7z', gasha: 'M12 2c1 5 6 6 6 12a6 6 0 01-12 0c0-3 2-4 3-7 1 1 2 2 2 4 1-2 2-5 1-9M10 15h.1M14 15h.1', tetsu: 'M12 9a4 3 0 100 6 4 3 0 000-6M8 11L3 8 1 12M16 11l5-3 2 4M8 13l-4 3v4M16 13l4 3v4M9 8L6 4M15 8l3-4', ferreiro: 'M3 3l3 3M8 7a2 2 0 103 3 2 2 0 10-3-3M16 21a5 5 0 100-10 5 5 0 000 10M16 9v2M22 16h-1M16 23v-2M20 12l1-1', espelho: 'M5 21l3-3M5 16l3 3M8 17C15 12 19 7 21 2c-6 2-11 6-15 13', mestre: 'M14 1L6 12h5l-3 11 11-14h-6l3-8zM3 4l2 3M21 18l-2-2', kyubi: 'M12 2c1 4 5 5 5 10a5 5 0 01-10 0c0-3 2-4 2-6 2 1 1 3 2 4M4 15c-1 3 0 5 2 6M20 15c1 3 0 5-2 6', umibozu: 'M12 4v6M9 8l3 3 3-3M7 15c3-2 7-2 10 0M3 19c5-4 13-4 18 0', tsuru: 'M4 20C5 10 11 4 20 3c0 9-6 15-14 15M4 20L14 10M9 9l1 5M13 6l1 5', raijin: 'M12 8a4 4 0 100 8 4 4 0 000-8M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3', escriba: 'M12 3a9 9 0 100 18 9 9 0 000-18M8 9h8M12 7v10M8 13h8M9 17l3-3 3 3', titereiro: 'M4 3h16M7 3v8M12 3v6M17 3v8M12 9a2 2 0 100 4 2 2 0 000-4M7 11l5 4 5-4M12 13v4M9 21l3-4 3 4', portao: 'M5 9h14v7a4 4 0 01-4 4H9a4 4 0 01-4-4zM5 9V6h3v5M8 6V4h4v7M12 5h4v6M16 6h3v3M5 14H3v-3h2', galinha: 'M12 2c4 0 7 7 7 12a7 7 0 01-14 0C5 9 8 2 12 2M5 13l3-2 2 3 3-3 2 3 4-2' };
  const ORDEM = C.filter(c => c.n < FIM).map(c => c.chefe); for (const k of [...ORDEM, 'galinha']) { const v = DOM[k]; delete DOM[k]; DOM[k] = v; }      // os poderes aparecem na ordem da jornada; o da Galinhona por último
  const dom = (k, n) => `<div class="dom"><svg viewBox="0 0 24 24"><path d="${DOM[k]}"/></svg><b>${G.DONS[k].nome}${n > 1 ? ' ' + n : ''}</b><span>${G.DONS[k].texto}</span></div>`;
  // o chefão caiu: a cena animada conta tudo menos a última frase, que chega no papel. Sem a cena (ou pulando), o papel traz o texto inteiro
  function cenaFase() { const s = S, l = H.depois(s.c.id); s.cena = 1; if (calmo || l.length < 2 || !window.Abertura.FASES[s.c.id]) return false; $('#caixa').hidden = true; solta(); const segue = viu => { if (S !== s) return; s.viu = viu; caixa(); }; window.Abertura.fase($('#abre'), s.c.id, l.slice(0, -1).map(x => x.replace(/^!/, '')), { fim: segue, falha: () => segue(false) }); return true; }
  function caixa() {
    if (S.fase === 'venceu' && !S.cena && cenaFase()) return;
    const x = $('#caixa'); x.hidden = false; solta(); if (!pausa && S.fase !== 'escolha') { $('#fala').style.opacity = tempoFala = 0; fila = []; } x.className = pausa ? 'menu' : '';
    if (pausa) { x.innerHTML = desenhado = menu(); if (x.querySelector('[data-aba=poderes][aria-selected=true]')) { viuPoderes(); desenhado = menu(); } }
    else if (S.fase === 'escolha') x.innerHTML = `<h2>Nível ${S.p.nivel}${G.vale(S) > 1 ? ' · vale por dois' : ''}</h2><div class="op">${S.opcoes.map((k, i) => `<button data-o="${i}"><svg viewBox="0 0 24 24"><path d="${ICONE[k]}"/></svg><span>${G.MELHORIAS[k].nome}${k === 'cura' ? '' : (n => n > 1 ? ' ' + n : '')(Math.min(G.MELHORIAS[k].max, S.armas[k] + G.vale(S)))}</span><small>${G.MELHORIAS[k].texto}</small></button>`).join('')}</div>`;
    else if (S.fase === 'venceu' && H.depois(S.c.id).length && !S.lida) x.innerHTML = papel(S.c.id, H.depois(S.c.id).slice(S.viu ? -1 : 0)) + `<button class="v" data-v="l">Ok</button>`;      // primeiro a história, sozinha; depois do ok, os poderes
    else if (S.fase === 'venceu' && S.c.n >= FIM) { x.className = 'festa'; x.innerHTML = `<div><h2>Parabéns!</h2><p>A ${S.c.nomeChefe} caiu! ${S.abates.toLocaleString('pt-BR')} inimigos vencidos em ${relogio(S.t)}.</p></div><div class="palco"></div>${dom(S.c.chefe, tem()[S.c.chefe] || 1)}<div class="l"><button class="v" data-v="i">Voltar ao menu</button><button data-v="0">Jogar de novo</button></div>`; window.Festa.abre(x, 'galinha', x.querySelector('.palco')); }
    else if (S.fase === 'venceu') x.innerHTML = `<h2>${S.c.chefe === 'mestre' ? 'A sombra voltou' : S.c.nomeChefe + ' caiu!'}</h2><p>${S.abates.toLocaleString('pt-BR')} inimigos vencidos em ${relogio(S.t)}.</p>${dom(S.c.chefe, tem()[S.c.chefe] || 1)}${Object.keys(tem()).length > G.LEVA && S.c.n < FIM - 1 ? `<div class="leva"><b>Poderes na próxima fase: <span class="cinco">${conta(C[atual])}</span></b><div class="fichas">${fichas(C[atual])}</div></div>` : ''}<div class="l">${S.c.n < FIM ? `<button class="v" data-v="1">${S.c.n === FIM - 1 ? 'Ver o final' : 'Próxima fase'}</button>` : ''}<button data-v="g">Menu</button></div>`;
    else x.innerHTML = `<h2>As sombras venceram</h2><p>Você durou ${relogio(S.t)} e venceu ${S.abates.toLocaleString('pt-BR')} inimigos.</p><div class="l"><button class="v" data-v="0">Tentar de novo</button><button data-v="g">Menu</button></div>`;
    const b = x.querySelector('button.v') || x.querySelector('button'); if (b) b.focus({ preventScroll: true });
  }
  // vencer: guarda o poder, as armas da próxima fase, o recorde e abre a fase seguinte
  function venceu() { const semPoder = !Object.keys(S.dons).length; ultimo = { secreto: S.c.n === FIM - 1 && semPoder }; if (teste) return; G.vence(J, S, ultimo.secreto); salva(); }
  let ultimo = null; $('#caixa').onclick = e => { tocaFicha(e, $('#caixa')); const f = e.target.closest('[data-f]'), k = e.target.closest('[data-c]'), z = e.target.closest('[data-aba]'); if (f) return tocaFase(f); const y = e.target.closest('[data-aya]'); if (y) return temAya() ? jogaAya() : J.secreto ? oferta(caixa) : rotula(y, 'Fase secreta'); if (k) return verCena(k.dataset.c); if (z) { aba = z.dataset.aba; caixa(); return $(`[data-aba="${aba}"]`).focus({ preventScroll: true }); } const o = e.target.closest('[data-o]'), v = e.target.closest('[data-v]'); if (o && S) { G.escolhe(S, +o.dataset.o); $('#caixa').hidden = true; } if (v) { const q = v.dataset.v, c = S.c; if (q === 'c') segueJogo(); else if (q === 'p') caixa(); else if (q === 'i') fecha(); else if (q === 'l') { S.lida = true; if (S.c.n === Loja.GRATIS - 1 && !Loja.liberado()) { $('#caixa').hidden = true; oferta(caixa); } else caixa(); } else if (q === 'g') vaiPara(S.fase === 'venceu' && c.n < FIM - 1 ? C[c.n + 1] : c, 'menu'); else if (q === '0') abre(c.id); else if (c.n === FIM - 1) { fecha(); final(ultimo && ultimo.secreto); } else vaiPara(C[c.n + 1], 'segue'); } };
  // ---------- controles: teclado, ou arrastar em qualquer lugar ----------
  const tecla = new Set(), DIR = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }; let puxa = null;
  const solta = () => { puxa = null; tecla.clear(); $('#alav').hidden = true; };
  addEventListener('keydown', e => { if (fora || !$('#abre').hidden || !$('#oferta').hidden) return; if ($('#jogo').hidden) { if (conto && !conto.preso && e.code === 'Escape' && !e.repeat) acaba(); return; } if (DIR[e.code]) { if (S && S.fase === 'jogando') e.preventDefault(); tecla.add(e.code); } if (e.code === 'Escape' && !e.repeat) { if ($('#caixa [data-v="p"]')) caixa(); else if (pausa) { if (!prep) segueJogo(); } else if (S) para(); else fecha(); } if (S && S.fase === 'escolha' && /^Digit[123]$/.test(e.code) && G.escolhe(S, +e.code[5] - 1)) $('#caixa').hidden = true; });
  addEventListener('keyup', e => tecla.delete(e.code)); addEventListener('blur', () => { solta(); para(); });
  $('#jogo').addEventListener('pointerdown', e => { if (e.target.closest('button') || !S || S.fase !== 'jogando' || pausa) return; acorda(); puxa = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; const a = $('#alav'); a.hidden = false; a.style.left = e.clientX + 'px'; a.style.top = e.clientY + 'px'; a.firstElementChild.style.transform = ''; });
  addEventListener('pointermove', e => { if (!puxa || puxa.id !== e.pointerId) return; let x = e.clientX - puxa.x, y = e.clientY - puxa.y; const d = Math.hypot(x, y), m = 44; if (d > m) { x *= m / d; y *= m / d; } puxa.dx = Math.abs(d) < 6 ? 0 : x / m; puxa.dy = Math.abs(d) < 6 ? 0 : y / m; $('#alav i').style.transform = `translate(${x}px,${y}px)`; });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (puxa && puxa.id === e.pointerId) { puxa = null; $('#alav').hidden = true; } });
  const direcao = () => { let x = 0, y = 0; for (const k of tecla) { x += DIR[k][0]; y += DIR[k][1]; } if (puxa) { x += puxa.dx; y += puxa.dy; } return [x, y]; };
  // ---------- história ----------
  // passa uma lista de quadros e chama fim() ao acabar ou pular
  function conta1(lista, fim, ultimo = 'Jogar', preso = false) { acorda(); conto = { lista, fim, ultimo, preso, n: 0, t: 0 }; $('#conto').hidden = false; $('#jogo').hidden = true; document.body.style.overflow = 'hidden'; textoConto(); $('#segue').focus({ preventScroll: true }); }
  function textoConto() { const q = conto.lista[conto.n], n = conto.lista.length; $('#conto h2').textContent = q.t; $('#conto p').textContent = q.p; $('#conto .pt').innerHTML = n > 1 ? conto.lista.map((_, i) => `<i class="${i <= conto.n ? 's' : ''}"></i>`).join('') : ''; $('#segue').textContent = conto.n === n - 1 ? conto.ultimo : 'Continuar'; $('#pula').hidden = n < 2 || conto.preso; }
  const acaba = () => { const f = conto.fim; conto = null; f(); }, segue = () => { if (!conto) return; if (conto.n + 1 >= conto.lista.length) return acaba(); conto.n++; conto.t = 0; textoConto(); };
  // a abertura animada; se o aparelho não der conta (ou pedir menos movimento), entra a versão em silhuetas
  function abertura(fim, ultimo, preso) { const antiga = () => conta1(H.COMECO, fim, ultimo, preso); if (calmo) return antiga(); acorda(); document.body.style.overflow = 'hidden'; window.Abertura.toca($('#abre'), { fim, falha: antiga, preso }); }
  // depois do fim: a pista do outro final (ou o parabéns de quem já achou) e os outros jogos; fechar segue para onde ia
  function obrigado(achou, saida) { const d = $('#obrigado'); $('#obrigado .pista').textContent = achou ? 'E o segredo do trono... você já descobriu.' : 'Mas o trono ainda guarda um segredo... Dizem que há outro final, para quem enfrenta o Mestre sem nenhum poder.'; $('#conto').hidden = true; d.onkeydown = e => e.stopPropagation(); 
    // o que se abriu com a vitória aparece aqui, pronto para tocar
    const g = C[FIM], luta = S && S.fase === 'jogando' && !prep; $('#obrigado .livre').innerHTML = vale(g) && !luta ? quadroDe(`data-f="${g.id}"`, g.id, g.nome) + (achou || temAya() ? quadroAya() : '') : ''; $('#obrigado .abriu').hidden = !vale(g) || !!luta; let vai = null;
    d.onclick = e => { const b = e.target.closest('button'); if (!b) return; vai = b.dataset.aya ? jogaAya : b.dataset.f ? () => vaiPara(g, 'menu') : null; d.close(); }; d.onclose = () => { $('#obrigado .livre').innerHTML = ''; saida(); if (vai) vai(); }; d.showModal(); d.scrollTop = 0; $('#ob').focus({ preventScroll: true }); }
  // o final animado, com a mesma reserva; quem venceu sem poderes ainda vê a segunda espada
  function final(secreto, saida = fecha) { const depois = () => obrigado(secreto || J.secreto, saida), mais = secreto ? [H.SECRETO] : [], antigo = () => conta1([...H.FINAL, ...mais], depois, 'Fim'); if (calmo || !H.NARRA[0]) return antigo(); acorda(); document.body.style.overflow = 'hidden'; window.Abertura.final($('#abre'), H.NARRA, { fim: () => secreto ? conta1(mais, depois, 'Fim') : depois(), falha: antigo }); }
  // vai para uma fase; se ela for paga, a oferta vem antes
  function vaiPara(c, modo) { if (!teste && Loja.paga(c.n)) return oferta(() => vaiPara(c, modo)); abre(c.id, null, modo); }
  // a abertura passa sempre antes da fase 1, e sempre dá para pular (Helder, 2026-12-29). Tentar de novo não repete
  const comeca = c => { const vai = () => vaiPara(c, 'menu'); if (c.n) vai(); else abertura(vai, 'Continuar'); };
  // um botão só: a fase em que a pessoa parou
  $('#comeca').onclick = () => comeca(C[Math.min(J.fase, FIM - 1)]);
  $('#segue').onclick = segue; $('#pula').onclick = acaba; $('#conto canvas').onclick = segue;
  function quadroConto(tela, n, t) { const b = tela.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.75), w = Math.round(b.width * d), h = Math.round(b.height * d); if (!w || !h) return; if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; } n.pinta(tela.getContext('2d'), w, h, t); }
  // ---------- relógio ----------
  let ant = 0, hudT = 0; const esc = (s, v) => { $(s).style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`; };
  const AVISO = { cerco: 'Cerco!', capitao: 'Capitão!', furia: 'Fúria!', pescoco: 'Corte o pescoço!', regenerou: 'Ele se regenerou!', ajoelha: 'Estenda a mão!', forma: 'Ele mudou!' }; function grita(x) { const a = $('#aviso'); a.textContent = x; a.classList.remove('vai'); void a.offsetWidth; a.classList.add('vai'); }
  function hud() { esc('#bv i', S.p.vida / 100); const bx = G.barra(S); esc('#bx i', bx[0]); esc('#bx i+i', bx[1]); esc('#bf i', S.furioso > 0 ? S.furioso / 7 : S.furia / G.FURIA); $('#bf').classList.toggle('ok', S.furioso > 0); $('#num b').textContent = S.abates.toLocaleString('pt-BR'); $('#mais1').hidden = $('#mais2').hidden = !teste || !!S.chefe || !!S.final; $('#inf').textContent = `Nível ${S.p.nivel}` + (S.chefe ? S.segura ? ' · trazendo o chefão de volta' : '' : S.t >= G.TEMPO_CHEFE - 1 ? S.semArte ? ' · sem internet para trazer o chefão' : ' · o chefão está chegando' : ` · chefe em ${relogio(G.TEMPO_CHEFE - S.t)}`); $('#cf').hidden = !S.chefe; if (S.chefe) esc('#cf .b i', S.chefe.vida / S.chefe.total); }
  function anuncia(x) { const a = $('#vem'), n = x.length < 4; a.textContent = x; a.className = n ? 'n' : ''; void a.offsetWidth; a.classList.add('vai'); if (n) som.nota('aro', parseInt(x) < 4 ? .55 : .35, parseInt(x) < 4 ? 1.35 : 1, .5); else som.nota('gongo', .5, 1, .8); }
  function passo(dt) { const f = S.fase, [x, y] = direcao(); G.passo(S, dt, x, y); const vem = G.vemChefe(S); if (vem) { anuncia(vem); window.Abertura.prepara(S.c.id); } for (const k of new Set(S.ev)) { som.toca(k); if (AVISO[k]) grita(AVISO[k]); if (k === 'chefe') { grita(S.c.nomeChefe); diz(S.c.nomeChefe, H.FALA[S.c.chefe], 5); } } if (S.fase !== f) { if (S.fase === 'venceu') { mede('venceu'); venceu(); } else if (S.fase === 'perdeu') mede('perdeu'); if (S.fase === 'escolha') caixa(); else if (S.fase !== 'jogando') termina(); } }
  let lento = .016, espera = 2;                              // aparelho fraco: primeiro menos resolução, depois horda um pouco menor
  function vigia(real) { if (real > .2) return; lento = lento * .98 + real * .02; if ((espera -= real) > 0 || lento < .0195) return; espera = 3; lento = .016; if (!desenho.alivia()) S.max = Math.max(240, S.max * .88 | 0); }
  // começo da fase 13: o jogo espera 5 segundos, a câmera chega em Ren e as espadas acendem em azul. Uma vez por visita; tocar na tela adianta
  let viuAzul = false; const CINE = [[1.1, () => som.nota('lunar', .7, .55, .9)], [1.9, () => som.nota('aro', .5, .5, .9)], [2.9, () => { grita('Lâminas azuis!'); som.nota('furia', .8, 1.2, .8); som.nota('bum2', .7, .8, .6); som.nota('aco1', .6, .7, .9); }], [3.1, () => diz('', 'Agora elas cortam sombras.', 9)]];
  function cinema(dt) { const a = S.cine; S.cine += dt; for (const [q, f] of CINE) if (a < q && S.cine >= q) f(); if (S.cine >= 5) { S.cine = null; viuAzul = true; $('#jogo').classList.remove('cine'); diz(...fila.shift()); } }
  const adianta = () => { if (S && S.fim > 1.2 && !S.fimVisto) S.fim = Math.max(S.fim, FIM_CENA[S.fase][0]); if (S && S.cine > .5 && S.cine < 2.8 && !pausa) S.cine = 2.8; }; $('#jogo').addEventListener('pointerup', adianta); addEventListener('keydown', e => { if (/Space|Enter/.test(e.code) && !e.repeat) adianta(); });
  // o fim da fase, antes do quadro com o resultado: a tela escurece e a câmera chega em Ren. Na vitória a brasa vem até a mão dele; na derrota ele cai. Tocar adianta
  const FIM_CENA = { venceu: [4.1, [.5, () => som.nota('lunar', .45, .6, .9)], [2.3, () => { som.toca('nivel'); som.nota('furia', .3, 1.5, .8); }]], perdeu: [3.7, [.8, () => som.nota('bum2', .4, .6, .4)], [2.3, () => { som.nota('bum1', .5, .5, .5); som.nota('gongo', .45, .6, .9); }]] };
  function termina() { if (calmo || S.c.n >= FIM && S.fase === 'venceu') return caixa(); S.fim = 0; for (const e of S.inim) e.dor = e.fogo = 0; S.tiros = []; S.avisos = []; solta(); $('#fala').style.opacity = tempoFala = 0; fila = []; $('#jogo').classList.add('cine'); }
  function encerra(dt) {
    const a = S.fim, [dura, ...sons] = FIM_CENA[S.fase]; S.fim += dt; S.ev = []; for (const f of S.fx) f.t += dt; S.fx = S.fx.filter(f => f.t < f.dur); if (S.fimVisto) return; for (const [q, f] of sons) if (a < q && S.fim >= q) f();
    if (S.fase === 'perdeu') for (const e of S.inim) { const x = e.x - S.p.x, y = e.y - S.p.y, d = Math.hypot(x, y) || 1, m = 5 + e.r * 1.5; if (d < m) { const v = Math.min(m - d, dt * 5); e.x += x / d * v; e.y += y / d * v; e.f += dt * 6; } }      // a horda abre a roda em volta dele
    if (S.fim >= dura) { S.fimVisto = true; $('#jogo').classList.remove('cine'); caixa(); for (const k of ['#caixa', '#abre']) { const x = $(k); x.style.pointerEvents = 'none'; setTimeout(() => { x.style.pointerEvents = ''; }, 400); } }      // o toque que adianta a cena não aperta o botão que nasce sob o dedo
  }
  function roda(agora) {
    requestAnimationFrame(roda); const real = (agora - ant) / 1000 || 0, dt = Math.min(.05, real); ant = agora; if (document.hidden || window.__parado || fora) return; som.quadro(pausa ? null : S);
    if (conto) { conto.t += calmo ? 0 : dt; quadroConto($('#conto canvas'), conto.lista[conto.n], conto.t + .01); }
    else if (S && desenho) { if (S.fase === 'jogando' && !pausa && S.cine != null) cinema(dt); else if (S.fase === 'jogando' && !pausa) { vigia(real); passo(dt); if (tempoFala > 0 && (tempoFala -= dt) <= 0) { if (fila.length) diz(...fila.shift()); else $('#fala').style.opacity = 0; } } else if (S.fim != null && !pausa) encerra(dt); if (S && desenho && (!pausa || prep || mudou)) { mudou = 0; desenho.quadro(S, pausa ? 0 : dt); if ((hudT -= dt) <= 0) { hudT = .08; hud(); } } }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { som.quadro(null); para(); } });
  addEventListener('resize', () => { mudou = 1; if (desenho) desenho.mede(); });
  inicio(); requestAnimationFrame(roda);
  const rota = () => { if (fora) return; const c = C.find(c => c.id === location.hash.slice(1)); if (c && aberta(c) && vale(c)) abre(c.id, null, 'menu'); else if (c) endereco(''); }; addEventListener('hashchange', rota); rota();
  window.__ninja = { jogaAya, get fora() { return fora; }, abre, caixa, final, refaz, J, conta1, get conto() { return conto; }, get pausa() { return pausa; }, get S() { return S; }, get desenho() { return desenho; }, G, hud };
}
