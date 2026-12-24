/* A trava: as 10 primeiras fases são grátis; da 11 em diante, só com o jogo completo (uma compra só).
 * A parte paga não está no site: chega do banco para quem comprou (comum/loja-conta.js) e entra no jogo por TEMA.completa.
 * No computador de quem desenvolve, a parte paga pode vir pronta em window.PAGO (oficina/previa.mjs); ?trava mostra como fica no site. */
(function (root) {
  'use strict';
  const GRATIS = 10, PRECO = 'R$\u00a04,90', JOGO = 'monstros';
  const emCasa = l => !!l && ['localhost', '127.0.0.1', ''].includes(l.hostname) && !/[?&]trava\b/.test(l.search);
  const juntaLista = (TEMA, lista) => { const l = (lista || []).find(x => x && x.numero === 1); return !!l && TEMA.completa(l.dados); };
  function cria(TEMA, r = root) {
    const livre = emCasa(r.location) && !!r.PAGO && TEMA.completa(r.PAGO);
    const conta = !livre && r.LojaConta && r.supabase ? r.LojaConta.cria({ jogo: JOGO, tabela: 'monstros_fases', aplica: l => juntaLista(TEMA, l) }) : null;
    const liberado = () => livre || !!(conta && conta.liberado());
    return { GRATIS, conta, livre: () => livre, liberado, travada: f => f >= GRATIS && !liberado(), preco: () => (conta && conta.preco()) || PRECO,
      venda: () => conta ? conta.venda() : 'semrede' };          // 'carregando', 'aberta', 'fechada' ou 'semrede'
  }
  const api = { GRATIS, PRECO, JOGO, cria, juntaLista, emCasa };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Loja = cria(root.TEMA);
})(typeof window !== 'undefined' ? window : globalThis);
