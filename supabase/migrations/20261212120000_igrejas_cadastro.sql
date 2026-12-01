-- Etapa 6 (parte 1) · Cadastro completo da igreja para repasse.
-- Estende igrejas/membros_igreja da Etapa 3. Nenhuma tabela nova tem leitura direta:
-- dados bancários e documentos só saem por funções, para o representante legal e o administrador.
-- Pendência documentada: criptografia em nível de coluna (o banco já é criptografado em repouso).

-- ============================================================ tabelas
-- Dois status separados por igreja: aparecer na lista e receber o repasse.
alter table public.igrejas
  add column listagem text not null default 'rascunho'
    check (listagem in ('rascunho', 'listada', 'pendencia', 'suspensa')),
  add column repasse text not null default 'retido'
    check (repasse in ('retido', 'liberado', 'bloqueado'));
create index igrejas_listagem on public.igrejas (listagem);

create table public.assinatura_config (
  id boolean primary key default true check (id),
  parcela_centavos int not null default 1499 check (parcela_centavos > 0),
  parcelas int not null default 12 check (parcelas between 1 and 12),
  avista_centavos int not null default 14990 check (avista_centavos > 0),
  -- Valores de exemplo até o dono definir com o contador e escolher a empresa de pagamentos.
  pct_impostos numeric(5, 2) not null default 6.00 check (pct_impostos between 0 and 100),
  pct_igreja numeric(5, 2) not null default 30.00 check (pct_igreja between 0 and 100),
  minimo_repasse_centavos int not null default 5000 check (minimo_repasse_centavos >= 0),
  taxa_recorrente_pct numeric(5, 2) not null default 3.49 check (taxa_recorrente_pct between 0 and 100),
  taxa_recorrente_fixa int not null default 39 check (taxa_recorrente_fixa >= 0),
  taxa_cartao_pct numeric(5, 2) not null default 3.49 check (taxa_cartao_pct between 0 and 100),
  taxa_cartao_fixa int not null default 39 check (taxa_cartao_fixa >= 0),
  taxa_pix_pct numeric(5, 2) not null default 0.99 check (taxa_pix_pct between 0 and 100),
  taxa_pix_fixa int not null default 0 check (taxa_pix_fixa >= 0),
  -- Modo de apresentação: o cadastro anda sem consultar a Receita. Sempre visível ao administrador.
  cnpj_simulado boolean not null default false,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid references auth.users (id) on delete set null
);
insert into public.assinatura_config (id) values (true);

create table public.igrejas_cadastro (
  igreja_id uuid primary key references public.igrejas (id) on delete cascade,
  -- Representante legal: o pastor titular que abriu o cadastro.
  representante uuid references auth.users (id) on delete set null,
  razao_social text check (char_length(razao_social) <= 200),
  nome_fantasia text check (char_length(nome_fantasia) <= 120),
  cnpj text check (char_length(cnpj) <= 14),
  cep text check (char_length(cep) <= 8),
  logradouro text check (char_length(logradouro) <= 160),
  numero text check (char_length(numero) <= 20),
  complemento text check (char_length(complemento) <= 80),
  bairro text check (char_length(bairro) <= 100),
  cidade text check (char_length(cidade) <= 120),
  uf text check (char_length(uf) <= 2),
  telefone text check (char_length(telefone) <= 13),
  email text check (char_length(email) <= 160),
  denominacao text check (char_length(denominacao) <= 120),
  etapa int not null default 1 check (etapa between 1 and 6),
  termo_versao text,
  termo_nome text check (char_length(termo_nome) <= 120),
  termo_aceito_em timestamptz,
  termo_ip text,
  -- Resultado da última consulta à Receita (gravado só pela função do servidor).
  receita jsonb,
  receita_tentativas int not null default 0,
  receita_janela timestamptz,
  receita_ultima_tentativa timestamptz,
  checagens jsonb not null default '[]'::jsonb,
  enviado_em timestamptz,
  listada_em timestamptz,
  docs_conferidos_em timestamptz,
  docs_conferidos_por uuid references auth.users (id) on delete set null,
  conta_conferida_em timestamptz,
  conta_conferida_por uuid references auth.users (id) on delete set null,
  motivo text check (char_length(motivo) <= 500),
  atualizado_em timestamptz not null default now()
);
create index igrejas_cadastro_representante on public.igrejas_cadastro (representante);
-- Um CNPJ só entra na lista uma vez.
create unique index igrejas_cadastro_cnpj on public.igrejas_cadastro (cnpj) where listada_em is not null;

create table public.igrejas_banco (
  igreja_id uuid primary key references public.igrejas (id) on delete cascade,
  banco_codigo text check (char_length(banco_codigo) <= 3),
  banco_nome text check (char_length(banco_nome) <= 120),
  agencia text check (char_length(agencia) <= 4),
  conta text check (char_length(conta) <= 12),
  digito text check (char_length(digito) <= 1),
  pix_tipo text check (pix_tipo in ('aleatoria', 'telefone', 'cnpj')),
  pix_chave text check (char_length(pix_chave) <= 40),
  atualizado_em timestamptz not null default now()
);

create table public.igrejas_documentos (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  tipo text not null check (tipo in ('cartao_cnpj', 'estatuto_ata', 'documento_representante')),
  caminho text not null unique,
  nome text not null check (char_length(nome) <= 200),
  mime text not null check (mime in ('application/pdf', 'image/jpeg', 'image/png')),
  tamanho int not null check (tamanho between 1 and 10485760),
  enviado_por uuid references auth.users (id) on delete set null,
  enviado_em timestamptz not null default now(),
  unique (igreja_id, tipo)
);

create table public.igrejas_historico (
  id bigint generated always as identity primary key,
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  quem uuid references auth.users (id) on delete set null,
  origem text not null check (origem in ('representante', 'administrador', 'sistema')),
  tipo text not null,
  detalhe jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now()
);
create index igrejas_historico_igreja on public.igrejas_historico (igreja_id, criado_em desc);

