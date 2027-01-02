// Status dos projetos, uma vez por dia (7h de SP), em status_projetos no Supabase.
// Diferente do painel antigo, não depende de uma lista fixa: pega os serviços do Railway e os sites do Netlify
// pelas APIs, e os jogos pela vitrine do site (site/base.js, servido em /site/base.js). Projeto novo entra sozinho; apagado sai sozinho.
const TEMPO = 10_000;
const HISTORICO = 14;
export const SITE = 'https://hrogamesx.com.br/';

const dataBR = (iso) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' }).format(new Date(iso));

export async function pingar(url, buscar) {
  const inicio = Date.now();
  try {
    const r = await buscar(url, { redirect: 'follow', signal: AbortSignal.timeout(TEMPO), headers: { 'User-Agent': 'hrogamesx-status' } });
    const ms = Date.now() - inicio;
    if (r.status === 404 || r.status === 410) {
      const corpo = (await r.text().catch(() => '')).slice(0, 20_000);
      if (new URL(url).hostname.endsWith('.netlify.app') || (/site not found/i.test(corpo) && /netlify/i.test(corpo)))
        return { fonte: 'site', estado: 'parado', texto: 'pausado ou apagado no Netlify (404 na página inicial)' };
      return { fonte: 'site', estado: 'sem_sinal', texto: `a página inicial respondeu ${r.status}` };
    }
    await r.body?.cancel?.().catch(() => {});
    if (r.status < 500) return { fonte: 'site', estado: 'online', texto: `respondeu ${r.status} em ${ms} ms` };
    return { fonte: 'site', estado: 'fora', texto: `respondeu ${r.status}` };
  } catch (e) {
    return { fonte: 'site', estado: 'fora', texto: e?.name === 'TimeoutError' ? 'não respondeu em 10 s' : 'não conectou' };
  }
}

/** O último deploy do Railway diz o estado. */
export function sinalRailway(dep) {
  if (!dep) return { sinal: { fonte: 'railway', estado: 'parado', texto: 'sem deploy' } };
  const em = dep.createdAt ?? null;
  switch (dep.status) {
    case 'SUCCESS': return { sinal: { fonte: 'railway', estado: 'online', texto: 'rodando', em } };
    case 'SLEEPING': return { sinal: { fonte: 'railway', estado: 'online', texto: 'dormindo, acorda sozinho', em } };
    case 'CRASHED': return { sinal: { fonte: 'railway', estado: 'fora', texto: 'caiu (crashed)', em } };
    case 'FAILED': return { sinal: { fonte: 'railway', estado: 'parado', texto: 'nada rodando', em }, aviso: `Railway: o último deploy, de ${dataBR(em)}, falhou` };
    case 'REMOVED': return { sinal: { fonte: 'railway', estado: 'parado', texto: 'nada rodando', em } };
    default: return { sinal: { fonte: 'railway', estado: 'sem_sinal', texto: `deploy ${String(dep.status).toLowerCase()}`, em } };
  }
}

export function juntar(sinais) {
  if (sinais.some((s) => s.estado === 'fora')) return 'fora';
  if (sinais.some((s) => s.fonte === 'site' && s.estado === 'parado')) return 'parado';
  if (sinais.some((s) => s.estado === 'online')) return 'online';
  if (sinais.some((s) => s.estado === 'parado')) return 'parado';
  return 'sem_sinal';
}

const QUERY = `query { projects { edges { node { id name services { edges { node { id name serviceInstances { edges { node {
  environmentId latestDeployment { status createdAt } domains { serviceDomains { domain } customDomains { domain } } } } } } } } } } } }`;

export async function projetosRailway(token, buscar) {
  const r = await buscar('https://backboard.railway.com/graphql/v2', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ query: QUERY }), signal: AbortSignal.timeout(TEMPO),
  });
  if (!r.ok) throw new Error(`Railway respondeu ${r.status}`);
  const c = await r.json();
  if (!c.data?.projects) throw new Error(`Railway não listou os projetos${c.errors?.[0]?.message ? `: ${c.errors[0].message}` : ''}`);
  const itens = [];
  for (const { node: p } of c.data.projects.edges) {
    for (const { node: s } of p.services.edges) {
      for (const { node: i } of s.serviceInstances.edges) {
        const d = i.domains?.customDomains?.[0]?.domain ?? i.domains?.serviceDomains?.[0]?.domain;
        itens.push({ id: `railway:${s.id}:${i.environmentId}`, nome: s.name, tipo: 'railway', grupo: p.name, url: d ? `https://${d}` : null, deploy: i.latestDeployment ?? null });
      }
    }
  }
  return itens;
}

