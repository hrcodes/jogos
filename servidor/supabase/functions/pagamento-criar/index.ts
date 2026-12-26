// Cria a cobrança no Mercado Pago para quem está logado (Google ou link por e-mail) e devolve o link de pagamento.
// Chamado pelo jogo: POST { jogo: "batalha" } ou { jogo: "cobra", item: "vulcao" } com o token do login no Authorization.
// Segredo necessário (o Helder cola no painel do Supabase > Edge Functions > Secrets): MP_ACCESS_TOKEN.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const COMPRADORES: Record<string, string> = { batalha: "batalha_compradores", barquinho: "barquinho_compradores", monstros: "monstros_compradores", ninja: "ninja_compradores" };
// jogos que vendem por item: a compra é (email, item), e "todas" vale por todos
const POR_ITEM: Record<string, { itens: string; compras: string; chaves: string; presente: string }> = { cobra: { itens: "cobra_itens", compras: "cobra_compras", chaves: "cobra_chaves", presente: "arco" } };
const responde = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return responde({ erro: "metodo" }, 405);
  const url = Deno.env.get("SUPABASE_URL")!;
  const servico = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // quem é: o token do login vem no Authorization
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u, error: eu } = await servico.auth.getUser(token);
  const email = u?.user?.email?.toLowerCase();
  if (eu || !email) return responde({ erro: "login" }, 401);
  if (email.includes("|")) return responde({ erro: "email" }, 400);                 // separa os campos da referência: pagaria e não receberia

  let jogo = "", item = "";
  try { const c = await req.json(); jogo = String(c.jogo || ""); item = String(c.item || ""); } catch { /* corpo vazio */ }
  const tabela = COMPRADORES[jogo], porItem = POR_ITEM[jogo];
  if (!tabela && !porItem) return responde({ erro: "jogo" }, 400);

  const { data: cfg } = await servico.from("jogos").select("nome, preco, venda_aberta, url").eq("slug", jogo).single();
  if (!cfg) return responde({ erro: "jogo" }, 400);
  if (!cfg.venda_aberta) return responde({ erro: "venda_fechada" }, 403);

  let venda = { id: jogo, titulo: `${cfg.nome} - jogo completo`, preco: cfg.preco, ref: `${jogo}|${email}` };
  if (porItem) {
    const { data: i } = await servico.from(porItem.itens).select("nome, preco, a_venda").eq("item", item).maybeSingle();
    if (!i) return responde({ erro: "item" }, 400);
    if (!i.a_venda) return responde({ erro: "venda_fechada" }, 403);
    const { data: tem, error } = await servico.from(porItem.compras).select("item").eq("email", email);
    if (error) return responde({ erro: "erro" }, 500);                            // sem saber o que a pessoa tem, não cobra
    if ((tem || []).some((c) => c.item === item || c.item === "todas")) return responde({ ja_comprou: true });
    // sem a chave no banco a pessoa pagaria e não receberia: não vende
    const [{ data: ch }, { data: todos }] = await Promise.all([servico.from(porItem.chaves).select("item"), servico.from(porItem.itens).select("item")]);
    const entrega = item === "todas" ? [...(todos || []).map((t) => t.item).filter((t) => t !== "todas"), porItem.presente] : [item];
    if (!entrega.every((e) => (ch || []).some((c) => c.item === e))) return responde({ erro: "venda_fechada" }, 403);
    venda = { id: `${jogo}-${item}`, titulo: `${cfg.nome} - ${i.nome}`, preco: i.preco, ref: `${jogo}|${email}|${item}` };
  } else {
    const { data: ja } = await servico.from(tabela).select("email").eq("email", email).maybeSingle();
    if (ja) return responde({ ja_comprou: true });
  }

  const mp = Deno.env.get("MP_ACCESS_TOKEN");
  if (!mp) return responde({ erro: "pagamento_nao_configurado" }, 503);

  const pref = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: { Authorization: `Bearer ${mp}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      items: [{ id: venda.id, title: venda.titulo, quantity: 1, unit_price: Number(venda.preco), currency_id: "BRL" }],
      payer: { email },
      external_reference: venda.ref,
      notification_url: `${url}/functions/v1/pagamento-aviso`,
      back_urls: { success: cfg.url, pending: cfg.url, failure: cfg.url },
      auto_return: "approved",
      // por item, sem boleto: a taxa fixa dele (R$ 3,49) come uma venda de R$ 4,90
      payment_methods: { installments: 1, ...(porItem ? { excluded_payment_types: [{ id: "ticket" }] } : {}) },
      statement_descriptor: "HRO GAMES X",
    }),
  });
  const p = await pref.json().catch(() => ({}));
  if (!pref.ok || !p.init_point) return responde({ erro: "mercadopago", status: pref.status }, 502);
  return responde({ link: p.init_point });
});
