-- Base única da HRO Games X (projeto Supabase "hro-games", região São Paulo). Já aplicada em 2026-12-22.
-- Uma linha por jogo em "jogos" e, para cada jogo, as tabelas <jogo>_compradores e <jogo>_fases.
-- Jogo novo: copie o bloco do Batalha trocando o prefixo, insira a linha em "jogos" e ponha o nome da tabela
-- de compradores no mapa COMPRADORES das duas funções (pagamento-criar e pagamento-aviso).

create table public.jogos (
  slug text primary key check (slug ~ '^[a-z0-9_]+$'),
  nome text not null,
  preco numeric(10,2) not null check (preco > 0),
  fases_gratis int not null default 0 check (fases_gratis >= 0),
  venda_aberta boolean not null default false,          -- só vira true quando a compra estiver pronta
  url text,                                             -- página do jogo (para voltar depois do pagamento)
  criado_em timestamptz not null default now()
);
alter table public.jogos enable row level security;
create policy "qualquer um lê a configuração dos jogos" on public.jogos for select to anon, authenticated using (true);

create table public.pagamentos (                       -- todos os pagamentos de todos os jogos; só o servidor lê e escreve
  id text primary key,
  jogo text not null references public.jogos(slug),
  email text not null,
  status text not null,
  valor numeric(10,2),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.pagamentos enable row level security;

-- Batalha das Torres
create table public.batalha_compradores (
  email text primary key check (email = lower(email)),
  pagamento_id text references public.pagamentos(id),
  pago_em timestamptz not null default now(),
  origem text not null default 'mercadopago'
);
alter table public.batalha_compradores enable row level security;
create policy "cada um vê só a própria compra" on public.batalha_compradores for select to authenticated
  using (email = lower((select auth.jwt() ->> 'email')));

create table public.batalha_fases (
  numero int primary key check (numero between 1 and 100),
  dados jsonb not null
);
alter table public.batalha_fases enable row level security;
create policy "só quem comprou lê as fases pagas" on public.batalha_fases for select to authenticated
  using (exists (select 1 from public.batalha_compradores c where c.email = lower((select auth.jwt() ->> 'email'))));

insert into public.jogos (slug, nome, preco, fases_gratis, venda_aberta, url)
values ('batalha', 'Batalha das Torres', 4.90, 11, false, 'https://hrcodes.github.io/jogos/batalha-das-torres/');
-- as fases 12 a 100 foram carregadas a partir do logica.js (node: L.FASES.slice(11)), numero = índice + 1
