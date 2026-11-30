-- Back to Base: esquema inicial.
-- Calendário individual: cada usuário tem a própria data_inicio; o plano só avança com capítulos marcados.
-- Estudos são conteúdo global (um por dia do plano, um por passagem), gravados só pela Edge Function.

-- ============================================================ livros (dado estático de referência)
create table public.livros (
  ab text primary key,
  nome text not null,
  caps int not null check (caps > 0),
  usfm text not null unique,
  testamento text not null check (testamento in ('at', 'nt')),
  ordem int not null unique
);
insert into public.livros (ab, nome, caps, usfm, testamento, ordem) values
  ('Gn', 'Gênesis', 50, 'GEN', 'at', 1),
  ('Êx', 'Êxodo', 40, 'EXO', 'at', 2),
  ('Lv', 'Levítico', 27, 'LEV', 'at', 3),
  ('Nm', 'Números', 36, 'NUM', 'at', 4),
  ('Dt', 'Deuteronômio', 34, 'DEU', 'at', 5),
  ('Js', 'Josué', 24, 'JOS', 'at', 6),
  ('Jz', 'Juízes', 21, 'JDG', 'at', 7),
  ('Rt', 'Rute', 4, 'RUT', 'at', 8),
  ('1Sm', '1 Samuel', 31, '1SA', 'at', 9),
  ('2Sm', '2 Samuel', 24, '2SA', 'at', 10),
  ('1Rs', '1 Reis', 22, '1KI', 'at', 11),
  ('2Rs', '2 Reis', 25, '2KI', 'at', 12),
  ('1Cr', '1 Crônicas', 29, '1CH', 'at', 13),
  ('2Cr', '2 Crônicas', 36, '2CH', 'at', 14),
  ('Ed', 'Esdras', 10, 'EZR', 'at', 15),
  ('Ne', 'Neemias', 13, 'NEH', 'at', 16),
  ('Et', 'Ester', 10, 'EST', 'at', 17),
  ('Jó', 'Jó', 42, 'JOB', 'at', 18),
  ('Sl', 'Salmos', 150, 'PSA', 'at', 19),
  ('Pv', 'Provérbios', 31, 'PRO', 'at', 20),
  ('Ec', 'Eclesiastes', 12, 'ECC', 'at', 21),
  ('Ct', 'Cantares', 8, 'SNG', 'at', 22),
  ('Is', 'Isaías', 66, 'ISA', 'at', 23),
  ('Jr', 'Jeremias', 52, 'JER', 'at', 24),
  ('Lm', 'Lamentações', 5, 'LAM', 'at', 25),
  ('Ez', 'Ezequiel', 48, 'EZK', 'at', 26),
  ('Dn', 'Daniel', 12, 'DAN', 'at', 27),
  ('Os', 'Oseias', 14, 'HOS', 'at', 28),
  ('Jl', 'Joel', 3, 'JOL', 'at', 29),
  ('Am', 'Amós', 9, 'AMO', 'at', 30),
  ('Ob', 'Obadias', 1, 'OBA', 'at', 31),
  ('Jn', 'Jonas', 4, 'JON', 'at', 32),
  ('Mq', 'Miqueias', 7, 'MIC', 'at', 33),
  ('Na', 'Naum', 3, 'NAM', 'at', 34),
  ('Hc', 'Habacuque', 3, 'HAB', 'at', 35),
  ('Sf', 'Sofonias', 3, 'ZEP', 'at', 36),
  ('Ag', 'Ageu', 2, 'HAG', 'at', 37),
  ('Zc', 'Zacarias', 14, 'ZEC', 'at', 38),
  ('Ml', 'Malaquias', 4, 'MAL', 'at', 39),
  ('Mt', 'Mateus', 28, 'MAT', 'nt', 40),
  ('Mc', 'Marcos', 16, 'MRK', 'nt', 41),
  ('Lc', 'Lucas', 24, 'LUK', 'nt', 42),
  ('Jo', 'João', 21, 'JHN', 'nt', 43),
  ('At', 'Atos', 28, 'ACT', 'nt', 44),
  ('Rm', 'Romanos', 16, 'ROM', 'nt', 45),
  ('1Co', '1 Coríntios', 16, '1CO', 'nt', 46),
  ('2Co', '2 Coríntios', 13, '2CO', 'nt', 47),
  ('Gl', 'Gálatas', 6, 'GAL', 'nt', 48),
  ('Ef', 'Efésios', 6, 'EPH', 'nt', 49),
  ('Fp', 'Filipenses', 4, 'PHP', 'nt', 50),
  ('Cl', 'Colossenses', 4, 'COL', 'nt', 51),
  ('1Ts', '1 Tessalonicenses', 5, '1TH', 'nt', 52),
  ('2Ts', '2 Tessalonicenses', 3, '2TH', 'nt', 53),
  ('1Tm', '1 Timóteo', 6, '1TI', 'nt', 54),
  ('2Tm', '2 Timóteo', 4, '2TI', 'nt', 55),
  ('Tt', 'Tito', 3, 'TIT', 'nt', 56),
  ('Fm', 'Filemom', 1, 'PHM', 'nt', 57),
  ('Hb', 'Hebreus', 13, 'HEB', 'nt', 58),
  ('Tg', 'Tiago', 5, 'JAS', 'nt', 59),
  ('1Pe', '1 Pedro', 5, '1PE', 'nt', 60),
  ('2Pe', '2 Pedro', 3, '2PE', 'nt', 61),
  ('1Jo', '1 João', 5, '1JN', 'nt', 62),
  ('2Jo', '2 João', 1, '2JN', 'nt', 63),
  ('3Jo', '3 João', 1, '3JN', 'nt', 64),
  ('Jd', 'Judas', 1, 'JUD', 'nt', 65),
  ('Ap', 'Apocalipse', 22, 'REV', 'nt', 66);

