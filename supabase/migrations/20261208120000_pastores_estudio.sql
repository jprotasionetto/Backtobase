-- Etapas 4 e 5 · Estúdio do pastor: perfil, verificação, seguidores, planos, devocionais,
-- publicações, inscrições, denúncias e painel.
-- Regras: tudo grátis e sem limite para o pastor; só pastor verificado publica; a lista de
-- seguidores nunca é lida por ninguém além do próprio seguidor (o pastor vê só a contagem);
-- documento de verificação só o administrador lê; painéis mostram só números.
-- Nenhuma tabela tem acesso direto: toda leitura e escrita passa pelas funções abaixo.

-- ============================================================ tabelas
create table public.perfis_pastor (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,64}$'),
  nome_publico text not null check (char_length(nome_publico) between 2 and 80),
  -- Nome completo: só para a verificação, nunca aparece no perfil público.
  nome_completo text not null check (char_length(nome_completo) between 3 and 120),
  foto_url text check (foto_url is null or foto_url ~ '^https://'),
  capa_url text check (capa_url is null or capa_url ~ '^https://'),
  igreja text not null check (char_length(igreja) between 2 and 160),
  cargo text not null check (cargo in ('titular', 'auxiliar')),
  cidade text not null check (char_length(cidade) between 2 and 120),
  estado char(2) not null check (estado ~ '^[A-Z]{2}$'),
  denominacao text check (denominacao is null or char_length(denominacao) <= 80),
  bio text check (bio is null or char_length(bio) <= 400),
  link_oficial text not null check (link_oficial ~ '^https://' and char_length(link_oficial) <= 300),
  -- Instagram, YouTube e site (endereços https).
  links jsonb not null default '{}'::jsonb,
  status text not null default 'pendente' check (status in ('pendente', 'verificado', 'suspenso')),
  motivo_suspensao text check (motivo_suspensao is null or char_length(motivo_suspensao) <= 500),
  aceitou_termos_em timestamptz not null,
  verificado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index perfis_pastor_status on public.perfis_pastor (status);

-- Cada análise do administrador. Os arquivos ficam no bucket privado "verificacao-docs";
-- aqui fica guardado o tipo de documento, a decisão, quem decidiu e quando.
create table public.verificacoes (
  id uuid primary key default gen_random_uuid(),
  pastor_id uuid not null references public.perfis_pastor (usuario_id) on delete cascade,
  tipo_documento text check (tipo_documento in ('credencial', 'certificado', 'carta')),
  comprovacao_path text check (comprovacao_path is null or char_length(comprovacao_path) <= 300),
  documento_foto_path text check (documento_foto_path is null or char_length(documento_foto_path) <= 300),
  status text not null default 'enviada'
    check (status in ('enviada', 'aprovada', 'mais_informacao', 'recusada')),
  -- Mensagem do administrador (pedido de mais informação ou motivo da recusa) ou motivo da reanálise.
  mensagem text check (mensagem is null or char_length(mensagem) <= 1000),
  analisado_por uuid references auth.users (id) on delete set null,
  analisado_em timestamptz,
  -- Preenchido quando os anexos forem apagados (30 dias depois da decisão, Etapa 6).
  arquivos_apagados_em timestamptz,
  criado_em timestamptz not null default now()
);
create index verificacoes_pastor on public.verificacoes (pastor_id, criado_em desc);
create index verificacoes_fila on public.verificacoes (status, criado_em);
create index verificacoes_analisado_por on public.verificacoes (analisado_por);

