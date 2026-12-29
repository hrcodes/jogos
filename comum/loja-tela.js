/* A janela da compra: entrar (Google ou e-mail e senha), pagar e "já comprei". A conta e o banco ficam em loja-conta.js.
 * O link do pagamento passa por uma trava para adultos (uma conta de vezes).
 *   const Tela = LojaTela.cria({ conta, jogo, titulo, liberou, aoFechar })
 * titulo e liberou podem ser funções. Na venda por item, Tela.compra(item) diz o que a pessoa quer levar.
 *   Tela.compra() e Tela.jaComprei() abrem a janela já no passo certo; Tela.minhaConta() mostra o e-mail e o Sair.
 * Cores: variáveis --lc-fundo, --lc-texto, --lc-botao, --lc-sombra e --lc-titulo (fonte), com padrão aqui. */
(function (root) {
  'use strict';
  const ESPERA = 5000;                                               // errou a conta: segundos até vir outra
  function pergunta(sorte = Math.random) {
    const a = 6 + Math.floor(sorte() * 4), b = 6 + Math.floor(sorte() * 4), certa = a * b, i = Math.floor(sorte() * 3), l = [certa + a, certa - b]; l.splice(i, 0, certa);
    return { texto: `${a} × ${b}`, certa, opcoes: l };
  }
  const CSS = `
.lc{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;padding:10px;background:#0009;touch-action:none;animation:lc-f .2s}
.lc[hidden],.lc [hidden]{display:none!important}
@keyframes lc-f{from{opacity:0}}@keyframes lc-s{from{opacity:0;transform:translateY(24px) scale(.95)}}
.lc-c{width:min(400px,94vw);max-height:96vh;max-height:96dvh;overflow:auto;touch-action:pan-y;overscroll-behavior:contain;padding:18px 20px;border-radius:24px;background:var(--lc-fundo,#f2eeff);color:var(--lc-texto,#2b2068);text-align:center;font:700 16px/1.35 inherit;box-shadow:0 8px 0 #0004,0 20px 50px #000a;animation:lc-s .3s cubic-bezier(.2,.9,.3,1.2)}
.lc h2{margin:0 0 4px;font:400 26px/1.1 var(--lc-titulo,system-ui)}.lc p{margin:6px 0}
.lc .lc-b{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin-top:9px;padding:6px 14px;border:0;border-radius:16px;background:var(--lc-botao,#ef3d78);color:#fff;font:400 19px/1.1 var(--lc-titulo,system-ui);box-shadow:0 5px 0 var(--lc-sombra,#9c1b4b);cursor:pointer}
.lc .lc-b.leve{background:#0001;color:inherit;box-shadow:0 5px 0 #0002}.lc .lc-b:active{transform:translateY(3px);box-shadow:0 2px 0 #0003}.lc .lc-b:disabled{opacity:.6;cursor:default}
.lc .lc-b:disabled::after{content:"";width:16px;height:16px;margin-left:10px;border:3px solid currentColor;border-right-color:#0000;border-radius:50%;animation:lc-g .7s linear infinite}@keyframes lc-g{to{transform:rotate(1turn)}}
.lc input{display:block;width:100%;min-height:46px;margin-top:8px;padding:8px 12px;border-radius:14px;border:2px solid #0003;font:700 17px system-ui,sans-serif;text-align:center;color:#222;background:#fff;user-select:text;-webkit-user-select:text}
.lc .lc-l{min-height:40px;padding:4px 10px;border:0;background:none;color:inherit;font:700 15px/1.2 inherit;text-decoration:underline;cursor:pointer}
.lc .lc-m{min-height:1.35em;font-size:15px}.lc .lc-q{font-size:13px;opacity:.8;overflow-wrap:anywhere}.lc .lc-o{display:flex;gap:8px}
.lc-festa{position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:60;width:max-content;max-width:90vw;padding:12px 20px;border-radius:18px;background:#18a88f;color:#fff;font:400 19px/1.25 var(--lc-titulo,system-ui);text-align:center;box-shadow:0 8px 24px #0008;animation:lc-f .3s}
@media (orientation:landscape) and (max-height:480px){.lc-c{width:min(560px,94vw);padding:12px 18px}.lc h2{font-size:22px}.lc .lc-b{min-height:44px;margin-top:7px}.lc .lc-d{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}.lc p{margin:3px 0}}
@media (prefers-reduced-motion:reduce){.lc,.lc-c,.lc-festa{animation:none}}`;
  const ERROS = { email: 'Confira o e-mail digitado.', curta: 'A senha precisa ter 6 ou mais letras ou números.', senha: 'E-mail ou senha não conferem.', existe: 'Esse e-mail já tem conta. Toque em Entrar.',
    naoexiste: 'Não achei conta com esse e-mail.', codigo: 'Código errado ou vencido.', erro: 'Não deu certo agora. Tente de novo.', venda_fechada: 'A venda abre em breve!', rede: 'Não deu para conferir agora. Tente de novo daqui a pouco.' };

  function cria({ conta, jogo, titulo, liberou, aoFechar = () => {} }) {
    const diz = x => typeof x === 'function' ? x() : x, d = root.document, css = d.createElement('style'); css.textContent = CSS; d.head.append(css);
    const tela = d.createElement('div'); tela.className = 'lc'; tela.hidden = true; tela.setAttribute('role', 'dialog'); tela.setAttribute('aria-modal', 'true'); tela.setAttribute('aria-label', diz(titulo));
    tela.innerHTML = `<div class="lc-c"><h2></h2>
      <div data-p="entrar"><p>Peça para um adulto entrar.</p><div class="lc-d"><button class="lc-b" data-f="google">Entrar com o Google</button><button class="lc-b leve" data-f="comEmail">Usar e-mail e senha</button></div></div>
      <div data-p="email"><div class="lc-d"><input name="email" type="email" inputmode="email" placeholder="Seu e-mail" autocomplete="email" autocapitalize="off" spellcheck="false" aria-label="Seu e-mail"><input name="senha" type="password" placeholder="Senha (6 ou mais)" autocomplete="current-password" aria-label="Senha"></div>
        <button class="lc-b" data-f="entrar">Entrar</button><button class="lc-l" data-f="criar">Criar conta</button><button class="lc-l" data-f="esqueci">Esqueci a senha</button></div>
      <div data-p="codigo"><p data-t="codigo"></p><input name="codigo" inputmode="numeric" autocomplete="one-time-code" placeholder="Código" aria-label="Código do e-mail" maxlength="10"><button class="lc-b" data-f="codigo">Confirmar</button></div>
      <div data-p="nova"><p>Escolha uma senha nova.</p><input name="nova" type="password" placeholder="Senha nova (6 ou mais)" autocomplete="new-password" aria-label="Senha nova"><button class="lc-b" data-f="nova">Salvar senha</button></div>
      <div data-p="pagar"><button class="lc-b" data-f="pagar"></button><p class="lc-q">Não gostou? Devolvemos em até 7 dias: hrogamesx@gmail.com</p></div>
      <div data-p="adulto"><p data-t="conta"></p><div class="lc-o"></div></div>
      <div data-p="espera"><p>Pague na aba do Mercado Pago e volte aqui. O jogo abre sozinho.</p></div>
      <div data-p="conta"></div>
      <p class="lc-m" role="status"></p><p class="lc-q lc-e"></p><button class="lc-l" data-f="sair">Sair da conta</button><button class="lc-l" data-f="fecha">Voltar</button></div>`;
    d.body.append(tela);
    const $ = s => tela.querySelector(s), campo = n => $(`[name=${n}]`), msg = t => { $('.lc-m').textContent = t || ''; };
    let passo = 'entrar', quer = 'compra', tipoCodigo = 'cadastro', relogio = 0, travadoAte = 0;

    function vai(p) {
      passo = p; root.clearTimeout(relogio);
      for (const e of tela.querySelectorAll('[data-p]')) e.hidden = e.dataset.p !== p;
      const e = conta.email(); $('h2').textContent = conta.liberado() && !conta.itens ? 'Jogo completo!' : quer === 'conta' ? 'Minha conta' : diz(titulo);
      $('[data-f=pagar]').textContent = `Pagar ${conta.preco()} (Pix ou cartão)`;
      $('.lc-e').textContent = e ? `Entrou como ${e}` : ''; $('[data-f=sair]').hidden = !e || p === 'adulto'; tela.hidden = false;
      const c = $(`[data-p=${p}] input`); if (c) c.focus();
    }
    const fecha = () => { root.clearTimeout(relogio); if (tela.hidden) return; tela.hidden = true; for (const c of tela.querySelectorAll('input')) if (c.name !== 'email') c.value = ''; aoFechar(conta.liberado()); };
    // o que a pessoa queria ao entrar: guardado porque o Google recarrega a página
    const CHAVE = jogo + '.intencao', intencao = { poe: v => { try { root.sessionStorage.setItem(CHAVE, v); } catch (e) { /* sem storage */ } }, tira: () => { try { const v = root.sessionStorage.getItem(CHAVE); root.sessionStorage.removeItem(CHAVE); return v; } catch (e) { return null; } } };
    const ocupado = async (nome, f) => { const b = $(`[data-f=${nome}]`); if (b.disabled) return; b.disabled = true; try { await f(); } finally { b.disabled = false; } };
    const naoAchou = () => `Não achamos compra em ${conta.email()}. Pagou com outro e-mail? Saia e entre com ele.`;

    async function entrou() {
      intencao.tira(); msg('Procurando sua compra…'); vai('conta');
      const tem = await conta.restaura();
      if (conta.itens && quer === 'restaura') { if (tela.hidden) return; vai('conta'); return msg(conta.falhou() ? ERROS.rede : tem ? 'Suas compras já estão no jogo.' : naoAchou()); }
      if (quer === 'conta') { if (tela.hidden) return; vai('conta'); return msg(conta.falhou() ? ERROS.rede : ''); }   // só queria entrar: não oferece compra
      if (tem) return fecha();
      if (!['aberta', 'fechada'].includes(conta.venda())) await conta.carregaVenda();
      if (tela.hidden) return; const v = conta.venda(); vai(v === 'aberta' ? 'pagar' : 'conta');
      msg(conta.falhou() ? ERROS.rede : quer === 'restaura' ? naoAchou() : { aberta: '', fechada: ERROS.venda_fechada }[v] ?? ERROS.rede);
    }
    const pedeCodigo = (tipo, texto) => { tipoCodigo = tipo; vai('codigo'); campo('codigo').value = ''; $('[data-t=codigo]').textContent = `Mandamos um código para ${campo('email').value.trim()}. ${texto}`; msg('Não achou? Olhe no spam.'); };
    const resposta = async (r, tipo, texto) => { if (r === 'ok') return entrou(); if (r === 'codigo' || r === 'confirmar') return pedeCodigo(tipo, texto); msg(ERROS[r] || ERROS.erro); };

    // trava para adultos: errou, espera uns segundos e vem outra conta
    function adulto(link) {
      const mostra = () => {
        vai('adulto'); const falta = Math.ceil((travadoAte - Date.now()) / 1000), o = $('.lc-o'); msg('');
        if (falta > 0) { o.replaceChildren(); $('[data-t=conta]').textContent = `Não é essa. Outra conta em ${falta}…`; relogio = root.setTimeout(mostra, 300); return; }
        const q = pergunta(); $('[data-t=conta]').textContent = `Para adultos: quanto é ${q.texto}?`;
        o.replaceChildren(...q.opcoes.map(n => { const b = d.createElement('button'); b.className = 'lc-b leve'; b.textContent = n; b.onclick = () => {
          if (n !== q.certa) { travadoAte = Date.now() + ESPERA; return mostra(); }
          const aba = root.open(link, '_blank'); if (aba) aba.opener = null; else { root.location.href = link; return; }   // aba bloqueada: vai na mesma
          vai('espera'); msg('Esperando o pagamento…'); conta.esperaPagamento().then(ok => { if (!ok && passo === 'espera' && !tela.hidden) { vai('pagar'); msg('Já pagou? Pode levar alguns minutos. Depois toque em "Já comprei".'); } });
        }; return b; }));
      };
      mostra();
    }
    const F = {
      fecha,
      google: () => ocupado('google', async () => { msg('Abrindo o Google…'); intencao.poe(conta.itens ? quer + '|' + conta.alvo() : quer); if (await conta.entraGoogle() !== 'ok') { intencao.tira(); msg(ERROS.erro); } }),
      comEmail: () => { msg(''); vai('email'); },
      entrar: () => ocupado('entrar', async () => resposta(await conta.entraSenha(campo('email').value, campo('senha').value), 'cadastro', 'Digite aqui para confirmar o e-mail.')),
      criar: () => ocupado('criar', async () => resposta(await conta.criaConta(campo('email').value, campo('senha').value), 'cadastro', 'Digite aqui para confirmar.')),
      esqueci: () => ocupado('esqueci', async () => resposta(await conta.esqueci(campo('email').value), 'senha', 'Com ele você escolhe uma senha nova.')),
      codigo: () => ocupado('codigo', async () => { const r = await conta.confirmaCodigo(campo('email').value, campo('codigo').value, tipoCodigo); if (r !== 'ok') return msg(ERROS[r] || ERROS.erro); msg(''); if (tipoCodigo === 'senha') vai('nova'); else await entrou(); }),
      nova: () => ocupado('nova', async () => resposta(await conta.novaSenha(campo('nova').value))),
      pagar: () => ocupado('pagar', async () => { msg('Preparando o pagamento…'); const r = await conta.linkPagamento(); if (tela.hidden) return; if (r.ja) return fecha(); if (r.link) return adulto(r.link); msg(ERROS[r.erro] || ERROS.erro); }),
      sair: () => ocupado('sair', async () => { await conta.sai(); root.location.reload(); }),        // recarrega para tirar a parte paga da memória
    };
    for (const b of tela.querySelectorAll('[data-f]')) b.onclick = () => F[b.dataset.f]();
    const ENTER = { email: 'entrar', senha: 'entrar', codigo: 'codigo', nova: 'nova' };
    for (const t of ['keydown', 'keyup']) tela.addEventListener(t, e => { e.stopPropagation(); if (t === 'keydown' && e.key === 'Escape') fecha(); if (t === 'keydown' && e.key === 'Enter' && ENTER[e.target.name]) { e.preventDefault(); F[ENTER[e.target.name]](); } });   // tecla no campo não vira comando do jogo

    let ja = conta.liberado();
    conta.aoMudar(() => {
      if (!conta.liberado() || ja || (conta.itens && !conta.alvo())) return; ja = true;
      const v = d.createElement('div'); v.className = 'lc-festa'; v.setAttribute('role', 'status'); v.textContent = diz(liberou); d.body.append(v); root.setTimeout(() => v.remove(), 6000);
      if (tela.hidden) aoFechar(true); else if (passo !== 'codigo' && passo !== 'nova') fecha();   // no meio da senha nova: fecha depois de salvar
    });
    const abre = (q, item) => { quer = q; msg(''); if (conta.itens) { conta.quer(item); ja = conta.liberado(); if (q === 'restaura') return conta.email() ? entrou() : vai('entrar'); } if (conta.liberado()) return vai('conta'); if (!conta.email()) return vai('entrar'); if (q === 'restaura') return entrou(); vai('pagar'); F.pagar(); };
    conta.pronto.then(() => { const [q, item] = (intencao.tira() || '').split('|'); if (q && conta.itens) { conta.quer(item); ja = conta.liberado(); } if (q && conta.email() && (!conta.liberado() || q === 'restaura' && conta.itens)) { quer = q; entrou(); } });   // voltou do Google
    // sem ninguém na conta, abre no passo de entrar; se o login salvo ainda estava sendo lido, troca quando ele chegar
    const minhaConta = () => { quer = 'conta'; msg(''); vai(conta.email() ? 'conta' : 'entrar'); if (!conta.email()) conta.pronto.then(() => { if (conta.email() && !tela.hidden && quer === 'conta' && passo === 'entrar') vai('conta'); }); };
    return { compra: item => abre('compra', item), jaComprei: () => abre('restaura'), minhaConta, aberta: () => !tela.hidden };
  }
  const api = { cria, pergunta };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LojaTela = api;
})(typeof window !== 'undefined' ? window : globalThis);
