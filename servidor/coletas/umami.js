// Visitas e eventos dos jogos no Umami Cloud, pelo link de compartilhamento (grátis), um registro por dia fechado.
// Veio do painel antigo (apps/api/src/umami.ts): mesma leitura, agora gravando em umami_dias no Supabase.
import { limitesDia } from './banco.js';

const TEMPO = 15_000;

export function lerLink(link) {
  if (!link) return null;
  try {
    const u = new URL(link);
    const m = u.pathname.match(/^((?:\/[A-Za-z0-9_-]+)*?)\/share\/([A-Za-z0-9_-]+)/);
    if (u.protocol !== 'https:' || !m) return null;
    return { origem: u.origin + m[1], raiz: u.origin, id: m[2] };
  } catch {
    return null;
  }
}

const numero = (v) => (typeof v === 'number' ? v : v && typeof v === 'object' && 'value' in v ? Number(v.value) || 0 : 0);
const lista = (v) => (Array.isArray(v) ? v.map((x) => ({ nome: String(x?.x ?? ''), n: Number(x?.y) || 0 })).filter((x) => x.nome) : []);

export function clienteUmami(linkCompartilhado, buscar = fetch) {
  const link = lerLink(linkCompartilhado);
  let share = null;

  function bases() {
    const l = [];
    // no Umami Cloud a API do link fica em /analytics/us/api (achado em 30/12); as outras ficam de reserva
    if (/(^|\.)umami\.is$/.test(new URL(link.raiz).hostname)) l.push(`${link.raiz}/analytics/us/api`, `${link.raiz}/analytics/eu/api`);
    l.push(`${link.origem}/api`, 'https://api.umami.is/v1');
    return [...new Set(l)];
  }

  async function token(novo = false) {
    if (share && !novo) return share;
    const visto = [];
    for (const base of share && novo ? [share.base] : bases()) {
      let r;
      try {
        r = await buscar(`${base}/share/${link.id}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(TEMPO) });
      } catch {
        visto.push(`${base} sem rede`);
        continue;
      }
      if (r.ok) {
        const c = await r.json().catch(() => ({}));
        if (c.websiteId && c.token) return (share = { site: c.websiteId, token: c.token, base });
      }
      visto.push(`${base} ${r.status}`);
    }
    throw new Error(`o Umami não aceitou o link (${visto.join('; ')})`);
  }

  async function get(caminho, q, tentou = false) {
    const s = await token();
    const r = await buscar(`${s.base}/websites/${s.site}/${caminho}?${new URLSearchParams(q)}`, {
      headers: { 'x-umami-share-token': s.token, 'x-umami-share-context': '1', Accept: 'application/json' },
      signal: AbortSignal.timeout(TEMPO),
    });
    if ((r.status === 401 || r.status === 403) && !tentou) {
      await token(true);
      return get(caminho, q, true);
    }
    if (!r.ok) throw new Error(`o Umami respondeu ${r.status}`);
    return r.json();
  }
  const talvez = async (caminho, q) => {
    try {
      return lista(await get(caminho, q));
    } catch {
      return null;
    }
  };

  return {
    configurado: !!link,
    async dia(dia) {
      const { inicio, fim } = limitesDia(dia);
      const p = { startAt: inicio, endAt: fim };
      const stats = await get('stats', p);
      const paginas = (await talvez('metrics', { ...p, type: 'path' })) ?? (await talvez('metrics', { ...p, type: 'url' })) ?? [];
      const eventos = await talvez('metrics', { ...p, type: 'event' });
      return {
        dia,
        visitantes: numero(stats.visitors),
        visitas: numero(stats.visits),
        pageviews: numero(stats.pageviews),
        paginas,
        eventos: eventos ?? [],
        sem_eventos: eventos === null,
        origens: (await talvez('metrics', { ...p, type: 'referrer' })) ?? [],
        consultas: (await talvez('metrics', { ...p, type: 'query' })) ?? [],
      };
    },
  };
}
