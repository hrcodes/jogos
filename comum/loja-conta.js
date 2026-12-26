/* Conta e compra dos jogos do site (sem desenho; a tela é comum/loja-tela.js). Nasceu do loja-site.js do Batalha e do Barquinho;
 * jogo novo usa este, passando a configuração:
 *   LojaConta.cria({ jogo, tabela, aplica })
 *   jogo   = slug na tabela "jogos" do Supabase (projeto hro-games); tabela = <jogo>_fases
 *   aplica = função que recebe os dados que o banco mandou, junta no jogo e devolve true se deu certo
 * Jogo que vende por item (Cobra): LojaConta.cria({ jogo, tabela, itens: { precos, possui } })
 *   tabela = onde estão as chaves (item, chave) do que a pessoa comprou; precos = tabela dos preços; possui(chaves, alvo) = tem aquele item?
 *   quer(item) diz qual item está em jogo: daí em diante liberado(), preco() e o pagamento são dele. '' = qualquer compra.
 * A parte paga nunca está no site: o banco só entrega a tabela para quem está em <jogo>_compradores (RLS).
 * O pagamento é criado pela função pagamento-criar e confirmado pela pagamento-aviso (Mercado Pago). */
(function (root) {
  'use strict';
  const SUPABASE = 'https://iotgzveeenssugtpuftq.supabase.co';
  const CHAVE_PUBLICA = 'sb_publishable_KZzz3kE0qZ1Ar025V0-Dvg_qnzT78Dc';   // chave pública (feita para ficar no navegador)
  const DO_PAGAMENTO = ['collection_id', 'collection_status', 'payment_id', 'status', 'external_reference', 'payment_type', 'merchant_order_id', 'preference_id', 'site_id', 'processing_mode', 'merchant_account_id'];
  const limpaEmail = e => { const l = String(e || '').trim().toLowerCase(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(l) ? l : ''; };
  const real = v => 'R$\u00a0' + Number(v).toFixed(2).replace('.', ',');

  function cria({ jogo, tabela, aplica, itens = null }, biblioteca = root.supabase) {
    const sb = biblioteca.createClient(SUPABASE, CHAVE_PUBLICA, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'pkce' } });
    const GUARDADO = jogo + '.pago', ouvintes = [];                  // o que o banco mandou fica no aparelho: joga sem internet
    const guarda = {
      le: k => { try { return root.localStorage.getItem(k); } catch (e) { return null; } },
      poe: (k, v) => { try { root.localStorage.setItem(k, v); } catch (e) { /* sem storage */ } },
      tira: k => { try { root.localStorage.removeItem(k); } catch (e) { /* sem storage */ } },
    };
    let chaves = {}, precos = {}, alvo = '';                          // só na venda por item
    let liberado = false, falhou = false, venda = 'carregando', preco = '', email = '', esperando = null, conferido = false;
    const avisa = () => ouvintes.forEach(f => { try { f(liberado); } catch (e) { /* segue */ } });

    const abriu = () => !itens ? liberado : alvo ? !!itens.possui(chaves, alvo) : Object.keys(chaves).length > 0;

    const pede = async () => { try { const r = await (itens ? sb.from(tabela).select('item, chave') : sb.from(tabela).select('numero, dados').order('numero')); return r.error || !r.data ? null : r.data; } catch (e) { return null; } };
    // falhou = não deu para saber (rede, ou dado que não encaixa); é diferente de "não tem compra", que volta vazio
    async function busca() {
      if (itens) return buscaItens();
      if (liberado) return true;
      const l = await pede();
      if (liberado) return true;                                     // duas buscas ao mesmo tempo: a primeira já resolveu
      falhou = !l || (l.length > 0 && !aplica(l));
      if (falhou || !l.length) return false;
      liberado = true; guarda.poe(GUARDADO, JSON.stringify(l)); avisa();
      return true;
    }
    // o que sumiu do banco só sai do aparelho se houve devolução: login de outra conta ou erro nosso não tira nada de ninguém
    // (e só logo ao abrir, porque recarrega: no meio da partida fica para a próxima vez)
    async function buscaItens() {
      const l = await pede(); falhou = !l; if (!l) return abriu();
      const novas = Object.fromEntries(l.map(x => [x.item, x.chave])), sumiram = Object.keys(chaves).filter(k => !novas[k]); let tirou = false;
      if (sumiram.length) { tirou = !!root.Devolucao && root.performance.now() < 8000 && await root.Devolucao.houve({ sb, jogo }); if (!tirou) for (const k of sumiram) novas[k] = chaves[k]; }
      if (JSON.stringify(novas) !== JSON.stringify(chaves)) { chaves = novas; guarda.poe(GUARDADO, JSON.stringify(chaves)); avisa(); }
      if (tirou) root.Devolucao.mostra(() => root.location.reload());
      return abriu();
    }
    if (itens) { try { const s = JSON.parse(guarda.le(GUARDADO) || '{}'); if (s && typeof s === 'object' && !Array.isArray(s)) chaves = s; } catch (e) { /* estragado: busca de novo no banco */ } }
    else try { const salvo = JSON.parse(guarda.le(GUARDADO) || 'null'); if (Array.isArray(salvo) && salvo.length) liberado = !!aplica(salvo); } catch (e) { /* estragado: busca de novo no banco */ }

    // já abriu com o que estava no aparelho: guarda a versão atual do banco para a próxima vez
    async function atualiza() { const l = await pede(); if (l && l.length && email && guarda.le(GUARDADO)) guarda.poe(GUARDADO, JSON.stringify(l)); }
    async function confere() {
      try { const { data } = await sb.auth.getSession(); email = (data && data.session && data.session.user && data.session.user.email) || ''; } catch (e) { /* sem rede */ }
      if (email && (itens || !liberado)) await busca(); else if (email && !conferido) atualiza();
      conferido = true; avisa();
    }
    async function carregaVenda() {
      let r = null; try { r = await sb.from('jogos').select('preco, venda_aberta').eq('slug', jogo).maybeSingle(); } catch (e) { /* sem rede */ }
      if (itens && r && r.data) { const p = await sb.from(itens.precos).select('item, preco').then(x => x, () => ({})); if (p.data) precos = Object.fromEntries(p.data.map(x => [x.item, real(x.preco)])); else r = null; }
      if (r && r.data) { venda = r.data.venda_aberta ? 'aberta' : 'fechada'; preco = real(r.data.preco); } else venda = 'semrede';
      avisa();
    }
    // depois de pagar, o aviso do Mercado Pago pode levar alguns segundos (Pix, até a pessoa pagar): tenta por 5 minutos
    function esperaPagamento() {
      if (!esperando) esperando = (async () => { for (let i = 0; i < 75 && !abriu(); i++) { await new Promise(r => root.setTimeout(r, 4000)); await busca(); } esperando = null; return abriu(); })();
      return esperando;
    }

    const volta = () => root.location.href.split('#')[0].split('?')[0];
    const tenta = async f => { try { return await f(); } catch (e) { return 'erro'; } };
    sb.auth.onAuthStateChange((evento, sessao) => {
      email = (sessao && sessao.user && sessao.user.email) || '';
      root.setTimeout(() => { if (email && !abriu()) busca().then(avisa); else avisa(); }, 0);   // fora do aviso: chamar o Supabase dentro dele pode travar o login
    });
    // voltou para a aba do jogo depois de pagar em outra: confere na hora
    if (root.document) root.document.addEventListener('visibilitychange', () => { if (!root.document.hidden && email && !abriu()) busca(); });
    if (itens) alvo = (new root.URLSearchParams(root.location.search).get('external_reference') || '').split('|')[2] || '';   // pagou nesta mesma aba
    carregaVenda();
    const pronto = confere();                                        // termina quando o login (inclusive a volta do Google) já foi lido
    if (!liberado && /[?&](status|collection_status)=(approved|pending|in_process)\b/.test(root.location.search)) esperaPagamento();
    else pronto.then(() => { if (email && root.Devolucao && !itens) root.Devolucao.confere({ sb, jogo, tabela, liberado: () => liberado, limpa: () => guarda.tira(GUARDADO) }); });
    // a volta do Mercado Pago traz o e-mail no endereço: tira, para não ir junto se alguém copiar o link (o code do login fica)
    if (/[?&](external_reference|collection_id|preference_id)=/.test(root.location.search) && root.history) {
      const u = new URL(root.location.href); for (const k of DO_PAGAMENTO) u.searchParams.delete(k); root.history.replaceState(null, '', u.pathname + u.search + u.hash);
    }

    return {
      sb,                                            // o mesmo cliente salva o progresso na nuvem (comum/nuvem.js)
      itens: !!itens, quer: i => { alvo = i || ''; }, alvo: () => alvo, chave: i => chaves[i] || '', precoDe: i => precos[i] || '',
      liberado: abriu, falhou: () => falhou, venda: () => venda, preco: () => itens ? precos[alvo] || '' : preco, email: () => email, pronto, aoMudar: f => ouvintes.push(f), carregaVenda, esperaPagamento,
      async restaura() { await confere(); return abriu(); },
      entraGoogle: () => tenta(async () => (await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: volta() } })).error ? 'erro' : 'ok'),
      entraSenha: (e, senha) => tenta(async () => {
        const limpo = limpaEmail(e); if (!limpo) return 'email';
        const { data, error } = await sb.auth.signInWithPassword({ email: limpo, password: String(senha || '') });
        if (!error) { email = data.user.email; return 'ok'; }
        if (/confirm/i.test(error.message)) { await sb.auth.resend({ type: 'signup', email: limpo }); return 'confirmar'; }
        return /invalid/i.test(error.message) ? 'senha' : 'erro';
      }),
      criaConta: (e, senha) => tenta(async () => {
        const limpo = limpaEmail(e); if (!limpo) return 'email'; if (String(senha || '').length < 6) return 'curta';
        const { data, error } = await sb.auth.signUp({ email: limpo, password: String(senha), options: { emailRedirectTo: volta() } });
        if (error) return /registered|exists/i.test(error.message) ? 'existe' : 'erro';
        if (data && data.user && Array.isArray(data.user.identities) && !data.user.identities.length) return 'existe';
        if (data && data.session) { email = data.user.email; return 'ok'; }
        return 'codigo';
      }),
      // esqueci a senha: manda um código para o e-mail; com ele a pessoa entra e escolhe uma senha nova
      esqueci: e => tenta(async () => {
        const limpo = limpaEmail(e); if (!limpo) return 'email';
        const { error } = await sb.auth.signInWithOtp({ email: limpo, options: { shouldCreateUser: false } });
        return error ? (/not found|signups not allowed/i.test(error.message) ? 'naoexiste' : 'erro') : 'codigo';
      }),
      confirmaCodigo: (e, codigo, tipo) => tenta(async () => {
        const limpo = limpaEmail(e), token = String(codigo || '').replace(/\D/g, ''); if (!limpo || token.length < 6) return 'codigo';
        const { data, error } = await sb.auth.verifyOtp({ email: limpo, token, type: tipo === 'cadastro' ? 'signup' : 'email' });
        if (error) return 'codigo'; if (data && data.user) email = data.user.email; return 'ok';
      }),
      novaSenha: senha => tenta(async () => String(senha || '').length < 6 ? 'curta' : (await sb.auth.updateUser({ password: String(senha) })).error ? 'erro' : 'ok'),
      // sair: tira a conta e a parte paga deste aparelho (outra pessoa pode usar o mesmo celular). Quem chama recarrega a página
      async sai() { guarda.tira(GUARDADO); try { await sb.auth.signOut({ scope: 'local' }); } catch (e) { /* sem rede */ } email = ''; },
      // cria a cobrança e devolve { link } do Mercado Pago, { ja: true } se já comprou, ou { erro }
      async linkPagamento() {
        let r; try { r = await sb.functions.invoke('pagamento-criar', { body: itens ? { jogo, item: alvo } : { jogo } }); } catch (e) { return { erro: 'erro' }; }
        const { data, error } = r;
        if (data && data.ja_comprou) return await busca() ? { ja: true } : { erro: 'erro' };
        if (!error && data && /^https:\/\/([\w-]+\.)*mercadopago\.com(\.br)?\//.test(data.link || '')) return { link: data.link };
        let motivo = 'erro'; try { motivo = (await error.context.json()).erro || motivo; } catch (e) { /* sem corpo */ }
        return { erro: motivo };
      },
    };
  }
  const api = { cria, limpaEmail };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LojaConta = api;
})(typeof window !== 'undefined' ? window : globalThis);
