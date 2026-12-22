/* Loja do app Android: fases 1 a 11 grátis (o Jardim e a entrada das Terras Geladas); uma compra única libera o resto.
   Só entra no app (scripts/monta-www.js); no site, window.Loja não existe e o jogo fica todo liberado.
   Compra pelo Google Play Billing via @capgo/native-purchases, que já confirma (acknowledge) a compra.
   Edição de teste (window.EDICAO.ateFase, ver monta-www): sem compra, joga até a fase 90 e o resto espera a versão da loja. */
(function () {
  'use strict';
  const PRODUTO = 'jogo_completo';          // id do produto "gerenciado" criado no Play Console
  const GRATIS = 11;                         // fases grátis: o Jardim e a primeira das Terras Geladas (dá vontade de continuar)
  const CHAVE = 'torrinhas.liberado';
  const PRECO = 'R$ 4,90';                   // preço do produto no Play Console; o texto usa o da Play quando ela responde
  const E = window.EDICAO || {};
  const ATE = E.ateFase > 0 ? E.ateFase : 0; // edição de teste: até a fase ATE (contando de 1), sem compra
  const guarda = {
    le: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    poe: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem storage */ } },
  };
  const cap = window.Capacitor;
  const nativo = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const plugin = nativo && !ATE ? (cap.registerPlugin ? cap.registerPlugin('NativePurchases') : cap.Plugins && cap.Plugins.NativePurchases) : null;

  let liberado = guarda.le(CHAVE) === '1';
  let preco = '';
  const ouvintes = [];
  const avisa = () => ouvintes.forEach(f => { try { f(liberado); } catch (e) { /* segue */ } });
  const libera = () => { if (!liberado) { liberado = true; guarda.poe(CHAVE, '1'); avisa(); } };
  const valida = t => t && t.productIdentifier === PRODUTO && (t.purchaseState === undefined || t.purchaseState === 'PURCHASED' || t.purchaseState === '1');

  async function confereCompras() {        // reinstalou ou trocou de aparelho: a compra volta sozinha
    if (!plugin) return;
    try {
      const { purchases } = await plugin.getPurchases({ productType: 'inapp' });
      if ((purchases || []).some(valida)) libera();
    } catch (e) { /* sem rede: vale o que estiver salvo */ }
  }
  async function carregaPreco() {
    if (!plugin) return;
    try {
      const { products } = await plugin.getProducts({ productIdentifiers: [PRODUTO], productType: 'inapp' });
      const p = (products || [])[0]; if (p && p.priceString) { preco = p.priceString; avisa(); }
    } catch (e) { /* sem rede: botão aparece sem preço */ }
  }

  window.Loja = {
    GRATIS,
    nativo,
    liberado: () => liberado,
    teste: !!ATE,
    travada: f => (ATE ? f >= ATE : !liberado && f >= GRATIS),
    preco: () => preco,
    cartao: () => (ATE
      ? { titulo: 'Fim do teste!', texto: `O teste vai até a fase ${ATE}. As fases ${ATE + 1} a 100 chegam na versão completa do jogo, pela Play Store.`, compra: false }
      : { titulo: 'A aventura continua!', texto: `É uma cobrança só de ${preco || PRECO} para liberar o jogo todo, até a fase 100. Paga uma vez, sem anúncios.`, compra: true }),
    aoMudar: f => ouvintes.push(f),
    async compra() {
      if (!plugin) throw new Error('Compra só funciona no app instalado pela Play Store.');
      let t;
      try { t = await plugin.purchaseProduct({ productIdentifier: PRODUTO, productType: 'inapp' }); }
      catch (e) {
        if (e && e.code === 'PURCHASE_PENDING') return 'pendente';      // pagamento ainda não caiu: libera quando o Google confirmar
        throw e;
      }
      if (valida(t)) libera();
      return liberado ? 'ok' : 'nada';
    },
    async restaura() {
      if (!plugin) return false;
      try { await plugin.restorePurchases(); } catch (e) { /* segue para a consulta */ }
      await confereCompras();
      return liberado;
    },
  };

  confereCompras(); carregaPreco();
  // pagamento pendente pode cair com o app em segundo plano: confere de novo quando a pessoa volta
  if (plugin) document.addEventListener('visibilitychange', () => { if (!document.hidden && !liberado) confereCompras(); });
})();
