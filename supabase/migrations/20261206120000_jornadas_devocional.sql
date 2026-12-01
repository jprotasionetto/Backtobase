-- Etapa 2 · progresso nas jornadas (privado) e Etapa 2B · devocional diário com importação.

-- ============================================================ progresso nas jornadas
create table public.progresso_jornadas (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  jornada_id text not null check (jornada_id ~ '^[a-z0-9-]{2,80}$'),
  entrou_em timestamptz not null default now(),
  concluidos int[] not null default '{}',
  concluida_em timestamptz,
  primary key (user_id, jornada_id)
);
alter table public.progresso_jornadas enable row level security;
create policy "progresso_jornadas: o próprio" on public.progresso_jornadas for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.progresso_jornadas from anon;
grant select, insert, update, delete on public.progresso_jornadas to authenticated;

-- ============================================================ devocional diário
create table public.devocionais (
  plano_id text not null default 'dois-trilhos' check (plano_id ~ '^[a-z0-9-]{2,80}$'),
  dia int not null check (dia between 1 and 365),
  leituras text not null check (char_length(leituras) between 2 and 200),
  titulo text not null check (char_length(titulo) between 2 and 160),
  contexto text not null check (char_length(contexto) <= 6000),
  o_que_o_texto_diz text not null check (char_length(o_que_o_texto_diz) <= 8000),
  cristo_em_toda_a_biblia text not null check (char_length(cristo_em_toda_a_biblia) <= 4000),
  para_hoje text not null check (char_length(para_hoje) <= 4000),
  oracao text not null check (char_length(oracao) <= 3000),
  audio_url text check (audio_url is null or audio_url ~ '^https://'),
  autor text not null check (char_length(autor) <= 120),
  revisor text check (revisor is null or char_length(revisor) <= 120),
  status text not null default 'rascunho' check (status in ('rascunho', 'aprovado')),
  publicado boolean not null default false,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid default auth.uid() references auth.users (id) on delete set null,
  primary key (plano_id, dia),
  -- rascunho nunca aparece para o leitor
  check (not publicado or status = 'aprovado')
);

create table public.devocionais_historico (
  id bigint generated always as identity primary key,
  plano_id text not null,
  dia int not null,
  alterado_por uuid references auth.users (id) on delete set null,
  alterado_em timestamptz not null default now(),
  acao text not null,
  antes jsonb,
  depois jsonb
);
create index devocionais_historico_dia on public.devocionais_historico (plano_id, dia, alterado_em desc);

create function public.devocionais_registrar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    insert into public.devocionais_historico (plano_id, dia, alterado_por, acao, antes, depois)
    values (old.plano_id, old.dia, (select auth.uid()), 'delete', to_jsonb(old), null);
    return old;
  end if;
  new.atualizado_em := now();
  new.atualizado_por := (select auth.uid());
  insert into public.devocionais_historico (plano_id, dia, alterado_por, acao, antes, depois)
  values (
    new.plano_id, new.dia, (select auth.uid()), lower(tg_op),
    case when tg_op = 'UPDATE' then to_jsonb(old) end, to_jsonb(new)
  );
  return new;
end $$;
revoke all on function public.devocionais_registrar() from public, anon, authenticated;
create trigger devocionais_registrar before insert or update on public.devocionais
  for each row execute function public.devocionais_registrar();
create trigger devocionais_registrar_apagar after delete on public.devocionais
  for each row execute function public.devocionais_registrar();

alter table public.devocionais enable row level security;
alter table public.devocionais_historico enable row level security;
create policy "devocionais: visitante vê publicados" on public.devocionais for select to anon
  using (publicado);
create policy "devocionais: leitor vê publicados, admin vê tudo" on public.devocionais for select to authenticated
  using (publicado or (select public.eh_admin()));
create policy "devocionais: admin cria" on public.devocionais for insert to authenticated
  with check ((select public.eh_admin()));
create policy "devocionais: admin edita" on public.devocionais for update to authenticated
  using ((select public.eh_admin())) with check ((select public.eh_admin()));
create policy "devocionais: admin apaga" on public.devocionais for delete to authenticated
  using ((select public.eh_admin()));
create policy "historico: admin lê" on public.devocionais_historico for select to authenticated
  using ((select public.eh_admin()));
revoke all on public.devocionais, public.devocionais_historico from anon, authenticated;
grant select on public.devocionais to anon, authenticated;
grant insert, update, delete on public.devocionais to authenticated;
grant select on public.devocionais_historico to authenticated;
