(function () {
  'use strict';
  const L = window.Logica, D = window.Desafio, T = window.Textos, Som = window.Som, $ = s => document.querySelector(s);
  const guarda = { le: k => { try { return localStorage.getItem('conta.' + k); } catch (e) { return null; } }, poe: (k, v) => { try { localStorage.setItem('conta.' + k, v); } catch (e) { /* sem storage */ } } };
  const mede = (ev, dados) => { try { if (window.umami) window.umami.track(`Conta: ${ev}`, dados); } catch (e) { /* sem analytics, o jogo segue */ } };
  const semente = () => Math.floor(Math.random() * 4294967296);
  const plural = (n, um, mais) => `${n} ${n === 1 ? um : mais}`;

  // ===== telas =====
  const TELAS = ['inicio', 'escolhe', 'jogo', 'pausa', 'fim'];
  function vai(t) { for (const x of TELAS) $('#' + x).hidden = x !== t; if (t !== 'jogo') document.body.classList.remove('dois'); $('#' + t).scrollTop = 0; }
  const cor = ([a, b]) => { document.documentElement.style.setProperty('--c1', a); document.documentElement.style.setProperty('--c2', b); };
  const ROXO = ['#5f3dc4', '#3b1d8f'];
  $('#fundo').innerHTML = Array.from({ length: 12 }, (_, i) => `<i style="left:${(i * 37) % 95}%;animation-delay:${-i * 4.3}s;font-size:${46 + (i * 23) % 50}px">${'+−×÷'[i % 4]}</i>`).join('');
  let som = guarda.le('som') !== 'nao'; Som.liga(som);
  const poeSom = () => { $('#b-som').textContent = som ? 'Som: ligado' : 'Som: desligado'; }; poeSom();

  // ===== início =====
  const amigo = D.le(location.search); let desafio = amigo;
  function inicio() {
    cor(ROXO); const rec = +guarda.le('recorde');
    $('#frase').textContent = desafio ? `Seu amigo acertou ${desafio.acertos} de ${desafio.total} em ${D.tempo(desafio.ds)}. Consegue passar?` : 'A conta está certa ou errada?';
    $('#b-tudo').innerHTML = desafio ? 'Aceitar o desafio<small>As mesmas contas</small>' : 'Jogar tudo<small>100 contas</small>';
    $('#recorde').textContent = !desafio && rec ? `Seu recorde: ${rec} de 100` : '';
    vai('inicio');
  }
  $('#b-tudo').onclick = () => { if (desafio) comeca({ ...desafio, modo: 'desafio' }); else comeca({ modo: 'tudo', fases: L.TODAS, total: 100 }); };
  $('#b-escolhe').onclick = () => escolher(1); $('#b-dois').onclick = () => escolher(2);

  if (window.Instalar) window.Instalar.botao($('#b-instala'));     // só aparece quando dá: Android pelo navegador, iPhone com os passos

  // ===== escolher fases e quantidade =====
  let jogadores = 1, marcadas = new Set(L.TODAS), quantas = 20;
  try { const g = JSON.parse(guarda.le('escolha')); if (g && g.f.length && g.f.every(f => L.TODAS.includes(f)) && L.QUANTAS.includes(g.q)) { marcadas = new Set(g.f); quantas = g.q; } } catch (e) { /* primeira vez */ }
  $('#fases').innerHTML = L.FASES.map((f, i) => `<button type="button" data-f="${i}" style="--c:${f.cor[0]}"><i aria-hidden="true">${f.sinal}</i>${f.nome}</button>`).join('');
  $('#quantas').innerHTML = L.QUANTAS.map(q => `<button type="button" role="radio" data-q="${q}">${q}</button>`).join('');
  function pinta() {
    for (const b of $('#fases').children) b.setAttribute('aria-pressed', marcadas.has(+b.dataset.f));
    for (const b of $('#quantas').children) b.setAttribute('aria-checked', +b.dataset.q === quantas);
    const n = marcadas.size, cada = Math.floor(quantas / (n || 1));
    $('#b-todas').textContent = n === L.TODAS.length ? 'Desmarcar todas' : 'Marcar todas';
    $('#e-resumo').textContent = !n ? 'Marque pelo menos uma.' : n === 1 ? plural(quantas, 'conta', 'contas') : quantas % n ? `${cada} ou ${cada + 1} de cada` : `${cada} de cada`;
    $('#b-comeca').disabled = !n;
  }
  function escolher(n) { jogadores = n; $('#e-t').textContent = n === 2 ? '2 no mesmo celular' : 'Escolher contas'; pinta(); vai('escolhe'); }
  $('#fases').onclick = e => { const b = e.target.closest('button'); if (!b) return; const f = +b.dataset.f; if (!marcadas.delete(f)) marcadas.add(f); pinta(); };
  $('#quantas').onclick = e => { const b = e.target.closest('button'); if (b) { quantas = +b.dataset.q; pinta(); } };
  $('#b-todas').onclick = () => { marcadas = new Set(marcadas.size === L.TODAS.length ? [] : L.TODAS); pinta(); };
  $('#b-volta').onclick = inicio;
  $('#b-comeca').onclick = () => {
    const fases = [...marcadas].sort((a, b) => a - b); guarda.poe('escolha', JSON.stringify({ f: fases, q: quantas }));
    comeca({ modo: jogadores === 2 ? 'dois' : 'escolha', fases, total: quantas });
  };

  // ===== uma mesa: as contas de um jogador, no ritmo dele =====
  class Mesa {
    constructor(lista, nome) {
      this.lista = lista; this.i = -1; this.resp = []; this.seguidas = 0; this.gasto = 0; this.estado = 'espera'; this.nome = nome;
      const m = this.el = document.createElement('div'); m.className = `mesa ${nome || ''}`;
      m.innerHTML = '<div><p class="fala" aria-live="assertive"></p><div class="topo"><b></b><span></span></div><div class="barra"><i></i></div><div class="palco"></div><div class="seguidas"></div><div class="botoes"><button class="nao" type="button">Errada</button><button class="sim" type="button">Certa</button></div></div>';
      const q = s => m.querySelector(s); this.fala = q('.fala'); this.fase = q('.topo b'); this.conta = q('.topo span'); this.barra = q('.barra i'); this.palco = q('.palco'); this.seg = q('.seguidas'); this.b = { false: q('.nao'), true: q('.sim') };
      for (const v of [false, true]) {
        this.b[v].addEventListener('pointerdown', e => { e.preventDefault(); this.responde(v); });
        this.b[v].addEventListener('click', e => { if (e.detail === 0) this.responde(v); });    // teclado e leitor de tela
      }
    }
    // dupla: antes de começar, cada um vê a sua cor e a contagem, para no fim lembrar quem é quem
    conta321() { this.estado = 'contagem'; this.falta = 3000; this.n = 0; this.palco.innerHTML = `<div class="quem">Você é o<b>${this.nome.toUpperCase()}</b><i></i></div>`; this.fala.textContent = `Você é o ${this.nome}`; this.numero(); }
    numero() {
      const n = Math.ceil(this.falta / 1000); if (n === this.n || n < 1) return;
      this.n = n; const i = this.palco.querySelector('i').cloneNode(); i.className = 'bate'; i.textContent = n; this.palco.querySelector('i').replaceWith(i);
      if (this === mesas[0]) Som.conta(n);
    }
    proxima() {
      this.i++; const q = this.q = this.lista[this.i];
      if (!q) { this.estado = 'fim'; this.palco.innerHTML = '<div class="aviso">Pronto!<small>Esperando o outro…</small></div>'; this.barra.style.transform = 'scaleX(0)'; this.seg.textContent = ''; acabou(); return; }
      const f = L.FASES[q.fase], nova = !this.i || this.lista[this.i - 1].fase !== q.fase, daFase = this.lista.filter(x => x.fase === q.fase).length;
      this.fase.textContent = f.nome; this.conta.textContent = `${this.i + 1} de ${this.lista.length}`;
      this.resta = q.tempo * 1000; this.poeBarra();
      if (!this.nome) cor(f.cor);
      // no treino as fases vêm misturadas: só o primeiro aviso
      if (nova && ((!this.i && !this.nome) || (this.i && daFase >= 5 && jogo.modo !== 'treino'))) { this.estado = 'aviso'; this.falta = 1300; this.palco.innerHTML = `<div class="aviso">${f.nome}<small>${this.i ? 'Próxima fase' : 'Certa ou errada?'}</small></div>`; if (this.i) Som.fase(); } else this.abre();
    }
    abre() {
      const [a, b, c] = this.q.linhas; this.estado = 'pergunta';
      this.palco.innerHTML = `<div class="cartao ${a.length > 9 ? 'longa' : ''}">${c ? `<span>${a}</span><span class="q">${b}</span><span>${c}</span>` : `<span>${a}</span><span class="r">${b}</span>`}</div>`;
      this.cartao = this.palco.firstChild; this.fala.textContent = this.q.disse;
    }
    // voltou da pausa com uma conta na tela: vem outra, e o tempo que já tinha gastado continua valendo. No treino, a conta fica
    volta() {
      if (this.estado !== 'pergunta' || jogo.modo === 'treino') return;
      this.gasto += Math.round(this.q.tempo * 1000 - this.resta); this.q = this.lista[this.i] = L.troca(semente(), this.q, mesas.map(m => m.lista));
      this.resta = this.q.tempo * 1000; this.poeBarra(); this.abre();
    }
    poeBarra() { const k = Math.max(0, this.resta / (this.q.tempo * 1000)); this.barra.style.transform = `scaleX(${k})`; this.barra.className = k < 0.3 ? 'pouca' : k < 0.55 ? 'meia' : ''; }
    responde(v) {
      if (this.estado !== 'pergunta' || pausado) return;
      const total = this.q.tempo * 1000, x = { q: this.q, disse: v, ms: this.gasto + Math.min(total, Math.round(total - this.resta)) }, ok = L.acertou(x);
      this.resp.push(x); this.gasto = 0; this.fala.textContent = ok ? 'Acertou' : v === null ? 'Tempo esgotado' : 'Errou'; this.estado = 'resposta'; this.falta = 420;
      this.cartao.classList.add(ok ? 'bom' : 'ruim'); if (v === null) this.cartao.classList.add('tempo');
      else { const b = this.b[v]; b.classList.add('foi'); setTimeout(() => b.classList.remove('foi'), 140); }
      this.seguidas = ok ? this.seguidas + 1 : 0; this.seg.textContent = this.seguidas >= 3 ? `⚡ ${this.seguidas} seguidas` : '';
      if (ok) Som.certo(this.seguidas); else Som.errou();
    }
    passa(dt) {
      if (this.estado === 'contagem') { this.falta -= dt; if (this.falta > 0) this.numero(); else this.proxima(); return; }
      if (this.estado === 'pergunta') { this.resta -= dt; this.poeBarra(); if (this.resta <= 0) this.responde(null); }
      else if (this.estado === 'aviso' || this.estado === 'resposta') { this.falta -= dt; if (this.falta <= 0) { if (this.estado === 'aviso') this.abre(); else this.proxima(); } }
    }
  }

  // ===== partida =====
  let jogo = null, mesas = [], pausado = true, antes = 0, manual = false;
  function comeca(j) {
    Som.acorda(); jogo = { semente: semente(), ...j };
    const dois = jogo.modo === 'dois';
    const listas = jogo.modo === 'treino' ? [L.treino(jogo.semente, jogo.erradas)] : L.sorteia(jogo.semente, jogo.fases, jogo.total, dois ? 2 : 1);
    mesas = listas.map((l, i) => new Mesa(l, dois ? ['azul', 'vermelho'][i] : ''));
    $('#mesas').replaceChildren(...mesas.map(m => m.el)); vai('jogo'); document.body.classList.toggle('dois', dois);
    pausado = false; antes = performance.now(); for (const m of mesas) if (dois) m.conta321(); else m.proxima();
    mede('começou', { modo: jogo.modo, contas: listas[0].length });
  }
  // um tic-tac só, o de quem está com menos tempo; quieto entre uma conta e outra
  let falta = 0, tac = false;
  function tictac(dt) {
    const k = Math.min(...mesas.filter(m => m.estado === 'pergunta').map(m => m.resta / (m.q.tempo * 1000)));
    if (k === Infinity) { falta = 0; tac = false; return; }
    falta = Math.min(falta, L.tique(k)) - dt; if (falta <= 0) { Som.tic(tac, k); tac = !tac; falta = L.tique(k); }
  }
  function quadro(t) { requestAnimationFrame(quadro); const dt = Math.min(100, t - antes); antes = t; if (!pausado && !manual) { for (const m of mesas) m.passa(Math.max(0, dt)); tictac(Math.max(0, dt)); } }
  requestAnimationFrame(quadro);
  function pausa() { if (pausado || $('#jogo').hidden) return; pausado = true; $('#b-para').hidden = !mesas.some(m => m.resp.length); vai('pausa'); $('#b-continua').focus({ preventScroll: true }); }
  function continua() { vai('jogo'); document.body.classList.toggle('dois', jogo.modo === 'dois'); for (const m of mesas) m.volta(); pausado = false; antes = performance.now(); Som.acorda(); }
  $('#pausa-b').onclick = pausa; $('#b-continua').onclick = continua;
  $('#b-som').onclick = () => { som = !som; Som.liga(som); guarda.poe('som', som ? 'sim' : 'nao'); poeSom(); };
  $('#b-sai').onclick = () => { desafio = jogo.modo === 'desafio' ? amigo : null; inicio(); };   // saiu no meio: o desafio continua valendo
  $('#b-para').onclick = () => fim(true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(); });
  addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { if (!$('#jogo').hidden) pausa(); else if (!$('#pausa').hidden) continua(); return; }
    if ($('#jogo').hidden || pausado) return;
    const k = e.key.toLowerCase(), seta = { arrowleft: false, arrowright: true }[k], letra = { a: false, d: true }[k];
    const alvo = mesas.length === 2 && letra !== undefined ? [mesas[0], letra] : seta !== undefined ? [mesas[mesas.length - 1], seta] : null;
    if (alvo) { e.preventDefault(); alvo[0].responde(alvo[1]); }
  });
  const acabou = () => { if (mesas.every(m => m.estado === 'fim')) fim(false); };

  // ===== resultado =====
  const placar = r => `<div class="placar"><div><strong>${r.pctAcertos}%</strong><sub>(${r.acertos})</sub><span>${r.acertos === 1 ? 'acerto' : 'acertos'}</span></div><div><strong>${r.pctErros}%</strong><sub>(${r.erros})</sub><span>${r.erros === 1 ? 'erro' : 'erros'}</span></div></div>`;
  function relatorio(r, titulo) {
    const h = titulo ? `<h3>${titulo}</h3>` : '', bar = r.fases.length > 1 ? `<div class="rel">${h}<h3>Por fase</h3><ul class="barrinhas">${r.fases.map(f => `<li><span>${L.FASES[f.fase].nome}</span><b>${f.pct}% (${f.acertos} de ${f.total})</b><i style="--p:${f.pct}%"></i></li>`).join('')}</ul></div>` : '';
    const cinco = r.erradas.slice(0, 5), resto = r.erradas.slice(5);
    return `${bar}<div class="rel">${bar ? '' : h}<h3>${r.erros ? `O que você errou (${r.erros})` : r.total ? 'Nenhum erro!' : 'Não respondeu'}</h3>${r.erros ? `<ul class="contas">${cinco.map(T.linha).join('')}</ul>` : ''}${resto.length ? `<details><summary>Ver mais ${plural(resto.length, 'erro', 'erros')}</summary><ul class="contas">${resto.map(T.linha).join('')}</ul></details>` : ''}`
      + `${r.acertos ? `<details><summary>O que você acertou (${r.acertos})</summary><ul class="contas">${r.certas.map(T.linha).join('')}</ul></details>` : ''}</div>`;
  }
  let envio = null;                                              // o que "Desafiar um amigo" manda
  function fim(parou) {
    pausado = true; const rs = mesas.map(m => L.relatorio(m.resp)), r = rs[0], meu = { acertos: r.acertos, ds: Math.round(r.ms / 100) }, res = T.resultado({ modo: jogo.modo, parou, rs, amigo: jogo }); cor(ROXO);
    const dois = jogo.modo === 'dois', treino = jogo.modo === 'treino';
    const venceu = jogo.modo === 'desafio' && res.ganhou > 0; let recado = res.recado;
    if (dois) {
      const b = rs[1], g = res.ganhou;
      const deitado = matchMedia('(orientation:landscape)').matches, lado = (x, nome, ganhou) => `<div class="${nome.toLowerCase()} ${ganhou ? 'ganhou' : ''}">${T.celular(nome, deitado)}${nome}<strong>${x.pctAcertos}%<sub>(${x.acertos})</sub></strong>${x.pctErros}% (${x.erros}) ${x.erros === 1 ? 'erro' : 'erros'}<br>${D.tempo(Math.round(x.ms / 100), res.justo)}</div>`;
      $('#f-placar').innerHTML = `<div class="lados">${lado(r, 'Azul', g > 0)}${lado(b, 'Vermelho', g < 0)}</div>`;
      $('#f-relatorio').innerHTML = relatorio(r, 'Azul') + relatorio(b, 'Vermelho');
    } else {
      if (!parou && jogo.modo === 'tudo' && r.acertos > +guarda.le('recorde')) { guarda.poe('recorde', r.acertos); recado += '. Novo recorde!'; }
      $('#f-placar').innerHTML = placar(r); $('#f-relatorio').innerHTML = relatorio(r);
    }
    $('#f-t').textContent = res.titulo; $('#f-r').textContent = recado;
    // treinar: no de dois, as contas que qualquer um dos dois errou
    const erradas = rs.flatMap(x => x.erradas.map(e => e.q)), t = $('#b-treina'); t.hidden = !erradas.length; t.textContent = dois ? `Treinar as que erramos (${erradas.length})` : `Treinar as que errei (${erradas.length})`;
    t.onclick = () => comeca({ modo: 'treino', erradas, de: treino ? jogo.de : { modo: jogo.modo === 'desafio' ? 'escolha' : jogo.modo, fases: jogo.fases, total: jogo.total } });
    const manda = $('#b-manda'); envio = !parou && !dois && !treino ? { r: { semente: jogo.semente, fases: jogo.fases, total: jogo.total, ...meu }, pct: r.pctAcertos, venceu, imagem: null } : null;
    manda.hidden = !envio; manda.parentNode.style.gridTemplateColumns = envio ? '' : '1fr'; manda.textContent = venceu ? 'Mandar "TE VENCI!"' : 'Desafiar um amigo';
    $('#b-denovo').textContent = dois ? 'Revanche' : 'Jogar de novo';
    if (envio) prepara(envio);
    vai('fim'); $('#f-t').focus({ preventScroll: true }); Som.fim();
    mede(parou ? 'parou no meio' : 'terminou', { modo: jogo.modo, contas: r.total, acertos: `${Math.floor(r.pctAcertos / 10) * 10}%` });
  }
  // de novo: a mesma escolha, com contas novas
  $('#b-denovo').onclick = () => { const j = jogo.modo === 'treino' ? jogo.de : jogo; desafio = null; comeca({ modo: j.modo === 'desafio' ? 'escolha' : j.modo, fases: j.fases, total: j.total }); };
  $('#b-inicio').onclick = () => { desafio = null; inicio(); };

  // a imagem fica pronta antes do toque: o iPhone só deixa compartilhar logo depois dele
  const logo = new Image(); logo.src = document.querySelector('.marca img').src;
  async function prepara(e) {
    try {
      if (document.fonts) await document.fonts.load('700 40px Fredoka');
      const c = D.desenha(document.createElement('canvas'), { ...e, logo: logo.complete && logo.naturalWidth ? logo : null });
      c.toBlob(b => { if (b) e.imagem = new File([b], 'conta-relampago.png', { type: 'image/png' }); });
    } catch (erro) { /* sem imagem, vai o texto */ }
  }
  $('#b-manda').onclick = async ev => {
    const b = ev.currentTarget; if (!envio || b.hasAttribute('aria-busy')) return; b.setAttribute('aria-busy', 'true');
    const como = await D.manda({ ...envio, pagina: location.href, nav: envio.semShare ? {} : navigator, abre: u => window.open(u, '_blank', 'noopener') });
    b.removeAttribute('aria-busy');
    if (como === 'falhou') { envio.semShare = true; $('#f-r').textContent = 'Toque de novo para abrir o WhatsApp.'; } else if (como !== 'desistiu') mede(envio.venceu ? 'mandou TE VENCI' : 'desafiou um amigo');
  };

  if (amigo) mede('chegou por um desafio');
  inicio();
  // gravar a prévia e testar no navegador, só no computador
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && location.search.includes('demo')) window.__conta = { comeca, mesas: () => mesas, pausa, passo: dt => { manual = true; for (const m of mesas) m.passa(dt); } };
})();