create table public.avisos_assinatura (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  texto text not null check (char_length(texto) <= 400),
  link text check (link is null or link ~ '^/'),
  criado_em timestamptz not null default now(),
  lido_em timestamptz
);
create index avisos_assinatura_user on public.avisos_assinatura (user_id, criado_em desc);

create table public.assinaturas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plano text not null check (plano in ('anual_12x', 'anual_avista')),
  meio text not null check (meio in ('cartao_recorrente', 'cartao', 'pix')),
  -- Só existe simulação: nenhuma cobrança é feita.
  status text not null default 'simulada' check (status in ('simulada', 'cancelada')),
  -- null = Fiel individual.
  igreja_id uuid references public.igrejas (id) on delete set null,
  troca_pendente boolean not null default false,
  igreja_proxima uuid references public.igrejas (id) on delete set null,
  troca_pedida_em timestamptz,
  troca_vale_em date,
  iniciada_em timestamptz not null default now(),
  cancelada_em timestamptz,
  check ((plano = 'anual_12x' and meio = 'cartao_recorrente') or (plano = 'anual_avista' and meio in ('cartao', 'pix')))
);
create unique index assinaturas_ativa on public.assinaturas (user_id) where status = 'simulada';
create index assinaturas_igreja on public.assinaturas (igreja_id) where status = 'simulada';
create index assinaturas_igreja_proxima on public.assinaturas (igreja_proxima) where igreja_proxima is not null;

