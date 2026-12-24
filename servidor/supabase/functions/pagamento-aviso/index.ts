// Aviso do Mercado Pago (webhook). O Mercado Pago chama esta função a cada mudança de um pagamento.
// Ela NÃO confia no corpo do aviso: busca o pagamento na API do Mercado Pago e só libera se estiver aprovado,
// com o valor certo e a referência "<jogo>|<email>" que o pagamento-criar gravou.
// Segredos: MP_ACCESS_TOKEN (obrigatório) e MP_WEBHOOK_SECRET (opcional; se existir, confere a assinatura x-signature).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const COMPRADORES: Record<string, string> = { batalha: "batalha_compradores", barquinho: "barquinho_compradores", monstros: "monstros_compradores" };
const ok = (msg = "ok", status = 200) => new Response(msg, { status });

async function assinaturaValida(req: Request, id: string, segredo: string) {
  const sig = req.headers.get("x-signature") || "";
  const reqId = req.headers.get("x-request-id") || "";
  const partes = Object.fromEntries(sig.split(",").map((s) => s.trim().split("=") as [string, string]));
  if (!partes.ts || !partes.v1) return false;
  const msg = `id:${id.toLowerCase()};request-id:${reqId};ts:${partes.ts};`;
  const chave = await crypto.subtle.importKey("raw", new TextEncoder().encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const h = new Uint8Array(await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(msg)));
  return [...h].map((b) => b.toString(16).padStart(2, "0")).join("") === partes.v1;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return ok("ok");
  const u = new URL(req.url);
  let corpo: Record<string, any> = {};
  try { corpo = await req.json(); } catch { /* aviso sem corpo */ }
  const tipo = corpo.type || u.searchParams.get("type") || u.searchParams.get("topic");
  const id = String(corpo?.data?.id || u.searchParams.get("data.id") || u.searchParams.get("id") || "");
  if (tipo !== "payment" || !/^\d+$/.test(id)) return ok("ignorado");

  const segredo = Deno.env.get("MP_WEBHOOK_SECRET");
  if (segredo && !(await assinaturaValida(req, id, segredo))) return ok("assinatura", 401);
  const mp = Deno.env.get("MP_ACCESS_TOKEN");
  if (!mp) return ok("sem token", 503);

  const r = await fetch(`https://api.mercadopago.com/v1/payments/${id}`, { headers: { Authorization: `Bearer ${mp}` } });
  if (!r.ok) return ok("pagamento nao encontrado", 502);
  const pg = await r.json();
  const [jogo, email] = String(pg.external_reference || "").split("|");
  const tabela = COMPRADORES[jogo];
  if (!tabela || !email) return ok("referencia");

  const servico = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  await servico.from("pagamentos").upsert({
    id, jogo, email: email.toLowerCase(), status: pg.status, valor: pg.transaction_amount, atualizado_em: new Date().toISOString(),
  });
  if (pg.status !== "approved") return ok("registrado");

  const { data: cfg } = await servico.from("jogos").select("preco").eq("slug", jogo).single();
  if (!cfg || Number(pg.transaction_amount) + 0.001 < Number(cfg.preco) || pg.currency_id !== "BRL") return ok("valor", 200);
  const { error } = await servico.from(tabela).upsert({ email: email.toLowerCase(), pagamento_id: id }, { onConflict: "email", ignoreDuplicates: true });
  return error ? ok("erro ao liberar", 500) : ok("liberado");
});
