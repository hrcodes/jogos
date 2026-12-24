-- Ataque dos Monstros: fases 1 a 10 grátis; da 11 à 30, compra única de R$ 4,90.
-- Mesma estrutura dos outros jogos (ver 20261222_base_dos_jogos.sql). A venda começa fechada.
create table public.monstros_compradores (
  email text primary key check (email = lower(email)),
  pagamento_id text references public.pagamentos(id),
  pago_em timestamptz not null default now(),
  origem text not null default 'mercadopago'
);
alter table public.monstros_compradores enable row level security;
create policy "cada um vê só a própria compra" on public.monstros_compradores for select to authenticated
  using (email = lower((select auth.jwt() ->> 'email')));

create table public.monstros_fases (
  numero int primary key check (numero = 1),
  dados jsonb not null
);
alter table public.monstros_fases enable row level security;
create policy "só quem comprou lê as fases pagas" on public.monstros_fases for select to authenticated
  using (exists (select 1 from public.monstros_compradores c where c.email = lower((select auth.jwt() ->> 'email'))));

insert into public.jogos (slug, nome, preco, fases_gratis, venda_aberta, url)
values ('monstros', 'Ataque dos Monstros', 4.90, 10, false, 'https://hrcodes.github.io/jogos/ataque-dos-monstros/');
-- a linha 1 de monstros_fases é o pago.json do repositório privado: { fases (11 a 30), monstros, niveis }
