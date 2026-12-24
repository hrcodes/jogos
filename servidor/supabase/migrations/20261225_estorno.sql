-- Compra devolvida tira o acesso, e o dono sabe quanto ainda está nos 7 dias de arrependimento. Ver docs/decisoes.md (ADR 1).
alter table public.pagamentos
  add column aprovado_em timestamptz,                    -- só quando o valor foi aceito
  add column liquido numeric(10,2),                      -- já sem a taxa do Mercado Pago
  add column detalhe text,                               -- status_detail do Mercado Pago
  add column mp_em timestamptz;                          -- quando o Mercado Pago mudou o pagamento: aviso atrasado não desfaz o mais novo

-- vendas de antes: já foram aceitas, com o preço da época
update public.pagamentos p set aprovado_em = c.pago_em
from (select pagamento_id, pago_em from public.batalha_compradores
      union all select pagamento_id, pago_em from public.barquinho_compradores
      union all select pagamento_id, pago_em from public.monstros_compradores) c
where c.pagamento_id = p.id;
update public.pagamentos p set aprovado_em = p.criado_em from public.jogos j
where j.slug = p.jogo and p.status = 'approved' and p.aprovado_em is null and p.valor >= j.preco;

-- cada um vê só a situação dos próprios pagamentos (para o jogo dizer que a compra foi devolvida); valor e id não saem
revoke all on public.pagamentos from anon, authenticated;
grant select (jogo, status, detalhe) on public.pagamentos to authenticated;
create policy "cada um vê só os próprios pagamentos" on public.pagamentos for select to authenticated
  using (email = lower((select auth.jwt() ->> 'email')));

-- quanto dá para tirar da conta = saldo no Mercado Pago - ate_7_dias - em_disputa - a_devolver
create view public.vendas_resumo with (security_invoker = true) as
with p as (
  select jogo, coalesce(liquido, valor, 0) as v, status, aprovado_em,
    status = 'in_mediation' or (status = 'charged_back' and coalesce(detalhe, '') not in ('settled', 'reimbursed')) as disputa,
    status = 'refunded' or (status = 'charged_back' and detalhe = 'settled') as devolvida,
    aprovado_em is not null and (status = 'approved' or (status = 'charged_back' and detalhe = 'reimbursed')) as boa
  from public.pagamentos
)
select coalesce(jogo, 'TOTAL') as jogo,
  count(*) filter (where boa) as vendas,
  coalesce(sum(v) filter (where boa and aprovado_em > now() - interval '7 days'), 0) as ate_7_dias,
  coalesce(sum(v) filter (where boa and aprovado_em <= now() - interval '7 days'), 0) as mais_de_7_dias,
  coalesce(sum(v) filter (where disputa), 0) as em_disputa,
  coalesce(sum(v) filter (where devolvida), 0) as devolvidas,
  coalesce(sum(v) filter (where status = 'approved' and aprovado_em is null), 0) as a_devolver     -- pagou, mas o valor não foi aceito
from p group by grouping sets ((jogo), ());
revoke all on public.vendas_resumo from anon, authenticated;
