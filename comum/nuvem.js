/* Progresso na nuvem: quem entrou na conta (comprou ou só fez login) continua de onde parou em qualquer aparelho.
 * Quem joga sem conta segue salvando só no navegador; ao entrar, o que tem aqui junta com o que está no Supabase.
 * Cada jogo diz o que guardar (le/poe) e como juntar dois progressos (junta: fica sempre o mais adiantado).
 * `tudo` vem da tabela acesso_total: para os e-mails de lá, todas as fases ficam abertas.
 * Sem rede ou sem conta, nada muda: o jogo funciona como antes. */
(function (root) {
  'use strict';
  const TABELA = 'progresso', ESPERA = 1500;

  function cria({ sb, jogo, le, poe, junta }) {
    let uid = null, tudo = false, timer = null, enviado = '', entrando = null, lido = false, lendo = false;
    const ouvintes = [];
    const avisa = () => ouvintes.forEach(f => { try { f(); } catch (e) { /* um ouvinte com erro não para os outros */ } });

    async function sobe() {
      clearTimeout(timer); timer = null;
      if (!uid) return;
      if (!lido) { if (!lendo) entrando = entra(uid); return entrando; }  // nunca sobe por cima de um progresso que não conseguiu ler: tenta ler de novo
      const dados = le(), texto = JSON.stringify(dados);
      if (texto === enviado) return;
      try {
        const { error } = await sb.from(TABELA).upsert({ user_id: uid, jogo, dados, atualizado_em: new Date().toISOString() });
        if (!error) enviado = texto;
      } catch (e) { /* sem rede: tenta na próxima mudança */ }
    }

    async function entra(id) {
      uid = id; enviado = ''; lido = false; lendo = true;
      let nuvem = {};
      try {
        const [p, a] = await Promise.all([
          sb.from(TABELA).select('dados').eq('jogo', jogo).maybeSingle(),
          sb.from('acesso_total').select('email').maybeSingle(),
        ]);
        if (uid !== id) return;                                       // saiu da conta no meio
        if (p.error) return;                                          // o banco não respondeu: não é o mesmo que "não tem progresso"
        nuvem = (p.data && p.data.dados) || {};
        tudo = !!a.data;
        lido = true;
      } catch (e) { return; }                                         // sem rede: fica com o do aparelho
      finally { if (uid === id) lendo = false; }
      const antes = JSON.stringify(le());
      poe(junta(le(), nuvem, tudo));
      await sobe();
      if (JSON.stringify(le()) !== antes || tudo) avisa();
    }

    const muda = sessao => {
      const id = sessao && sessao.user && sessao.user.id;
      if (!id) { uid = null; tudo = lido = lendo = false; return; }
      if (id !== uid) entrando = entra(id);
    };
    // fora do aviso do login: chamar o Supabase dentro dele pode travar o login
    sb.auth.onAuthStateChange((evento, sessao) => root.setTimeout(() => muda(sessao), 0));
    if (root.document) root.document.addEventListener('visibilitychange', () => { if (root.document.hidden ? timer : uid && !lido) sobe(); });

    return {
      mudou() { if (uid) { clearTimeout(timer); timer = root.setTimeout(sobe, ESPERA); } },
      aoMudar: f => ouvintes.push(f),
      tudo: () => tudo,
      conectado: () => !!uid && lido,
      pronto: () => entrando || Promise.resolve(),
      sobe,
    };
  }

  // juntas comuns: o maior número, e o melhor valor de cada chave de um objeto
  const maior = (a, b) => Math.max(Number(a) || 0, Number(b) || 0);
  const melhores = (a, b) => { const r = Object.assign({}, a || {}); for (const k in b || {}) r[k] = maior(r[k], b[k]); return r; };

  const api = { cria, maior, melhores };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Nuvem = api;
})(typeof window !== 'undefined' ? window : globalThis);
