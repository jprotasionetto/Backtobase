-- Etapa 7A e 7C · Salmo do dia, Provérbio do dia e Imagem com versículo.
-- A sequência dos Salmos e os destaques de Provérbios são dados fixos e ficam no código
-- (packages/core/src/conteudo-do-dia.ts). No banco ficam só as leituras marcadas por cada
-- pessoa (privadas) e o evento de imagem gerada (só números para o administrador).

-- Leituras avulsas: sequência própria, separada do plano anual. Só o dono lê e escreve.
create table public.leituras_avulsas (
  user_id uuid not null references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('salmo', 'proverbio')),
  -- "Sl.23", "Sl.119.1-16" ou "Pv.3".
  referencia text not null check (referencia ~ '^(Sl|Pv)\.[0-9]{1,3}(\.[0-9]{1,3}-[0-9]{1,3})?$'),
  -- Data da leitura no fuso de São Paulo (a mesma do conteúdo do dia).
  data date not null check (data >= date '2026-01-01'),
  criado_em timestamptz not null default now(),
  primary key (user_id, tipo, referencia, data),
  check ((tipo = 'salmo') = (referencia like 'Sl.%'))
);
create index leituras_avulsas_user_data on public.leituras_avulsas (user_id, data desc);

-- Imagem com versículo: guarda só o evento (formato, referência, data). A imagem não é guardada.
create table public.eventos_imagem_versiculo (
  id bigint generated always as identity primary key,
  -- Nulo quando a pessoa está sem conta: o evento não identifica ninguém.
  user_id uuid references auth.users (id) on delete set null,
  formato text not null check (formato in ('stories', 'feed', 'quadrado')),
  referencia text not null check (char_length(referencia) between 2 and 80),
  criado_em timestamptz not null default now()
);
create index eventos_imagem_versiculo_data on public.eventos_imagem_versiculo (criado_em desc);
create index eventos_imagem_versiculo_user on public.eventos_imagem_versiculo (user_id);

-- Nenhum acesso direto: tudo passa pelas funções abaixo.
alter table public.leituras_avulsas enable row level security;
alter table public.eventos_imagem_versiculo enable row level security;
revoke all on public.leituras_avulsas, public.eventos_imagem_versiculo from anon, authenticated;

-- ============================================================ leituras avulsas
create function public.bb_leituras_avulsas(p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('tipo', l.tipo, 'referencia', l.referencia, 'data', l.data)
                            order by l.data, l.tipo, l.referencia), '[]'::jsonb)
  from public.leituras_avulsas l where l.user_id = p_user;
$$;
revoke all on function public.bb_leituras_avulsas(uuid) from public, anon, authenticated;

-- Marca ou desmarca uma leitura de quem chama.
create function public.leitura_avulsa_marcar(p_tipo text, p_referencia text, p_data date, p_lida boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := (select auth.uid());
begin
  if v_user is null then raise exception 'Entre na sua conta para guardar a leitura.' using errcode = '28000'; end if;
  if p_data is null or p_data > (now() at time zone 'America/Sao_Paulo')::date + 1 then
    raise exception 'Data de leitura inválida.';
  end if;
  if p_lida then
    insert into public.leituras_avulsas (user_id, tipo, referencia, data)
    values (v_user, p_tipo, p_referencia, p_data) on conflict do nothing;
  else
    delete from public.leituras_avulsas
    where user_id = v_user and tipo = p_tipo and referencia = p_referencia and data = p_data;
  end if;
end $$;

-- Ao entrar: sobe o que foi marcado no aparelho e devolve tudo o que a conta tem.
create function public.leituras_avulsas_sincronizar(p_itens jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := (select auth.uid());
begin
  if v_user is null then raise exception 'Entre na sua conta para guardar a leitura.' using errcode = '28000'; end if;
  if p_itens is not null and jsonb_typeof(p_itens) = 'array' then
    if jsonb_array_length(p_itens) > 5000 then raise exception 'Leituras demais de uma vez.'; end if;
    insert into public.leituras_avulsas (user_id, tipo, referencia, data)
    select v_user, i.tipo, i.referencia, i.data
    from jsonb_to_recordset(p_itens) as i (tipo text, referencia text, data date)
    where i.data <= (now() at time zone 'America/Sao_Paulo')::date + 1
    on conflict do nothing;
  end if;
  return public.bb_leituras_avulsas(v_user);
end $$;

-- ============================================================ imagem com versículo
-- Qualquer pessoa registra o próprio evento (com ou sem conta). Ninguém lê, só o administrador.
create function public.imagem_versiculo_registrar(p_formato text, p_referencia text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.eventos_imagem_versiculo (user_id, formato, referencia)
  values ((select auth.uid()), p_formato, left(trim(p_referencia), 80));
end $$;

-- Só números, para o painel do administrador: total, por formato e as referências mais usadas.
create function public.imagens_versiculo_resumo(p_dias int default 30)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_desde timestamptz := now() - make_interval(days => least(greatest(coalesce(p_dias, 30), 1), 366));
begin
  if not (select public.eh_admin()) then raise exception 'Só administradores veem estes números.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'total', (select count(*) from public.eventos_imagem_versiculo where criado_em >= v_desde),
    'por_formato', (select coalesce(jsonb_object_agg(f.formato, f.n), '{}'::jsonb)
      from (select formato, count(*) as n from public.eventos_imagem_versiculo
            where criado_em >= v_desde group by formato) f),
    'referencias', (select coalesce(jsonb_agg(jsonb_build_object('referencia', r.referencia, 'n', r.n) order by r.n desc, r.referencia), '[]'::jsonb)
      from (select referencia, count(*) as n from public.eventos_imagem_versiculo
            where criado_em >= v_desde group by referencia order by n desc, referencia limit 20) r));
end $$;

revoke all on function public.leitura_avulsa_marcar(text, text, date, boolean) from public, anon;
revoke all on function public.leituras_avulsas_sincronizar(jsonb) from public, anon;
revoke all on function public.imagens_versiculo_resumo(int) from public, anon;
revoke all on function public.imagem_versiculo_registrar(text, text) from public;
grant execute on function public.leitura_avulsa_marcar(text, text, date, boolean) to authenticated;
grant execute on function public.leituras_avulsas_sincronizar(jsonb) to authenticated;
grant execute on function public.imagens_versiculo_resumo(int) to authenticated;
grant execute on function public.imagem_versiculo_registrar(text, text) to anon, authenticated;
