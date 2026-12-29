/* Tela da loja do Barquinho 3D no site: entrar (Google ou e-mail e senha), pagar o 7º mar e "já comprei".
   A conta e o banco ficam em loja-site.js (window.Loja); aqui é só o desenho e os botões.
   O botão de comprar abre o Mercado Pago direto. A trava para adultos (uma conta de vezes) é só dos links das redes sociais.
   Uso: LojaTela.abre(depois) — depois(liberou) roda quando a tela fecha. */
(function (root) {
  'use strict';
  const Loja = root.Loja, d = root.document;
  if (!Loja || !Loja.web || root.LojaTela) return;
  const $ = id => d.getElementById(id);

  const css = d.createElement('style');
  css.textContent = `
#loja,#portao{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;padding:16px;background:#0b3a50b8;backdrop-filter:blur(3px);pointer-events:auto}
#loja .cartao,#portao .cartao{width:min(380px,92vw);max-height:92vh;overflow:auto;padding:22px 20px;border-radius:24px;background:var(--cream,#fff4dc);color:var(--navy,#12344d);text-align:center;box-shadow:0 10px 0 #0b3a5066}
#loja h2{margin:0 0 6px;font:400 30px/1.1 Shrikhand,Georgia,serif;color:var(--red,#d92f2b)}
#loja .polvo{font-size:52px;line-height:1}
#loja p,#portao p{margin:6px 0;font-weight:700;font-size:16px}
#loja .bt,#portao .bt{display:block;width:100%;min-height:52px;margin-top:10px;border-radius:16px;background:var(--red,#d92f2b);color:#fff4dc;font:700 19px "Baloo 2",system-ui,sans-serif;box-shadow:0 5px 0 #8f1a1b}
#loja .bt.cinza,#portao .bt.cinza{background:#12344d1f;color:var(--navy,#12344d);box-shadow:0 5px 0 #12344d33}
#loja .bt:active,#portao .bt:active{transform:translateY(3px);box-shadow:0 2px 0 #0003}
#loja .bt:disabled{opacity:.6}
#loja .campo{display:block;width:100%;margin-top:8px;padding:12px;border-radius:14px;border:2px solid #12344d33;font:700 17px system-ui,sans-serif;text-align:center;color:#12344d;background:#fff;user-select:text;-webkit-user-select:text;touch-action:auto}
#loja .link{margin-top:6px;padding:8px;background:none;color:#12344d;font:700 15px system-ui,sans-serif;text-decoration:underline;box-shadow:none}
#loja .quem{font-size:13px;opacity:.8}
#portao .opcoes{display:flex;gap:8px}#portao .opcoes .bt{margin-top:6px;font-size:22px}
#festa{position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:60;max-width:90vw;padding:14px 20px;border-radius:18px;background:#1173c9;color:#fff;font:700 18px/1.3 "Baloo 2",system-ui,sans-serif;text-align:center;box-shadow:0 8px 24px #0005}`;
  d.head.appendChild(css);

  const tela = d.createElement('div');
  tela.id = 'loja'; tela.hidden = true;
  tela.innerHTML = `<div class="cartao"><div class="polvo" aria-hidden="true">🐙</div><h2 id="lojaTitulo"></h2>
    <p id="lojaTexto"></p>
    <button class="bt" id="bCompra"></button>
    <button class="bt cinza" id="bRestaura">Já comprei</button>
    <div id="lojaEntrar" hidden>
      <p>Entre para comprar. Já comprou? Entre do mesmo jeito e o jogo completo volta.</p>
      <button class="bt" id="bGoogle">Entrar com o Google</button>
      <button class="bt cinza" id="bComEmail">Entrar com e-mail e senha</button></div>
    <div id="lojaEmail" hidden>
      <p>Entre com qualquer e-mail.</p>
      <input class="campo" id="lEmail" type="email" inputmode="email" placeholder="Seu e-mail" autocomplete="email" autocapitalize="off" spellcheck="false" aria-label="Seu e-mail">
      <input class="campo" id="lSenha" type="password" placeholder="Senha (6 ou mais)" autocomplete="current-password" aria-label="Senha">
      <button class="bt" id="bEntrar">Entrar</button>
      <p><button class="link" id="bCriar" type="button">Criar conta</button> · <button class="link" id="bEsqueci" type="button">Esqueci a senha</button></p>
      <button class="link" id="bEmailVolta" type="button">Entrar com o Google</button></div>
    <div id="lojaCodigo" hidden>
      <p id="lojaCodigoTexto"></p>
      <input class="campo" id="lCodigo" inputmode="numeric" autocomplete="one-time-code" placeholder="Código" aria-label="Código do e-mail" maxlength="10">
      <button class="bt" id="bCodigo">Confirmar código</button></div>
    <div id="lojaNova" hidden>
      <p>Escolha uma senha nova.</p>
      <input class="campo" id="lNova" type="password" placeholder="Senha nova (6 ou mais)" autocomplete="new-password" aria-label="Senha nova">
      <button class="bt" id="bNova">Salvar senha</button></div>
    <button class="bt cinza" id="bLojaVolta">Agora não</button>
    <p class="quem" id="lojaQuem" hidden></p>
    <button class="link" id="bSair" type="button" hidden>Sair</button>
    <p id="lojaMsg" role="status"></p></div>`;
  d.body.appendChild(tela);

  let depois = null;
  const msg = t => { $('lojaMsg').textContent = t; };
  const PASSOS = ['lojaEntrar', 'lojaEmail', 'lojaCodigo', 'lojaNova'];
  function pinta() {
    const c = Loja.cartao(), e = Loja.email();
    $('lojaTitulo').textContent = c.titulo; $('lojaTexto').textContent = c.texto;
    $('bCompra').textContent = `Pagar ${Loja.preco()} (Pix ou cartão)`;
    $('bCompra').hidden = !c.compra; $('bRestaura').hidden = false;
    $('bLojaVolta').textContent = c.compra ? 'Agora não' : 'Voltar';
    if (Loja.liberado()) {                                   // já comprou: a loja vira "minha conta"
      $('lojaTitulo').textContent = 'Jogo completo!'; $('lojaTexto').textContent = 'O 7º mar e os modos Médio e Impossível estão liberados nesta conta. Bora derrotar o Kraken!';
      $('bCompra').hidden = $('bRestaura').hidden = true; $('bLojaVolta').textContent = 'Voltar';
    }
    $('lojaQuem').hidden = !e; $('lojaQuem').textContent = e ? `Entrou como ${e}` : ''; $('bSair').hidden = !e;
    if (e && $('lojaNova').hidden) for (const p of ['lojaEntrar', 'lojaEmail', 'lojaCodigo']) $(p).hidden = true;
    if (PASSOS.some(id => !$(id).hidden)) $('bCompra').hidden = $('bRestaura').hidden = true;
  }
  const so = id => { for (const p of PASSOS) $(p).hidden = p !== id; pinta(); };
  const fecha = () => { tela.hidden = true; const f = depois; depois = null; if (f) f(Loja.liberado()); };
  function abre(aoFechar) { depois = aoFechar || null; msg(''); for (const p of PASSOS) $(p).hidden = true; pinta(); tela.hidden = false; }

  // o que a pessoa queria ao entrar (comprar ou "já comprei"): guardado porque o Google recarrega a página
  const INTENCAO = 'barquinho.lojaIntencao';
  const intencao = { poe: v => { try { sessionStorage.setItem(INTENCAO, v); } catch (e) { /* sem storage */ } },
    tira: () => { let v = null; try { v = sessionStorage.getItem(INTENCAO); sessionStorage.removeItem(INTENCAO); } catch (e) { /* sem storage */ } return v; } };
  const mostraEntrar = quer => { intencao.poe(quer || 'compra'); so('lojaEntrar'); };
  const naoAchou = () => `Não achamos compra no e-mail ${Loja.email()}. Se você pagou com outro e-mail, toque em Sair e entre com ele.`;
  async function depoisDeEntrar(quer) {
    if (!Loja.email()) return;
    if (quer === 'restaura') {
      msg('Procurando sua compra…');
      if (await Loja.restaura()) { msg('Compra encontrada! O jogo completo está liberado.'); setTimeout(fecha, 1800); return; }
      msg(naoAchou());
    } else if (!Loja.liberado()) msg('Pronto! Agora é só pagar.');
    pinta();
  }
  const pedeCodigo = (tipo, texto) => { tipoCodigo = tipo; so('lojaCodigo'); $('lojaCodigoTexto').textContent = texto; $('lCodigo').value = ''; $('lCodigo').focus(); };
  let tipoCodigo = 'login';
  const ERROS = { email: 'Confira o e-mail digitado.', curta: 'A senha precisa ter 6 ou mais letras ou números.', senha: 'E-mail ou senha não conferem.',
    existe: 'Esse e-mail já tem conta. Toque em Entrar.', naoexiste: 'Não achei conta com esse e-mail. Toque em Criar conta.', codigo: 'Código errado ou vencido. Confira o e-mail.', erro: 'Não deu certo agora. Tente de novo.' };
  const ocupado = async (botao, f) => { botao.disabled = true; try { return await f(); } finally { botao.disabled = false; } };

  $('bGoogle').onclick = async () => { msg('Abrindo o Google…'); try { await Loja.entraGoogle(); } catch (e) { msg(ERROS.erro); } };
  $('bComEmail').onclick = () => { so('lojaEmail'); msg(''); $('lEmail').focus(); };
  $('bEmailVolta').onclick = () => { so('lojaEntrar'); msg(''); };
  $('bSair').onclick = async () => { await Loja.sai(); root.location.reload(); };   // recarrega para tirar a parte paga da memória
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
    msg(r === 'email' ? 'Digite seu e-mail acima e toque em Esqueci a senha.' : ERROS[r] || ERROS.erro);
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
  for (const id of ['lEmail', 'lSenha', 'lCodigo', 'lNova'])                   // tecla no campo não vira comando do jogo
    $(id).addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') ({ lEmail: $('bEntrar'), lSenha: $('bEntrar'), lCodigo: $('bCodigo'), lNova: $('bNova') })[id].click(); });
  tela.addEventListener('keyup', e => e.stopPropagation());
  $('bLojaVolta').onclick = fecha;
  $('bCompra').onclick = async () => {
    if (!Loja.email()) { mostraEntrar('compra'); return; }
    $('bCompra').disabled = true; msg('Preparando o pagamento…');
    const r = await Loja.linkPagamento();
    $('bCompra').disabled = false;
    if (r.ja) { msg(''); fecha(); return; }
    if (r.link) {
      msg('Depois de pagar, volte para o jogo. Tudo abre sozinho.');
      const aba = root.open(r.link, '_blank'); if (aba) aba.opener = null; else { root.location.href = r.link; return; }   // aba bloqueada: vai na mesma
      if (await Loja.esperaPagamento()) { msg(''); fecha(); }
      return;
    }
    msg(r.erro === 'venda_fechada' ? 'A venda abre em breve!' : ERROS.erro);
  };
  $('bRestaura').onclick = async () => {
    if (!Loja.email()) { msg(''); mostraEntrar('restaura'); return; }
    msg('Procurando sua compra…');
    if (await Loja.restaura()) { fecha(); return; }
    msg(naoAchou()); pinta();
  };

  // trava para adultos nos links das redes sociais: uma conta de vezes com 3 respostas; errou, espera 5 s e vem outra conta
  const ESPERA = 5000; let travadoAte = 0;
  const pergunta = () => {
    const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4), certa = a * b;
    return { texto: `${a} × ${b}`, certa, opcoes: [certa, certa + a, certa - b].sort(() => Math.random() - 0.5) };
  };
  function portao(url) {
    const velho = $('portao'); if (velho) velho.remove();
    const p = d.createElement('div'); p.id = 'portao'; d.body.appendChild(p);
    let relogio = null;
    const sai = () => { clearInterval(relogio); p.remove(); };
    const espera = () => {
      const conta = () => {
        const falta = Math.ceil((travadoAte - Date.now()) / 1000);
        if (falta <= 0) { clearInterval(relogio); mostra(); return; }
        p.innerHTML = `<div class="cartao"><p>Não é essa. Peça ajuda a um adulto.</p><p style="font-size:15px">Outra conta em ${falta}…</p><button class="bt cinza">Voltar</button></div>`;
        p.querySelector('button').onclick = sai;
      };
      conta(); relogio = setInterval(conta, 250);
    };
    const mostra = () => {
      if (Date.now() < travadoAte) { espera(); return; }
      const q = pergunta();
      p.innerHTML = `<div class="cartao"><p>Para adultos: quanto é ${q.texto}?</p>
        <div class="opcoes">${q.opcoes.map(n => `<button class="bt cinza" data-n="${n}">${n}</button>`).join('')}</div>
        <button class="bt cinza" data-n="">Voltar</button></div>`;
      p.querySelectorAll('button').forEach(b => { b.onclick = () => {
        if (b.dataset.n === '') { sai(); return; }
        if (+b.dataset.n === q.certa) { sai(); root.open(url, '_blank', 'noopener'); }
        else { travadoAte = Date.now() + ESPERA; espera(); }
      }; });
    };
    mostra();
  }

  // a compra caiu: avisa com festa, em qualquer tela
  let jaLiberado = Loja.liberado();
  Loja.aoMudar(() => {
    if (!tela.hidden) pinta();
    if (Loja.liberado() && !jaLiberado) {
      const v = d.createElement('div'); v.id = 'festa'; v.setAttribute('role', 'status');
      v.textContent = '🎉 Compra confirmada! O 7º mar e os modos Médio e Impossível estão liberados.';
      d.body.appendChild(v); setTimeout(() => v.remove(), 6000);
    }
    jaLiberado = Loja.liberado();
  });
  // voltou do Google: abre a loja de novo e diz o que aconteceu
  if (Loja.pronto) Loja.pronto.then(() => {
    const quer = intencao.tira();
    if (quer && Loja.email()) { abre(root.LojaTela.aoVoltar); depoisDeEntrar(quer); }
  });

  root.LojaTela = { abre, portao, aoVoltar: null };
})(window);
