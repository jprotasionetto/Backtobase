-- Etapa 3 · Minha igreja: igrejas, papéis, consentimento, sermão, células, pedidos e contador.
-- Regra de ouro: nada pessoal (anotações, diário, destaques) é visível para a igreja.
-- A igreja só vê "leu hoje" de quem consentiu. Toda escrita passa por funções que conferem o papel.

create table public.igrejas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 2 and 120),
  cidade text not null check (char_length(cidade) between 2 and 120),
  uf char(2) not null check (uf ~ '^[A-Z]{2}$'),
  codigo text not null unique check (codigo ~ '^[A-Z2-9]{6}$'),
  fuso text not null default 'America/Araguaina',
  criada_por uuid references auth.users (id) on delete set null,
  criado_em timestamptz not null default now()
);

create table public.membros_igreja (
  user_id uuid primary key references auth.users (id) on delete cascade,
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  papel text not null default 'membro' check (papel in ('titular', 'autor', 'lider', 'membro')),
  nome text not null check (char_length(nome) between 2 and 80),
  -- Consentimento (LGPD): só com true a célula vê "leu hoje" e a leitura entra no contador.
  compartilha_leitura boolean not null default false,
  consentiu_em timestamptz,
  entrou_em timestamptz not null default now()
);
create index membros_igreja_igreja on public.membros_igreja (igreja_id);

create table public.celulas (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  nome text not null check (char_length(nome) between 2 and 80),
  codigo text not null unique check (codigo ~ '^[A-Z2-9]{6}$'),
  lider_id uuid not null references auth.users (id) on delete cascade,
  -- Plano ou trilha escolhido pelo líder, ex.: "plano" ou "jornada:ansiedade-e-paz".
  plano text check (plano is null or char_length(plano) <= 100),
  lembrete_em date,
  criado_em timestamptz not null default now()
);
create index celulas_igreja on public.celulas (igreja_id);
create index celulas_lider on public.celulas (lider_id);

create table public.membros_celula (
  user_id uuid primary key references auth.users (id) on delete cascade,
  celula_id uuid not null references public.celulas (id) on delete cascade,
  entrou_em timestamptz not null default now()
);
create index membros_celula_celula on public.membros_celula (celula_id);

create table public.sermoes (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  data date not null,
  titulo text not null check (char_length(titulo) between 2 and 160),
  pregador text check (pregador is null or char_length(pregador) <= 120),
  textos text[] not null default '{}' check (cardinality(textos) <= 8),
  pontos text[] not null default '{}' check (cardinality(pontos) <= 3),
  link_culto text check (link_culto is null or link_culto ~ '^https://'),
  perguntas text[] not null default '{}' check (cardinality(perguntas) <= 8),
  publicado_por uuid references auth.users (id) on delete set null,
  criado_em timestamptz not null default now()
);
create index sermoes_igreja_data on public.sermoes (igreja_id, data desc);

create table public.pedidos_oracao (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  celula_id uuid references public.celulas (id) on delete cascade,
  autor_id uuid not null references auth.users (id) on delete cascade,
  -- 'celula': a célula vê por 30 dias. 'pastor': confidencial, só o pastor titular lê.
  destino text not null check (destino in ('celula', 'pastor')),
  texto text not null check (char_length(texto) between 3 and 1000),
  respondido_em timestamptz,
  oculto boolean not null default false,
  criado_em timestamptz not null default now(),
  check (destino = 'pastor' or celula_id is not null)
);
create index pedidos_celula on public.pedidos_oracao (celula_id, criado_em desc);
create index pedidos_igreja on public.pedidos_oracao (igreja_id, destino, criado_em desc);
create index pedidos_autor on public.pedidos_oracao (autor_id);

