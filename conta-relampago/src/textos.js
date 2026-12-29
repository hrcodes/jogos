/* O que o resultado diz: quem ganhou e cada conta do relatório. Sem tela, para dar para testar. */
(function (root) {
  'use strict';
  const L = typeof module !== 'undefined' && module.exports ? require('./logica.js') : root.Logica, D = typeof module !== 'undefined' && module.exports ? require('./desafio.js') : root.Desafio;
  // direto (texto do Helder): a conta que apareceu, o que a pessoa disse e, só se errou, a correção
  function linha({ q, disse }) {
    const ok = disse === q.ok, falou = disse === null ? '<p class="x">Tempo esgotado</p>' : `<p class="${ok ? 'v' : 'x'}">Você disse: <b>${disse ? 'CERTA' : 'ERRADA'}</b></p>`;
    const corrige = ok ? '' : !q.ok ? `<p class="v">${q.certo}</p>` : disse === null ? '' : '<p class="v">Estava <b>CERTA</b></p>';
    return `<li><strong>${q.disse}</strong>${falou}${corrige}</li>`;
  }
  const lado = r => ({ acertos: r.acertos, ds: Math.round(r.ms / 100) });
  // rs: um relatório por jogador; amigo: { acertos, ds } de quem desafiou. ganhou: 1 (você ou o azul), -1 ou 0
  function resultado({ modo, parou, rs, amigo }) {
    const a = lado(rs[0]);
    if (parou) return { titulo: 'Até aqui', recado: '', ganhou: 0 };
    if (modo === 'dois' || modo === 'desafio') {
      const b = modo === 'dois' ? lado(rs[1]) : amigo, ganhou = L.compara(a, b), justo = a.acertos === b.acertos && ganhou !== 0;   // decidido no tempo: mostra os décimos
      if (modo === 'dois') return { titulo: ['Vermelho venceu!', 'Empate!', 'Azul venceu!'][ganhou + 1], recado: justo ? 'Empate nos acertos: ganhou o mais rápido.' : '', ganhou, justo };
      return { titulo: ['Seu amigo venceu!', 'Empate!', 'Você venceu!'][ganhou + 1], recado: `Você: ${a.acertos} em ${D.tempo(a.ds, justo)}. Seu amigo: ${b.acertos} em ${D.tempo(b.ds, justo)}.`, ganhou, justo };
    }
    const r = rs[0];
    return { titulo: modo === 'treino' && !r.erros ? 'Aprendeu tudo!' : r.pctAcertos === 100 ? 'Perfeito!' : r.pctAcertos >= 80 ? 'Muito bom!' : 'Resultado', recado: `Tempo: ${D.tempo(a.ds)}`, ganhou: 0 };
  }
  const api = { linha, resultado };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Textos = api;
})(typeof window !== 'undefined' ? window : globalThis);
