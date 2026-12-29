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
  // dupla: um celularzinho com a metade em que a pessoa jogou acesa e uma setinha nela (ideia do Helder).
  // Em pé, azul embaixo e vermelho em cima; deitado, azul à esquerda e vermelho à direita
  const LADOS = {
    embaixo: ['M36 34h28v17a5 5 0 0 1-5 5H41a5 5 0 0 1-5-5z', 'M92 45H74m7-7-7 7 7 7'], 'em cima': ['M36 30V13a5 5 0 0 1 5-5h18a5 5 0 0 1 5 5v17z', 'M92 19H74m7-7-7 7 7 7'],
    'à esquerda': ['M48 30v28H29a5 5 0 0 1-5-5V35a5 5 0 0 1 5-5z', 'M36 2v18m-7-7 7 7 7-7'], 'à direita': ['M52 30v28h19a5 5 0 0 0 5-5V35a5 5 0 0 0-5-5z', 'M64 2v18m-7-7 7 7 7-7'],
  };
  function celular(nome, deitado) {
    const onde = nome === 'Azul' ? (deitado ? 'à esquerda' : 'embaixo') : deitado ? 'à direita' : 'em cima', [metade, seta] = LADOS[onde];
    const corpo = deitado ? '<rect x="20" y="26" width="60" height="36" rx="9"/>' : '<rect x="32" y="2" width="36" height="60" rx="9"/>';
    return `<svg class="cel" viewBox="0 0 100 64" role="img" aria-label="jogou ${onde}"><g class="corpo">${corpo}</g><path class="metade" d="${metade}"/><path class="seta" d="${seta}"/></svg>`;
  }
  const api = { linha, resultado, celular };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Textos = api;
})(typeof window !== 'undefined' ? window : globalThis);
