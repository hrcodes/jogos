-- Cobra: vende por item (8 Lendárias e o pacote "todas"). Ver docs/decisoes.md (ADR 2). A venda começa fechada.
-- Os arquivos pagos ficam criptografados no site; aqui só quem comprou o quê e a chave de cada um.
insert into public.jogos (slug, nome, preco, fases_gratis, venda_aberta, url)
values ('cobra', 'Cobra', 4.90, 0, false, 'https://hrogamesx.com.br/cobra/');

create table public.cobra_itens (
  item text primary key check (item ~ '^[a-z]+$'),
  nome text not null,
  preco numeric(10,2) not null check (preco > 0),
  preco_min numeric(10,2) not null check (preco_min > 0),   -- quem gerou o link antes de um aumento ainda recebe
  a_venda boolean not null default true,
  check (preco_min <= preco)
);
insert into public.cobra_itens (item, nome, preco, preco_min) values
  ('vulcao', 'Vulcão', 4.90, 4.90), ('galaxia', 'Galáxia', 4.90, 4.90), ('tesouro', 'Tesouro', 4.90, 4.90), ('cidade', 'Cidade neon', 4.90, 4.90),
  ('gelo', 'Lago de gelo', 4.90, 4.90), ('mar', 'Fundo do mar', 4.90, 4.90), ('pantano', 'Pântano', 4.90, 4.90), ('caverna', 'Caverna', 4.90, 4.90),
  ('todas', 'Todas as 8 Lendárias', 19.90, 19.90);

create table public.cobra_compras (
  email text not null check (email = lower(email)),
  item text not null references public.cobra_itens(item),
  pagamento_id text references public.pagamentos(id),
  pago_em timestamptz not null default now(),
  origem text not null default 'mercadopago',
  primary key (email, item)
);

create table public.cobra_chaves (
  item text primary key,                                    -- as 8 e "arco", o presente de quem leva todas
  chave text not null check (length(chave) = 44)            -- AES-256 em base64; o valor nunca entra no Git
);

alter table public.cobra_itens enable row level security;
alter table public.cobra_compras enable row level security;
alter table public.cobra_chaves enable row level security;
create policy "qualquer um vê os preços" on public.cobra_itens for select to anon, authenticated using (true);
create policy "cada um vê só as próprias compras" on public.cobra_compras for select to authenticated
  using (email = lower((select auth.jwt() ->> 'email')));
create policy "a chave é de quem comprou o item ou todas" on public.cobra_chaves for select to authenticated
  using (exists (select 1 from public.cobra_compras c
    where c.email = lower((select auth.jwt() ->> 'email')) and c.item in (cobra_chaves.item, 'todas')));

-- o site só lê; quem escreve é o servidor
revoke all on public.cobra_itens, public.cobra_compras, public.cobra_chaves from anon, authenticated;
grant select on public.cobra_itens to anon, authenticated;
grant select on public.cobra_compras, public.cobra_chaves to authenticated;
grant all on public.cobra_itens, public.cobra_compras, public.cobra_chaves to service_role;

alter table public.pagamentos add column item text;         -- só nos jogos que vendem por item
grant select (item) on public.pagamentos to authenticated;
