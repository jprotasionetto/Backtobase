-- Origem da primeira visita (UTM) junto ao perfil, e contatos de pastores interessados.

alter table public.perfis add column origem jsonb;

create table public.interesse_pastores (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 2 and 120),
  igreja text not null check (char_length(igreja) between 2 and 160),
  cidade text not null check (char_length(cidade) between 2 and 120),
  uf char(2) not null check (uf ~ '^[A-Z]{2}$'),
  whatsapp text not null check (whatsapp ~ '^[0-9]{10,13}$'),
  origem jsonb,
  consentimento boolean not null check (consentimento),
  criado_em timestamptz not null default now()
);
alter table public.interesse_pastores enable row level security;
-- Qualquer visitante envia; só administradores leem.
create policy "interesse: qualquer um envia" on public.interesse_pastores
  for insert to anon, authenticated with check (true);
create policy "interesse: admin lê" on public.interesse_pastores
  for select to authenticated using ((select public.eh_admin()));
revoke all on public.interesse_pastores from anon, authenticated;
grant insert on public.interesse_pastores to anon, authenticated;
grant select on public.interesse_pastores to authenticated;