create table public.oracoes_feitas (
  pedido_id uuid not null references public.pedidos_oracao (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (pedido_id, user_id)
);
create index oracoes_feitas_user on public.oracoes_feitas (user_id);

-- Nenhum acesso direto: tudo passa pelas funções abaixo.
alter table public.igrejas enable row level security;
alter table public.membros_igreja enable row level security;
alter table public.celulas enable row level security;
alter table public.membros_celula enable row level security;
alter table public.sermoes enable row level security;
alter table public.pedidos_oracao enable row level security;
alter table public.oracoes_feitas enable row level security;
revoke all on public.igrejas, public.membros_igreja, public.celulas, public.membros_celula,
  public.sermoes, public.pedidos_oracao, public.oracoes_feitas from anon, authenticated;

-- ============================================================ funções internas
create function public.bb_codigo() returns text language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
  from generate_series(1, 6);
$$;
revoke all on function public.bb_codigo() from public, anon, authenticated;

create function public.bb_exigir_login() returns uuid language plpgsql stable set search_path = '' as $$
declare v uuid := (select auth.uid());
begin
  if v is null then raise exception 'Entre na sua conta para usar a área da igreja.' using errcode = '28000'; end if;
  return v;
end $$;
revoke all on function public.bb_exigir_login() from public, anon, authenticated;

-- ============================================================ igreja e papéis
create function public.igreja_criar(p_nome text, p_cidade text, p_uf text, p_meu_nome text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login(); v_id uuid; v_cod text;
begin
  if exists (select 1 from public.membros_igreja where user_id = v_user) then
    raise exception 'Você já faz parte de uma igreja. Saia dela antes de cadastrar outra.';
  end if;
  loop
    v_cod := public.bb_codigo();
    exit when not exists (select 1 from public.igrejas where codigo = v_cod)
          and not exists (select 1 from public.celulas where codigo = v_cod);
  end loop;
  insert into public.igrejas (nome, cidade, uf, codigo, criada_por)
  values (trim(p_nome), trim(p_cidade), upper(p_uf), v_cod, v_user) returning id into v_id;
  insert into public.membros_igreja (user_id, igreja_id, papel, nome)
  values (v_user, v_id, 'titular', trim(p_meu_nome));
  return v_id;
end $$;

-- Entra pelo código da igreja ou da célula (o da célula já coloca na célula).
create function public.igreja_entrar(p_codigo text, p_meu_nome text, p_compartilha boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login(); v_igreja uuid; v_celula uuid;
  v_cod text := upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  select id into v_igreja from public.igrejas where codigo = v_cod;
  if v_igreja is null then
    select id, igreja_id into v_celula, v_igreja from public.celulas where codigo = v_cod;
  end if;
  if v_igreja is null then raise exception 'Código não encontrado. Confira com o seu líder.'; end if;
  if exists (select 1 from public.membros_igreja where user_id = v_user and igreja_id <> v_igreja) then
    raise exception 'Você já faz parte de outra igreja. Saia dela antes de entrar nesta.';
  end if;
  insert into public.membros_igreja (user_id, igreja_id, nome, compartilha_leitura, consentiu_em)
  values (v_user, v_igreja, trim(p_meu_nome), coalesce(p_compartilha, false),
          case when p_compartilha then now() end)
  on conflict (user_id) do update
    set nome = excluded.nome, compartilha_leitura = excluded.compartilha_leitura,
        consentiu_em = excluded.consentiu_em;
  if v_celula is not null then
    insert into public.membros_celula (user_id, celula_id) values (v_user, v_celula)
    on conflict (user_id) do update set celula_id = excluded.celula_id, entrou_em = now();
  end if;
  return v_igreja;
end $$;

create function public.igreja_minha() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'igreja', jsonb_build_object('id', i.id, 'nome', i.nome, 'cidade', i.cidade, 'uf', i.uf,
      'codigo', case when m.papel in ('titular', 'autor', 'lider') then i.codigo end),
    'papel', m.papel, 'nome', m.nome, 'compartilha_leitura', m.compartilha_leitura,
    'celula', (select jsonb_build_object('id', c.id, 'nome', c.nome, 'plano', c.plano,
        'sou_lider', c.lider_id = m.user_id,
        'codigo', case when c.lider_id = m.user_id or m.papel = 'titular' then c.codigo end,
        'lembrete_hoje', c.lembrete_em = (now() at time zone i.fuso)::date)
      from public.membros_celula mc join public.celulas c on c.id = mc.celula_id
      where mc.user_id = m.user_id))
  from public.membros_igreja m join public.igrejas i on i.id = m.igreja_id
  where m.user_id = (select auth.uid());
$$;

create function public.igreja_consentir(p_compartilha boolean) returns void
language sql security definer set search_path = '' as $$
  update public.membros_igreja
  set compartilha_leitura = coalesce(p_compartilha, false),
      consentiu_em = case when p_compartilha then now() end
  where user_id = (select auth.uid());
$$;

-- Sai da igreja e apaga o que foi compartilhado (vínculos, pedidos e "orei por você").
create function public.igreja_sair() returns void
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login(); v_igreja uuid; v_papel text;
begin
  select igreja_id, papel into v_igreja, v_papel from public.membros_igreja where user_id = v_user;
  if v_igreja is null then return; end if;
  if v_papel = 'titular' and exists (
    select 1 from public.membros_igreja where igreja_id = v_igreja and user_id <> v_user
  ) and not exists (
    select 1 from public.membros_igreja where igreja_id = v_igreja and user_id <> v_user and papel = 'titular'
  ) then
    raise exception 'Você é o único pastor titular. Passe o papel para outra pessoa antes de sair.';
  end if;
  delete from public.oracoes_feitas where user_id = v_user;
  delete from public.pedidos_oracao where autor_id = v_user;
  delete from public.celulas where lider_id = v_user;
  delete from public.membros_celula where user_id = v_user;
  delete from public.membros_igreja where user_id = v_user;
  -- Igreja sem ninguém deixa de existir.
  delete from public.igrejas i where i.id = v_igreja
    and not exists (select 1 from public.membros_igreja where igreja_id = v_igreja);
end $$;

-- Pastor titular: lista de membros (nome e papel) para definir papéis. Nada de leitura aqui.
create function public.igreja_membros() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login(); v_igreja uuid;
begin
  select igreja_id into v_igreja from public.membros_igreja where user_id = v_user and papel = 'titular';
  if v_igreja is null then raise exception 'Só o pastor titular vê a lista de membros.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('user_id', user_id, 'nome', nome, 'papel', papel)
    order by nome) from public.membros_igreja where igreja_id = v_igreja), '[]'::jsonb);
