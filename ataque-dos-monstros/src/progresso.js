/* Até onde a pessoa chegou e para onde ela vai: sem desenho, para poder testar. `travada(f)` vem da loja.js. */
(function (root) {
  'use strict';
  const le = (salvo, total) => Math.min(total - 1, Math.max(0, parseInt(salvo, 10) || 0));
  const aoVencer = (f, max, total) => Math.min(total - 1, Math.max(max, f + 1));
  // o menu abre na última fase que dá para jogar, nunca numa trancada
  function inicial(max, travada) { let f = max; while (f > 0 && travada(f)) f--; return f; }
  // o que apresentar antes da fase, uma tela para cada
  const novidades = fase => [fase.chefe ? ['chefe', 'rei'] : fase.novo && ['monstro', fase.novo], fase.presente && ['presente', fase.presente], fase.evolui && ['evolui', fase.evolui]].filter(Boolean);
  // 'loja', 'apresenta' (tem novidade antes da fase), 'abertura' (historinha da fase 1) ou 'jogo'
  const destino = (f, fase, travada) => travada(f) ? 'loja' : f === 0 ? 'abertura' : novidades(fase).length ? 'apresenta' : 'jogo';
  // ensinar? entrando na fase, sempre que ela tem lição; tentando de novo, não; recomeçando, só se ainda estava na lição
  const ensina = (f, fase, como, naLicao) => como === 'entrar' ? f === 0 || !!fase.presente : como === 'recomecar' && !!naLicao;
  // a barra do chefão some junto com a partida
  const chefeVisivel = (J, inv) => J && J.estado === 'jogo' ? J.invs.find(v => inv[v.tipo].chefe) || null : null;
  // o que o botão do menu faz na fase escolhida
  const botao = (f, aberta, travada) => travada(f) ? 'loja' : aberta(f) ? 'joga' : 'falta';
  // todos os monstros que saem do armário na fase (os fantasminhas chamados por outros não contam), do mais antigo ao mais novo; o chefão por último
  const monstros = (fase, ordem) => fase.bichos || [...ordem, 'rei'].filter(m => fase.ondas.some(o => o[m]));
  const api = { le, aoVencer, inicial, destino, novidades, ensina, monstros, botao, chefeVisivel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Progresso = api;
})(typeof window !== 'undefined' ? window : globalThis);
