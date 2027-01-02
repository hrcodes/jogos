// Coletas diárias no Worker (Umami, posts e vendas, status).  Rodar: node --test tests/coletas.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const mod = (m) => import(`../servidor/coletas/${m}.js`);

const resposta = (corpo, status = 200) => new Response(typeof corpo === 'string' ? corpo : JSON.stringify(corpo), { status });

/** Supabase de mentira: guarda as linhas por tabela, pela chave primária. */
function supabaseFalso(inicial = {}) {
  const tabelas = { coleta_execucoes: [], umami_dias: [], marketing_dias: [], status_projetos: [], pagamentos: [], nutri_dias: [], ...inicial };
  const chave = (t) => (['umami_dias', 'marketing_dias', 'nutri_dias'].includes(t) ? 'dia' : 'id');
  return {
    tabelas,
    async atender(url, op) {
      const u = new URL(url);
      const t = u.pathname.split('/').pop();
      if (op?.method === 'POST') {
        for (const l of JSON.parse(op.body)) {
          const i = tabelas[t].findIndex((x) => x[chave(t)] === l[chave(t)]);
          if (i >= 0) tabelas[t][i] = l; else tabelas[t].push(l);
        }
        return resposta('', 201);
      }
      if (op?.method === 'DELETE') return resposta('', 204);
      return resposta(tabelas[t]);
    },
  };
}

const ENV = { SUPABASE_HRO_URL: 'https://x.supabase.co', SUPABASE_HRO_KEY: 'k', UMAMI_SHARE_URL: 'https://cloud.umami.is/share/abc' };

function umamiFalso(chamadas) {
  return async (url) => {
    chamadas.push(url);
    if (url.includes('/share/abc')) return url.includes('/analytics/us/api') ? resposta({ websiteId: 'w', token: 't' }) : resposta('', 404);
    if (url.includes('/stats')) return resposta({ visitors: { value: 7 }, visits: 9, pageviews: 20 });
    if (url.includes('type=event')) return resposta([{ x: 'Torre: começou', y: 3 }]);
    return resposta([{ x: '/torre/', y: 5 }]);
  };
}

test('umami: lê o dia fechado pelo link de compartilhamento', async () => {
  const { clienteUmami } = await mod('umami');
  const c = clienteUmami(ENV.UMAMI_SHARE_URL, umamiFalso([]));
  const d = await c.dia('2026-12-31');
  assert.equal(d.visitantes, 7);
  assert.equal(d.visitas, 9);
  assert.deepEqual(d.eventos, [{ nome: 'Torre: começou', n: 3 }]);
  assert.equal(d.sem_eventos, false);
});

test('agenda: primeiro os dias do Umami que faltam, 4 por vez; depois o marketing; depois o status às 7h', async () => {
  const { rodarColetas } = await mod('agenda');
  const sb = supabaseFalso({ coleta_execucoes: [{ id: 'marketing', dia: '2027-01-01' }] });
  const umami = umamiFalso([]);
  const buscar = (url, op) => (url.startsWith('https://x.supabase.co') ? sb.atender(url, op) : umami(url, op));

  // 23h de 01/01 em SP: pega 4 dias do Umami por vez até completar 14
  const noite = new Date('2027-01-02T02:00:00Z');
  const r1 = await rodarColetas(ENV, noite, buscar);
  assert.equal(r1.feito, 'umami');
  assert.deepEqual(r1.dias, ['2026-12-31', '2026-12-30', '2026-12-29', '2026-12-28']);
  for (let i = 0; i < 3; i++) await rodarColetas(ENV, noite, buscar);
  assert.equal(sb.tabelas.umami_dias.length, 14);

  // o marketing de 01/01 já foi feito pelo painel antigo; o status roda (já passou das 7h)
  const r5 = await rodarColetas(ENV, noite, buscar);
  assert.equal(r5.feito, 'status');
  assert.equal((await rodarColetas(ENV, noite, buscar)).feito, null);

  // 0h10 de 02/01: o Umami de 01/01 e depois a foto do marketing de 01/01
  const madrugada = new Date('2027-01-02T03:10:00Z');
  assert.deepEqual((await rodarColetas(ENV, madrugada, buscar)).dias, ['2027-01-01']);
  const m = await rodarColetas(ENV, madrugada, buscar);
  assert.equal(m.feito, 'marketing');
  assert.equal(m.dia, '2027-01-01');
  // 0h10 não é hora do status
  assert.equal((await rodarColetas(ENV, madrugada, buscar)).feito, null);
});

