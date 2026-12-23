-- Barquinho 3D: os mares 1 a 6 do Fácil são grátis; o 7º (o do Kraken) e os modos Médio e Impossível custam R$ 4,90, compra única.
-- (Começou em R$ 1,99 só pelo 7º mar; em 23/12 passou a R$ 4,90 com os modos: update jogos set preco = 4.90 where slug = 'barquinho'.)
-- Mesma estrutura do Batalha das Torres (ver 20261222_base_dos_jogos.sql). A venda começa fechada.
create table public.barquinho_compradores (
  email text primary key check (email = lower(email)),
  pagamento_id text references public.pagamentos(id),
  pago_em timestamptz not null default now(),
  origem text not null default 'mercadopago'
);
alter table public.barquinho_compradores enable row level security;
create policy "cada um vê só a própria compra" on public.barquinho_compradores for select to authenticated
  using (email = lower((select auth.jwt() ->> 'email')));

create table public.barquinho_fases (
  numero int primary key check (numero between 1 and 7),
  dados jsonb not null
);
alter table public.barquinho_fases enable row level security;
create policy "só quem comprou lê o 7º mar" on public.barquinho_fases for select to authenticated
  using (exists (select 1 from public.barquinho_compradores c where c.email = lower((select auth.jwt() ->> 'email'))));

insert into public.jogos (slug, nome, preco, fases_gratis, venda_aberta, url)
values ('barquinho', 'Barquinho 3D', 1.99, 6, false, 'https://hrcodes.github.io/jogos/barquinho-3d/');
-- a linha 7 de barquinho_fases é carregada do logica.js: node ferramentas/monta-barquinho-site.mjs exporta pago() = { fase, modos, sementes, kraken }
