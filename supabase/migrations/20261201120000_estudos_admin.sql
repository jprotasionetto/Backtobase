-- Etapa 4: tabela estudos (um por dia do plano), leitura pública e escrita só de administradores.
-- O texto também vem embutido no app (public/estudos); a linha no banco, quando existe, tem prioridade.
-- url_audio guarda o áudio do dia (gerado depois com dados/audio_dia.py).

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now()
);
alter table public.admins enable row level security;
create policy "admins: ver a si mesmo" on public.admins for select to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.admins from anon, authenticated;
grant select on public.admins to authenticated;

-- true quando o usuário logado é administrador (a política de admins deixa cada um ver só a si mesmo).
create function public.eh_admin() returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke all on function public.eh_admin() from public, anon;
grant execute on function public.eh_admin() to authenticated;

create table public.estudos (
  dia int primary key check (dia between 1 and 365),
  texto text check (texto is null or char_length(texto) <= 20000),
  url_audio text check (url_audio is null or url_audio ~ '^https://'),
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid default auth.uid() references auth.users (id) on delete set null
);

create function public.estudos_carimbar() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := auth.uid();
  return new;
end $$;
create trigger estudos_carimbar before insert or update on public.estudos
  for each row execute function public.estudos_carimbar();

alter table public.estudos enable row level security;
create policy "estudos: leitura pública" on public.estudos for select to anon, authenticated using (true);
create policy "estudos: admin cria" on public.estudos for insert to authenticated with check ((select public.eh_admin()));
create policy "estudos: admin edita" on public.estudos for update to authenticated
  using ((select public.eh_admin())) with check ((select public.eh_admin()));
create policy "estudos: admin apaga" on public.estudos for delete to authenticated using ((select public.eh_admin()));

revoke all on public.estudos from anon, authenticated;
grant select on public.estudos to anon, authenticated;
grant insert, update, delete on public.estudos to authenticated;
