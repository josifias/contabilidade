-- Estrutura do banco. Rode este script inteiro no SQL Editor do Supabase
-- (app.supabase.com > seu projeto > SQL Editor > New query > Run).
--
-- É idempotente: pode rodar de novo sem quebrar nada.
--
-- Os nomes de coluna são exatamente os nomes de campo do app (inclusive os
-- em camelCase, entre aspas) para que src/app/store.js leia e grave sem
-- nenhuma conversão de nomes.
--
-- Autenticação: Supabase Auth (Authentication > Providers > Email, com
-- "Confirm email" DESLIGADO). Cada linha tem um dono (user_id) e a RLS abaixo
-- garante que cada usuário só enxerga os próprios dados.

create table if not exists contas (
  id text primary key,
  descricao text not null,
  valor numeric not null default 0,
  dia integer,
  pago boolean not null default false,
  mes text not null,
  "parcelaAtual" integer,
  "parcelaTotal" integer,
  "grupoId" text,
  subcontas jsonb not null default '[]'::jsonb,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists entradas (
  id text primary key,
  descricao text not null,
  valor numeric not null default 0,
  mes text not null,
  recebido boolean not null default false,
  "parcelaAtual" integer,
  "parcelaTotal" integer,
  "grupoId" text,
  subentradas jsonb not null default '[]'::jsonb,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists dividas (
  id text primary key,
  descricao text not null,
  valor numeric not null default 0,
  pago boolean not null default false,
  "parcelaAtual" integer,
  "parcelaTotal" integer,
  "grupoId" text,
  subdividas jsonb not null default '[]'::jsonb,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists contas_user_id_idx   on contas   (user_id);
create index if not exists entradas_user_id_idx on entradas (user_id);
create index if not exists dividas_user_id_idx  on dividas  (user_id);

-- RLS por dono: cada usuário autenticado só lê/grava as próprias linhas.
alter table contas   enable row level security;
alter table entradas enable row level security;
alter table dividas  enable row level security;

drop policy if exists "contas: dono"   on contas;
drop policy if exists "entradas: dono" on entradas;
drop policy if exists "dividas: dono"  on dividas;

create policy "contas: dono" on contas
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "entradas: dono" on entradas
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "dividas: dono" on dividas
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- A role anon (chave pública do bundle) não toca nessas tabelas.
revoke all on table contas, entradas, dividas from anon;
grant select, insert, update, delete on table contas, entradas, dividas to authenticated;
