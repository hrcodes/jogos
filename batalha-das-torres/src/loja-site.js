/* Loja do site: fases 1 a 11 grátis; da 12 em diante, um pagamento único libera o jogo todo (igual ao app da Play).
   Como funciona (sem servidor, por enquanto):
   1. A pessoa paga pelo link do Mercado Pago (Pix ou cartão), atrás da trava para adultos.
   2. Manda o comprovante no WhatsApp e recebe um código (HRO-XXXX-XXXX), gerado com ferramentas/codigos.mjs.
   3. Digita o código aqui; o jogo confere o resumo (SHA-256) dele com a lista de codigos.js e libera.
   A trava só liga com o link de pagamento preenchido E pelo menos um código na lista; sem isso, o site fica todo grátis.
   No app Android esse arquivo nem entra (monta-www tira); se entrar, ele não faz nada (já existe window.Loja).
   Trava de site é burlável por quem entende de navegador. Para R$ 4,90, o risco está aceito. */
(function (root) {
  'use strict';
  const PAGAMENTO = '';                      // link de pagamento do Mercado Pago (preencher quando o Helder criar)
  const PRECO = 'R$ 4,90';
  const CONTATO = 'https://wa.me/5515991641573?text=' + encodeURIComponent('Oi! Paguei o desbloqueio do Batalha das Torres. Segue o comprovante.');
  const GRATIS = 11;
  const CHAVE = 'torrinhas.liberado';        // a mesma chave do app

  const normaliza = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const codigos = () => (root.CODIGOS_BATALHA || []);
  async function resumo(c) {
    const dados = new TextEncoder().encode('hro:' + normaliza(c));
    const h = await root.crypto.subtle.digest('SHA-256', dados);
    return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  async function confere(c) {
    if (normaliza(c).length < 8 || !(root.crypto && root.crypto.subtle)) return false;
    return codigos().includes(await resumo(c));
  }

  const ligada = () => !!PAGAMENTO && codigos().length > 0;
  if (root.Loja || root.Capacitor) return;                   // app Android: a loja é a da Play
  const api = { normaliza, resumo, confere, PAGAMENTO, PRECO, CONTATO, GRATIS };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }   // testes no Node
  if (!ligada()) return;                                     // sem link ou sem códigos: o site continua todo grátis

  const guarda = {
    le: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    poe: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem storage */ } },
  };
  let liberado = guarda.le(CHAVE) === '1';
  const ouvintes = [];
  const avisa = () => ouvintes.forEach(f => { try { f(liberado); } catch (e) { /* segue */ } });

  root.Loja = {
    GRATIS,
    web: true,
    nativo: false,
    teste: false,
    liberado: () => liberado,
    travada: f => !liberado && f >= GRATIS,
    preco: () => PRECO,
    pagamento: PAGAMENTO,
    contato: CONTATO,
    cartao: () => ({ titulo: 'A aventura continua!', texto: `Você jogou as ${GRATIS} primeiras fases de graça. Para liberar o jogo todo, até a fase 100, é um pagamento só de ${PRECO}, por Pix ou cartão. Sem anúncios.`, compra: true }),
    aoMudar: f => ouvintes.push(f),
    async usaCodigo(c) {
      if (!(await confere(c))) return false;
      liberado = true; guarda.poe(CHAVE, '1'); avisa();
      return true;
    },
    async compra() { return 'site'; },      // o jogo abre o link de pagamento atrás da trava para adultos
    async restaura() { return liberado; },
  };
})(typeof window !== 'undefined' ? window : globalThis);
