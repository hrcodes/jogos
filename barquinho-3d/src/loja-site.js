/* Loja do site do Barquinho 3D: os mares 1 a 6 do Fácil são grátis. Uma compra única de R$ 4,90 pelo Mercado Pago (Pix ou cartão)
   libera o 7º mar (o do Kraken) e os modos Médio e Impossível, com os 7 mares cada.
   Funciona igual à do Batalha das Torres (batalha-das-torres/src/loja-site.js):
   - O arquivo do site (logica-site.js) não tem a parte paga: o 7º mar, os modos Médio e Impossível, os sorteios dos mapas e a força
     do Kraken ficam no Supabase (projeto hro-games, tabela barquinho_fases, número 7) e o banco só entrega para quem está em
     barquinho_compradores.
   - A pessoa entra com o Google ou com qualquer e-mail e senha; o pagamento é criado pela função pagamento-criar e
     confirmado pela pagamento-aviso. Trocou de celular: é só entrar com o mesmo e-mail.
   - A compra só aparece quando jogos.venda_aberta = true no banco (slug barquinho). Antes disso, o cartão diz que vem em breve. */
(function (root) {
  'use strict';
  const SUPABASE = 'https://iotgzveeenssugtpuftq.supabase.co';
  const CHAVE_PUBLICA = 'sb_publishable_KZzz3kE0qZ1Ar025V0-Dvg_qnzT78Dc';   // chave pública (feita para ficar no navegador)
  const JOGO = 'barquinho';
  const GRATIS = 6;                         // mares 1 a 6 do Fácil grátis; o 7º e os modos Médio e Impossível são pagos
  const PRECO_PADRAO = 'R$\u00a04,90';
  const CHAVE = 'barquinho.liberado';            // lembra que já liberou
  const GUARDADAS = 'barquinho.pago';             // a parte paga que o banco mandou para este aparelho

  if (root.Loja || root.Capacitor || !root.supabase || !root.Logica) return;   // app Android, ou faltou a biblioteca

  const L = root.Logica;
  const sb = root.supabase.createClient(SUPABASE, CHAVE_PUBLICA, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'pkce' } });
  const guarda = {
    le: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    poe: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem storage */ } },
  };
  let liberado = false, aberta = false, preco = '', email = '';
  const ouvintes = [];
  const avisa = () => ouvintes.forEach(f => { try { f(liberado); } catch (e) { /* segue */ } });
  const real = v => 'R$\u00a0' + Number(v).toFixed(2).replace('.', ',');

  // a parte paga vem do banco; se a pessoa ainda não comprou, o banco devolve lista vazia
  const completo = () => !L.FASES[GRATIS].bloqueada && Object.values(L.MODOS).every(m => !m.bloqueado);
  const aplica = lista => {
    for (const { numero, dados } of lista) {
      if (numero !== GRATIS + 1 || !dados || !dados.fase || !dados.kraken || !dados.modos || !dados.sementes) continue;
      L.FASES[GRATIS] = dados.fase; Object.assign(L.KRAKEN, dados.kraken);
      for (const m in dados.modos) if (L.MODOS[m]) { delete L.MODOS[m].bloqueado; Object.assign(L.MODOS[m], dados.modos[m]); }
      for (const m in dados.sementes) L.SEMENTES[m] = dados.sementes[m].slice();
    }
  };
  async function buscaFases() {
    const { data, error } = await sb.from('barquinho_fases').select('numero, dados').order('numero');
    if (error || !data || !data.length) return false;
    aplica(data); if (!completo()) return false;
    liberado = true; guarda.poe(CHAVE, '1'); guarda.poe(GUARDADAS, JSON.stringify(data)); avisa();
    return true;
  }
  // quem já comprou neste aparelho joga sem internet: as fases que o banco mandou ficam guardadas aqui
  try {
    const salvas = guarda.le(CHAVE) === '1' && JSON.parse(guarda.le(GUARDADAS) || 'null');
    if (Array.isArray(salvas) && salvas.length) { aplica(salvas); liberado = completo(); }
  } catch (e) { /* guardado estragado: busca de novo no banco */ }
  async function confere() {
    const { data } = await sb.auth.getSession();
    email = (data && data.session && data.session.user && data.session.user.email) || '';
    if (email && !liberado) await buscaFases();
    avisa();
  }
  async function carregaConfig() {
    const { data } = await sb.from('jogos').select('preco, venda_aberta').eq('slug', JOGO).maybeSingle();
    if (data) { aberta = !!data.venda_aberta; preco = real(data.preco); avisa(); }
  }
  // voltou do pagamento: o aviso do Mercado Pago pode levar alguns segundos; tenta por 2 minutos
  async function esperaPagamento() {
    for (let i = 0; i < 40 && !liberado; i++) { await new Promise(r => setTimeout(r, 3000)); await buscaFases(); }
    return liberado;
  }

  const esquece = () => { try { localStorage.removeItem(CHAVE); localStorage.removeItem(GUARDADAS); } catch (e) { /* sem storage */ } };
  const volta = () => root.location.href.split('#')[0].split('?')[0];
  const limpaEmail = e => { const l = String(e || '').trim().toLowerCase(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(l) ? l : ''; };
  root.Loja = {
    GRATIS,
    web: true,
    protegida: true,
    nativo: false,
    teste: false,
    liberado: () => liberado,
    travada: (f, modo = 'facil') => !liberado && (modo !== 'facil' || f >= GRATIS),   // pago: o 7º mar e os modos Médio e Impossível
    preco: () => preco || PRECO_PADRAO,
    aberta: () => aberta,
    email: () => email,
    cartao: () => (aberta || email
      ? { titulo: 'Derrote o Kraken!', texto: `O Kraken aterrorizou a Ilha dos Patos. Por ${preco || PRECO_PADRAO} você libera o 7º mar, onde o monstro espera, e os modos Médio e Impossível, com os 7 mares cada. Será que você vence o Kraken no Impossível? Pagamento único, sem anúncios, por Pix ou cartão. Não gostou? Devolvemos em até 7 dias: hrogamesx@gmail.com`, compra: true }
      : { titulo: 'Em breve!', texto: `O 7º mar e os modos Médio e Impossível abrem logo, com um pagamento único de ${preco || PRECO_PADRAO}. Enquanto isso, que tal bater o recorde de moedas nos ${GRATIS} primeiros mares?`, compra: false }),
    aoMudar: f => ouvintes.push(f),
    sb,                                             // o mesmo cliente salva o progresso na nuvem (comum/nuvem.js)
    async entraGoogle() {
      const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: volta() } });
      if (error) throw error;
    },
    // e-mail e senha (qualquer e-mail). O Supabase manda os códigos pelo Gmail do HRO Games X.
    async entraSenha(e, senha) {
      const limpo = limpaEmail(e);
      if (!limpo) return 'email';
      const { error } = await sb.auth.signInWithPassword({ email: limpo, password: String(senha || '') });
      if (!error) return 'ok';
      if (/confirm/i.test(error.message)) { await sb.auth.resend({ type: 'signup', email: limpo }); return 'confirmar'; }
      return /invalid/i.test(error.message) ? 'senha' : 'erro';
    },
    async criaConta(e, senha) {
      const limpo = limpaEmail(e);
      if (!limpo) return 'email';
      if (String(senha || '').length < 6) return 'curta';
      const { data, error } = await sb.auth.signUp({ email: limpo, password: String(senha), options: { emailRedirectTo: volta() } });
      if (error) return /registered|exists/i.test(error.message) ? 'existe' : 'erro';
      if (data && data.user && Array.isArray(data.user.identities) && !data.user.identities.length) return 'existe';
      return data && data.session ? 'ok' : 'codigo';
    },
    // esqueci a senha: manda um código para o e-mail; com ele a pessoa entra e escolhe uma senha nova
    async esqueci(e) {
      const limpo = limpaEmail(e);
      if (!limpo) return 'email';
      const { error } = await sb.auth.signInWithOtp({ email: limpo, options: { shouldCreateUser: false } });
      return error ? (/not found|signups not allowed/i.test(error.message) ? 'naoexiste' : 'erro') : 'codigo';
    },
    async confirmaCodigo(e, codigo, tipo) {
      const limpo = limpaEmail(e), token = String(codigo || '').replace(/\D/g, '');
      if (!limpo || token.length < 6) return 'codigo';
      const { error } = await sb.auth.verifyOtp({ email: limpo, token, type: tipo === 'cadastro' ? 'signup' : 'email' });
      return error ? 'codigo' : 'ok';
    },
    async novaSenha(senha) {
      if (String(senha || '').length < 6) return 'curta';
      const { error } = await sb.auth.updateUser({ password: String(senha) });
      return error ? 'erro' : 'ok';
    },
    // sair: tira a conta e as fases pagas deste aparelho (outra pessoa pode usar o mesmo celular)
    async sai() {
      await sb.auth.signOut();
      email = ''; liberado = false;
      esquece();
      avisa();
    },
    // cria a cobrança e devolve o link do Mercado Pago (o jogo abre atrás da trava para adultos)
    async linkPagamento() {
      const { data, error } = await sb.functions.invoke('pagamento-criar', { body: { jogo: JOGO } });
      if (data && data.ja_comprou) { await buscaFases(); return { ja: true }; }
      if (error || !data || !data.link) {
        let motivo = 'erro';
        try { motivo = (await error.context.json()).erro || motivo; } catch (e) { /* sem corpo */ }
        return { erro: motivo };
      }
      return { link: data.link };
    },
    esperaPagamento,
    async compra() { return 'site'; },
    async restaura() { await confere(); return liberado; },
  };

  sb.auth.onAuthStateChange((evento, sessao) => {
    email = (sessao && sessao.user && sessao.user.email) || '';
    if (email && !liberado) buscaFases(); else avisa();
  });
  carregaConfig();
  const devolucao = () => { if (email && root.Devolucao) root.Devolucao.confere({ sb, jogo: JOGO, tabela: 'barquinho_fases', liberado: () => liberado, limpa: esquece }); };
  root.Loja.pronto = confere();                     // termina quando o login (inclusive a volta do Google) já foi lido
  if (!liberado && /[?&](status|collection_status)=approved/.test(root.location.search)) esperaPagamento(); else root.Loja.pronto.then(devolucao);   // compra devolvida? (comum/devolucao.js)
})(window);