create table public.pagamentos (
  id uuid primary key default gen_random_uuid(),
  assinatura_id uuid not null references public.assinaturas (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  igreja_id uuid references public.igrejas (id) on delete set null,
  competencia date not null check (extract(day from competencia) = 1),
  meio text not null check (meio in ('cartao_recorrente', 'cartao', 'pix')),
  parcela int not null check (parcela between 1 and 12),
  bruto_centavos bigint not null check (bruto_centavos >= 0),
  taxa_centavos bigint not null check (taxa_centavos >= 0),
  impostos_centavos bigint not null check (impostos_centavos >= 0),
  liquido_centavos bigint not null check (liquido_centavos >= 0),
  igreja_centavos bigint not null check (igreja_centavos >= 0),
  pct_impostos numeric(5, 2) not null,
  pct_igreja numeric(5, 2) not null,
  status text not null default 'confirmado' check (status in ('confirmado', 'estornado')),
  simulado boolean not null default true,
  pago_em timestamptz not null default now(),
  estornado_em timestamptz,
  -- Mês do fechamento em que o pagamento entrou e mês em que o estorno foi descontado.
  fechado_na date,
  estorno_descontado_na date,
  unique (assinatura_id, parcela),
  check (liquido_centavos = bruto_centavos - taxa_centavos - impostos_centavos)
);
create index pagamentos_competencia on public.pagamentos (competencia, igreja_id);
create index pagamentos_user on public.pagamentos (user_id);
create index pagamentos_igreja on public.pagamentos (igreja_id);

create table public.fechamentos (
  competencia date primary key check (extract(day from competencia) = 1),
  pagamentos int not null,
  bruto_centavos bigint not null,
  taxa_centavos bigint not null,
  impostos_centavos bigint not null,
  liquido_centavos bigint not null,
  igrejas_centavos bigint not null,
  -- Parte de 30% que fica com a plataforma (Fiel individual ou igreja fora da lista).
  sem_igreja_centavos bigint not null,
  parcelas_simuladas int not null default 0,
  fechado_em timestamptz not null default now(),
  fechado_por uuid references auth.users (id) on delete set null
);

create table public.repasses (
  id uuid primary key default gen_random_uuid(),
  igreja_id uuid not null references public.igrejas (id) on delete cascade,
  competencia date not null references public.fechamentos (competencia) on delete cascade,
  assinantes int not null,
  bruto_centavos bigint not null,
  taxa_centavos bigint not null,
  impostos_centavos bigint not null,
  liquido_centavos bigint not null,
  parte_centavos bigint not null,
  estornos_centavos bigint not null,
  saldo_anterior_centavos bigint not null,
  devido_centavos bigint not null,
  a_pagar_centavos bigint not null,
  saldo_final_centavos bigint not null,
  status text not null check (status in ('retido', 'bloqueado', 'acumulado', 'a_pagar', 'pago')),
  comprovante text check (char_length(comprovante) <= 300),
  pago_em timestamptz,
  pago_por uuid references auth.users (id) on delete set null,
  unique (igreja_id, competencia)
);
create index repasses_competencia on public.repasses (competencia);

alter table public.assinatura_config enable row level security;
alter table public.igrejas_cadastro enable row level security;
alter table public.igrejas_banco enable row level security;
alter table public.igrejas_documentos enable row level security;
alter table public.igrejas_historico enable row level security;
alter table public.avisos_assinatura enable row level security;
alter table public.assinaturas enable row level security;
alter table public.pagamentos enable row level security;
alter table public.fechamentos enable row level security;
alter table public.repasses enable row level security;
revoke all on public.assinatura_config, public.igrejas_cadastro, public.igrejas_banco,
  public.igrejas_documentos, public.igrejas_historico, public.avisos_assinatura,
  public.assinaturas, public.pagamentos, public.fechamentos, public.repasses
  from anon, authenticated;

-- ============================================================ funções internas
create function public.bb_rp_admin() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v uuid := public.bb_exigir_login();
begin
  if not exists (select 1 from public.admins where user_id = v) then
    raise exception 'Só administradores fazem isso.' using errcode = '42501';
  end if;
  return v;
end $$;

-- Mesma regra de validarCnpj em packages/core (numérico ou alfanumérico, módulo 11).
create function public.bb_cnpj_valido(p text) returns boolean
language plpgsql immutable set search_path = '' as $$
declare c text := upper(regexp_replace(coalesce(p, ''), '[^0-9A-Za-z]', '', 'g'));
  d1 int; d2 int; soma int; peso int; i int;
begin
  if c !~ '^[0-9A-Z]{12}[0-9]{2}$' or c ~ '^(.)\1{13}$' then return false; end if;
  soma := 0; peso := 2;
  for i in reverse 12..1 loop
    soma := soma + (ascii(substr(c, i, 1)) - 48) * peso;
    peso := case when peso = 9 then 2 else peso + 1 end;
  end loop;
  d1 := case when soma % 11 < 2 then 0 else 11 - soma % 11 end;
  soma := d1 * 2; peso := 3;
  for i in reverse 12..1 loop
    soma := soma + (ascii(substr(c, i, 1)) - 48) * peso;
    peso := case when peso = 9 then 2 else peso + 1 end;
  end loop;
  d2 := case when soma % 11 < 2 then 0 else 11 - soma % 11 end;
  return substr(c, 13, 2) = d1::text || d2::text;
end $$;

-- Mesma regra de normalizarRazaoSocial: sem acentos, maiúsculas, só letras e números.
create function public.bb_normalizar_nome(p text) returns text
language sql immutable set search_path = '' as $$
  select trim(regexp_replace(upper(translate(coalesce(p, ''),
    'áàâãäåéèêëíìîïóòôõöúùûüçñýÁÀÂÃÄÅÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑÝ',
    'aaaaaaeeeeiiiiooooouuuucnyAAAAAAEEEEIIIIOOOOOUUUUCNY')), '[^A-Z0-9]+', ' ', 'g'));
$$;

-- Forma guardada da chave PIX, ou null se for inválida para o tipo (igual a normalizarPix).
create function public.bb_pix_normalizar(p_tipo text, p_chave text, p_cnpj text) returns text
language plpgsql immutable set search_path = '' as $$
declare v text;
begin
  if p_tipo = 'aleatoria' then
    v := lower(regexp_replace(coalesce(p_chave, ''), '[^0-9a-fA-F]', '', 'g'));
    if length(v) <> 32 then return null; end if;
    return substr(v, 1, 8) || '-' || substr(v, 9, 4) || '-' || substr(v, 13, 4) || '-'
      || substr(v, 17, 4) || '-' || substr(v, 21, 12);
  elsif p_tipo = 'telefone' then
    v := regexp_replace(coalesce(p_chave, ''), '\D', '', 'g');
    if length(v) > 11 and left(v, 2) = '55' then v := substr(v, 3); end if;
    if v !~ '^[1-9][1-9]9[0-9]{8}$' then return null; end if;
    return '+55' || v;
  elsif p_tipo = 'cnpj' then
    v := upper(regexp_replace(coalesce(p_chave, ''), '[^0-9A-Za-z]', '', 'g'));
    if not public.bb_cnpj_valido(v) or v is distinct from p_cnpj then return null; end if;
    return v;
  end if;
  return null;
end $$;

-- Pastor verificado (Etapa 5). Enquanto public.perfis_pastor não existir, deixa passar;
-- quando existir, exige status 'verificado' para o usuário.
create function public.bb_pastor_verificado(p_user uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare v boolean;
begin
  if to_regclass('public.perfis_pastor') is null then return true; end if;
  execute 'select exists (select 1 from public.perfis_pastor where usuario_id = $1 and status = ''verificado'')'
    into v using p_user;
  return coalesce(v, false);
end $$;

create function public.bb_rp_historico(p_igreja uuid, p_origem text, p_tipo text, p_detalhe jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into public.igrejas_historico (igreja_id, quem, origem, tipo, detalhe)
  values (p_igreja, (select auth.uid()), p_origem, p_tipo, coalesce(p_detalhe, '{}'::jsonb));
$$;

create function public.bb_rp_avisar(p_user uuid, p_texto text, p_link text)
returns void language sql security definer set search_path = '' as $$
  insert into public.avisos_assinatura (user_id, texto, link)
  select p_user, p_texto, p_link where p_user is not null;
$$;

create function public.bb_rp_avisar_admins(p_texto text, p_link text)
returns void language sql security definer set search_path = '' as $$
  insert into public.avisos_assinatura (user_id, texto, link)
  select user_id, p_texto, p_link from public.admins;
$$;

-- Igreja de quem chama, se for pastor titular e o representante legal do cadastro
-- (ou se o cadastro ainda não foi aberto). Cria a linha do cadastro na primeira vez.
create function public.bb_igreja_do_representante(p_user uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_igreja uuid; v_rep uuid;
begin
  select igreja_id into v_igreja from public.membros_igreja where user_id = p_user and papel = 'titular';
  if v_igreja is null then
    raise exception 'Só o pastor titular da igreja faz o cadastro para repasse.';
  end if;
  if not public.bb_pastor_verificado(p_user) then
    raise exception 'O cadastro da igreja é liberado depois que o seu perfil de pastor for verificado.';
  end if;
  insert into public.igrejas_cadastro (igreja_id, representante, nome_fantasia, cidade, uf)
  select i.id, p_user, i.nome, i.cidade, i.uf from public.igrejas i where i.id = v_igreja
  on conflict (igreja_id) do nothing;
  insert into public.igrejas_banco (igreja_id) values (v_igreja) on conflict (igreja_id) do nothing;
  select representante into v_rep from public.igrejas_cadastro where igreja_id = v_igreja;
  if v_rep is null then
    update public.igrejas_cadastro set representante = p_user where igreja_id = v_igreja;
  elsif v_rep <> p_user then
    raise exception 'O cadastro desta igreja foi aberto por outro pastor titular, que é o representante legal.';
  end if;
  return v_igreja;
end $$;

-- ============================================================ anexos (bucket privado)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('igrejas-documentos', 'igrejas-documentos', false, 10485760,
  array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- A pasta do arquivo é o id da igreja. Só o representante legal envia e apaga;
-- só ele e o administrador leem.
create function public.bb_docs_representante(p_pasta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.igrejas_cadastro c
    join public.membros_igreja m on m.igreja_id = c.igreja_id and m.user_id = c.representante
    where c.igreja_id::text = p_pasta and c.representante = (select auth.uid()) and m.papel = 'titular');
$$;
create function public.bb_docs_leitura(p_pasta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.bb_docs_representante(p_pasta)
    or exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

create policy "docs da igreja: representante envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'igrejas-documentos'
    and (select public.bb_docs_representante((storage.foldername(name))[1])));
create policy "docs da igreja: representante e admin leem" on storage.objects for select to authenticated
  using (bucket_id = 'igrejas-documentos'
    and (select public.bb_docs_leitura((storage.foldername(name))[1])));
create policy "docs da igreja: representante apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'igrejas-documentos'
    and (select public.bb_docs_representante((storage.foldername(name))[1])));

-- ============================================================ cadastro (representante legal)
create function public.bb_cadastro_json(p_igreja uuid, p_completo boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'igreja_id', i.id, 'nome', i.nome, 'listagem', i.listagem, 'repasse', i.repasse,
    'dados', jsonb_build_object('razao_social', c.razao_social, 'nome_fantasia', c.nome_fantasia,
      'cnpj', c.cnpj, 'cep', c.cep, 'logradouro', c.logradouro, 'numero', c.numero,
      'complemento', c.complemento, 'bairro', c.bairro, 'cidade', c.cidade, 'uf', c.uf,
      'telefone', c.telefone, 'email', c.email, 'denominacao', c.denominacao),
    'etapa', c.etapa,
    'banco', case when p_completo then (select to_jsonb(b) - 'igreja_id' from public.igrejas_banco b
      where b.igreja_id = i.id) end,
    'documentos', case when p_completo then coalesce((select jsonb_agg(jsonb_build_object(
        'tipo', d.tipo, 'caminho', d.caminho, 'nome', d.nome, 'mime', d.mime, 'tamanho', d.tamanho,
        'enviado_em', d.enviado_em) order by d.tipo)
      from public.igrejas_documentos d where d.igreja_id = i.id), '[]'::jsonb) end,
    'termo', jsonb_build_object('versao', c.termo_versao, 'nome', c.termo_nome,
      'aceito_em', c.termo_aceito_em, 'ip', c.termo_ip),
    'receita', c.receita, 'receita_tentativas', c.receita_tentativas,
    'receita_ultima_tentativa', c.receita_ultima_tentativa,
    'checagens', c.checagens, 'enviado_em', c.enviado_em, 'listada_em', c.listada_em,
    'docs_conferidos_em', c.docs_conferidos_em, 'conta_conferida_em', c.conta_conferida_em,
    'motivo', c.motivo,
    'cnpj_simulado', (select cnpj_simulado from public.assinatura_config),
    'historico', coalesce((select jsonb_agg(jsonb_build_object('tipo', h.tipo, 'origem', h.origem,
        'detalhe', h.detalhe, 'criado_em', h.criado_em) order by h.criado_em desc)
      from (select * from public.igrejas_historico where igreja_id = i.id
        order by criado_em desc limit 40) h), '[]'::jsonb))
  from public.igrejas i join public.igrejas_cadastro c on c.igreja_id = i.id
  where i.id = p_igreja;
$$;

-- Abre (ou retoma) o cadastro. Quem não é titular recebe o motivo em vez dos dados.
create function public.igreja_cadastro_meu() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login(); v_igreja uuid;
begin
  begin
    v_igreja := public.bb_igreja_do_representante(v_user);
  exception when raise_exception then
    return jsonb_build_object('acesso', false, 'motivo', sqlerrm);
  end;
  return public.bb_cadastro_json(v_igreja, true) || jsonb_build_object('acesso', true);
end $$;

-- Salva o rascunho (dados, conta e PIX). Depois de listada: CNPJ e razão social ficam travados,
-- e mudar conta ou PIX bloqueia o repasse até nova conferência, sem tirar a igreja da lista.
create function public.igreja_cadastro_salvar(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login();
  v_igreja uuid := public.bb_igreja_do_representante(v_user);
  v_listagem text; v_repasse text;
  d jsonb := coalesce(p -> 'dados', '{}'::jsonb); b jsonb := coalesce(p -> 'banco', '{}'::jsonb);
  antes public.igrejas_cadastro; depois public.igrejas_cadastro;
  banco_antes public.igrejas_banco; banco_depois public.igrejas_banco;
  v_mudou jsonb := '{}'::jsonb; v_banco_mudou text[] := '{}'; k text; v_pix text;
begin
  select listagem, repasse into v_listagem, v_repasse from public.igrejas where id = v_igreja for update;
  if v_listagem = 'suspensa' then
    raise exception 'A igreja está suspensa. Fale com a administração para regularizar o cadastro.';
  end if;
  select * into antes from public.igrejas_cadastro where igreja_id = v_igreja for update;
  select * into banco_antes from public.igrejas_banco where igreja_id = v_igreja for update;

  if p ? 'dados' then
    update public.igrejas_cadastro set
      razao_social = nullif(trim(d ->> 'razao_social'), ''),
      nome_fantasia = nullif(trim(d ->> 'nome_fantasia'), ''),
      cnpj = nullif(upper(regexp_replace(coalesce(d ->> 'cnpj', ''), '[^0-9A-Za-z]', '', 'g')), ''),
      cep = nullif(regexp_replace(coalesce(d ->> 'cep', ''), '\D', '', 'g'), ''),
      logradouro = nullif(trim(d ->> 'logradouro'), ''),
      numero = nullif(trim(d ->> 'numero'), ''),
      complemento = nullif(trim(d ->> 'complemento'), ''),
      bairro = nullif(trim(d ->> 'bairro'), ''),
      cidade = nullif(trim(d ->> 'cidade'), ''),
      uf = nullif(upper(trim(d ->> 'uf')), ''),
      telefone = nullif(regexp_replace(coalesce(d ->> 'telefone', ''), '\D', '', 'g'), ''),
      email = nullif(lower(trim(d ->> 'email')), ''),
      denominacao = nullif(trim(d ->> 'denominacao'), ''),
      atualizado_em = now()
    where igreja_id = v_igreja returning * into depois;
    if v_listagem = 'listada' and (depois.cnpj is distinct from antes.cnpj
        or public.bb_normalizar_nome(depois.razao_social) is distinct from public.bb_normalizar_nome(antes.razao_social)) then
      raise exception 'Com a igreja na lista, o CNPJ e a razão social só mudam pela administração.';
    end if;
    for k in select jsonb_object_keys(to_jsonb(depois)) loop
      if k in ('razao_social', 'nome_fantasia', 'cnpj', 'cep', 'logradouro', 'numero', 'complemento',
               'bairro', 'cidade', 'uf', 'telefone', 'email', 'denominacao')
         and (to_jsonb(depois) -> k) is distinct from (to_jsonb(antes) -> k) then
        v_mudou := v_mudou || jsonb_build_object(k,
          jsonb_build_object('de', to_jsonb(antes) -> k, 'para', to_jsonb(depois) -> k));
      end if;
    end loop;
    if v_mudou <> '{}'::jsonb then
      perform public.bb_rp_historico(v_igreja, 'representante', 'dados_alterados', v_mudou);
    end if;
  else
    depois := antes;
  end if;

  if p ? 'banco' then
    v_pix := coalesce(public.bb_pix_normalizar(b ->> 'pix_tipo', b ->> 'pix_chave', depois.cnpj),
      nullif(trim(b ->> 'pix_chave'), ''));
    update public.igrejas_banco set
      banco_codigo = nullif(trim(b ->> 'banco_codigo'), ''),
      banco_nome = nullif(trim(b ->> 'banco_nome'), ''),
      agencia = nullif(trim(b ->> 'agencia'), ''),
      conta = nullif(trim(b ->> 'conta'), ''),
      digito = nullif(upper(trim(b ->> 'digito')), ''),
      pix_tipo = nullif(b ->> 'pix_tipo', ''),
      pix_chave = v_pix,
      atualizado_em = now()
    where igreja_id = v_igreja returning * into banco_depois;
    for k in select unnest(array['banco_codigo', 'agencia', 'conta', 'digito', 'pix_tipo', 'pix_chave']) loop
      if (to_jsonb(banco_depois) -> k) is distinct from (to_jsonb(banco_antes) -> k) then
        v_banco_mudou := v_banco_mudou || k;
      end if;
    end loop;
    if cardinality(v_banco_mudou) > 0 then
      -- O histórico guarda quais campos mudaram, nunca os números da conta ou a chave.
      perform public.bb_rp_historico(v_igreja, 'representante', 'conta_alterada',
        jsonb_build_object('campos', to_jsonb(v_banco_mudou)));
      if v_listagem = 'listada' then
        if banco_depois.banco_codigo !~ '^[0-9]{3}$' or banco_depois.agencia !~ '^[0-9]{4}$'
           or banco_depois.conta !~ '^[0-9]{1,12}$' or banco_depois.digito !~ '^[0-9X]$'
           or banco_depois.banco_nome is null
           or public.bb_pix_normalizar(banco_depois.pix_tipo, banco_depois.pix_chave, depois.cnpj) is null then
          raise exception 'Confira banco, agência, conta, dígito e chave PIX: algum campo está incompleto ou inválido.';
        end if;
        update public.igrejas_cadastro set conta_conferida_em = null, conta_conferida_por = null
        where igreja_id = v_igreja;
        if v_repasse = 'liberado' then
          update public.igrejas set repasse = 'bloqueado' where id = v_igreja;
          update public.igrejas_cadastro set motivo = 'Conta ou chave PIX alterada: aguardando nova conferência.'
          where igreja_id = v_igreja;
          perform public.bb_rp_historico(v_igreja, 'sistema', 'repasse',
            jsonb_build_object('de', 'liberado', 'para', 'bloqueado', 'motivo', 'Conta ou chave PIX alterada.'));
        end if;
        perform public.bb_rp_avisar_admins('A igreja ' || coalesce(depois.nome_fantasia, depois.razao_social, '')
          || ' mudou a conta ou a chave PIX. O repasse aguarda nova conferência.', '/admin/igrejas');
      end if;
    end if;
  end if;

  if p ? 'etapa' then
    update public.igrejas_cadastro set etapa = least(6, greatest(1, (p ->> 'etapa')::int))
    where igreja_id = v_igreja;
  end if;
  return public.bb_cadastro_json(v_igreja, true) || jsonb_build_object('acesso', true);
end $$;

-- Registra um anexo já enviado ao bucket privado (um por tipo; o novo substitui o anterior).
create function public.igreja_cadastro_anexar(p_tipo text, p_caminho text, p_nome text, p_mime text, p_tamanho int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login();
  v_igreja uuid := public.bb_igreja_do_representante(v_user);
  v_listagem text; v_repasse text; v_antigo text;
begin
  select listagem, repasse into v_listagem, v_repasse from public.igrejas where id = v_igreja for update;
  if v_listagem = 'suspensa' then
    raise exception 'A igreja está suspensa. Fale com a administração para regularizar o cadastro.';
  end if;
  if p_tipo not in ('cartao_cnpj', 'estatuto_ata', 'documento_representante') then
    raise exception 'Tipo de documento inválido.';
  end if;
  if p_mime not in ('application/pdf', 'image/jpeg', 'image/png') then
    raise exception 'Envie o documento em PDF, JPG ou PNG.';
  end if;
  if p_tamanho is null or p_tamanho < 1 or p_tamanho > 10485760 then
    raise exception 'O arquivo precisa ter no máximo 10 MB.';
  end if;
  if split_part(p_caminho, '/', 1) <> v_igreja::text or not exists (
    select 1 from storage.objects o where o.bucket_id = 'igrejas-documentos' and o.name = p_caminho
  ) then
    raise exception 'Não encontramos o arquivo enviado. Tente anexar de novo.';
  end if;
  select caminho into v_antigo from public.igrejas_documentos where igreja_id = v_igreja and tipo = p_tipo;
  insert into public.igrejas_documentos (igreja_id, tipo, caminho, nome, mime, tamanho, enviado_por)
  values (v_igreja, p_tipo, p_caminho, left(trim(p_nome), 200), p_mime, p_tamanho, v_user)
  on conflict (igreja_id, tipo) do update set caminho = excluded.caminho, nome = excluded.nome,
    mime = excluded.mime, tamanho = excluded.tamanho, enviado_por = excluded.enviado_por, enviado_em = now();
  perform public.bb_rp_historico(v_igreja, 'representante', 'documento_enviado',
    jsonb_build_object('tipo', p_tipo, 'substituiu', v_antigo is not null));
  if v_listagem = 'listada' then
    update public.igrejas_cadastro set docs_conferidos_em = null, docs_conferidos_por = null
    where igreja_id = v_igreja;
    if v_repasse = 'liberado' then
      update public.igrejas set repasse = 'bloqueado' where id = v_igreja;
      update public.igrejas_cadastro set motivo = 'Documento trocado: aguardando nova conferência.'
      where igreja_id = v_igreja;
      perform public.bb_rp_historico(v_igreja, 'sistema', 'repasse',
        jsonb_build_object('de', 'liberado', 'para', 'bloqueado', 'motivo', 'Documento trocado.'));
    end if;
    perform public.bb_rp_avisar_admins('Uma igreja da lista trocou um documento. O repasse aguarda nova conferência.',
      '/admin/igrejas');
  end if;
  return jsonb_build_object('substituido', v_antigo);
end $$;

-- Aceite eletrônico do termo de parceria: nome, data, hora e IP visto pelo servidor.
create function public.igreja_cadastro_aceitar_termo(p_nome text, p_versao text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login();
  v_igreja uuid := public.bb_igreja_do_representante(v_user);
  h jsonb; v_ip text;
begin
  if char_length(trim(coalesce(p_nome, ''))) < 5 then
    raise exception 'Escreva o seu nome completo para aceitar o termo.';
  end if;
  begin
    h := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then h := null;
  end;
  v_ip := nullif(trim(coalesce(h ->> 'cf-connecting-ip', h ->> 'x-real-ip',
    split_part(coalesce(h ->> 'x-forwarded-for', ''), ',', 1))), '');
  update public.igrejas_cadastro set termo_nome = trim(p_nome), termo_versao = left(coalesce(p_versao, ''), 40),
    termo_aceito_em = now(), termo_ip = coalesce(left(v_ip, 60), 'não coletado')
  where igreja_id = v_igreja;
  perform public.bb_rp_historico(v_igreja, 'representante', 'termo_aceito',
    jsonb_build_object('versao', p_versao, 'nome', trim(p_nome)));
  return public.bb_cadastro_json(v_igreja, true) || jsonb_build_object('acesso', true);
end $$;

-- ============================================================ envio e checagens automáticas
-- Roda as seis checagens na ordem e, se todas passarem, coloca a igreja na lista na hora.
-- A consulta à Receita é feita pela Edge Function conferir-cnpj, que grava o resultado antes
-- de chamar esta função; no modo "conferência do CNPJ simulada" os itens 2 e 3 passam marcados.
create function public.bb_cadastro_enviar(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_igreja uuid := public.bb_igreja_do_representante(p_user);
  i public.igrejas; c public.igrejas_cadastro; b public.igrejas_banco; cfg public.assinatura_config;
  r jsonb; itens jsonb := '[]'::jsonb; falhas text[]; m text; v_docs int; v_ok boolean; v_simulada boolean := false;
begin
  select * into i from public.igrejas where id = v_igreja for update;
  select * into c from public.igrejas_cadastro where igreja_id = v_igreja for update;
  select * into b from public.igrejas_banco where igreja_id = v_igreja;
  select * into cfg from public.assinatura_config;
  if i.listagem = 'suspensa' then
    raise exception 'A igreja está suspensa. Fale com a administração para regularizar o cadastro.';
  end if;
  if i.listagem = 'listada' then
    return jsonb_build_object('listada', true, 'ja_estava', true, 'itens', c.checagens);
  end if;

  -- 1. CNPJ válido e ainda não usado por outra igreja
  m := null;
  if c.cnpj is null or not public.bb_cnpj_valido(c.cnpj) then
    m := 'O CNPJ informado não é válido. Confira os números.';
  elsif exists (select 1 from public.igrejas_cadastro o
      where o.cnpj = c.cnpj and o.igreja_id <> v_igreja and o.listada_em is not null) then
    m := 'Este CNPJ já foi cadastrado por outra igreja.';
  end if;
  itens := itens || jsonb_build_object('item', 'cnpj', 'ok', m is null, 'motivo', m);

  -- 2. Receita: situação ativa e natureza jurídica 322-0
  -- 3. Razão social igual à da Receita
  r := c.receita;
  if cfg.cnpj_simulado then
    v_simulada := true;
    r := jsonb_build_object('estado', 'ok', 'simulada', true, 'cnpj', c.cnpj,
      'consultado_em', now(), 'fonte', 'simulação');
    itens := itens
      || jsonb_build_object('item', 'receita', 'ok', true, 'simulada', true, 'motivo', null)
      || jsonb_build_object('item', 'razao_social', 'ok', c.razao_social is not null, 'simulada', true,
           'motivo', case when c.razao_social is null then 'Informe a razão social.' end);
  elsif r is null or r ->> 'cnpj' is distinct from c.cnpj
      or (r ->> 'consultado_em')::timestamptz < now() - interval '24 hours'
      or coalesce((r ->> 'simulada')::boolean, false) then
    itens := itens
      || jsonb_build_object('item', 'receita', 'ok', false, 'motivo',
           'Ainda não consultamos este CNPJ na Receita Federal. Envie o cadastro de novo.')
      || jsonb_build_object('item', 'razao_social', 'ok', false, 'motivo',
           'A razão social será conferida depois da consulta à Receita.');
  elsif r ->> 'estado' = 'instavel' then
    itens := itens
      || jsonb_build_object('item', 'receita', 'ok', false, 'motivo',
           'A consulta à Receita Federal falhou 3 vezes em 1 hora. Envie o cadastro de novo mais tarde.')
      || jsonb_build_object('item', 'razao_social', 'ok', false, 'motivo',
           'A razão social será conferida depois da consulta à Receita.');
  elsif r ->> 'estado' = 'nao_encontrado' then
    itens := itens
      || jsonb_build_object('item', 'receita', 'ok', false, 'motivo',
           'A Receita Federal não encontrou este CNPJ.')
      || jsonb_build_object('item', 'razao_social', 'ok', false, 'motivo',
           'A razão social será conferida depois da consulta à Receita.');
  else
    m := null;
    if upper(coalesce(r ->> 'situacao', '')) <> 'ATIVA' then
      m := 'Na Receita Federal a situação do CNPJ é "' || coalesce(nullif(r ->> 'situacao', ''), 'não informada')
        || '". É preciso estar ativa.';
    elsif regexp_replace(coalesce(r ->> 'natureza_codigo', ''), '\D', '', 'g') <> '3220' then
      m := 'Na Receita Federal a natureza jurídica é "' || coalesce(nullif(r ->> 'natureza_descricao', ''),
        nullif(r ->> 'natureza_codigo', ''), 'não informada') || '". É preciso ser Organização Religiosa (322-0).';
    end if;
    itens := itens || jsonb_build_object('item', 'receita', 'ok', m is null, 'motivo', m);
    v_ok := public.bb_normalizar_nome(c.razao_social) <> ''
      and public.bb_normalizar_nome(c.razao_social) = public.bb_normalizar_nome(r ->> 'razao_social');
    itens := itens || jsonb_build_object('item', 'razao_social', 'ok', v_ok, 'motivo', case when not v_ok then
      'A razão social informada é diferente da que consta na Receita Federal ("'
        || coalesce(r ->> 'razao_social', '') || '").' end);
  end if;

  -- 4. Três anexos obrigatórios
  select count(*) into v_docs from public.igrejas_documentos where igreja_id = v_igreja;
  falhas := array(select t.rotulo from (values ('cartao_cnpj', 'cartão CNPJ'), ('estatuto_ata', 'estatuto ou ata'),
      ('documento_representante', 'documento do representante legal')) t(tipo, rotulo)
    where not exists (select 1 from public.igrejas_documentos d where d.igreja_id = v_igreja and d.tipo = t.tipo));
  itens := itens || jsonb_build_object('item', 'anexos', 'ok', cardinality(falhas) = 0, 'motivo',
    case when cardinality(falhas) > 0 then 'Falta anexar: ' || array_to_string(falhas, ', ') || '.' end);

  -- 5. Banco, agência, conta e chave PIX com formato válido
  falhas := '{}';
  if b.banco_codigo is null or b.banco_codigo !~ '^[0-9]{3}$' or b.banco_nome is null then falhas := array_append(falhas, 'banco'); end if;
  if b.agencia is null or b.agencia !~ '^[0-9]{4}$' then falhas := array_append(falhas, 'agência (4 dígitos)'); end if;
  if b.conta is null or b.conta !~ '^[0-9]{1,12}$' then falhas := array_append(falhas, 'conta'); end if;
  if b.digito is null or b.digito !~ '^[0-9X]$' then falhas := array_append(falhas, 'dígito da conta'); end if;
  if b.pix_tipo is null or public.bb_pix_normalizar(b.pix_tipo, b.pix_chave, c.cnpj) is null then
    falhas := array_append(falhas, 'chave PIX');
  end if;
  itens := itens || jsonb_build_object('item', 'conta', 'ok', cardinality(falhas) = 0, 'motivo',
    case when cardinality(falhas) > 0 then 'Confira: ' || array_to_string(falhas, ', ') || '.' end);

  -- 6. Termo de parceria aceito
  itens := itens || jsonb_build_object('item', 'termo', 'ok', c.termo_aceito_em is not null, 'motivo',
    case when c.termo_aceito_em is null then 'O termo de parceria ainda não foi aceito.' end);

  -- Também precisa dos dados de contato completos para a lista e para o repasse.
  falhas := '{}';
  if c.nome_fantasia is null then falhas := array_append(falhas, 'nome fantasia'); end if;
  if c.cep is null or c.cep !~ '^[0-9]{8}$' then falhas := array_append(falhas, 'CEP'); end if;
  if c.logradouro is null or c.numero is null or c.bairro is null then falhas := array_append(falhas, 'endereço'); end if;
  if c.cidade is null or c.uf is null or c.uf !~ '^[A-Z]{2}$' then falhas := array_append(falhas, 'cidade e UF'); end if;
  if c.telefone is null or c.telefone !~ '^[1-9][1-9]([0-9]{8}|[0-9]{9})$' then falhas := array_append(falhas, 'telefone'); end if;
  if c.email is null or c.email !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' then falhas := array_append(falhas, 'e-mail'); end if;
  if c.denominacao is null then falhas := array_append(falhas, 'denominação'); end if;
  itens := itens || jsonb_build_object('item', 'dados', 'ok', cardinality(falhas) = 0, 'motivo',
    case when cardinality(falhas) > 0 then 'Complete: ' || array_to_string(falhas, ', ') || '.' end);

  v_ok := not exists (select 1 from jsonb_array_elements(itens) x where not (x ->> 'ok')::boolean);
  if v_ok then
    update public.igrejas set listagem = 'listada' where id = v_igreja;
    update public.igrejas_cadastro set checagens = itens, receita = r, enviado_em = now(),
      listada_em = coalesce(listada_em, now()), motivo = null, etapa = 6,
      receita_tentativas = 0, receita_janela = null
    where igreja_id = v_igreja;
    perform public.bb_rp_historico(v_igreja, 'sistema', 'listagem', jsonb_build_object('de', i.listagem,
      'para', 'listada', 'cnpj_simulado', v_simulada));
    perform public.bb_rp_avisar(p_user, 'Sua igreja já está na lista. Quem assinar o Back to Base+ já pode escolhê-la.',
      '/igreja/repasse');
    perform public.bb_rp_avisar_admins('Nova igreja na lista: ' || coalesce(c.nome_fantasia, c.razao_social)
      || case when v_simulada then ' (conferência do CNPJ simulada)' else '' end
      || '. O repasse fica retido até a conferência.', '/admin/igrejas');
  else
    update public.igrejas set listagem = 'pendencia' where id = v_igreja;
    update public.igrejas_cadastro set checagens = itens, enviado_em = now(),
      receita_tentativas = 0, receita_janela = null
    where igreja_id = v_igreja;
    perform public.bb_rp_historico(v_igreja, 'sistema', 'listagem', jsonb_build_object('de', i.listagem,
      'para', 'pendencia', 'itens', (select jsonb_agg(x ->> 'item') from jsonb_array_elements(itens) x
        where not (x ->> 'ok')::boolean)));
  end if;
  return jsonb_build_object('listada', v_ok, 'itens', itens, 'cnpj_simulado', v_simulada);
end $$;

-- Entrada pelo aplicativo: vale sozinha no modo simulado; fora dele, a Edge Function
-- conferir-cnpj consulta a Receita antes e chama bb_cadastro_enviar.
create function public.igreja_cadastro_enviar() returns jsonb
language sql security definer set search_path = '' as $$
  select public.bb_cadastro_enviar(public.bb_exigir_login());
$$;

-- Para a Edge Function: o que consultar e quantas tentativas já houve na última hora.
create function public.bb_receita_pedido(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_igreja uuid := public.bb_igreja_do_representante(p_user); c public.igrejas_cadastro;
begin
  select * into c from public.igrejas_cadastro where igreja_id = v_igreja;
  return jsonb_build_object('igreja_id', v_igreja, 'cnpj', c.cnpj,
    'cnpj_valido', public.bb_cnpj_valido(c.cnpj),
    'simulado', (select cnpj_simulado from public.assinatura_config),
    'listagem', (select listagem from public.igrejas where id = v_igreja),
    'tentativas', case when c.receita_janela > now() - interval '1 hour' then c.receita_tentativas else 0 end,
    'ultima_tentativa', c.receita_ultima_tentativa);
end $$;

-- Grava o resultado da consulta. Falha por instabilidade conta tentativa (até 3 em 1 hora).
create function public.bb_receita_registrar(p_user uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_igreja uuid := public.bb_igreja_do_representante(p_user); v_n int;
begin
  if p ->> 'estado' = 'instavel' then
    update public.igrejas_cadastro set
      receita_tentativas = case when receita_janela > now() - interval '1 hour' then receita_tentativas + 1 else 1 end,
      receita_janela = case when receita_janela > now() - interval '1 hour' then receita_janela else now() end,
      receita_ultima_tentativa = now(),
      receita = p || jsonb_build_object('consultado_em', now())
    where igreja_id = v_igreja returning receita_tentativas into v_n;
    return jsonb_build_object('tentativas', v_n, 'esgotou', v_n >= 3);
  end if;
  update public.igrejas_cadastro set receita = p || jsonb_build_object('consultado_em', now(), 'simulada', false),
    receita_tentativas = 0, receita_janela = null, receita_ultima_tentativa = now()
  where igreja_id = v_igreja;
  return jsonb_build_object('tentativas', 0, 'esgotou', false);
end $$;

-- ============================================================ permissões
do $$
declare f text;
begin
  -- Internas: ninguém chama direto.
  foreach f in array array[
    'bb_rp_admin()', 'bb_cnpj_valido(text)', 'bb_normalizar_nome(text)', 'bb_pix_normalizar(text, text, text)',
    'bb_pastor_verificado(uuid)', 'bb_rp_historico(uuid, text, text, jsonb)', 'bb_rp_avisar(uuid, text, text)',
    'bb_rp_avisar_admins(text, text)', 'bb_igreja_do_representante(uuid)', 'bb_cadastro_json(uuid, boolean)',
    'bb_cadastro_enviar(uuid)', 'bb_receita_pedido(uuid)', 'bb_receita_registrar(uuid, jsonb)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
  -- Só a Edge Function (service role) consulta a Receita e grava o resultado.
  foreach f in array array['bb_cadastro_enviar(uuid)', 'bb_receita_pedido(uuid)', 'bb_receita_registrar(uuid, jsonb)'] loop
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
  -- Usadas pelas políticas do bucket e pelo aplicativo, com a conta de quem chama.
  foreach f in array array[
    'bb_docs_representante(text)', 'bb_docs_leitura(text)',
    'igreja_cadastro_meu()', 'igreja_cadastro_salvar(jsonb)',
    'igreja_cadastro_anexar(text, text, text, text, integer)',
    'igreja_cadastro_aceitar_termo(text, text)', 'igreja_cadastro_enviar()'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