create table public.seguidores (
  usuario_id uuid not null references auth.users (id) on delete cascade,
  pastor_id uuid not null references public.perfis_pastor (usuario_id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (usuario_id, pastor_id)
);
create index seguidores_pastor on public.seguidores (pastor_id);

create table public.planos (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null references public.perfis_pastor (usuario_id) on delete cascade,
  -- Preenchido quando a visibilidade é "igreja" (Etapa 3).
  igreja_id uuid references public.igrejas (id) on delete set null,
  titulo text not null check (char_length(titulo) between 2 and 120),
  descricao text check (descricao is null or char_length(descricao) <= 600),
  capa_url text check (capa_url is null or capa_url ~ '^https://'),
  modelo_origem text not null default 'em-branco'
    check (modelo_origem in ('canonico', 'cronologico', 'dois-trilhos', 'novo-testamento', 'em-branco')),
  total_dias int not null check (total_dias between 1 and 730),
  -- O plano promete a Bíblia inteira: só publica cobrindo os 1.189 capítulos.
  biblia_inteira boolean not null default false,
  -- Data sugerida para o dia 1 (o leitor escolhe a dele ao entrar).
  data_inicio date,
  visibilidade text not null default 'publico' check (visibilidade in ('publico', 'seguidores', 'igreja')),
  status text not null default 'rascunho' check (status in ('rascunho', 'publicado')),
  -- Três denúncias ocultam até a revisão do administrador.
  oculto boolean not null default false,
  publicado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index planos_autor on public.planos (autor_id);
create index planos_igreja on public.planos (igreja_id);

create table public.dias_do_plano (
  plano_id uuid not null references public.planos (id) on delete cascade,
  dia int not null check (dia between 1 and 730),
  -- Capítulos do dia ("Gn.1"); vazio = dia de descanso.
  leituras text[] not null default '{}' check (cardinality(leituras) <= 60),
  primary key (plano_id, dia)
);

-- Devocional de cada dia do plano do pastor, no formato da Etapa 2B.
create table public.devocionais_pastor (
  plano_id uuid not null references public.planos (id) on delete cascade,
  dia int not null check (dia between 1 and 730),
  leituras text not null default '' check (char_length(leituras) <= 200),
  titulo text not null check (char_length(titulo) between 2 and 160),
  contexto text not null default '' check (char_length(contexto) <= 6000),
  o_que_o_texto_diz text not null default '' check (char_length(o_que_o_texto_diz) <= 8000),
  cristo_em_toda_a_biblia text not null default '' check (char_length(cristo_em_toda_a_biblia) <= 4000),
  para_hoje text not null default '' check (char_length(para_hoje) <= 4000),
  oracao text not null default '' check (char_length(oracao) <= 3000),
  audio_url text check (audio_url is null or audio_url ~ '^https://'),
  status text not null default 'rascunho' check (status in ('rascunho', 'publicado')),
  -- Agendamento: aparece para o leitor quando publicar_em <= agora.
  publicar_em timestamptz,
  oculto boolean not null default false,
  atualizado_em timestamptz not null default now(),
  primary key (plano_id, dia),
  check (status = 'rascunho' or publicar_em is not null)
);

create table public.publicacoes (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null references public.perfis_pastor (usuario_id) on delete cascade,
  tipo text not null check (tipo in ('palavra', 'reflexao', 'analise', 'pregacao')),
  titulo text not null check (char_length(titulo) between 2 and 160),
  corpo text not null default '' check (char_length(corpo) <= 14000),
  livro text references public.livros (ab),
  capitulo int check (capitulo is null or capitulo > 0),
  versiculo_inicio int check (versiculo_inicio is null or versiculo_inicio > 0),
  versiculo_fim int check (versiculo_fim is null or versiculo_fim >= versiculo_inicio),
  imagem_url text check (imagem_url is null or imagem_url ~ '^https://'),
  -- Vídeo só por link do YouTube nesta fase.
  video_url text check (video_url is null or video_url ~ '^https://(www\.|m\.)?(youtube\.com/|youtu\.be/)'),
  audio_url text check (audio_url is null or audio_url ~ '^https://'),
  visibilidade text not null default 'publico' check (visibilidade in ('publico', 'seguidores')),
  status text not null default 'rascunho' check (status in ('rascunho', 'publicado')),
  publicar_em timestamptz,
  oculto boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (status = 'rascunho' or publicar_em is not null),
  check (livro is not null or (capitulo is null and versiculo_inicio is null and versiculo_fim is null)),
  check (livro is null or capitulo is not null)
);
create index publicacoes_autor on public.publicacoes (autor_id, publicar_em desc);
create index publicacoes_passagem on public.publicacoes (livro, capitulo);

-- Leituras de publicação: só para a contagem do painel do pastor.
create table public.publicacoes_lidas (
  publicacao_id uuid not null references public.publicacoes (id) on delete cascade,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  lido_em timestamptz not null default now(),
  primary key (publicacao_id, usuario_id)
);
create index publicacoes_lidas_usuario on public.publicacoes_lidas (usuario_id);

create table public.inscricoes_no_plano (
  usuario_id uuid not null references auth.users (id) on delete cascade,
  plano_id uuid not null references public.planos (id) on delete cascade,
  data_inicio date not null,
  dias_concluidos int[] not null default '{}',
  -- Só um plano de pastor ativo por pessoa; os outros ficam guardados com o progresso.
  ativa boolean not null default true,
  -- Dia (no fuso de Brasília) da última leitura marcada: alimenta "leram hoje", só como número.
  ultima_leitura date,
  entrou_em timestamptz not null default now(),
  primary key (usuario_id, plano_id)
);
create unique index inscricoes_uma_ativa on public.inscricoes_no_plano (usuario_id) where ativa;
create index inscricoes_plano on public.inscricoes_no_plano (plano_id);

create table public.denuncias (
  id uuid primary key default gen_random_uuid(),
  tipo_conteudo text not null check (tipo_conteudo in ('perfil', 'plano', 'devocional', 'publicacao')),
  -- Perfil: id do pastor. Plano e publicação: id. Devocional: "plano:dia".
  conteudo_id text not null check (char_length(conteudo_id) <= 80),
  pastor_id uuid not null references public.perfis_pastor (usuario_id) on delete cascade,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  motivo text not null check (char_length(motivo) between 3 and 500),
  status text not null default 'aberta' check (status in ('aberta', 'procedente', 'improcedente')),
  decisao text check (decisao is null or char_length(decisao) <= 500),
  decidido_por uuid references auth.users (id) on delete set null,
  decidido_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (tipo_conteudo, conteudo_id, usuario_id)
);
create index denuncias_fila on public.denuncias (status, criado_em);
create index denuncias_pastor on public.denuncias (pastor_id);
create index denuncias_usuario on public.denuncias (usuario_id);
create index denuncias_decidido_por on public.denuncias (decidido_por);

alter table public.perfis_pastor enable row level security;
alter table public.verificacoes enable row level security;
alter table public.seguidores enable row level security;
alter table public.planos enable row level security;
alter table public.dias_do_plano enable row level security;
alter table public.devocionais_pastor enable row level security;
alter table public.publicacoes enable row level security;
alter table public.publicacoes_lidas enable row level security;
alter table public.inscricoes_no_plano enable row level security;
alter table public.denuncias enable row level security;
revoke all on public.perfis_pastor, public.verificacoes, public.seguidores, public.planos,
  public.dias_do_plano, public.devocionais_pastor, public.publicacoes, public.publicacoes_lidas,
  public.inscricoes_no_plano, public.denuncias from anon, authenticated;

-- ============================================================ armazenamento
-- Mídia pública do pastor (foto, capa, imagens e áudios), cada um na própria pasta.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pastores-midia', 'pastores-midia', true, 83886080,
  array['image/webp', 'image/jpeg', 'image/png', 'audio/mpeg', 'audio/mp4', 'audio/x-m4a',
        'audio/aac', 'audio/ogg', 'audio/webm', 'audio/wav'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
-- Documentos de verificação: bucket PRIVADO, lido só por administrador.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('verificacao-docs', 'verificacao-docs', false, 10485760,
  array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- true quando quem chama tem perfil de pastor que não está suspenso (usado nas regras do bucket).
create function public.sou_pastor() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis_pastor
    where usuario_id = (select auth.uid()) and status <> 'suspenso');
$$;
revoke all on function public.sou_pastor() from public, anon;
grant execute on function public.sou_pastor() to authenticated;

create policy "pastores-midia: pastor envia na própria pasta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'pastores-midia' and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.sou_pastor()));
create policy "pastores-midia: pastor vê a própria pasta" on storage.objects
  for select to authenticated
  using (bucket_id = 'pastores-midia' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "pastores-midia: pastor troca o que é dele" on storage.objects
  for update to authenticated
  using (bucket_id = 'pastores-midia' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'pastores-midia' and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.sou_pastor()));
create policy "pastores-midia: pastor apaga o que é dele" on storage.objects
  for delete to authenticated
  using (bucket_id = 'pastores-midia' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- Quem pede verificação envia na própria pasta e não consegue ler de volta.
create policy "verificacao-docs: a pessoa envia na própria pasta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'verificacao-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "verificacao-docs: só administrador lê" on storage.objects
  for select to authenticated
  using (bucket_id = 'verificacao-docs' and (select public.eh_admin()));
create policy "verificacao-docs: só administrador apaga" on storage.objects
  for delete to authenticated
  using (bucket_id = 'verificacao-docs' and (select public.eh_admin()));

-- ============================================================ funções internas
create function public.bb_exigir_conta() returns uuid language plpgsql stable set search_path = '' as $$
declare v uuid := (select auth.uid());
begin
  if v is null then raise exception 'Entre na sua conta para continuar.' using errcode = '28000'; end if;
  return v;
end $$;

create function public.bb_sem_acento(t text) returns text language sql immutable set search_path = '' as $$
  select lower(translate(coalesce(t, ''),
    'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ',
    'aaaaaeeeeiiiiooooouuuucnaaaaaeeeeiiiiooooouuuucn'));
$$;

create function public.bb_hoje() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Sao_Paulo')::date;
$$;

-- Endereço de arquivo aceito: vazio ou dentro da pasta da própria pessoa no bucket público.
create function public.bb_midia_ok(p_url text, p_user uuid) returns boolean
language sql immutable set search_path = '' as $$
  select p_url is null or p_url ~ ('^https://[a-z0-9.-]+/storage/v1/object/public/pastores-midia/'
    || p_user::text || '/[A-Za-z0-9._/-]+$');
$$;

-- PIX, pedido de oferta ou link de venda não entram em devocional nem publicação nesta fase.
create function public.bb_sem_dinheiro(variadic p_textos text[]) returns void
language plpgsql immutable set search_path = '' as $$
begin
  if array_to_string(p_textos, ' ') ~* '\mpix\M|hotmart|kiwify|eduzz' then
    raise exception 'Nesta fase não entram PIX, pedidos de oferta nem links de venda no conteúdo.';
  end if;
end $$;

create function public.bb_perfil_pastor(p_exigir_verificado boolean) returns public.perfis_pastor
language plpgsql stable security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_conta(); v public.perfis_pastor;
begin
  select * into v from public.perfis_pastor where usuario_id = v_user;
  if v.usuario_id is null then
    raise exception 'Crie o seu perfil de pastor para usar o Estúdio.';
  end if;
  if v.status = 'suspenso' then
    raise exception 'Seu perfil está suspenso. Fale com a equipe do Back to Base.';
  end if;
  if p_exigir_verificado and v.status <> 'verificado' then
    raise exception 'Só pastor verificado publica. Seu perfil ainda está em análise; o conteúdo fica salvo como rascunho.';
  end if;
  return v;
end $$;

-- Quem chama pode ver um conteúdo com esta visibilidade?
create function public.bb_pode_ver(p_visibilidade text, p_autor uuid, p_igreja uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_visibilidade = 'publico'
    or p_autor = (select auth.uid())
    or (p_visibilidade = 'seguidores' and exists (select 1 from public.seguidores s
          where s.pastor_id = p_autor and s.usuario_id = (select auth.uid())))
    or (p_visibilidade = 'igreja' and exists (select 1 from public.membros_igreja m
          where m.igreja_id = p_igreja and m.user_id = (select auth.uid())));
$$;

create function public.bb_autor_json(p public.perfis_pastor) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('id', p.usuario_id, 'slug', p.slug, 'nome', p.nome_publico,
    'foto_url', p.foto_url, 'igreja', p.igreja, 'verificado', p.status = 'verificado');
$$;

-- Plano no ar e visível para quem chama (o autor e o administrador sempre veem).
create function public.bb_plano_visivel(p public.planos) returns boolean
language sql stable security definer set search_path = '' as $$
  select p.autor_id = (select auth.uid())
    or (select public.eh_admin())
    or (p.status = 'publicado' and not p.oculto
        and exists (select 1 from public.perfis_pastor a where a.usuario_id = p.autor_id and a.status = 'verificado')
        and public.bb_pode_ver(p.visibilidade, p.autor_id, p.igreja_id));
$$;

create function public.bb_publicacao_json(p public.publicacoes, a public.perfis_pastor, p_inteira boolean)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'tipo', p.tipo, 'titulo', p.titulo,
    'resumo', case when char_length(p.corpo) > 280 then left(p.corpo, 280) || '…' else p.corpo end,
    'corpo', case when p_inteira then p.corpo end,
    'livro', p.livro, 'capitulo', p.capitulo, 'versiculo_inicio', p.versiculo_inicio,
    'versiculo_fim', p.versiculo_fim, 'imagem_url', p.imagem_url, 'video_url', p.video_url,
    'audio_url', p.audio_url, 'visibilidade', p.visibilidade, 'status', p.status,
    'publicar_em', p.publicar_em, 'oculto', p.oculto, 'autor', public.bb_autor_json(a));
$$;

-- Capítulos diferentes e válidos cobertos pelo plano.
create function public.bb_plano_cobertura(p_plano uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(distinct c.cap)::int
  from public.dias_do_plano d cross join lateral unnest(d.leituras) c(cap)
  join public.livros l on l.ab = regexp_replace(c.cap, '\.[0-9]+$', '')
  where d.plano_id = p_plano and c.cap ~ '\.[0-9]{1,3}$'
    and (regexp_match(c.cap, '\.([0-9]+)$'))[1]::int between 1 and l.caps;
$$;

-- Confere se o plano pode ficar no ar; devolve o motivo ou null.
create function public.bb_plano_impedimento(p_plano uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare v public.planos; v_cobertos int; v_com_leitura int;
begin
  select * into v from public.planos where id = p_plano;
  select count(*) into v_com_leitura from public.dias_do_plano
  where plano_id = p_plano and cardinality(leituras) > 0;
  if v_com_leitura = 0 then return 'O plano ainda não tem nenhuma leitura.'; end if;
  if v.biblia_inteira then
    v_cobertos := public.bb_plano_cobertura(p_plano);
    if v_cobertos < 1189 then
      return format('O plano diz "Bíblia inteira", mas cobre %s de 1.189 capítulos. Complete as leituras ou desmarque "Bíblia inteira".', v_cobertos);
    end if;
  end if;
  return null;
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'bb_exigir_conta()', 'bb_sem_acento(text)', 'bb_hoje()', 'bb_midia_ok(text, uuid)',
    'bb_sem_dinheiro(text[])', 'bb_perfil_pastor(boolean)', 'bb_pode_ver(text, uuid, uuid)',
    'bb_autor_json(public.perfis_pastor)', 'bb_plano_visivel(public.planos)',
    'bb_publicacao_json(public.publicacoes, public.perfis_pastor, boolean)',
    'bb_plano_cobertura(uuid)', 'bb_plano_impedimento(uuid)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;

-- ============================================================ perfil do pastor e verificação
create function public.pastor_cadastrar(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_conta(); v_base text; v_slug text; v_n int := 1;
  v_nome text := trim(coalesce(p ->> 'nome_publico', ''));
  v_completo text := trim(coalesce(p ->> 'nome_completo', ''));
  v_link text := trim(coalesce(p ->> 'link_oficial', ''));
  v_comp text := nullif(trim(p ->> 'comprovacao_path'), '');
  v_doc text := nullif(trim(p ->> 'documento_foto_path'), '');
begin
  if exists (select 1 from public.perfis_pastor where usuario_id = v_user) then
    raise exception 'Você já tem um perfil de pastor.';
  end if;
  if coalesce((p ->> 'aceitou_termos')::boolean, false) is not true then
    raise exception 'É preciso aceitar os termos de autor.';
  end if;
  if char_length(v_nome) < 2 or char_length(v_completo) < 3 then
    raise exception 'Preencha o nome completo e o nome que vai aparecer no perfil.';
  end if;
  if coalesce(p ->> 'cargo', '') not in ('titular', 'auxiliar') then raise exception 'Escolha o cargo: titular ou auxiliar.'; end if;
  if upper(coalesce(p ->> 'estado', '')) !~ '^[A-Z]{2}$' then raise exception 'Escolha a UF.'; end if;
  if char_length(trim(coalesce(p ->> 'igreja', ''))) < 2 or char_length(trim(coalesce(p ->> 'cidade', ''))) < 2 then
    raise exception 'Preencha a igreja e a cidade.';
  end if;
  if v_link !~ '^https://' then raise exception 'O link oficial da igreja precisa começar com https://'; end if;
  if coalesce(p ->> 'tipo_documento', '') not in ('credencial', 'certificado', 'carta') then
    raise exception 'Escolha o tipo da comprovação ministerial.';
  end if;
  if v_comp is null or v_doc is null
     or left(v_comp, 37) <> v_user::text || '/' or left(v_doc, 37) <> v_user::text || '/' then
    raise exception 'Envie a comprovação ministerial e o documento com foto.';
  end if;
  if not public.bb_midia_ok(nullif(p ->> 'foto_url', ''), v_user) then raise exception 'Envie a foto pelo app.'; end if;

  v_base := trim(both '-' from regexp_replace(public.bb_sem_acento(v_nome), '[^a-z0-9]+', '-', 'g'));
  if char_length(v_base) < 3 then v_base := 'pastor-' || v_base; end if;
  v_base := trim(both '-' from left(v_base, 56));
  v_slug := v_base;
  while exists (select 1 from public.perfis_pastor where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;

  insert into public.perfis_pastor (usuario_id, slug, nome_publico, nome_completo, foto_url, igreja, cargo,
    cidade, estado, denominacao, bio, link_oficial, aceitou_termos_em)
  values (v_user, v_slug, v_nome, v_completo, nullif(p ->> 'foto_url', ''), trim(p ->> 'igreja'), p ->> 'cargo',
    trim(p ->> 'cidade'), upper(p ->> 'estado'), nullif(trim(p ->> 'denominacao'), ''),
    nullif(trim(p ->> 'bio'), ''), v_link, now());
  insert into public.verificacoes (pastor_id, tipo_documento, comprovacao_path, documento_foto_path)
  values (v_user, p ->> 'tipo_documento', v_comp, v_doc);
  return v_slug;
end $$;

-- O próprio perfil, a última análise e os avisos (conteúdo oculto por denúncia).
create function public.pastor_meu() returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(p) - 'usuario_id' || jsonb_build_object(
    'id', p.usuario_id,
    'seguidores', (select count(*) from public.seguidores s where s.pastor_id = p.usuario_id),
    'verificacao', (select jsonb_build_object('status', v.status, 'mensagem', v.mensagem,
        'tipo_documento', v.tipo_documento, 'enviada_em', v.criado_em, 'analisado_em', v.analisado_em)
      from public.verificacoes v where v.pastor_id = p.usuario_id order by v.criado_em desc limit 1),
    'ocultos', coalesce((select jsonb_agg(x) from (
        select jsonb_build_object('tipo', 'publicacao', 'id', b.id::text, 'titulo', b.titulo) x
          from public.publicacoes b where b.autor_id = p.usuario_id and b.oculto
        union all
        select jsonb_build_object('tipo', 'plano', 'id', l.id::text, 'titulo', l.titulo)
          from public.planos l where l.autor_id = p.usuario_id and l.oculto
        union all
        select jsonb_build_object('tipo', 'devocional', 'id', d.plano_id::text || ':' || d.dia,
            'titulo', 'Dia ' || d.dia || ' · ' || d.titulo)
          from public.devocionais_pastor d join public.planos l on l.id = d.plano_id
          where l.autor_id = p.usuario_id and d.oculto) o), '[]'::jsonb))
  from public.perfis_pastor p where p.usuario_id = (select auth.uid());
$$;

-- Atualiza o perfil. Trocar nome ou igreja depois de verificado volta para "pendente".
create function public.pastor_atualizar(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare v public.perfis_pastor := public.bb_perfil_pastor(false); v_links jsonb := '{}'::jsonb; k text;
  v_nome text := trim(coalesce(p ->> 'nome_publico', v.nome_publico));
  v_completo text := trim(coalesce(p ->> 'nome_completo', v.nome_completo));
  v_igreja text := trim(coalesce(p ->> 'igreja', v.igreja));
  v_link text := trim(coalesce(p ->> 'link_oficial', v.link_oficial));
  v_foto text := case when p ? 'foto_url' then nullif(p ->> 'foto_url', '') else v.foto_url end;
  v_capa text := case when p ? 'capa_url' then nullif(p ->> 'capa_url', '') else v.capa_url end;
  v_status text := v.status;
begin
  if char_length(v_nome) < 2 or char_length(v_completo) < 3 or char_length(v_igreja) < 2 then
    raise exception 'Preencha o nome e a igreja.';
  end if;
  if v_link !~ '^https://' then raise exception 'O link oficial da igreja precisa começar com https://'; end if;
  if not public.bb_midia_ok(v_foto, v.usuario_id) or not public.bb_midia_ok(v_capa, v.usuario_id) then
    raise exception 'Envie a foto e a capa pelo app.';
  end if;
  if char_length(coalesce(p ->> 'bio', '')) > 400 then raise exception 'A bio tem até 400 caracteres.'; end if;
  if p ? 'cargo' and p ->> 'cargo' not in ('titular', 'auxiliar') then raise exception 'Cargo inválido.'; end if;
  if p ? 'links' then
    foreach k in array array['instagram', 'youtube', 'site'] loop
      if nullif(trim(p -> 'links' ->> k), '') is not null then
        if trim(p -> 'links' ->> k) !~ '^https://' or char_length(trim(p -> 'links' ->> k)) > 300 then
          raise exception 'Os links precisam começar com https://';
        end if;
        v_links := v_links || jsonb_build_object(k, trim(p -> 'links' ->> k));
      end if;
    end loop;
  else
    v_links := v.links;
  end if;
  if v.status = 'verificado' and (v_nome <> v.nome_publico or v_completo <> v.nome_completo or v_igreja <> v.igreja) then
    v_status := 'pendente';
    insert into public.verificacoes (pastor_id, mensagem)
    values (v.usuario_id, 'Reanálise: o nome ou a igreja mudou depois da verificação.');
  end if;
  update public.perfis_pastor set
    nome_publico = v_nome, nome_completo = v_completo, igreja = v_igreja, link_oficial = v_link,
    foto_url = v_foto, capa_url = v_capa,
    cargo = coalesce(p ->> 'cargo', cargo),
    cidade = coalesce(nullif(trim(p ->> 'cidade'), ''), cidade),
    estado = coalesce(upper(nullif(p ->> 'estado', '')), estado),
    denominacao = case when p ? 'denominacao' then nullif(trim(p ->> 'denominacao'), '') else denominacao end,
    bio = case when p ? 'bio' then nullif(trim(p ->> 'bio'), '') else bio end,
    links = v_links, status = v_status, atualizado_em = now()
  where usuario_id = v.usuario_id;
  return v_status;
end $$;

-- Reenvia os documentos depois de "mais informação" ou recusa.
create function public.pastor_reenviar(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.perfis_pastor := public.bb_perfil_pastor(false);
  v_comp text := nullif(trim(p ->> 'comprovacao_path'), '');
  v_doc text := nullif(trim(p ->> 'documento_foto_path'), '');
begin
  if v.status = 'verificado' then raise exception 'Seu perfil já está verificado.'; end if;
  if exists (select 1 from public.verificacoes where pastor_id = v.usuario_id and status = 'enviada') then
    raise exception 'Seus documentos já estão na fila de análise.';
  end if;
  if coalesce(p ->> 'tipo_documento', '') not in ('credencial', 'certificado', 'carta') then
    raise exception 'Escolha o tipo da comprovação ministerial.';
  end if;
  if v_comp is null or v_doc is null
     or left(v_comp, 37) <> v.usuario_id::text || '/' or left(v_doc, 37) <> v.usuario_id::text || '/' then
    raise exception 'Envie a comprovação ministerial e o documento com foto.';
  end if;
  insert into public.verificacoes (pastor_id, tipo_documento, comprovacao_path, documento_foto_path)
  values (v.usuario_id, p ->> 'tipo_documento', v_comp, v_doc);
end $$;

-- ============================================================ leitor: explorar, perfil, seguir
create function public.pastores_explorar(p_busca text default '') returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x.j order by x.seguidores desc, x.nome), '[]'::jsonb)
  from (
    select p.nome_publico as nome,
      (select count(*) from public.seguidores s where s.pastor_id = p.usuario_id) as seguidores,
      public.bb_autor_json(p) || jsonb_build_object('cidade', p.cidade, 'estado', p.estado,
        'denominacao', p.denominacao, 'bio', p.bio,
        'seguidores', (select count(*) from public.seguidores s where s.pastor_id = p.usuario_id),
        'eu_sigo', exists (select 1 from public.seguidores s
          where s.pastor_id = p.usuario_id and s.usuario_id = (select auth.uid()))) as j
    from public.perfis_pastor p
    where p.status = 'verificado'
      and (coalesce(trim(p_busca), '') = '' or public.bb_sem_acento(
            p.nome_publico || ' ' || p.cidade || ' ' || p.estado || ' ' || coalesce(p.denominacao, '') || ' ' || p.igreja)
          like '%' || replace(replace(public.bb_sem_acento(trim(p_busca)), '%', ''), '_', '') || '%')
    limit 60
  ) x;
$$;

-- Perfil público: só verificado (o próprio pastor e o administrador veem em qualquer status).
create function public.pastor_publico(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select public.bb_autor_json(p) || jsonb_build_object(
    'capa_url', p.capa_url, 'cidade', p.cidade, 'estado', p.estado, 'denominacao', p.denominacao,
    'cargo', p.cargo, 'bio', p.bio, 'link_oficial', p.link_oficial, 'links', p.links, 'status', p.status,
    'meu', p.usuario_id = (select auth.uid()),
    'seguidores', (select count(*) from public.seguidores s where s.pastor_id = p.usuario_id),
    'eu_sigo', exists (select 1 from public.seguidores s
      where s.pastor_id = p.usuario_id and s.usuario_id = (select auth.uid())),
    'planos', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'titulo', l.titulo,
        'descricao', l.descricao, 'capa_url', l.capa_url, 'total_dias', l.total_dias,
        'biblia_inteira', l.biblia_inteira, 'visibilidade', l.visibilidade,
        'inscritos', (select count(*) from public.inscricoes_no_plano i where i.plano_id = l.id and i.ativa))
        order by l.publicado_em desc)
      from public.planos l where l.autor_id = p.usuario_id and l.status = 'publicado' and not l.oculto
        and p.status = 'verificado' and public.bb_pode_ver(l.visibilidade, l.autor_id, l.igreja_id)), '[]'::jsonb))
  from public.perfis_pastor p
  where p.slug = lower(trim(p_slug))
    and (p.status = 'verificado' or p.usuario_id = (select auth.uid()) or (select public.eh_admin()));
$$;

create function public.pastor_seguir(p_pastor uuid, p_seguir boolean) returns bigint
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_conta();
begin
  if p_seguir then
    if not exists (select 1 from public.perfis_pastor where usuario_id = p_pastor and status = 'verificado') then
      raise exception 'Perfil não encontrado.';
    end if;
    if p_pastor = v_user then raise exception 'Este é o seu próprio perfil.'; end if;
    insert into public.seguidores (usuario_id, pastor_id) values (v_user, p_pastor) on conflict do nothing;
  else
    delete from public.seguidores where usuario_id = v_user and pastor_id = p_pastor;
  end if;
  return (select count(*) from public.seguidores where pastor_id = p_pastor);
end $$;

-- Os pastores que EU sigo (a pessoa só vê a própria lista).
create function public.seguindo_pastores() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public.bb_autor_json(p) || jsonb_build_object('cidade', p.cidade, 'estado', p.estado)
    order by s.criado_em desc), '[]'::jsonb)
  from public.seguidores s join public.perfis_pastor p on p.usuario_id = s.pastor_id
  where s.usuario_id = (select auth.uid()) and p.status = 'verificado';
$$;

-- ============================================================ planos
create function public.plano_salvar(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v public.perfis_pastor := public.bb_perfil_pastor(false); v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_dias jsonb := coalesce(p -> 'dias', '[]'::jsonb); v_total int; v_ruim text; v_igreja uuid;
  v_vis text := coalesce(p ->> 'visibilidade', 'publico'); v_status text; v_motivo text;
begin
  if jsonb_typeof(v_dias) <> 'array' then raise exception 'Plano inválido.'; end if;
  v_total := jsonb_array_length(v_dias);
  if v_total < 1 or v_total > 730 then raise exception 'O plano precisa ter de 1 a 730 dias.'; end if;
  if char_length(trim(coalesce(p ->> 'titulo', ''))) < 2 then raise exception 'Dê um título ao plano.'; end if;
  if char_length(coalesce(p ->> 'descricao', '')) > 600 then raise exception 'A descrição tem até 600 caracteres.'; end if;
  if v_vis not in ('publico', 'seguidores', 'igreja') then raise exception 'Visibilidade inválida.'; end if;
  if not public.bb_midia_ok(nullif(p ->> 'capa_url', ''), v.usuario_id) then raise exception 'Envie a capa pelo app.'; end if;
  if v_vis = 'igreja' then
    select igreja_id into v_igreja from public.membros_igreja
    where user_id = v.usuario_id and papel in ('titular', 'autor');
    if v_igreja is null then
      raise exception 'Para publicar só para a igreja, você precisa ser pastor titular ou autor de uma igreja cadastrada em Minha igreja.';
    end if;
  end if;
  -- Todo capítulo precisa existir na Bíblia.
  select c.cap into v_ruim
  from jsonb_array_elements(v_dias) d(caps) cross join lateral jsonb_array_elements_text(d.caps) c(cap)
  where not exists (select 1 from public.livros l
    where c.cap ~ '\.[0-9]{1,3}$' and l.ab = regexp_replace(c.cap, '\.[0-9]+$', '')
      and (regexp_match(c.cap, '\.([0-9]+)$'))[1]::int between 1 and l.caps)
  limit 1;
  if v_ruim is not null then raise exception 'O capítulo "%" não existe na Bíblia.', v_ruim; end if;
  if exists (select 1 from jsonb_array_elements(v_dias) d(caps) where jsonb_array_length(d.caps) > 60) then
    raise exception 'Um dia não pode ter mais de 60 capítulos.';
  end if;

  if v_id is null then
    insert into public.planos (autor_id, igreja_id, titulo, descricao, capa_url, modelo_origem, total_dias,
      biblia_inteira, data_inicio, visibilidade)
    values (v.usuario_id, v_igreja, trim(p ->> 'titulo'), nullif(trim(p ->> 'descricao'), ''),
      nullif(p ->> 'capa_url', ''), coalesce(nullif(p ->> 'modelo_origem', ''), 'em-branco'), v_total,
      coalesce((p ->> 'biblia_inteira')::boolean, false), nullif(p ->> 'data_inicio', '')::date, v_vis)
    returning id, status into v_id, v_status;
  else
    update public.planos set titulo = trim(p ->> 'titulo'), descricao = nullif(trim(p ->> 'descricao'), ''),
      capa_url = nullif(p ->> 'capa_url', ''), total_dias = v_total, igreja_id = v_igreja,
      modelo_origem = coalesce(nullif(p ->> 'modelo_origem', ''), modelo_origem),
      biblia_inteira = coalesce((p ->> 'biblia_inteira')::boolean, false),
      data_inicio = nullif(p ->> 'data_inicio', '')::date, visibilidade = v_vis, atualizado_em = now()
    where id = v_id and autor_id = v.usuario_id returning status into v_status;
    if v_status is null then raise exception 'Plano não encontrado.'; end if;
    delete from public.dias_do_plano where plano_id = v_id;
    delete from public.devocionais_pastor where plano_id = v_id and dia > v_total;
  end if;
  insert into public.dias_do_plano (plano_id, dia, leituras)
  select v_id, d.n::int, array(select jsonb_array_elements_text(d.caps))
  from jsonb_array_elements(v_dias) with ordinality d(caps, n);
  -- Plano que já está no ar continua valendo as regras de publicação.
  if v_status = 'publicado' then
    v_motivo := public.bb_plano_impedimento(v_id);
    if v_motivo is not null then raise exception '%', v_motivo; end if;
  end if;
  return v_id;
end $$;

create function public.plano_publicar(p_id uuid, p_publicar boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.perfis_pastor := public.bb_perfil_pastor(coalesce(p_publicar, true)); v_motivo text;
begin
  if not exists (select 1 from public.planos where id = p_id and autor_id = v.usuario_id) then
    raise exception 'Plano não encontrado.';
  end if;
  if coalesce(p_publicar, true) then
    v_motivo := public.bb_plano_impedimento(p_id);
    if v_motivo is not null then raise exception '%', v_motivo; end if;
    update public.planos set status = 'publicado', publicado_em = coalesce(publicado_em, now()), atualizado_em = now()
    where id = p_id;
  else
    update public.planos set status = 'rascunho', atualizado_em = now() where id = p_id;
  end if;
end $$;

create function public.plano_apagar(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.planos where id = p_id and autor_id = (select auth.uid());
$$;

create function public.planos_meus() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'titulo', l.titulo, 'descricao', l.descricao,
      'total_dias', l.total_dias, 'biblia_inteira', l.biblia_inteira, 'visibilidade', l.visibilidade,
      'status', l.status, 'oculto', l.oculto, 'modelo_origem', l.modelo_origem,
      'cobertos', public.bb_plano_cobertura(l.id),
      'devocionais', (select count(*) from public.devocionais_pastor d where d.plano_id = l.id),
      'inscritos', (select count(*) from public.inscricoes_no_plano i where i.plano_id = l.id and i.ativa))
    order by l.criado_em desc), '[]'::jsonb)
  from public.planos l where l.autor_id = (select auth.uid());
$$;

-- O plano com os dias. Para o autor vem sempre; para os outros, só no ar e conforme a visibilidade.
create function public.plano_ver(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', l.id, 'titulo', l.titulo, 'descricao', l.descricao, 'capa_url', l.capa_url,
    'modelo_origem', l.modelo_origem, 'total_dias', l.total_dias, 'biblia_inteira', l.biblia_inteira,
    'data_inicio', l.data_inicio, 'visibilidade', l.visibilidade, 'status', l.status, 'oculto', l.oculto,
    'meu', l.autor_id = (select auth.uid()), 'autor', public.bb_autor_json(a),
    'dias', coalesce((select jsonb_agg(to_jsonb(d.leituras) order by d.dia)
      from public.dias_do_plano d where d.plano_id = l.id), '[]'::jsonb),
    'devocionais', coalesce((select jsonb_agg(v.dia order by v.dia) from public.devocionais_pastor v
      where v.plano_id = l.id and v.status = 'publicado' and v.publicar_em <= now() and not v.oculto), '[]'::jsonb),
    'inscritos', (select count(*) from public.inscricoes_no_plano i where i.plano_id = l.id and i.ativa),
    'inscricao', (select jsonb_build_object('data_inicio', i.data_inicio, 'dias_concluidos', i.dias_concluidos,
        'ativa', i.ativa)
      from public.inscricoes_no_plano i where i.plano_id = l.id and i.usuario_id = (select auth.uid())))
  from public.planos l join public.perfis_pastor a on a.usuario_id = l.autor_id
  where l.id = p_id and public.bb_plano_visivel(l);
$$;

-- ============================================================ inscrição no plano do pastor
-- Entra no plano. O plano de pastor que estava ativo fica guardado, com o progresso.
create function public.plano_entrar(p_id uuid, p_data_inicio date default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_conta(); v public.planos; v_trocou int;
begin
  select * into v from public.planos where id = p_id;
  if v.id is null or v.status <> 'publicado' or v.oculto or not public.bb_plano_visivel(v) then
    raise exception 'Este plano não está disponível.';
  end if;
  update public.inscricoes_no_plano set ativa = false
  where usuario_id = v_user and ativa and plano_id <> p_id;
  get diagnostics v_trocou = row_count;
  insert into public.inscricoes_no_plano (usuario_id, plano_id, data_inicio)
  values (v_user, p_id, coalesce(p_data_inicio, public.bb_hoje()))
  on conflict (usuario_id, plano_id) do update set ativa = true;
  return jsonb_build_object('trocou', v_trocou > 0);
end $$;

-- Sai do plano: o progresso fica guardado; p_apagar = true apaga de vez.
create function public.plano_sair(p_id uuid, p_apagar boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_conta();
begin
  if p_apagar then
    delete from public.inscricoes_no_plano where usuario_id = v_user and plano_id = p_id;
  else
    update public.inscricoes_no_plano set ativa = false where usuario_id = v_user and plano_id = p_id;
  end if;
end $$;

create function public.plano_marcar_dia(p_id uuid, p_dia int, p_feito boolean) returns int[]
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_conta(); v_dias int[];
begin
  if not exists (select 1 from public.dias_do_plano where plano_id = p_id and dia = p_dia) then
    raise exception 'Dia fora do plano.';
  end if;
  update public.inscricoes_no_plano i set
    dias_concluidos = case when p_feito
      then (select array_agg(distinct x order by x) from unnest(i.dias_concluidos || p_dia) x)
      else array_remove(i.dias_concluidos, p_dia) end,
    ultima_leitura = case when p_feito then public.bb_hoje() else i.ultima_leitura end
  where i.usuario_id = v_user and i.plano_id = p_id
  returning i.dias_concluidos into v_dias;
  if v_dias is null then raise exception 'Você não está neste plano.'; end if;
  return v_dias;
end $$;

-- Devocional de um dia do plano, se estiver no ar e o plano for visível para quem chama.
create function public.devocional_do_plano(p_plano uuid, p_dia int) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('plano_id', d.plano_id, 'dia', d.dia, 'leituras', d.leituras, 'titulo', d.titulo,
    'contexto', d.contexto, 'o_que_o_texto_diz', d.o_que_o_texto_diz,
    'cristo_em_toda_a_biblia', d.cristo_em_toda_a_biblia, 'para_hoje', d.para_hoje, 'oracao', d.oracao,
    'audio_url', d.audio_url, 'autor', public.bb_autor_json(a))
  from public.devocionais_pastor d join public.planos l on l.id = d.plano_id
  join public.perfis_pastor a on a.usuario_id = l.autor_id
  where d.plano_id = p_plano and d.dia = p_dia and public.bb_plano_visivel(l)
    and (l.autor_id = (select auth.uid())
      or (d.status = 'publicado' and d.publicar_em <= now() and not d.oculto));
$$;

-- O plano de pastor ativo de quem chama: o dia da vez, as leituras e o devocional.
create function public.plano_meu() returns jsonb
language sql stable security definer set search_path = '' as $$
  with eu as (
    select i.*, l.titulo, l.total_dias, l.autor_id,
      (select min(d.dia) from public.dias_do_plano d
        where d.plano_id = i.plano_id and cardinality(d.leituras) > 0 and d.dia <> all (i.dias_concluidos)) as dia_atual,
      (select count(*) from public.dias_do_plano d
        where d.plano_id = i.plano_id and cardinality(d.leituras) > 0) as dias_com_leitura
    from public.inscricoes_no_plano i join public.planos l on l.id = i.plano_id
    where i.usuario_id = (select auth.uid()) and i.ativa and public.bb_plano_visivel(l)
  )
  select jsonb_build_object('plano_id', eu.plano_id, 'titulo', eu.titulo, 'total_dias', eu.total_dias,
    'data_inicio', eu.data_inicio, 'dias_concluidos', eu.dias_concluidos,
    'dias_com_leitura', eu.dias_com_leitura, 'dia_atual', eu.dia_atual,
    'leituras', coalesce((select to_jsonb(d.leituras) from public.dias_do_plano d
      where d.plano_id = eu.plano_id and d.dia = eu.dia_atual), '[]'::jsonb),
    'devocional', public.devocional_do_plano(eu.plano_id, eu.dia_atual),
    'autor', public.bb_autor_json(a))
  from eu join public.perfis_pastor a on a.usuario_id = eu.autor_id;
$$;

-- ============================================================ devocionais do plano
create function public.devocionais_pastor_salvar(p_plano uuid, p_linhas jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare v public.perfis_pastor; v_total int; v_publica boolean; v_n int; r jsonb;
begin
  if jsonb_typeof(p_linhas) <> 'array' or jsonb_array_length(p_linhas) = 0 then
    raise exception 'Nada para salvar.';
  end if;
  v_publica := exists (select 1 from jsonb_array_elements(p_linhas) x where x ->> 'status' = 'publicado');
  v := public.bb_perfil_pastor(v_publica);
  select total_dias into v_total from public.planos where id = p_plano and autor_id = v.usuario_id;
  if v_total is null then raise exception 'Plano não encontrado.'; end if;
  for r in select * from jsonb_array_elements(p_linhas) loop
    if coalesce((r ->> 'dia')::int, 0) not between 1 and v_total then
      raise exception 'O dia % está fora do plano (1 a %).', r ->> 'dia', v_total;
    end if;
    if char_length(trim(coalesce(r ->> 'titulo', ''))) < 2 then
      raise exception 'O dia % está sem título.', r ->> 'dia';
    end if;
    if coalesce(r ->> 'status', 'rascunho') not in ('rascunho', 'publicado') then raise exception 'Status inválido.'; end if;
    if nullif(trim(r ->> 'audio_url'), '') is not null and trim(r ->> 'audio_url') !~ '^https://' then
      raise exception 'O endereço do áudio precisa começar com https://';
    end if;
    perform public.bb_sem_dinheiro(r ->> 'titulo', r ->> 'contexto', r ->> 'o_que_o_texto_diz',
      r ->> 'cristo_em_toda_a_biblia', r ->> 'para_hoje', r ->> 'oracao');
  end loop;
  insert into public.devocionais_pastor (plano_id, dia, leituras, titulo, contexto, o_que_o_texto_diz,
    cristo_em_toda_a_biblia, para_hoje, oracao, audio_url, status, publicar_em)
  select p_plano, (x ->> 'dia')::int, coalesce(trim(x ->> 'leituras'), ''), trim(x ->> 'titulo'),
    coalesce(x ->> 'contexto', ''), coalesce(x ->> 'o_que_o_texto_diz', ''),
    coalesce(x ->> 'cristo_em_toda_a_biblia', ''), coalesce(x ->> 'para_hoje', ''), coalesce(x ->> 'oracao', ''),
    nullif(trim(x ->> 'audio_url'), ''), coalesce(x ->> 'status', 'rascunho'),
    case when x ->> 'status' = 'publicado'
      then coalesce(nullif(x ->> 'publicar_em', '')::timestamptz, now())
      else nullif(x ->> 'publicar_em', '')::timestamptz end
  from jsonb_array_elements(p_linhas) x
  on conflict (plano_id, dia) do update set leituras = excluded.leituras, titulo = excluded.titulo,
    contexto = excluded.contexto, o_que_o_texto_diz = excluded.o_que_o_texto_diz,
    cristo_em_toda_a_biblia = excluded.cristo_em_toda_a_biblia, para_hoje = excluded.para_hoje,
    oracao = excluded.oracao, audio_url = excluded.audio_url, status = excluded.status,
    publicar_em = excluded.publicar_em, atualizado_em = now();
  get diagnostics v_n = row_count;
  return v_n;
end $$;

create function public.devocionais_pastor_meus(p_plano uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(d) - 'plano_id' order by d.dia), '[]'::jsonb)
  from public.devocionais_pastor d join public.planos l on l.id = d.plano_id
  where d.plano_id = p_plano and l.autor_id = (select auth.uid());
$$;

create function public.devocional_pastor_apagar(p_plano uuid, p_dia int) returns void
language sql security definer set search_path = '' as $$
  delete from public.devocionais_pastor d using public.planos l
  where d.plano_id = p_plano and d.dia = p_dia and l.id = d.plano_id and l.autor_id = (select auth.uid());
$$;

-- ============================================================ publicações
create function public.publicacao_salvar(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_publica boolean := coalesce(p ->> 'status', 'rascunho') = 'publicado';
  v public.perfis_pastor := public.bb_perfil_pastor(v_publica); v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_corpo text := coalesce(p ->> 'corpo', ''); v_livro text := nullif(p ->> 'livro', '');
  v_cap int := nullif(p ->> 'capitulo', '')::int; v_vi int := nullif(p ->> 'versiculo_inicio', '')::int;
  v_vf int := nullif(p ->> 'versiculo_fim', '')::int;
  v_video text := nullif(trim(p ->> 'video_url'), ''); v_audio text := nullif(trim(p ->> 'audio_url'), '');
  v_quando timestamptz := nullif(p ->> 'publicar_em', '')::timestamptz;
begin
  if coalesce(p ->> 'tipo', '') not in ('palavra', 'reflexao', 'analise', 'pregacao') then raise exception 'Escolha o tipo da publicação.'; end if;
  if char_length(trim(coalesce(p ->> 'titulo', ''))) < 2 then raise exception 'Dê um título à publicação.'; end if;
  if coalesce(p ->> 'status', 'rascunho') not in ('rascunho', 'publicado') then raise exception 'Status inválido.'; end if;
  if coalesce(p ->> 'visibilidade', 'publico') not in ('publico', 'seguidores') then raise exception 'Visibilidade inválida.'; end if;
  if trim(v_corpo) <> '' and cardinality(regexp_split_to_array(trim(v_corpo), '\s+')) > 1500 then
    raise exception 'O texto passa de 1.500 palavras.';
  end if;
  if v_livro is not null then
    if v_cap is null or not exists (select 1 from public.livros where ab = v_livro and v_cap between 1 and caps) then
      raise exception 'A passagem escolhida não existe.';
    end if;
    if v_vf is not null and v_vi is null then v_vi := v_vf; end if;
    if v_vf is not null and v_vf < v_vi then raise exception 'O versículo final vem antes do inicial.'; end if;
  else
    v_cap := null; v_vi := null; v_vf := null;
  end if;
  if v_video is not null and v_video !~ '^https://(www\.|m\.)?(youtube\.com/(watch\?|live/|shorts/|embed/)|youtu\.be/)' then
    raise exception 'Nesta fase o vídeo entra só por link do YouTube.';
  end if;
  if v_audio is not null and v_audio !~ '^https://' then raise exception 'O endereço do áudio precisa começar com https://'; end if;
  if p ->> 'tipo' <> 'pregacao' then v_video := null; v_audio := null; end if;
  if v_publica and p ->> 'tipo' = 'pregacao' and v_video is null and v_audio is null then
    raise exception 'A pregação precisa do link do YouTube ou do áudio.';
  end if;
  if v_publica and p ->> 'tipo' <> 'pregacao' and trim(v_corpo) = '' then raise exception 'Escreva o texto antes de publicar.'; end if;
  if not public.bb_midia_ok(nullif(p ->> 'imagem_url', ''), v.usuario_id) then raise exception 'Envie a imagem pelo app.'; end if;
  perform public.bb_sem_dinheiro(p ->> 'titulo', v_corpo);
  if v_publica then v_quando := coalesce(v_quando, now()); end if;

  if v_id is null then
    insert into public.publicacoes (autor_id, tipo, titulo, corpo, livro, capitulo, versiculo_inicio, versiculo_fim,
      imagem_url, video_url, audio_url, visibilidade, status, publicar_em)
    values (v.usuario_id, p ->> 'tipo', trim(p ->> 'titulo'), v_corpo, v_livro, v_cap, v_vi, v_vf,
      nullif(p ->> 'imagem_url', ''), v_video, v_audio, coalesce(p ->> 'visibilidade', 'publico'),
      coalesce(p ->> 'status', 'rascunho'), v_quando)
    returning id into v_id;
  else
    update public.publicacoes set tipo = p ->> 'tipo', titulo = trim(p ->> 'titulo'), corpo = v_corpo,
      livro = v_livro, capitulo = v_cap, versiculo_inicio = v_vi, versiculo_fim = v_vf,
      imagem_url = nullif(p ->> 'imagem_url', ''), video_url = v_video, audio_url = v_audio,
      visibilidade = coalesce(p ->> 'visibilidade', 'publico'), status = coalesce(p ->> 'status', 'rascunho'),
      publicar_em = v_quando, atualizado_em = now()
    where id = v_id and autor_id = v.usuario_id returning id into v_id;
    if v_id is null then raise exception 'Publicação não encontrada.'; end if;
  end if;
  return v_id;
end $$;

create function public.publicacao_apagar(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.publicacoes where id = p_id and autor_id = (select auth.uid());
$$;

create function public.publicacoes_minhas() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public.bb_publicacao_json(b, a, true) || jsonb_build_object(
      'leituras', (select count(*) from public.publicacoes_lidas x where x.publicacao_id = b.id))
    order by coalesce(b.publicar_em, b.criado_em) desc), '[]'::jsonb)
  from public.publicacoes b join public.perfis_pastor a on a.usuario_id = b.autor_id
  where b.autor_id = (select auth.uid());
$$;

-- Últimas publicações no ar de um pastor (com filtro por tipo).
create function public.publicacoes_do_pastor(p_slug text, p_tipo text default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public.bb_publicacao_json(b, a, false) order by b.publicar_em desc), '[]'::jsonb)
  from public.publicacoes b join public.perfis_pastor a on a.usuario_id = b.autor_id
  where b.id in (select x.id from public.publicacoes x join public.perfis_pastor y on y.usuario_id = x.autor_id
    where y.slug = lower(trim(p_slug)) and y.status = 'verificado'
      and x.status = 'publicado' and x.publicar_em <= now() and not x.oculto
      and (p_tipo is null or x.tipo = p_tipo)
      and public.bb_pode_ver(x.visibilidade, x.autor_id, null)
    order by x.publicar_em desc limit 40);
$$;

-- Linha do tempo: publicações no ar dos pastores que EU sigo.
create function public.publicacoes_seguindo(p_tipo text default null, p_limite int default 30) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public.bb_publicacao_json(b, a, false) order by b.publicar_em desc), '[]'::jsonb)
  from public.publicacoes b join public.perfis_pastor a on a.usuario_id = b.autor_id
  where b.id in (select x.id from public.publicacoes x
    join public.seguidores s on s.pastor_id = x.autor_id and s.usuario_id = (select auth.uid())
    join public.perfis_pastor y on y.usuario_id = x.autor_id and y.status = 'verificado'
    where x.status = 'publicado' and x.publicar_em <= now() and not x.oculto
      and (p_tipo is null or x.tipo = p_tipo)
    order by x.publicar_em desc limit least(greatest(coalesce(p_limite, 30), 1), 60));
$$;

-- Publicações ligadas a uma passagem (aba "Dos pastores" da Bíblia).
create function public.publicacoes_da_passagem(p_livro text, p_capitulo int, p_versiculo int default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public.bb_publicacao_json(b, a, false) order by b.publicar_em desc), '[]'::jsonb)
  from public.publicacoes b join public.perfis_pastor a on a.usuario_id = b.autor_id
  where b.id in (select x.id from public.publicacoes x join public.perfis_pastor y on y.usuario_id = x.autor_id
    where x.livro = p_livro and x.capitulo = p_capitulo and y.status = 'verificado'
      and x.status = 'publicado' and x.publicar_em <= now() and not x.oculto
      and (p_versiculo is null or x.versiculo_inicio is null
        or p_versiculo between x.versiculo_inicio and coalesce(x.versiculo_fim, x.versiculo_inicio))
      and public.bb_pode_ver(x.visibilidade, x.autor_id, null)
    order by x.publicar_em desc limit 20);
$$;

-- A publicação inteira. Com conta, conta uma leitura (só o número vai para o painel do pastor).
create function public.publicacao_ver(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := (select auth.uid()); b public.publicacoes; a public.perfis_pastor;
begin
  select * into b from public.publicacoes where id = p_id;
  if b.id is null then return null; end if;
  select * into a from public.perfis_pastor where usuario_id = b.autor_id;
  if not (b.autor_id = v_user or (select public.eh_admin())
      or (a.status = 'verificado' and b.status = 'publicado' and b.publicar_em <= now() and not b.oculto
          and public.bb_pode_ver(b.visibilidade, b.autor_id, null))) then
    return null;
  end if;
  if v_user is not null and v_user <> b.autor_id then
    insert into public.publicacoes_lidas (publicacao_id, usuario_id) values (p_id, v_user) on conflict do nothing;
  end if;
  return public.bb_publicacao_json(b, a, true);
end $$;

-- ============================================================ denúncias
-- Três denúncias abertas ocultam o conteúdo até a revisão do administrador.
create function public.denunciar(p_tipo text, p_id text, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_conta(); v_pastor uuid; v_abertas int;
begin
  if char_length(trim(coalesce(p_motivo, ''))) < 3 then raise exception 'Conte em poucas palavras o motivo.'; end if;
  if p_tipo = 'perfil' then
    select usuario_id into v_pastor from public.perfis_pastor where usuario_id::text = p_id;
  elsif p_tipo = 'plano' then
    select autor_id into v_pastor from public.planos where id::text = p_id;
  elsif p_tipo = 'publicacao' then
    select autor_id into v_pastor from public.publicacoes where id::text = p_id;
  elsif p_tipo = 'devocional' then
    select l.autor_id into v_pastor from public.devocionais_pastor d join public.planos l on l.id = d.plano_id
    where d.plano_id::text = split_part(p_id, ':', 1) and d.dia::text = split_part(p_id, ':', 2);
  end if;
  if v_pastor is null then raise exception 'Conteúdo não encontrado.'; end if;
  if v_pastor = v_user then raise exception 'Este conteúdo é seu.'; end if;
  insert into public.denuncias (tipo_conteudo, conteudo_id, pastor_id, usuario_id, motivo)
  values (p_tipo, p_id, v_pastor, v_user, left(trim(p_motivo), 500))
  on conflict (tipo_conteudo, conteudo_id, usuario_id) do nothing;
  select count(*) into v_abertas from public.denuncias
  where tipo_conteudo = p_tipo and conteudo_id = p_id and status = 'aberta';
  if v_abertas >= 3 then
    if p_tipo = 'plano' then update public.planos set oculto = true where id::text = p_id;
    elsif p_tipo = 'publicacao' then update public.publicacoes set oculto = true where id::text = p_id;
    elsif p_tipo = 'devocional' then
      update public.devocionais_pastor set oculto = true
      where plano_id::text = split_part(p_id, ':', 1) and dia::text = split_part(p_id, ':', 2);
    end if;
  end if;
end $$;

-- ============================================================ painel do pastor (só números)
create function public.estudio_painel() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'seguidores', (select count(*) from public.seguidores s where s.pastor_id = p.usuario_id),
    'planos', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'titulo', l.titulo, 'status', l.status,
        'inscritos', (select count(*) from public.inscricoes_no_plano i where i.plano_id = l.id and i.ativa),
        'leram_hoje', (select count(*) from public.inscricoes_no_plano i
          where i.plano_id = l.id and i.ultima_leitura = public.bb_hoje())) order by l.criado_em desc)
      from public.planos l where l.autor_id = p.usuario_id), '[]'::jsonb),
    'publicacoes', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'titulo', x.titulo,
        'tipo', x.tipo, 'leituras', x.leituras) order by x.leituras desc, x.titulo)
      from (select b.id, b.titulo, b.tipo,
          (select count(*) from public.publicacoes_lidas r where r.publicacao_id = b.id) as leituras
        from public.publicacoes b where b.autor_id = p.usuario_id and b.status = 'publicado'
        order by leituras desc limit 5) x), '[]'::jsonb),
    'total_publicacoes', (select count(*) from public.publicacoes b
      where b.autor_id = p.usuario_id and b.status = 'publicado'))
  from public.perfis_pastor p where p.usuario_id = (select auth.uid());
