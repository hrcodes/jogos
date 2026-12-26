/* Compra devolvida (estorno ou contestação): o jogo volta a ter cadeado e a pessoa fica sabendo. Igual nos três jogos pagos.
 *   Devolucao.confere({ sb, jogo, tabela, liberado, limpa })   chamada uma vez, ao abrir, com a pessoa logada
 * Jogo que vende por item usa só houve() e mostra(), de dentro do loja-conta.js.
 * Só tira a parte paga do aparelho se o banco responder, sem erro, que não há compra E que houve devolução:
 * queda de internet ou login vencido nunca fecham o jogo de quem pagou. */
(function (root) {
  'use strict';
  const devolvido = p => p.status === 'refunded' || (p.status === 'charged_back' && p.detalhe !== 'reimbursed');
  function mostra(depois = () => {}, d = root.document) {
    const j = d.createElement('dialog'); j.setAttribute('aria-label', 'Compra devolvida');
    j.style.cssText = 'width:min(360px,88vw);padding:22px;border:0;border-radius:22px;background:#fff;color:#22304a;text-align:center;font:600 17px/1.4 system-ui,sans-serif;box-shadow:0 20px 60px #0009';
    j.innerHTML = '<p style="margin:0 0 6px;font-size:22px">Que pena que você não gostou!</p><p style="margin:0 0 16px">Sua compra foi devolvida. Se quiser voltar, é só comprar de novo.</p><button style="min-height:48px;padding:8px 30px;border:0;border-radius:16px;background:#2b6de0;color:#fff;font:inherit;cursor:pointer">Entendi</button>';
    for (const t of ['keydown', 'keyup', 'pointerdown', 'click']) j.addEventListener(t, e => e.stopPropagation());   // não vira comando do jogo
    j.querySelector('button').onclick = () => j.close(); j.addEventListener('close', () => { j.remove(); depois(); });
    d.body.append(j); j.showModal();
  }
  // alguma compra deste jogo foi devolvida? sem resposta do banco, não
  async function houve({ sb, jogo }) { try { const p = await sb.from('pagamentos').select('jogo, status, detalhe').eq('jogo', jogo); return !p.error && !!p.data && p.data.some(devolvido); } catch (e) { return false; } }
  async function confere({ sb, jogo, tabela, liberado, limpa }, mostrar = mostra) {
    const CHAVE = jogo + '.devolucao-vista', g = root.localStorage;
    try {
      const f = await sb.from(tabela).select('numero').limit(1);
      if (f.error || !f.data) return 'erro';
      if (f.data.length) { g.removeItem(CHAVE); return 'comprou'; }
      const p = await sb.from('pagamentos').select('jogo, status, detalhe').eq('jogo', jogo);
      if (p.error || !p.data) return 'erro';
      if (!p.data.some(devolvido)) return 'nada';
      if (liberado()) {                                   // logo ao abrir recarrega já com os cadeados; se demorou, fica para a próxima vez (não corta a partida)
        g.removeItem(CHAVE); limpa(); if (root.performance.now() < 8000) root.location.reload(); return 'tirou';
      }
      if (g.getItem(CHAVE)) return 'visto';
      g.setItem(CHAVE, '1'); mostrar(); return 'avisou';
    } catch (e) { return 'erro'; }
  }
  const api = { confere, devolvido, houve, mostra };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Devolucao = api;
})(typeof window !== 'undefined' ? window : globalThis);
