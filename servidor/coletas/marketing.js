// Foto diária dos posts (YouTube e Instagram) e das vendas do dia, em marketing_dias no Supabase.
// Veio do painel antigo (apps/api/src/marketing.ts). Os números dos posts são acumulados: o que um post fez
// num dia é a diferença entre duas fotos seguidas.
import { limitesDia } from './banco.js';
import { baseGraph } from '../robo/robo.js';

export const CANAL_YOUTUBE = '@HROGAMESX';
const TEMPO = 15_000;
/** Cada post pede uma chamada de números; o Worker grátis aceita 50 chamadas por vez. */
export const POSTS_INSTAGRAM = 25;

async function pegar(buscar, url, headers = {}) {
  const r = await buscar(url, { headers, signal: AbortSignal.timeout(TEMPO) });
  if (!r.ok) throw new Error(`${new URL(url).hostname} respondeu ${r.status}`);
  return r;
}
const ent = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

export function lerFeedYoutube(xml) {
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
    .map(([, e]) => {
      const id = e.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1] ?? '';
      return {
        rede: 'youtube', id,
        titulo: ent(e.match(/<title>([^<]*)<\/title>/)?.[1] ?? ''),
        link: `https://youtu.be/${id}`,
        publicado: e.match(/<published>([^<]+)<\/published>/)?.[1] ?? null,
        views: Number(e.match(/<media:statistics views="(\d+)"/)?.[1] ?? 0),
        curtidas: Number(e.match(/<media:starRating count="(\d+)"/)?.[1] ?? 0),
        comentarios: null,
      };
    })
    .filter((p) => p.id);
}

export function fontesMarketing(env, db, buscar = fetch) {
  async function youtube() {
    let canal = env.YOUTUBE_CANAL_ID;
    if (!canal) {
      const html = await (await pegar(buscar, `https://www.youtube.com/${CANAL_YOUTUBE}`, { 'Accept-Language': 'pt-BR' })).text();
      canal = html.match(/"(?:externalId|channelId)":"(UC[\w-]{22})"/)?.[1];
      if (!canal) throw new Error('não achei o id do canal do YouTube');
    }
    return lerFeedYoutube(await (await pegar(buscar, `https://www.youtube.com/feeds/videos.xml?channel_id=${canal}`)).text());
  }

  async function instagram() {
    const token = env.INSTAGRAM_TOKEN || env.IG_TOKEN;
    const h = { Authorization: `Bearer ${token}` };
    const base = baseGraph(env.IG_CONTA_ID);
    const campos = 'id,caption,permalink,timestamp,like_count,comments_count';
    const r = await (await pegar(buscar, `${base}/${env.IG_CONTA_ID || 'me'}/media?fields=${campos}&limit=${POSTS_INSTAGRAM}`, h)).json();
    const posts = [];
    for (const m of (r.data ?? []).slice(0, POSTS_INSTAGRAM)) {
      const p = {
        rede: 'instagram', id: m.id,
        titulo: (m.caption ?? '').split('\n')[0].slice(0, 80),
        link: m.permalink ?? '', publicado: m.timestamp ?? null,
        views: 0, alcance: null, curtidas: m.like_count ?? 0, comentarios: m.comments_count ?? 0, salvos: null, compartilhamentos: null,
      };
      try {
        const ins = await (await pegar(buscar, `${base}/${m.id}/insights?metric=views,reach,saved,shares`, h)).json();
        const v = (n) => {
          const d = ins.data?.find((x) => x.name === n);
          return d ? Number(d.total_value?.value ?? d.values?.[0]?.value ?? 0) : null;
        };
        p.views = v('views') ?? 0;
        p.alcance = v('reach');
        p.salvos = v('saved');
        p.compartilhamentos = v('shares');
      } catch {
        /* post novo pode vir sem números por até 48 h: fica com curtidas e comentários */
      }
      posts.push(p);
    }
    return posts;
  }

  async function vendas(dia) {
    const { inicio, fim } = limitesDia(dia);
    const q = `select=jogo,valor&status=eq.approved&criado_em=gte.${new Date(inicio).toISOString()}&criado_em=lte.${new Date(fim).toISOString()}`;
    const linhas = await db.ler('pagamentos', q);
    const por = new Map();
    for (const l of linhas) {
      const j = l.jogo || 'sem jogo';
      const x = por.get(j) ?? { jogo: j, pagamentos: 0, valor: 0 };
      x.pagamentos += 1;
      x.valor = Math.round((x.valor + Number(l.valor ?? 0)) * 100) / 100;
      por.set(j, x);
    }
    const por_jogo = [...por.values()];
    return { pagamentos: linhas.length, valor: Math.round(por_jogo.reduce((t, x) => t + x.valor, 0) * 100) / 100, por_jogo };
  }

  return {
    async foto(dia) {
      const avisos = [];
      const tentar = async (nome, f) => {
        try {
          return await f();
        } catch (e) {
          avisos.push(`${nome}: ${e.message}`);
          return null;
        }
      };
      const temIg = !!(env.INSTAGRAM_TOKEN || env.IG_TOKEN);
      return {
        dia,
        youtube: await tentar('YouTube', youtube),
        instagram: temIg ? await tentar('Instagram', instagram) : null,
        vendas: await tentar('Vendas', () => vendas(dia)),
        avisos,
      };
    },
  };
}
