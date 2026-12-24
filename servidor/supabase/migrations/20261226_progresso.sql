-- Progresso na nuvem (comum/nuvem.js): a última fase e os recordes de quem entrou na conta, para continuar em qualquer aparelho.
create table public.progresso (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  jogo text not null,
  dados jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now(),
  primary key (user_id, jogo),
  constraint progresso_pequeno check (pg_column_size(dados) < 20000)
);
alter table public.progresso enable row level security;
create policy "progresso: ve o seu" on public.progresso for select to authenticated using (user_id = (select auth.uid()));
create policy "progresso: grava o seu" on public.progresso for insert to authenticated with check (user_id = (select auth.uid()));
create policy "progresso: muda o seu" on public.progresso for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Quem joga com todas as fases abertas (o dono do HRO Games X). Cada um só enxerga a própria linha.
create table public.acesso_total (email text primary key);
alter table public.acesso_total enable row level security;
create policy "acesso_total: ve o seu" on public.acesso_total for select to authenticated using (email = lower((select auth.jwt()) ->> 'email'));
insert into public.acesso_total (email) values ('helder.ramos.oliveira@gmail.com');