$$;

-- ============================================================ administração
create function public.bb_exigir_admin() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare v uuid := public.bb_exigir_conta();
begin
  if not exists (select 1 from public.admins where user_id = v) then
    raise exception 'Só administradores.' using errcode = '42501';
  end if;
  return v;
end $$;
revoke all on function public.bb_exigir_admin() from public, anon, authenticated;

-- Fila de verificação: dados do pastor ao lado dos caminhos dos anexos (no bucket privado).
create function public.admin_verificacoes(p_todas boolean default false) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.bb_exigir_admin();
  return coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'status', v.status, 'mensagem', v.mensagem,
      'tipo_documento', v.tipo_documento, 'comprovacao_path', v.comprovacao_path,
      'documento_foto_path', v.documento_foto_path, 'criado_em', v.criado_em, 'analisado_em', v.analisado_em,
      'pastor', jsonb_build_object('id', p.usuario_id, 'slug', p.slug, 'nome_publico', p.nome_publico,
        'nome_completo', p.nome_completo, 'foto_url', p.foto_url, 'igreja', p.igreja, 'cargo', p.cargo,
        'cidade', p.cidade, 'estado', p.estado, 'denominacao', p.denominacao, 'link_oficial', p.link_oficial,
        'status', p.status)) order by v.criado_em)
    from public.verificacoes v join public.perfis_pastor p on p.usuario_id = v.pastor_id
    where p_todas or v.status = 'enviada'), '[]'::jsonb);
