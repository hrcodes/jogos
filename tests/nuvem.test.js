// Progresso na nuvem (comum/nuvem.js): junta o do aparelho com o do Supabase, sempre o mais adiantado.
const test = require('node:test');
const assert = require('node:assert');
const N = require('../comum/nuvem.js');

function falso({ linha = null, total = false } = {}) {
  const gravados = [], ouvintes = [];
  const sb = {
    auth: { onAuthStateChange: f => ouvintes.push(f) },
    from: tabela => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: linha }) }), maybeSingle: async () => ({ data: tabela === 'acesso_total' && total ? { email: 'x' } : null }) }),
      upsert: async l => { gravados.push(l); return { error: null }; },
    }),
  };
  return { sb, gravados, entra: id => ouvintes.forEach(f => f('SIGNED_IN', { user: { id } })), sai: () => ouvintes.forEach(f => f('SIGNED_OUT', null)) };
}
const espera = () => new Promise(r => setTimeout(r, 20));

test('ao entrar, fica a fase mais adiantada entre o aparelho e a nuvem, e sobe o resultado', async () => {
  let local = { fase: 3 }; const f = falso({ linha: { dados: { fase: 7 } } });
  const n = N.cria({ sb: f.sb, jogo: 'teste', le: () => local, poe: d => { local = d; }, junta: (a, b, tudo) => ({ fase: tudo ? 99 : N.maior(a.fase, b.fase) }) });
  let avisou = 0; n.aoMudar(() => avisou++);
  f.entra('u1'); await espera(); await n.pronto();
  assert.deepStrictEqual(local, { fase: 7 });
  assert.equal(f.gravados.at(-1).user_id, 'u1'); assert.deepStrictEqual(f.gravados.at(-1).dados, { fase: 7 }); assert.equal(f.gravados.at(-1).jogo, 'teste');
  assert.equal(avisou, 1);
});

test('o aparelho mais adiantado não perde nada', async () => {
  let local = { fase: 9 }; const f = falso({ linha: { dados: { fase: 2 } } });
  const n = N.cria({ sb: f.sb, jogo: 't', le: () => local, poe: d => { local = d; }, junta: (a, b) => ({ fase: N.maior(a.fase, b.fase) }) });
  f.entra('u'); await espera(); await n.pronto();
  assert.equal(local.fase, 9); assert.equal(f.gravados.at(-1).dados.fase, 9);
});

test('e-mail com acesso total abre tudo', async () => {
  let local = { fase: 0 }; const f = falso({ total: true });
  const n = N.cria({ sb: f.sb, jogo: 't', le: () => local, poe: d => { local = d; }, junta: (a, b, tudo) => ({ fase: tudo ? 99 : N.maior(a.fase, b.fase) }) });
  f.entra('u'); await espera(); await n.pronto();
  assert.equal(local.fase, 99); assert.ok(n.tudo());
});

test('sem conta não sobe nada; mudança depois de entrar sobe uma vez só', async () => {
  let local = { fase: 1 }; const f = falso();
  const n = N.cria({ sb: f.sb, jogo: 't', le: () => local, poe: d => { local = d; }, junta: (a, b) => ({ fase: N.maior(a.fase, b.fase) }) });
  n.mudou(); await n.sobe(); assert.equal(f.gravados.length, 0);
  f.entra('u'); await espera(); await n.pronto(); const antes = f.gravados.length;
  await n.sobe(); assert.equal(f.gravados.length, antes, 'igual ao já enviado: não sobe de novo');
  local = { fase: 2 }; await n.sobe(); assert.equal(f.gravados.length, antes + 1);
  f.sai(); await espera(); local = { fase: 3 }; await n.sobe(); assert.equal(f.gravados.length, antes + 1);
});

test('melhores: o maior valor de cada chave', () => {
  assert.deepStrictEqual(N.melhores({ 1: 3, 2: 1 }, { 2: 2, 5: 1 }), { 1: 3, 2: 2, 5: 1 });
  assert.equal(N.maior('4', undefined), 4);
});

// o banco falhar não é o mesmo que "não tem progresso": subir por cima apagaria o da conta
for (const [como, falha] of [['devolve erro', async () => ({ data: null, error: { message: 'fora' } })], ['cai a rede', async () => { throw new Error('rede'); }]]) test('leitura que ' + como + ' não apaga o progresso da conta; na próxima mudança lê de novo e junta', async () => {
  let local = { fase: 0 }, ruim = true; const f = falso({ linha: { dados: { fase: 12 } } }), de = f.sb.from;
  f.sb.from = t => t === 'progresso' ? { ...de(t), select: () => ({ eq: () => ({ maybeSingle: () => ruim ? falha() : de(t).select().eq().maybeSingle() }) }) } : de(t);
  const n = N.cria({ sb: f.sb, jogo: 't', le: () => local, poe: d => { local = d; }, junta: (a, b) => ({ fase: N.maior(a.fase, b.fase) }) });
  f.entra('u'); await espera(); await n.pronto(); assert.equal(f.gravados.length, 0); assert.equal(n.conectado(), false);
  local = { fase: 1 }; await n.sobe(); assert.equal(f.gravados.length, 0, 'ainda sem ler: não grava');
  ruim = false; await n.sobe(); assert.equal(local.fase, 12); assert.equal(f.gravados.at(-1).dados.fase, 12); assert.ok(n.conectado());
});
