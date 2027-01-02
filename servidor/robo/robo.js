// Robô de respostas do Instagram (D48), rodando no Worker da Cloudflare junto com o site.
// A Meta chama /robo/instagram quando alguém comenta num post ou manda direct para o @hrogamesx.
// Só vale o que vier assinado com o segredo do app (X-Hub-Signature-256). Guardamos só o id do
// comentário ou da conversa, o usuário e o que o robô fez, para não responder duas vezes.
import { JOGOS, LINK_TODOS, RESPOSTA_COMENTARIO } from './jogos.js';

export const CAMINHO = '/robo/instagram';
const VERSAO = 'v22.0';

const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** A palavra precisa aparecer inteira: "jogar" casa com "Quero JOGAR!", não com "jogaram". */
export function temPalavra(texto, palavras) {
  const t = semAcento(texto || '');
  return palavras.some((p) => new RegExp(`(^|[^a-z0-9])${semAcento(p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`).test(t));
}

/** Palavras extras para o jogo geral (IG_PALAVRAS, separadas por vírgula). */
export const palavrasGerais = (extra) => ['jogar', ...(extra || '').split(',').map((p) => p.trim()).filter(Boolean)];

export function jogoDoTexto(texto, gerais = ['jogar']) {
  for (const j of JOGOS) if (temPalavra(texto, j.geral ? gerais : j.palavras)) return j;
  return null;
}

export function jogoDaLegenda(legenda) {
  if (!legenda) return null;
  return JOGOS.find((j) => j.legenda && temPalavra(legenda, j.legenda)) ?? null;
}

export function mensagemBotoes(j) {
  return { attachment: { type: 'template', payload: { template_type: 'button', text: `${j.abertura}\n\nConheça mais jogos da HRO Games X 👇`,
    buttons: [{ type: 'web_url', url: j.link, title: j.botao }, { type: 'web_url', url: LINK_TODOS, title: 'Mais jogos' }] } } };
}
export function mensagemTexto(j) {
  return [`Oi! 🎮 Aqui está o ${j.nome}, grátis, sem anúncios e sem baixar nada:`, j.link, '', 'E aqui estão todos os jogos da HRO Games X:', LINK_TODOS].join('\n');
}

export const baseGraph = (contaId) => (contaId ? `https://graph.facebook.com/${VERSAO}` : `https://graph.instagram.com/${VERSAO}`);

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export async function assinaturaValida(corpo, cabecalho, segredo) {
  if (!cabecalho?.startsWith('sha256=') || !segredo) return false;
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const esperado = hex(await crypto.subtle.sign('HMAC', chave, corpo));
  const recebido = cabecalho.slice(7);
  if (esperado.length !== recebido.length) return false;
  let dif = 0;
  for (let i = 0; i < esperado.length; i++) dif |= esperado.charCodeAt(i) ^ recebido.charCodeAt(i);
  return dif === 0;
}

/** Registro de quem já foi respondido, na tabela instagram_robo do Supabase. */
/** Aceita os nomes do painel antigo (SUPABASE_HRO_URL e SUPABASE_HRO_KEY) e os novos. */
export const supabaseDe = (env) => ({ url: env.SUPABASE_URL || env.SUPABASE_HRO_URL, chave: env.SUPABASE_HRO_KEY || env.SUPABASE_KEY });

