-- Etapa 1 · Eu: anotações por versículo, versículos para memorizar e diário de oração.
-- Tudo é privado: só o dono lê e escreve (nada disso aparece para igreja, célula ou pastor).

create table public.notas_versiculo (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chave text not null check (chave ~ '^[^.]+\.[0-9]+\.[0-9]+$'),
  texto text not null check (char_length(texto) between 1 and 5000),
  atualizado_em timestamptz not null default now(),
  primary key (user_id, chave)
);

create table public.memorizar (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chave text not null check (char_length(chave) <= 40),
  referencia text not null check (char_length(referencia) <= 120),
  texto text not null check (char_length(texto) <= 4000),
  nivel int not null default 0 check (nivel between 0 and 20),
  proxima timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  primary key (user_id, chave)
);

create table public.diario_oracao (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) <= 40),
  tipo text not null default 'pedido' check (tipo in ('pedido', 'agradecimento')),
  texto text not null check (char_length(texto) between 1 and 5000),
  ref text check (ref is null or char_length(ref) <= 120),
  criado_em timestamptz not null default now(),
  respondido_em timestamptz,
  primary key (user_id, id)
);

alter table public.notas_versiculo enable row level security;
alter table public.memorizar enable row level security;
alter table public.diario_oracao enable row level security;

create policy "notas_versiculo: o próprio" on public.notas_versiculo for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "memorizar: o próprio" on public.memorizar for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "diario_oracao: o próprio" on public.diario_oracao for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.notas_versiculo, public.memorizar, public.diario_oracao from anon;
grant select, insert, update, delete on public.notas_versiculo, public.memorizar, public.diario_oracao to authenticated;