-- ============================================================ perfis
create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text check (char_length(nome) <= 80),
  -- null até o primeiro acesso (o leitor escolhe; padrão sugerido na tela: hoje)
  data_inicio date,
  fuso text not null default 'America/Araguaina',
  hora_lembrete time not null default '05:24',
  lembrete_ativo boolean not null default false,
  tema text not null default 'claro' check (tema in ('claro', 'escuro', 'auto')),
  fonte_leitura int not null default 19 check (fonte_leitura between 16 and 24),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Cria o perfil quando a conta nasce.
create function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id, nome)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.criar_perfil();

create function public.tocar_atualizado_em() returns trigger
language plpgsql set search_path = '' as $$
begin new.atualizado_em := now(); return new; end $$;
create trigger perfis_atualizado before update on public.perfis
  for each row execute function public.tocar_atualizado_em();

-- ============================================================ capitulos_lidos
create table public.capitulos_lidos (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  livro text not null references public.livros (ab),
  capitulo int not null check (capitulo > 0),
  lido_em timestamptz not null default now(),
  primary key (user_id, livro, capitulo)
);

-- Garante que o capítulo existe no livro.
create function public.validar_capitulo() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.capitulo > (select caps from public.livros where ab = new.livro) then
    raise exception 'Capítulo % não existe em %', new.capitulo, new.livro using errcode = '22023';
  end if;
  return new;
end $$;
create trigger capitulos_lidos_validar before insert or update on public.capitulos_lidos
  for each row execute function public.validar_capitulo();

-- ============================================================ estudos (globais)
create table public.estudos_plano (
  dia int primary key check (dia between 1 and 365),
  leitura text not null,
  texto text,
  status text not null default 'gerando' check (status in ('gerando', 'pronto', 'erro')),
  modelo text,
  origem text not null default 'app' check (origem in ('app', 'pagina', 'importado')),
  reservado_em timestamptz not null default now(),
  reservado_por uuid references auth.users (id) on delete set null,
  criado_em timestamptz,
  erro text,
  check (status <> 'pronto' or texto is not null)
);