test('status: acha os jogos na vitrine do site, sem lista fixa', async () => {
  const { jogosDaVitrine } = await mod('status');
  const js = fs.readFileSync(path.join(__dirname, '..', 'site', 'base.js'), 'utf8');
  const ids = jogosDaVitrine(js).map((j) => j.id);
  assert.ok(ids.includes('ninja-das-sombras'));
  assert.ok(ids.includes('conta-relampago'));
  assert.ok(ids.length >= 10);
});

test('status: Railway e Netlify pelas APIs, juntando com o ping', async () => {
  const { conferirProjetos, sinalRailway, juntar } = await mod('status');
  assert.equal(sinalRailway({ status: 'SUCCESS', createdAt: '2026-12-30T00:00:00Z' }).sinal.estado, 'online');
  assert.equal(sinalRailway({ status: 'CRASHED' }).sinal.estado, 'fora');
  assert.equal(juntar([{ fonte: 'site', estado: 'parado' }, { fonte: 'netlify', estado: 'online' }]), 'parado');

  const sb = supabaseFalso();
  const buscar = async (url, op) => {
    if (url.startsWith('https://x.supabase.co')) return sb.atender(url, op);
    if (url.includes('railway.com')) return resposta({ data: { projects: { edges: [{ node: { id: 'p', name: 'Placar', services: { edges: [{ node: { id: 's', name: 'placar', serviceInstances: { edges: [{ node: {
      environmentId: 'e', latestDeployment: { status: 'SUCCESS', createdAt: '2026-12-30T00:00:00Z' }, domains: { serviceDomains: [{ domain: 'placar.up.railway.app' }], customDomains: [] } } }] } } }] } } }] } } });
    if (url.includes('api.netlify.com')) return resposta([{ id: 'n', name: 'lookcep', ssl_url: 'https://lookcep.netlify.app', published_deploy: { state: 'ready' } }]);
    if (url.includes('lookcep')) return resposta('Not Found', 404);
    return resposta('ok');
  };
  const r = await conferirProjetos({ ...ENV, RAILWAY_TOKEN: 'r', NETLIFY_TOKEN: 'n' }, (await mod('banco')).banco(ENV, buscar), new Date('2027-01-02T10:00:00Z'), buscar);
  assert.equal(r.itens, 3);
  const por = Object.fromEntries(sb.tabelas.status_projetos.map((l) => [l.id, l.estado]));
  assert.equal(por['railway:s:e'], 'online');
  assert.equal(por['netlify:n'], 'parado');
  assert.equal(por['site:hrogamesx'], 'online');
});

test('nutrição: só metas, totais, refeições e itens; nada do perfil', async () => {
  const { agregarDia } = await mod('nutri');
  const d = agregarDia('2027-01-01', {
    profile: { email: 'x@y.z', name: 'Fulano', weightKg: 80, targets: { kcal: 2000, proteinG: 150, carbsG: 200, fatG: 60 } },
    totals: { kcalConsumed: 650, kcalBurned: 300, proteinG: 50, carbsG: 60, fatG: 20 },
    foodLogs: [{ mealType: 'lunch', createdAt: '2027-01-01T15:30:00Z', totals: { kcal: 650 }, items: [{ name: 'Arroz', qty: 100, unit: 'g', kcal: 130, proteinG: 2.5 }] }],
  });
  assert.deepEqual(d.metas, { kcal: 2000, proteina: 150, carbo: 200, gordura: 60 });
  assert.equal(d.consumido.kcal, 650);
  assert.equal(d.gasto_kcal, 300);
  assert.equal(d.lancamentos[0].hora, '12:30');
  assert.equal(d.lancamentos[0].itens[0].nome, 'Arroz');
  assert.ok(!JSON.stringify(d).includes('Fulano'));
});

test('agenda: nutrição de hora em hora, depois das outras coletas', async () => {
  const { rodarColetas } = await mod('agenda');
  const sb = supabaseFalso({ coleta_execucoes: [{ id: 'marketing', dia: '2027-01-01' }, { id: 'status', dia: '2027-01-01' }] });
  const env = { SUPABASE_HRO_URL: ENV.SUPABASE_HRO_URL, SUPABASE_HRO_KEY: 'k', FOCONUTRI_BASE_URL: 'https://foco.exemplo', FOCONUTRI_TOKEN: 't' };
  const buscar = (url, op) => (url.startsWith('https://x.supabase.co') ? sb.atender(url, op) : resposta({ foodLogs: [], totals: { kcalConsumed: 100 } }));
  const agora = new Date('2027-01-02T02:00:00Z');
  const r = await rodarColetas(env, agora, buscar);
  assert.equal(r.feito, 'nutri');
  assert.deepEqual(r.dias, ['2026-12-31', '2027-01-01']);
  assert.equal((await rodarColetas(env, new Date(agora.getTime() + 20 * 60_000), buscar)).feito, null);
});
