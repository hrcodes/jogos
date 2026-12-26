-- Ninja das Sombras: fases 1 a 5 grátis; da 6 à 15 e a bônus, compra única de R$ 4,90 (preço de lançamento).
-- Mesma estrutura dos outros jogos (ver 20261222_base_dos_jogos.sql). A venda começa fechada.
create table public.ninja_compradores (
  email text primary key check (email = lower(email)),
  pagamento_id text references public.pagamentos(id),
  pago_em timestamptz not null default now(),
  origem text not null default 'mercadopago'
);
alter table public.ninja_compradores enable row level security;
create policy "cada um vê só a própria compra" on public.ninja_compradores for select to authenticated
  using (email = lower((select auth.jwt() ->> 'email')));

create table public.ninja_fases (
  numero int primary key check (numero = 1),
  dados jsonb not null
);
alter table public.ninja_fases enable row level security;
create policy "só quem comprou lê as fases pagas" on public.ninja_fases for select to authenticated
  using (exists (select 1 from public.ninja_compradores c where c.email = lower((select auth.jwt() ->> 'email'))));

-- o site só lê; quem escreve é o servidor
revoke all on public.ninja_compradores, public.ninja_fases from anon, authenticated;
grant select on public.ninja_compradores, public.ninja_fases to authenticated;
grant all on public.ninja_compradores, public.ninja_fases to service_role;

insert into public.jogos (slug, nome, preco, fases_gratis, venda_aberta, url)
values ('ninja', 'Ninja das Sombras', 4.90, 5, false, 'https://hrogamesx.com.br/ninja-das-sombras/');
-- a linha 1 de ninja_fases é o pago.json gerado no repositório privado (ferramentas/site.mjs)