create table public.estudos_passagem (
  id text primary key check (id ~ '^p-[0-9]+$'),
  titulo text not null,
  refs text[] not null,
  texto text,
  status text not null default 'gerando' check (status in ('gerando', 'pronto', 'erro')),
  modelo text,
  origem text not null default 'app' check (origem in ('app', 'pagina', 'importado')),
  reservado_em timestamptz not null default now(),
  reservado_por uuid references auth.users (id) on delete set null,
  criado_em timestamptz,
  erro text,
  check (status <> 'pronto' or texto is not null)
);

-- Um estudo pronto é imutável: nunca regenerar nem editar.
create function public.estudo_imutavel() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status = 'pronto' then
    raise exception 'Estudo pronto não pode ser alterado' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger estudos_plano_imutavel before update on public.estudos_plano
  for each row execute function public.estudo_imutavel();
create trigger estudos_passagem_imutavel before update on public.estudos_passagem
  for each row execute function public.estudo_imutavel();

-- ============================================================ dados do leitor
create table public.passagens_vistas (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  passagem_id text not null check (passagem_id ~ '^p-[0-9]+$'),
  visto_em timestamptz not null default now(),
  primary key (user_id, passagem_id)
);

create table public.anotacoes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  dia int not null check (dia between 1 and 365),
  texto text not null default '' check (char_length(texto) <= 20000),
  atualizado_em timestamptz not null default now(),
  primary key (user_id, dia)
);

create table public.grifos (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  livro text not null references public.livros (ab),
  capitulo int not null check (capitulo > 0),
  versiculo int not null check (versiculo > 0),
  cor text not null check (cor in ('laranja', 'teal', 'petroleo')),
  criado_em timestamptz not null default now(),
  primary key (user_id, livro, capitulo, versiculo)
);
create trigger grifos_validar before insert or update on public.grifos
  for each row execute function public.validar_capitulo();

-- Fase 2 (Web Push)
create table public.push_inscricoes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null,
  chaves jsonb not null,
  criado_em timestamptz not null default now(),
  primary key (user_id, endpoint)
);

-- Limite de gerações de estudo por usuário por dia (gravado só pela Edge Function).
create table public.geracoes_uso (
  user_id uuid not null references auth.users (id) on delete cascade,
  data date not null,
  quantidade int not null default 0,
  primary key (user_id, data)
);

-- ============================================================ RLS
alter table public.livros enable row level security;
alter table public.perfis enable row level security;
alter table public.capitulos_lidos enable row level security;
alter table public.estudos_plano enable row level security;
alter table public.estudos_passagem enable row level security;
alter table public.passagens_vistas enable row level security;
alter table public.anotacoes enable row level security;
alter table public.grifos enable row level security;
alter table public.push_inscricoes enable row level security;
alter table public.geracoes_uso enable row level security;

create policy "livros: leitura pública" on public.livros for select to anon, authenticated using (true);

create policy "perfis: ler o próprio" on public.perfis for select to authenticated using (id = (select auth.uid()));
create policy "perfis: criar o próprio" on public.perfis for insert to authenticated with check (id = (select auth.uid()));
create policy "perfis: editar o próprio" on public.perfis for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "estudos_plano: leitura autenticada" on public.estudos_plano for select to authenticated using (true);
create policy "estudos_passagem: leitura autenticada" on public.estudos_passagem for select to authenticated using (true);

create policy "geracoes_uso: ler o próprio" on public.geracoes_uso for select to authenticated using (user_id = (select auth.uid()));

create policy "capitulos_lidos: ler o próprio" on public.capitulos_lidos for select to authenticated using (user_id = (select auth.uid()));
create policy "capitulos_lidos: criar o próprio" on public.capitulos_lidos for insert to authenticated with check (user_id = (select auth.uid()));
create policy "capitulos_lidos: editar o próprio" on public.capitulos_lidos for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "capitulos_lidos: apagar o próprio" on public.capitulos_lidos for delete to authenticated using (user_id = (select auth.uid()));

create policy "passagens_vistas: ler o próprio" on public.passagens_vistas for select to authenticated using (user_id = (select auth.uid()));
create policy "passagens_vistas: criar o próprio" on public.passagens_vistas for insert to authenticated with check (user_id = (select auth.uid()));
create policy "passagens_vistas: editar o próprio" on public.passagens_vistas for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "passagens_vistas: apagar o próprio" on public.passagens_vistas for delete to authenticated using (user_id = (select auth.uid()));