export function registroSupabase(env, buscar = fetch) {
  const sb = supabaseDe(env);
  const url = `${sb.url}/rest/v1/instagram_robo`;
  const h = { apikey: sb.chave, Authorization: `Bearer ${sb.chave}`, 'Content-Type': 'application/json' };
  return {
    /** true só na primeira vez: um evento que a Meta reenviar para aqui. */
    async primeiraVez(doc) {
      const r = await buscar(url, { method: 'POST', headers: { ...h, Prefer: 'return=representation,resolution=ignore-duplicates' }, body: JSON.stringify(doc) });
      if (!r.ok) throw new Error(`Supabase respondeu ${r.status}`);
      return ((await r.json()) || []).length > 0;
    },
    async marcar(id, campos) {
      await buscar(`${url}?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: h, body: JSON.stringify(campos) });
    },
  };
}

export function criarRobo(env, { buscar = fetch, registro = registroSupabase(env, buscar), agora = () => new Date() } = {}) {
  const sb = supabaseDe(env);
  const pronto = !!(env.IG_TOKEN && env.IG_APP_SECRET && env.IG_VERIFY_TOKEN && sb.url && sb.chave);
  const ligado = pronto && env.IG_ROBO_LIGADO !== '0';
  const gerais = palavrasGerais(env.IG_PALAVRAS);
  const base = baseGraph(env.IG_CONTA_ID);

  async function chamar(caminho, corpo) {
    const r = await buscar(`${base}/${caminho}`, { method: 'POST', headers: { Authorization: `Bearer ${env.IG_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    if (!r.ok) {
      const c = await r.json().catch(() => ({}));
      throw new Error(`Instagram respondeu ${r.status} ${(c.error?.message ?? '').slice(0, 160)}`.trim());
    }
  }
  async function mandarLinks(contaId, para, jogo) {
    try { await chamar(`${contaId}/messages`, { recipient: para, message: mensagemBotoes(jogo) }); }
    catch (e) { console.log('[robô] botões recusados, indo em texto:', e.message); await chamar(`${contaId}/messages`, { recipient: para, message: { text: mensagemTexto(jogo) } }); }
  }
  async function legendaDo(mediaId) {
    try {
      const r = await buscar(`${base}/${mediaId}?fields=caption`, { headers: { Authorization: `Bearer ${env.IG_TOKEN}` } });
      return r.ok ? ((await r.json()).caption ?? null) : null;
    } catch { return null; }
  }

  async function comentario(contaId, v) {
    if (!v?.id || !v.text || !v.from?.id || v.from.id === contaId) return;
    let jogo = jogoDoTexto(v.text, gerais);
    if (!jogo) return;
    if (jogo.geral && v.media?.id) jogo = jogoDaLegenda(await legendaDo(v.media.id)) ?? jogo;
    const id = `c:${v.id}`;
    if (!(await registro.primeiraVez({ id, tipo: 'comentario', jogo: jogo.id, usuario: v.from.username ?? null, media: v.media?.id ?? null, em: agora().toISOString() }))) return;
    const feito = { direct: false, resposta: false, erro: null }, erros = [];
    try { await mandarLinks(contaId, { comment_id: v.id }, jogo); feito.direct = true; } catch (e) { erros.push(`direct: ${e.message}`); }
    try { await chamar(`${v.id}/replies`, { message: RESPOSTA_COMENTARIO }); feito.resposta = true; } catch (e) { erros.push(`resposta: ${e.message}`); }
    feito.erro = erros.join('; ') || null;
    await registro.marcar(id, feito);
  }

  async function direct(contaId, m) {
    const de = m?.sender?.id;
    if (!de || de === contaId || m.message?.is_echo || !m.message?.mid || !m.message.text) return;
    const jogo = jogoDoTexto(m.message.text, gerais);
    if (!jogo) return;
    const id = `d:${m.message.mid}`;
    if (!(await registro.primeiraVez({ id, tipo: 'direct', jogo: jogo.id, usuario: null, media: null, em: agora().toISOString() }))) return;
    try { await mandarLinks(contaId, { id: de }, jogo); await registro.marcar(id, { direct: true }); }
    catch (e) { await registro.marcar(id, { erro: `direct: ${e.message}` }); }
  }

  async function processar(ev) {
    if (ev?.object !== 'instagram' || !ligado) return;
    for (const e of ev.entry ?? []) {
      const conta = String(e.id ?? '');
      for (const c of e.changes ?? []) if (c.field === 'comments' && c.value) await comentario(conta, c.value);
      for (const m of e.messaging ?? []) await direct(conta, m);
    }
  }

  /** GET: verificação da Meta.  POST: aviso assinado; responde 200 na hora e trabalha depois. */
  async function atender(request, ctx) {
    const u = new URL(request.url);
    if (request.method === 'GET') {
      if (pronto && u.searchParams.get('hub.mode') === 'subscribe' && u.searchParams.get('hub.verify_token') === env.IG_VERIFY_TOKEN)
        return new Response(u.searchParams.get('hub.challenge') ?? '', { headers: { 'content-type': 'text/plain' } });
      return new Response('', { status: 403 });
    }
    if (request.method !== 'POST') return new Response('', { status: 405 });
    const corpo = await request.arrayBuffer();
    if (!pronto || corpo.byteLength > 200_000 || !(await assinaturaValida(corpo, request.headers.get('x-hub-signature-256'), env.IG_APP_SECRET)))
      return new Response('', { status: 403 });
    let ev = null;
    try { ev = JSON.parse(new TextDecoder().decode(corpo)); } catch { /* corpo estranho: ignora */ }
    console.log('[robô] aviso recebido');
    if (ev) ctx.waitUntil(processar(ev).catch((e) => console.log('[robô] falhou:', e.message)));
    return new Response('', { status: 200 });
  }

  return { atender, processar, pronto, ligado };
}