end $$;

create function public.igreja_definir_papel(p_user uuid, p_papel text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login(); v_igreja uuid;
begin
  select igreja_id into v_igreja from public.membros_igreja where user_id = v_user and papel = 'titular';
  if v_igreja is null then raise exception 'Só o pastor titular define papéis.'; end if;
  if p_papel not in ('titular', 'autor', 'lider', 'membro') then raise exception 'Papel inválido.'; end if;
  if p_user = v_user and p_papel <> 'titular' and not exists (
    select 1 from public.membros_igreja where igreja_id = v_igreja and user_id <> v_user and papel = 'titular'
  ) then raise exception 'A igreja precisa de pelo menos um pastor titular.'; end if;
  update public.membros_igreja set papel = p_papel where user_id = p_user and igreja_id = v_igreja;
end $$;

-- ============================================================ sermão de domingo
create function public.sermao_publicar(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login(); v_igreja uuid; v_id uuid;
begin
  select igreja_id into v_igreja from public.membros_igreja
  where user_id = v_user and papel in ('titular', 'autor');
  if v_igreja is null then raise exception 'Só o pastor ou a equipe de mídia publica o sermão.'; end if;
  if p ? 'id' and nullif(p ->> 'id', '') is not null then
    update public.sermoes set
      data = (p ->> 'data')::date, titulo = trim(p ->> 'titulo'), pregador = nullif(trim(p ->> 'pregador'), ''),
      textos = array(select jsonb_array_elements_text(coalesce(p -> 'textos', '[]'))),
      pontos = array(select jsonb_array_elements_text(coalesce(p -> 'pontos', '[]'))),
      perguntas = array(select jsonb_array_elements_text(coalesce(p -> 'perguntas', '[]'))),
      link_culto = nullif(trim(p ->> 'link_culto'), '')
    where id = (p ->> 'id')::uuid and igreja_id = v_igreja returning id into v_id;
    if v_id is null then raise exception 'Sermão não encontrado.'; end if;
  else
    insert into public.sermoes (igreja_id, data, titulo, pregador, textos, pontos, perguntas, link_culto, publicado_por)
    values (v_igreja, (p ->> 'data')::date, trim(p ->> 'titulo'), nullif(trim(p ->> 'pregador'), ''),
      array(select jsonb_array_elements_text(coalesce(p -> 'textos', '[]'))),
      array(select jsonb_array_elements_text(coalesce(p -> 'pontos', '[]'))),
      array(select jsonb_array_elements_text(coalesce(p -> 'perguntas', '[]'))),
      nullif(trim(p ->> 'link_culto'), ''), v_user)
    returning id into v_id;
  end if;
  return v_id;
end $$;

create function public.sermao_apagar(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.sermoes s where s.id = p_id and s.igreja_id = (
    select igreja_id from public.membros_igreja where user_id = (select auth.uid()) and papel in ('titular', 'autor'));
$$;

create function public.sermoes_recentes() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(s) - 'igreja_id' - 'publicado_por' order by s.data desc), '[]'::jsonb)
  from (select * from public.sermoes where igreja_id = (
      select igreja_id from public.membros_igreja where user_id = (select auth.uid()))
    order by data desc limit 12) s;
$$;

-- ============================================================ célula
create function public.celula_criar(p_nome text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login(); v_igreja uuid; v_id uuid; v_cod text;
begin
  select igreja_id into v_igreja from public.membros_igreja
  where user_id = v_user and papel in ('titular', 'lider');
  if v_igreja is null then raise exception 'Só líderes de célula e o pastor titular criam células.'; end if;
  loop
    v_cod := public.bb_codigo();
    exit when not exists (select 1 from public.igrejas where codigo = v_cod)
          and not exists (select 1 from public.celulas where codigo = v_cod);
  end loop;
  insert into public.celulas (igreja_id, nome, codigo, lider_id)
  values (v_igreja, trim(p_nome), v_cod, v_user) returning id into v_id;
  insert into public.membros_celula (user_id, celula_id) values (v_user, v_id)
  on conflict (user_id) do update set celula_id = excluded.celula_id, entrou_em = now();
  return v_id;
end $$;

create function public.celula_entrar(p_codigo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login(); v_celula uuid; v_igreja uuid;
begin
  select c.id, c.igreja_id into v_celula, v_igreja from public.celulas c
  where c.codigo = upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g'));
  if v_celula is null then raise exception 'Código da célula não encontrado.'; end if;
  if not exists (select 1 from public.membros_igreja where user_id = v_user and igreja_id = v_igreja) then
    raise exception 'Entre primeiro na igreja desta célula.';
  end if;
  insert into public.membros_celula (user_id, celula_id) values (v_user, v_celula)
  on conflict (user_id) do update set celula_id = excluded.celula_id, entrou_em = now();
  return v_celula;
end $$;

create function public.celula_sair() returns void
language sql security definer set search_path = '' as $$
  delete from public.membros_celula where user_id = (select auth.uid());
$$;

-- Quem aceitou aparecer: nome e se leu hoje. Nunca dias perdidos, atraso ou o que foi lido.
create function public.celula_membros() returns jsonb
language sql stable security definer set search_path = '' as $$
  with eu as (
    select mc.celula_id, i.fuso from public.membros_celula mc
    join public.celulas c on c.id = mc.celula_id join public.igrejas i on i.id = c.igreja_id
    where mc.user_id = (select auth.uid())
  )
  select jsonb_build_object(
    'visiveis', coalesce((select jsonb_agg(jsonb_build_object('nome', m.nome,
        'leu_hoje', exists (select 1 from public.capitulos_lidos l where l.user_id = m.user_id
          and (l.lido_em at time zone eu.fuso)::date = (now() at time zone eu.fuso)::date),
        'eu', m.user_id = (select auth.uid())) order by m.nome)
      from eu join public.membros_celula mc on mc.celula_id = eu.celula_id
      join public.membros_igreja m on m.user_id = mc.user_id
      where m.compartilha_leitura), '[]'::jsonb),
    'total', (select count(*) from eu join public.membros_celula mc on mc.celula_id = eu.celula_id));
$$;

create function public.celula_definir_plano(p_plano text) returns void
language sql security definer set search_path = '' as $$
  update public.celulas set plano = nullif(trim(p_plano), '') where lider_id = (select auth.uid());
$$;

-- No máximo um lembrete por dia.
create function public.celula_lembrar() returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login(); v_hoje date; v_n int;
begin
  select (now() at time zone i.fuso)::date into v_hoje
  from public.celulas c join public.igrejas i on i.id = c.igreja_id where c.lider_id = v_user limit 1;
  if v_hoje is null then raise exception 'Só o líder da célula manda o lembrete.'; end if;
  update public.celulas set lembrete_em = v_hoje
  where lider_id = v_user and (lembrete_em is null or lembrete_em < v_hoje);
  get diagnostics v_n = row_count;
  return v_n > 0;
end $$;

-- ============================================================ pedidos de oração
create function public.pedido_criar(p_texto text, p_destino text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login(); v_igreja uuid; v_celula uuid; v_id uuid;
begin
  select igreja_id into v_igreja from public.membros_igreja where user_id = v_user;
  if v_igreja is null then raise exception 'Entre numa igreja para pedir oração.'; end if;
  if p_destino not in ('celula', 'pastor') then raise exception 'Destino inválido.'; end if;
  if p_destino = 'celula' then
    select celula_id into v_celula from public.membros_celula where user_id = v_user;
    if v_celula is null then raise exception 'Entre numa célula para compartilhar o pedido com ela.'; end if;
  end if;
  insert into public.pedidos_oracao (igreja_id, celula_id, autor_id, destino, texto)
  values (v_igreja, v_celula, v_user, p_destino, trim(p_texto)) returning id into v_id;
  return v_id;
end $$;

-- O que cada pessoa vê: os próprios pedidos; os da célula (30 dias, não ocultos);
-- e, se for pastor titular, os confidenciais da igreja.
create function public.pedidos_visiveis() returns jsonb
language sql stable security definer set search_path = '' as $$
  with eu as (
    select m.user_id, m.igreja_id, m.papel,
      (select celula_id from public.membros_celula where user_id = m.user_id) as celula_id
    from public.membros_igreja m where m.user_id = (select auth.uid())
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', p.id, 'texto', p.texto, 'destino', p.destino, 'criado_em', p.criado_em,
      'respondido_em', p.respondido_em, 'oculto', p.oculto, 'meu', p.autor_id = eu.user_id,
      'autor', (select nome from public.membros_igreja where user_id = p.autor_id),
      'oraram', (select count(*) from public.oracoes_feitas o where o.pedido_id = p.id),
      'eu_orei', exists (select 1 from public.oracoes_feitas o where o.pedido_id = p.id and o.user_id = eu.user_id),
      'posso_ocultar', p.destino = 'celula' and exists (
        select 1 from public.celulas c where c.id = p.celula_id and c.lider_id = eu.user_id)
    ) order by p.criado_em desc), '[]'::jsonb)
  from eu join public.pedidos_oracao p on p.igreja_id = eu.igreja_id
  where p.autor_id = eu.user_id
     or (p.destino = 'celula' and p.celula_id = eu.celula_id and not p.oculto
         and p.criado_em > now() - interval '30 days')
     or (p.destino = 'celula' and p.oculto and exists (
           select 1 from public.celulas c where c.id = p.celula_id and c.lider_id = eu.user_id)
         and p.criado_em > now() - interval '30 days')
     or (p.destino = 'pastor' and eu.papel = 'titular');
$$;

-- Só quem pode ver o pedido registra "Orei por você".
create function public.pedido_orei(p_id uuid, p_orei boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login();
begin
  if not exists (
    select 1 from jsonb_array_elements(public.pedidos_visiveis()) x where (x ->> 'id')::uuid = p_id
  ) then raise exception 'Pedido não encontrado.'; end if;
  if p_orei then
    insert into public.oracoes_feitas (pedido_id, user_id) values (p_id, v_user) on conflict do nothing;
  else
    delete from public.oracoes_feitas where pedido_id = p_id and user_id = v_user;
  end if;
end $$;

create function public.pedido_respondido(p_id uuid, p_sim boolean) returns void
language sql security definer set search_path = '' as $$
  update public.pedidos_oracao set respondido_em = case when p_sim then now() end
  where id = p_id and autor_id = (select auth.uid());
$$;

create function public.pedido_apagar(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.pedidos_oracao where id = p_id and autor_id = (select auth.uid());
$$;

create function public.pedido_ocultar(p_id uuid, p_oculto boolean) returns void
language sql security definer set search_path = '' as $$
  update public.pedidos_oracao p set oculto = coalesce(p_oculto, true)
  where p.id = p_id and p.destino = 'celula' and exists (
    select 1 from public.celulas c where c.id = p.celula_id and c.lider_id = (select auth.uid()));
$$;

-- ============================================================ contador da igreja (só o total)
create function public.igreja_contador() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'igreja', i.nome,
    'capitulos_mes', (select count(*) from public.capitulos_lidos l
      join public.membros_igreja x on x.user_id = l.user_id
      where x.igreja_id = i.id and x.compartilha_leitura
        and date_trunc('month', l.lido_em at time zone i.fuso) = date_trunc('month', now() at time zone i.fuso)),
    'participantes', (select count(*) from public.membros_igreja x where x.igreja_id = i.id and x.compartilha_leitura),
    'membros', (select count(*) from public.membros_igreja x where x.igreja_id = i.id))
  from public.membros_igreja m join public.igrejas i on i.id = m.igreja_id
  where m.user_id = (select auth.uid());
$$;

-- Só usuários logados chamam as funções.
do $$
declare f text;
begin
  foreach f in array array[
    'igreja_criar(text, text, text, text)', 'igreja_entrar(text, text, boolean)', 'igreja_minha()',
    'igreja_consentir(boolean)', 'igreja_sair()', 'igreja_membros()', 'igreja_definir_papel(uuid, text)',
    'sermao_publicar(jsonb)', 'sermao_apagar(uuid)', 'sermoes_recentes()',
    'celula_criar(text)', 'celula_entrar(text)', 'celula_sair()', 'celula_membros()',
    'celula_definir_plano(text)', 'celula_lembrar()',
    'pedido_criar(text, text)', 'pedidos_visiveis()', 'pedido_orei(uuid, boolean)',
    'pedido_respondido(uuid, boolean)', 'pedido_apagar(uuid)', 'pedido_ocultar(uuid, boolean)',
    'igreja_contador()'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
