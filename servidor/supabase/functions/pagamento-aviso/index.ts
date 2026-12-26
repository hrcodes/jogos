// Aviso do Mercado Pago (webhook). O Mercado Pago chama esta função a cada mudança de um pagamento.
// Ela NÃO confia no corpo do aviso: busca o pagamento na API do Mercado Pago e só libera se estiver aprovado,
// com o valor certo e a referência "<jogo>|<email>" (ou "<jogo>|<email>|<item>") que o pagamento-criar gravou. Devolvido ou contestado: tira o acesso.
// A contestação chega por um tópico próprio, ligado no painel do Mercado Pago (Webhooks > Contestações).
// Segredos: MP_ACCESS_TOKEN (obrigatório) e MP_WEBHOOK_SECRET (opcional; se existir, confere a assinatura x-signature).
// Ao subir: verify_jwt = false (o Mercado Pago não manda login; com true, os jogos à venda param de liberar) e junto com regras.mjs.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { atrasado, avalia, devolvido, leAviso, vale } from "./regras.mjs";

const COMPRADORES: Record<string, string> = { batalha: "batalha_compradores", barquinho: "barquinho_compradores", monstros: "monstros_compradores", ninja: "ninja_compradores" };
// jogos que vendem por item: a compra é (email, item), e "todas" vale por todos
const POR_ITEM: Record<string, { itens: string; compras: string; chaves: string; presente: string }> = { cobra: { itens: "cobra_itens", compras: "cobra_compras", chaves: "cobra_chaves", presente: "arco" } };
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
  const aviso = leAviso(corpo, u.searchParams);
  if (!aviso) return ok("ignorado");
  const { id: avisado, assinado } = aviso;

  const segredo = Deno.env.get("MP_WEBHOOK_SECRET");
  if (segredo && !(await assinaturaValida(req, assinado, segredo))) return ok("assinatura", 401);
  const mp = Deno.env.get("MP_ACCESS_TOKEN");
  if (!mp) return ok("sem token", 503);

  const r = await fetch(`https://api.mercadopago.com/v1/payments/${avisado}`, { headers: { Authorization: `Bearer ${mp}` } });
  if (!r.ok) return ok("pagamento nao encontrado", 502);
  const pg = await r.json(), id = String(pg.id);                                  // o número que vale é o do Mercado Pago
  const [jogo, email, item, sobra] = String(pg.external_reference || "").split("|");
  const porItem = POR_ITEM[jogo], tabela = porItem ? porItem.compras : COMPRADORES[jogo];
  if (!tabela || !email || !!item !== !!porItem || sobra !== undefined) { if (pg.status === "approved") console.error("aprovado sem referência válida, devolver:", id); return ok("referencia"); }

  const servico = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: antes, error: e1 } = await servico.from("pagamentos").select("aprovado_em, mp_em").eq("id", id).maybeSingle();
  const { data: cfg, error: e2 }: { data: any; error: any } = porItem
    ? await servico.from(porItem.itens).select("preco_min").eq("item", item).maybeSingle()
    : await servico.from("jogos").select("preco").eq("slug", jogo).single();
  if (!e2 && !cfg) return ok("item");
  if (e1 || e2) return ok("erro ao ler", 500);                                   // 500: o Mercado Pago tenta de novo
  if (atrasado(pg, antes)) return ok("atrasado");
  const { libera, grava } = avalia(pg, antes, porItem ? cfg.preco_min : cfg.preco), dono = email.toLowerCase();
  const { error: e3 } = await servico.from("pagamentos").upsert({ id, jogo, email: dono, ...(porItem ? { item } : {}), ...grava, atualizado_em: new Date().toISOString() });
  if (e3) return ok("erro ao gravar", 500);

  const entrega = (pagamento_id: string) => servico.from(tabela).upsert({ email: dono, pagamento_id, ...(porItem ? { item } : {}) }, { onConflict: porItem ? "email,item" : "email", ignoreDuplicates: true });
  if (libera) return (await entrega(id)).error ? ok("erro ao liberar", 500) : ok("liberado");

  if (!devolvido(pg.status, pg.status_detail)) return ok("registrado");

  // devolvido: tira a compra feita com este pagamento; se a pessoa tem outro que vale, fica com ele
  const { error: e4 } = await servico.from(tabela).delete().eq("pagamento_id", id);
  const busca = servico.from("pagamentos").select("id, status, detalhe").eq("jogo", jogo).eq("email", dono).not("aprovado_em", "is", null);
  const { data: outros, error: e5 } = await (porItem ? busca.eq("item", item) : busca);    // por item: a compra da Galáxia não segura o Vulcão
  if (e4 || e5) return ok("erro ao tirar", 500);
  const outro = (outros || []).find((p) => vale(p.status, p.detalhe));
  if (outro && (await entrega(outro.id)).error) return ok("erro ao religar", 500);
  return ok("devolvido");
});
