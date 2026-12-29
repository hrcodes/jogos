/* A compra do jogo completo. Fases 1 a 5 grátis; da 6 em diante e a bônus, pagamento único.
   A conta, o Mercado Pago e o "já comprei" são os mesmos dos outros jogos (Jogos/comum/loja-conta.js e loja-tela.js), que só a versão do
   site carrega (ferramentas/site.mjs). Lá as fases pagas também não vão: o banco as entrega a quem comprou, e completa() as põe no lugar.
   Sem esses arquivos (aqui na oficina), os botões avisam que a venda ainda não abriu e o modo de teste continua valendo. */
(function (g) {
  'use strict';
  const GRATIS = 5, PRECO = 'R$\u00a04,90', FECHADA = 'A venda abre em breve!', REDE = 'Conecte à internet e abra o jogo de novo.', ouvintes = [];
  // preço de lançamento, sem prazo: o Helder tira quando quiser (deixar os dois vazios)
  const LANCAMENTO = 'Preço de lançamento!', DEPOIS = 'R$\u00a09,90';
  function completa(d) {
    const C = g.CENAS, H = g.Historia; if (!d || !Array.isArray(d.cenas) || !d.historia || !d.cenas.length || !d.cenas.every(c => C[c.n] && C[c.n].id === c.id && c.props)) return false;
    for (const c of d.cenas) Object.assign(C[c.n], c); Object.assign(H.HISTORIA, d.historia); Object.assign(H.FALA, d.falas);
    (d.final || []).forEach(([t, p], i) => H.FINAL[i] && Object.assign(H.FINAL[i], { t, p })); for (const k of ['NARRA', 'RESUMO']) (d[k.toLowerCase()] || []).forEach((x, i) => { H[k][i] = x; }); if (d.secreto) Object.assign(H.SECRETO, { t: d.secreto[0], p: d.secreto[1] }); return true;
  }
  const conta = g.LojaConta && g.supabase ? g.LojaConta.cria({ jogo: 'ninja', tabela: 'ninja_fases', aplica: l => { const x = (l || []).find(x => x && x.numero === 1); return !!x && completa(x.dados); } }) : null;
  const tela = conta && g.LojaTela ? g.LojaTela.cria({ conta, jogo: 'ninja', titulo: 'Jogo completo + progresso salvo', liberou: 'Compra confirmada! A jornada inteira é sua.' }) : null;
  const liberado = () => !!conta && conta.liberado();
  if (conta) conta.aoMudar(() => ouvintes.forEach(f => f(liberado())));
  // devolvem '' quando a janela da loja abriu, ou o recado para mostrar
  const semLoja = () => g.NINJA_SITE ? REDE : FECHADA;            // no site, um script da loja que não carregou é falta de rede
  function compra() { if (!tela) return semLoja(); const v = conta.venda(); if (v === 'fechada') return FECHADA; if (v !== 'aberta') { conta.carregaVenda(); return v === 'semrede' ? REDE : 'Um instante…'; } tela.compra(); return ''; }
  function jaComprei() { if (!tela) return semLoja(); tela.jaComprei(); return ''; }
  // o progresso de quem entrou na conta vai para o banco e volta em qualquer aparelho (Jogos/comum/nuvem.js)
  // o progresso guardado aqui tem dono: se entra outra pessoa no mesmo aparelho, limpa() roda antes de juntar
  function progresso({ dono, limpa, ...o }) { if (!(conta && conta.sb && g.Nuvem)) return null; conta.sb.auth.onAuthStateChange((e, s) => { const id = s && s.user && s.user.id; if (!id) return; const era = dono(); if (era && era !== id) limpa(); if (era !== id) dono(id); }); return g.Nuvem.cria({ sb: conta.sb, jogo: 'ninja', ...o }); }
  const api = { progresso, GRATIS, LANCAMENTO, DEPOIS, site: !!g.NINJA_SITE || !!conta, completa, liberado, paga: n => n >= GRATIS && !liberado(), preco: () => (conta && conta.preco()) || PRECO, compra, jaComprei, minhaConta: () => tela && tela.minhaConta(), aoMudar: f => ouvintes.push(f) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.Loja = api;
})(typeof window !== 'undefined' ? window : globalThis);