export async function sitesNetlify(token, buscar) {
  const r = await buscar('https://api.netlify.com/api/v1/sites?filter=all&per_page=100', { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(TEMPO) });
  if (!r.ok) throw new Error(`Netlify respondeu ${r.status}`);
  return (await r.json()).map((s) => ({ id: `netlify:${s.id}`, nome: s.name, tipo: 'netlify', grupo: 'Netlify', url: s.ssl_url || s.url || null, deploy: s.published_deploy ?? null }));
}

/** Os jogos da vitrine: id e nome de cada um em site/base.js. */
export function jogosDaVitrine(js) {
  return [...js.matchAll(/\{\s*id:\s*'([a-z0-9-]+)',\s*nome:\s*'([^']+)'/g)].map(([, id, nome]) => ({ id, nome }));
}

export async function conferirProjetos(env, db, agora = new Date(), buscar = fetch) {
  const avisosGerais = [];
  const alvos = [{ id: 'site:hrogamesx', nome: 'Site dos jogos', tipo: 'site', grupo: 'HRO Games X', url: SITE }];
  let completo = true;
  if (env.RAILWAY_TOKEN) {
    try { alvos.push(...(await projetosRailway(env.RAILWAY_TOKEN, buscar))); } catch (e) { completo = false; avisosGerais.push(e.message); }
  } else avisosGerais.push('sem RAILWAY_TOKEN');
  if (env.NETLIFY_TOKEN) {
    try { alvos.push(...(await sitesNetlify(env.NETLIFY_TOKEN, buscar))); } catch (e) { completo = false; avisosGerais.push(e.message); }
  } else avisosGerais.push('sem NETLIFY_TOKEN');

  // jogos: lidos dos próprios arquivos do site, sem chamada externa
  const jogos = [];
  if (env.ASSETS) {
    try {
      const js = await (await env.ASSETS.fetch(new Request(`${SITE}site/base.js`))).text();
      for (const j of jogosDaVitrine(js)) {
        const r = await env.ASSETS.fetch(new Request(`${SITE}${j.id}/`));
        await r.body?.cancel?.().catch(() => {});
        jogos.push({ id: `jogo:${j.id}`, nome: j.nome, tipo: 'jogo', grupo: 'HRO Games X', url: `${SITE}${j.id}/`,
          sinais: [{ fonte: 'site', estado: r.status < 400 ? 'online' : 'fora', texto: r.status < 400 ? 'página publicada' : `página respondeu ${r.status}` }] });
      }
    } catch (e) { avisosGerais.push(`vitrine: ${e.message}`); }
  }

  const antes = new Map((await db.ler('status_projetos', 'select=id,visto_online_em,historico')).map((x) => [x.id, x]));
  const em = agora.toISOString();
  const linhas = [];
  const fila = [...alvos];
  const trabalhar = async () => {
    for (let a = fila.shift(); a; a = fila.shift()) {
      const sinais = [];
      const avisos = [];
      if (a.url) sinais.push(await pingar(a.url, buscar));
      if (a.tipo === 'railway') {
        const x = sinalRailway(a.deploy);
        sinais.push(x.sinal);
        if (x.aviso) avisos.push(x.aviso);
      }
      if (a.tipo === 'netlify' && a.deploy) sinais.push({ fonte: 'netlify', estado: a.deploy.state === 'ready' ? 'online' : 'sem_sinal', texto: `deploy ${a.deploy.state}`, em: a.deploy.created_at ?? null });
      linhas.push(linha(a, sinais, avisos));
    }
  };
  const linha = (a, sinais, avisos) => {
    const estado = juntar(sinais);
    const ant = antes.get(a.id);
    return { id: a.id, nome: a.nome, tipo: a.tipo, grupo: a.grupo, url: a.url, estado, sinais, avisos,
      visto_online_em: estado === 'online' ? em : (ant?.visto_online_em ?? null), conferido_em: em,
      historico: [...(ant?.historico ?? []), { em, estado }].slice(-HISTORICO) };
  };
  await Promise.all([trabalhar(), trabalhar(), trabalhar(), trabalhar(), trabalhar(), trabalhar()]);
  for (const j of jogos) linhas.push(linha(j, j.sinais, []));

  await db.gravar('status_projetos', linhas);
  // projeto que sumiu do Railway ou do Netlify sai da lista (só quando as duas listas vieram inteiras)
  if (completo && env.RAILWAY_TOKEN && env.NETLIFY_TOKEN) {
    const ficam = new Set(linhas.map((l) => l.id));
    const sair = [...antes.keys()].filter((id) => !ficam.has(id));
    if (sair.length) await db.apagar('status_projetos', `id=in.(${sair.map((s) => `"${s}"`).join(',')})`);
  }
  return { itens: linhas.length, avisos: avisosGerais };
}