create policy "anotacoes: ler o próprio" on public.anotacoes for select to authenticated using (user_id = (select auth.uid()));
create policy "anotacoes: criar o próprio" on public.anotacoes for insert to authenticated with check (user_id = (select auth.uid()));
create policy "anotacoes: editar o próprio" on public.anotacoes for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "anotacoes: apagar o próprio" on public.anotacoes for delete to authenticated using (user_id = (select auth.uid()));

create policy "grifos: ler o próprio" on public.grifos for select to authenticated using (user_id = (select auth.uid()));
create policy "grifos: criar o próprio" on public.grifos for insert to authenticated with check (user_id = (select auth.uid()));
create policy "grifos: editar o próprio" on public.grifos for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "grifos: apagar o próprio" on public.grifos for delete to authenticated using (user_id = (select auth.uid()));

create policy "push_inscricoes: ler o próprio" on public.push_inscricoes for select to authenticated using (user_id = (select auth.uid()));
create policy "push_inscricoes: criar o próprio" on public.push_inscricoes for insert to authenticated with check (user_id = (select auth.uid()));
create policy "push_inscricoes: editar o próprio" on public.push_inscricoes for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "push_inscricoes: apagar o próprio" on public.push_inscricoes for delete to authenticated using (user_id = (select auth.uid()));

-- Privilégios explícitos (não depender do auto-expose): estudos e uso só leitura para o cliente.
revoke all on public.livros, public.estudos_plano, public.estudos_passagem, public.geracoes_uso from anon, authenticated;
grant select on public.livros to anon, authenticated;
grant select on public.estudos_plano, public.estudos_passagem, public.geracoes_uso to authenticated;
revoke all on public.perfis, public.capitulos_lidos, public.passagens_vistas, public.anotacoes, public.grifos, public.push_inscricoes from anon;
grant select, insert, update on public.perfis to authenticated;
grant select, insert, update, delete on public.capitulos_lidos, public.passagens_vistas, public.anotacoes, public.grifos, public.push_inscricoes to authenticated;

-- ============================================================ RPCs
-- Resumo do progresso do usuário logado: total, AT, NT e por livro.
create function public.resumo_progresso() returns jsonb
language sql stable security invoker set search_path = '' as $$
  with por_livro as (
    select l.ab, l.testamento, l.caps, l.ordem, count(c.capitulo)::int as lidos
    from public.livros l
    left join public.capitulos_lidos c on c.livro = l.ab and c.user_id = (select auth.uid())
    group by l.ab, l.testamento, l.caps, l.ordem
  )
  select jsonb_build_object(
    'total', coalesce(sum(lidos), 0),
    'at', coalesce(sum(lidos) filter (where testamento = 'at'), 0),
    'nt', coalesce(sum(lidos) filter (where testamento = 'nt'), 0),
    'livros_concluidos', count(*) filter (where lidos = caps),
    'por_livro', jsonb_object_agg(ab, jsonb_build_object('lidos', lidos, 'total', caps) order by ordem)
  ) from por_livro;
$$;
revoke all on function public.resumo_progresso() from public, anon;
grant execute on function public.resumo_progresso() to authenticated;

-- Consome uma geração do limite diário. Só a Edge Function (service role) chama.
create function public.consumir_geracao(p_user uuid, p_data date, p_limite int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v int;
begin
  insert into public.geracoes_uso as g (user_id, data, quantidade) values (p_user, p_data, 1)
  on conflict (user_id, data) do update set quantidade = g.quantidade + 1
    where g.quantidade < p_limite
  returning quantidade into v;
  return v is not null;
end $$;
revoke all on function public.consumir_geracao(uuid, date, int) from public, anon, authenticated;
grant execute on function public.consumir_geracao(uuid, date, int) to service_role;

revoke all on function public.criar_perfil() from public, anon, authenticated;

-- ============================================================ Realtime
alter publication supabase_realtime add table public.capitulos_lidos;
