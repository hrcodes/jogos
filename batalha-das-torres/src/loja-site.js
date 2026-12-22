/* Loja do site (versão protegida): fases 1 a 11 grátis; da 12 à 100, compra única pelo Mercado Pago (Pix ou cartão).
   - O arquivo do site (logica-site.js) nem tem as fases pagas: elas ficam no Supabase (projeto hro-games, tabela
     batalha_fases) e o banco só entrega para quem está em batalha_compradores (regra de acesso no próprio banco).
   - A pessoa entra com o Google ou com um link mandado ao e-mail dela; o pagamento é criado pela função
     pagamento-criar e confirmado pela pagamento-aviso (aviso do Mercado Pago). Reinstalou ou trocou de celular:
     é só entrar com o mesmo e-mail.
   - A compra só aparece quando jogos.venda_aberta = true no banco. Antes disso, o cartão diz que vem em breve.
   No app Android este arquivo não entra (monta-www tira); se entrar, não faz nada (já existe window.Loja). */
(function (root) {
  'use strict';
  const SUPABASE = 'https://iotgzveeenssugtpuftq.supabase.co';
  const CHAVE_PUBLICA = 'sb_publishable_KZzz3kE0qZ1Ar025V0-Dvg_qnzT78Dc';   // chave pública (feita para ficar no navegador)
  const JOGO = 'batalha';
  const GRATIS = 11;
  const PRECO_PADRAO = 'R$ 4,90';
  const CHAVE = 'torrinhas.liberado';            // a mesma do app: lembra que já liberou
  const GUARDADAS = 'batalha.fases';             // fases pagas que o banco mandou para este aparelho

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
  const real = v => 'R$ ' + Number(v).toFixed(2).replace('.', ',');

  // as fases pagas vêm do banco; se a pessoa ainda não comprou, o banco devolve lista vazia
  const aplica = lista => { for (const { numero, dados } of lista) if (numero > GRATIS && numero <= L.FASES.length) L.FASES[numero - 1] = dados; };
  async function buscaFases() {
    const { data, error } = await sb.from('batalha_fases').select('numero, dados').order('numero');
    if (error || !data || !data.length) return false;
    aplica(data);
    liberado = true; guarda.poe(CHAVE, '1'); guarda.poe(GUARDADAS, JSON.stringify(data)); avisa();
    return true;
  }
  // quem já comprou neste aparelho joga sem internet: as fases que o banco mandou ficam guardadas aqui
  try {
    const salvas = guarda.le(CHAVE) === '1' && JSON.parse(guarda.le(GUARDADAS) || 'null');
    if (Array.isArray(salvas) && salvas.length) { aplica(salvas); liberado = true; }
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

  const volta = () => root.location.href.split('#')[0].split('?')[0];
  root.Loja = {
    GRATIS,
    web: true,
    protegida: true,
    nativo: false,
    teste: false,
    liberado: () => liberado,
    travada: f => !liberado && f >= GRATIS,
    preco: () => preco || PRECO_PADRAO,
    aberta: () => aberta,
    email: () => email,
    cartao: () => (aberta || email
      ? { titulo: 'A aventura continua!', texto: `Você jogou as ${GRATIS} primeiras fases de graça. Para liberar o jogo todo, até a fase 100, é um pagamento só de ${preco || PRECO_PADRAO}, por Pix ou cartão. Sem anúncios.`, compra: true }
      : { titulo: 'Em breve!', texto: `As fases 12 a 100 chegam logo, com um pagamento único de ${preco || PRECO_PADRAO}. Enquanto isso, que tal bater o recorde de estrelas nas ${GRATIS} primeiras?`, compra: false }),
    aoMudar: f => ouvintes.push(f),
    async entraGoogle() {
      const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: volta() } });
      if (error) throw error;
    },
    async entraEmail(e) {
      const limpo = String(e || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpo)) return 'email';
      const { error } = await sb.auth.signInWithOtp({ email: limpo, options: { emailRedirectTo: volta(), shouldCreateUser: true } });
      return error ? 'erro' : 'enviado';
    },
    async sai() { await sb.auth.signOut(); email = ''; avisa(); },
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
  carregaConfig(); confere();
  if (/[?&](status|collection_status)=approved/.test(root.location.search)) esperaPagamento();
})(window);
