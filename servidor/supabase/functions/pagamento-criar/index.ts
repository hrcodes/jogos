// Cria a cobrança no Mercado Pago para quem está logado (Google ou link por e-mail) e devolve o link de pagamento.
// Chamado pelo jogo: POST { jogo: "batalha" } com o token do login no Authorization.
// Segredo necessário (o Helder cola no painel do Supabase > Edge Functions > Secrets): MP_ACCESS_TOKEN.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const COMPRADORES: Record<string, string> = { batalha: "batalha_compradores", barquinho: "barquinho_compradores", monstros: "monstros_compradores", ninja: "ninja_compradores" };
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

  let jogo = "";
  try { jogo = String((await req.json()).jogo || ""); } catch { /* corpo vazio */ }
  const tabela = COMPRADORES[jogo];
  if (!tabela) return responde({ erro: "jogo" }, 400);

  const { data: cfg } = await servico.from("jogos").select("nome, preco, venda_aberta, url").eq("slug", jogo).single();
  if (!cfg) return responde({ erro: "jogo" }, 400);
  if (!cfg.venda_aberta) return responde({ erro: "venda_fechada" }, 403);

  const { data: ja } = await servico.from(tabela).select("email").eq("email", email).maybeSingle();
  if (ja) return responde({ ja_comprou: true });

  const mp = Deno.env.get("MP_ACCESS_TOKEN");
  if (!mp) return responde({ erro: "pagamento_nao_configurado" }, 503);

  const pref = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: { Authorization: `Bearer ${mp}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      items: [{ id: jogo, title: `${cfg.nome} - jogo completo`, quantity: 1, unit_price: Number(cfg.preco), currency_id: "BRL" }],
      payer: { email },
      external_reference: `${jogo}|${email}`,
      notification_url: `${url}/functions/v1/pagamento-aviso`,
      back_urls: { success: cfg.url, pending: cfg.url, failure: cfg.url },
      auto_return: "approved",
      payment_methods: { installments: 1 },
      statement_descriptor: "HRO GAMES X",
    }),
  });
  const p = await pref.json().catch(() => ({}));
  if (!pref.ok || !p.init_point) return responde({ erro: "mercadopago", status: pref.status }, 502);
  return responde({ link: p.init_point });
});