end $$;

-- Decisão: 'aprovar' (selo), 'mais_informacao' (com mensagem) ou 'recusar' (com motivo).
create function public.admin_verificacao_decidir(p_id uuid, p_decisao text, p_mensagem text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid := public.bb_exigir_admin(); v_pastor uuid; v_msg text := nullif(trim(p_mensagem), '');
begin
  if p_decisao not in ('aprovar', 'mais_informacao', 'recusar') then raise exception 'Decisão inválida.'; end if;
  if p_decisao <> 'aprovar' and v_msg is null then
    raise exception 'Escreva a mensagem para o pastor (o que falta ou o motivo da recusa).';
  end if;
  update public.verificacoes set
    status = case p_decisao when 'aprovar' then 'aprovada' when 'recusar' then 'recusada' else 'mais_informacao' end,
    mensagem = v_msg, analisado_por = v_admin, analisado_em = now()
  where id = p_id and status = 'enviada' returning pastor_id into v_pastor;
  if v_pastor is null then raise exception 'Este pedido já foi analisado.'; end if;
  if p_decisao = 'aprovar' then
    update public.perfis_pastor set status = 'verificado', verificado_em = now(), motivo_suspensao = null,
      atualizado_em = now()
    where usuario_id = v_pastor and status <> 'suspenso';
  else
    update public.perfis_pastor set status = 'pendente', atualizado_em = now()
    where usuario_id = v_pastor and status = 'verificado';
  end if;
end $$;

create function public.admin_pastor_suspender(p_pastor uuid, p_suspender boolean, p_motivo text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.bb_exigir_admin();
  if p_suspender and nullif(trim(p_motivo), '') is null then raise exception 'Escreva o motivo da suspensão.'; end if;
  update public.perfis_pastor set
    status = case when p_suspender then 'suspenso' when verificado_em is not null then 'verificado' else 'pendente' end,
    motivo_suspensao = case when p_suspender then left(trim(p_motivo), 500) end, atualizado_em = now()
  where usuario_id = p_pastor;
  if not found then raise exception 'Perfil não encontrado.'; end if;
end $$;

-- Fila de denúncias, agrupada por conteúdo. Não mostra quem denunciou.
create function public.admin_denuncias() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.bb_exigir_admin();
  return coalesce((select jsonb_agg(x.j order by x.total desc, x.primeira) from (
    select count(*) as total, min(d.criado_em) as primeira,
      jsonb_build_object('tipo', d.tipo_conteudo, 'conteudo_id', d.conteudo_id, 'total', count(*),
        'motivos', jsonb_agg(d.motivo order by d.criado_em),
        'pastor', (select jsonb_build_object('id', p.usuario_id, 'slug', p.slug, 'nome', p.nome_publico,
          'status', p.status) from public.perfis_pastor p where p.usuario_id = d.pastor_id),
        'titulo', case d.tipo_conteudo
          when 'publicacao' then (select b.titulo from public.publicacoes b where b.id::text = d.conteudo_id)
          when 'plano' then (select l.titulo from public.planos l where l.id::text = d.conteudo_id)
          when 'devocional' then (select 'Dia ' || v.dia || ' · ' || v.titulo from public.devocionais_pastor v
            where v.plano_id::text = split_part(d.conteudo_id, ':', 1) and v.dia::text = split_part(d.conteudo_id, ':', 2))
          else 'Perfil' end,
        'oculto', count(*) >= 3 and d.tipo_conteudo <> 'perfil') as j
    from public.denuncias d where d.status = 'aberta'
    group by d.tipo_conteudo, d.conteudo_id, d.pastor_id) x), '[]'::jsonb);
end $$;

-- Procedente: o conteúdo fica oculto (perfil: suspenso, perde o selo). Improcedente: volta ao ar.
create function public.admin_denuncia_decidir(p_tipo text, p_id text, p_procedente boolean, p_decisao text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_admin uuid := public.bb_exigir_admin(); v_pastor uuid;
begin
  select pastor_id into v_pastor from public.denuncias
  where tipo_conteudo = p_tipo and conteudo_id = p_id and status = 'aberta' limit 1;
  if v_pastor is null then raise exception 'Não há denúncia aberta para este conteúdo.'; end if;
  update public.denuncias set status = case when p_procedente then 'procedente' else 'improcedente' end,
    decisao = nullif(left(trim(p_decisao), 500), ''), decidido_por = v_admin, decidido_em = now()
  where tipo_conteudo = p_tipo and conteudo_id = p_id and status = 'aberta';
  if p_tipo = 'plano' then update public.planos set oculto = p_procedente where id::text = p_id;
  elsif p_tipo = 'publicacao' then update public.publicacoes set oculto = p_procedente where id::text = p_id;
  elsif p_tipo = 'devocional' then
    update public.devocionais_pastor set oculto = p_procedente
    where plano_id::text = split_part(p_id, ':', 1) and dia::text = split_part(p_id, ':', 2);
  elsif p_tipo = 'perfil' and p_procedente then
    update public.perfis_pastor set status = 'suspenso', atualizado_em = now(),
      motivo_suspensao = coalesce(nullif(left(trim(p_decisao), 500), ''), 'Denúncia procedente.')
    where usuario_id = v_pastor;
  end if;
end $$;

-- ============================================================ quem pode chamar
do $$
declare f text;
begin
  -- Leitura pública (sem conta): explorar, perfil, plano, devocional e publicações no ar.
  foreach f in array array[
    'pastores_explorar(text)', 'pastor_publico(text)', 'plano_ver(uuid)', 'devocional_do_plano(uuid, int)',
    'publicacoes_do_pastor(text, text)', 'publicacoes_da_passagem(text, int, int)', 'publicacao_ver(uuid)'
  ] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
  foreach f in array array[
    'pastor_cadastrar(jsonb)', 'pastor_meu()', 'pastor_atualizar(jsonb)', 'pastor_reenviar(jsonb)',
    'pastor_seguir(uuid, boolean)', 'seguindo_pastores()', 'plano_salvar(jsonb)', 'plano_publicar(uuid, boolean)',
    'plano_apagar(uuid)', 'planos_meus()', 'plano_entrar(uuid, date)', 'plano_sair(uuid, boolean)',
    'plano_marcar_dia(uuid, int, boolean)', 'plano_meu()', 'devocionais_pastor_salvar(uuid, jsonb)',
    'devocionais_pastor_meus(uuid)', 'devocional_pastor_apagar(uuid, int)', 'publicacao_salvar(jsonb)',
    'publicacao_apagar(uuid)', 'publicacoes_minhas()', 'publicacoes_seguindo(text, int)',
    'denunciar(text, text, text)', 'estudio_painel()', 'admin_verificacoes(boolean)',
    'admin_verificacao_decidir(uuid, text, text)', 'admin_pastor_suspender(uuid, boolean, text)',
    'admin_denuncias()', 'admin_denuncia_decidir(text, text, boolean, text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
