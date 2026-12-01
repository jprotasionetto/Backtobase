-- Etapa 6 (parte 2) · Assinatura Back to Base+ (SIMULADA), fechamento mensal e painéis do repasse.
-- Nenhuma cobrança real: assinaturas têm status 'simulada' e os pagamentos têm simulado = true.
-- A conta é a mesma de packages/core/src/repasse.ts (centavos inteiros, meio centavo para cima).

-- ============================================================ cálculo
create function public.bb_parte(p_centavos bigint, p_pontos int) returns bigint
language sql immutable set search_path = '' as $$
  select (p_centavos * p_pontos + 5000) / 10000;
$$;

create function public.bb_calcular_pagamento(p_bruto bigint, p_taxa_pct numeric, p_taxa_fixa int,
  p_impostos_pct numeric, p_igreja_pct numeric,
  out taxa bigint, out impostos bigint, out liquido bigint, out igreja bigint)
language plpgsql immutable set search_path = '' as $$
begin
  taxa := least(p_bruto, public.bb_parte(p_bruto, round(p_taxa_pct * 100)::int) + p_taxa_fixa);
  impostos := least(p_bruto - taxa, public.bb_parte(p_bruto, round(p_impostos_pct * 100)::int));
  liquido := p_bruto - taxa - impostos;
  igreja := public.bb_parte(liquido, round(p_igreja_pct * 100)::int);
end $$;

-- Primeiro dia do mês corrente no fuso de Brasília (mês de competência).
create function public.bb_mes_atual() returns date
language sql stable set search_path = '' as $$
  select date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
$$;

create function public.bb_igreja_resumo(p_igreja uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', i.id, 'nome', coalesce(c.nome_fantasia, i.nome),
    'cidade', coalesce(c.cidade, i.cidade), 'uf', coalesce(c.uf, i.uf::text),
    'denominacao', c.denominacao, 'listagem', i.listagem)
  from public.igrejas i left join public.igrejas_cadastro c on c.igreja_id = i.id
  where i.id = p_igreja;
$$;

-- Registra um pagamento confirmado da simulação, com todos os valores calculados e gravados.
create function public.bb_registrar_pagamento(p_assinatura uuid, p_competencia date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare a public.assinaturas; cfg public.assinatura_config; v_id uuid; v_parcela int;
  v_bruto bigint; v_tp numeric; v_tf int; calc record; v_igreja uuid;
begin
  select * into a from public.assinaturas where id = p_assinatura for update;
  select * into cfg from public.assinatura_config;
  -- A troca de igreja vale a partir do ciclo seguinte ao do pedido.
  if a.troca_pendente and p_competencia >= a.troca_vale_em then
    update public.assinaturas set igreja_id = igreja_proxima, igreja_proxima = null, troca_pendente = false
    where id = a.id returning * into a;
  end if;
  select count(*) + 1 into v_parcela from public.pagamentos where assinatura_id = a.id;
  if a.plano = 'anual_12x' then
    v_bruto := cfg.parcela_centavos; v_tp := cfg.taxa_recorrente_pct; v_tf := cfg.taxa_recorrente_fixa;
  elsif a.meio = 'pix' then
    v_bruto := cfg.avista_centavos; v_tp := cfg.taxa_pix_pct; v_tf := cfg.taxa_pix_fixa;
  else
    v_bruto := cfg.avista_centavos; v_tp := cfg.taxa_cartao_pct; v_tf := cfg.taxa_cartao_fixa;
  end if;
  select * into calc from public.bb_calcular_pagamento(v_bruto, v_tp, v_tf, cfg.pct_impostos, cfg.pct_igreja);
  -- Igreja fora da lista (suspensa) não recebe: a parte fica com a plataforma, como no Fiel individual.
  select id into v_igreja from public.igrejas where id = a.igreja_id and listagem = 'listada';
  insert into public.pagamentos (assinatura_id, user_id, igreja_id, competencia, meio, parcela,
    bruto_centavos, taxa_centavos, impostos_centavos, liquido_centavos, igreja_centavos, pct_impostos, pct_igreja)
  values (a.id, a.user_id, v_igreja, p_competencia, a.meio, v_parcela,
    v_bruto, calc.taxa, calc.impostos, calc.liquido, calc.igreja, cfg.pct_impostos, cfg.pct_igreja)
  returning id into v_id;
  return v_id;
end $$;

-- ============================================================ leitura pública
create function public.assinatura_config_publica() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('parcela_centavos', parcela_centavos, 'parcelas', parcelas,
    'avista_centavos', avista_centavos, 'pct_igreja', pct_igreja)
  from public.assinatura_config;
$$;

-- Lista pública de igrejas que podem ser escolhidas (só as listadas): nome, cidade e denominação.
create function public.igrejas_listadas(p_busca text default '', p_cidade text default '', p_denominacao text default '')
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(t) order by t.nome), '[]'::jsonb) from (
    select i.id, coalesce(c.nome_fantasia, i.nome) as nome, c.cidade, c.uf, c.denominacao
    from public.igrejas i join public.igrejas_cadastro c on c.igreja_id = i.id
    where i.listagem = 'listada'
      and (public.bb_normalizar_nome(p_busca) = '' or public.bb_normalizar_nome(
            coalesce(c.nome_fantasia, '') || ' ' || coalesce(c.razao_social, '') || ' ' || i.nome)
          like '%' || public.bb_normalizar_nome(p_busca) || '%')
      and (public.bb_normalizar_nome(p_cidade) = ''
        or public.bb_normalizar_nome(c.cidade) like '%' || public.bb_normalizar_nome(p_cidade) || '%')
      and (public.bb_normalizar_nome(p_denominacao) = ''
        or public.bb_normalizar_nome(c.denominacao) like '%' || public.bb_normalizar_nome(p_denominacao) || '%')
    order by coalesce(c.nome_fantasia, i.nome) limit 30) t;
$$;

-- ============================================================ assinatura (quem assina)
create function public.assinatura_minha() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login(); a public.assinaturas; v_mes date := public.bb_mes_atual();
  v_atual_fora boolean;
begin
  update public.assinaturas set igreja_id = igreja_proxima, igreja_proxima = null, troca_pendente = false
  where user_id = v_user and status = 'simulada' and troca_pendente and troca_vale_em <= v_mes;
  select * into a from public.assinaturas where user_id = v_user and status = 'simulada';
  if a.id is null then
    return jsonb_build_object('assinatura', null, 'config', public.assinatura_config_publica());
  end if;
  v_atual_fora := a.igreja_id is not null
    and not exists (select 1 from public.igrejas where id = a.igreja_id and listagem = 'listada');
  return jsonb_build_object(
    'config', public.assinatura_config_publica(),
    'assinatura', jsonb_build_object('id', a.id, 'plano', a.plano, 'meio', a.meio, 'status', a.status,
      'iniciada_em', a.iniciada_em,
      'igreja', public.bb_igreja_resumo(a.igreja_id),
      'troca', case when a.troca_pendente then jsonb_build_object(
        'igreja', public.bb_igreja_resumo(a.igreja_proxima), 'vale_em', a.troca_vale_em) end,
      'pode_trocar', v_atual_fora or a.troca_pedida_em is null
        or date_trunc('month', a.troca_pedida_em at time zone 'America/Sao_Paulo')::date < v_mes,
      'proxima_troca_em', (v_mes + interval '1 month')::date,
      'pagamentos', coalesce((select jsonb_agg(jsonb_build_object('parcela', p.parcela,
          'competencia', p.competencia, 'bruto_centavos', p.bruto_centavos, 'pago_em', p.pago_em,
          'status', p.status, 'igreja', (select coalesce(c.nome_fantasia, i.nome) from public.igrejas i
            left join public.igrejas_cadastro c on c.igreja_id = i.id where i.id = p.igreja_id))
          order by p.parcela desc)
        from public.pagamentos p where p.assinatura_id = a.id), '[]'::jsonb)));
end $$;

-- "Paga" pela simulação: cria a assinatura simulada e o primeiro pagamento simulado.
create function public.assinatura_simular(p_plano text, p_meio text, p_igreja uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login(); v_id uuid;
begin
  if exists (select 1 from public.assinaturas where user_id = v_user and status = 'simulada') then
    raise exception 'Você já tem uma assinatura. Veja em Minha assinatura.';
  end if;
  if not ((p_plano = 'anual_12x' and p_meio = 'cartao_recorrente')
       or (p_plano = 'anual_avista' and p_meio in ('cartao', 'pix'))) then
    raise exception 'Escolha uma das formas de pagamento da página.';
  end if;
  if p_igreja is not null and not exists (
    select 1 from public.igrejas where id = p_igreja and listagem = 'listada') then
    raise exception 'Esta igreja não está mais na lista. Escolha outra ou siga como Fiel individual.';
  end if;
  insert into public.assinaturas (user_id, plano, meio, igreja_id)
  values (v_user, p_plano, p_meio, p_igreja) returning id into v_id;
  perform public.bb_registrar_pagamento(v_id, public.bb_mes_atual());
  return public.assinatura_minha();
end $$;

-- Troca de igreja (ou volta a Fiel individual com null): uma vez por mês, valendo no ciclo seguinte.
-- Se a igreja atual saiu da lista, a troca é imediata e não conta.
create function public.assinatura_trocar_igreja(p_igreja uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login(); a public.assinaturas; v_mes date := public.bb_mes_atual();
begin
  select * into a from public.assinaturas where user_id = v_user and status = 'simulada' for update;
  if a.id is null then raise exception 'Você ainda não tem uma assinatura.'; end if;
  if p_igreja is not null and not exists (
    select 1 from public.igrejas where id = p_igreja and listagem = 'listada') then
    raise exception 'Esta igreja não está na lista. Escolha outra ou siga como Fiel individual.';
  end if;
  if a.igreja_id is not null
     and not exists (select 1 from public.igrejas where id = a.igreja_id and listagem = 'listada') then
    update public.assinaturas set igreja_id = p_igreja, igreja_proxima = null, troca_pendente = false
    where id = a.id;
    return public.assinatura_minha();
  end if;
  if a.troca_pedida_em is not null
     and date_trunc('month', a.troca_pedida_em at time zone 'America/Sao_Paulo')::date >= v_mes then
    raise exception 'Você já trocou de igreja neste mês. A próxima troca pode ser feita a partir de %.',
      to_char(v_mes + interval '1 month', 'DD/MM/YYYY');
  end if;
  if p_igreja is not distinct from a.igreja_id then
    raise exception 'Esta já é a sua escolha atual.';
  end if;
  update public.assinaturas set igreja_proxima = p_igreja, troca_pendente = true, troca_pedida_em = now(),
    troca_vale_em = (v_mes + interval '1 month')::date
  where id = a.id;
  return public.assinatura_minha();
end $$;

create function public.assinatura_cancelar() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login();
begin
  update public.assinaturas set status = 'cancelada', cancelada_em = now(), troca_pendente = false,
    igreja_proxima = null
  where user_id = v_user and status = 'simulada';
  if not found then raise exception 'Você não tem assinatura ativa.'; end if;
  return public.assinatura_minha();
end $$;

-- Avisos da assinatura e do repasse para quem chama (os 30 mais recentes).
create function public.assinatura_avisos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'texto', a.texto, 'link', a.link,
    'criado_em', a.criado_em, 'lido', a.lido_em is not null) order by a.criado_em desc), '[]'::jsonb)
  from (select * from public.avisos_assinatura where user_id = (select auth.uid())
    order by criado_em desc limit 30) a;
$$;
create function public.assinatura_avisos_lidos() returns void
language sql security definer set search_path = '' as $$
  update public.avisos_assinatura set lido_em = now()
  where user_id = (select auth.uid()) and lido_em is null;
$$;

-- ============================================================ painel da igreja (pastor titular)
-- Só números: quantos assinantes escolheram a igreja e os valores de cada mês. Nunca nomes.
create function public.igreja_repasse_painel() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_login(); v_igreja uuid; v_mes date := public.bb_mes_atual();
begin
  select igreja_id into v_igreja from public.membros_igreja where user_id = v_user and papel = 'titular';
  if v_igreja is null then raise exception 'Só o pastor titular vê o painel de repasse.'; end if;
  return (select jsonb_build_object(
    'igreja', public.bb_igreja_resumo(i.id),
    'repasse', i.repasse,
    'tem_cadastro', exists (select 1 from public.igrejas_cadastro c where c.igreja_id = i.id),
    'motivo', (select c.motivo from public.igrejas_cadastro c where c.igreja_id = i.id),
    'pct_igreja', cfg.pct_igreja, 'minimo_repasse_centavos', cfg.minimo_repasse_centavos,
    'assinantes', (select count(*) from public.assinaturas a where a.status = 'simulada'
      and (case when a.troca_pendente and a.troca_vale_em <= v_mes then a.igreja_proxima else a.igreja_id end) = i.id),
    'saldo_centavos', coalesce((select r.saldo_final_centavos from public.repasses r
      where r.igreja_id = i.id order by r.competencia desc limit 1), 0),
    'meses', coalesce((select jsonb_agg(to_jsonb(r) - 'id' - 'igreja_id' - 'pago_por' order by r.competencia desc)
      from public.repasses r where r.igreja_id = i.id), '[]'::jsonb),
    'em_aberto', coalesce((select jsonb_agg(to_jsonb(x) order by x.competencia desc) from (
        select p.competencia, count(distinct p.user_id) as assinantes, sum(p.bruto_centavos) as bruto_centavos,
          sum(p.taxa_centavos) as taxa_centavos, sum(p.impostos_centavos) as impostos_centavos,
          sum(p.liquido_centavos) as liquido_centavos, sum(p.igreja_centavos) as parte_centavos
        from public.pagamentos p
        where p.igreja_id = i.id and p.status = 'confirmado' and p.fechado_na is null
        group by p.competencia) x), '[]'::jsonb))
    from public.igrejas i cross join public.assinatura_config cfg where i.id = v_igreja);
end $$;

-- ============================================================ fechamento mensal (administrador)
-- Sem agendamento: o administrador aciona. Só o último mês fechado pode ser refeito,
-- e apenas enquanto nenhum repasse dele foi pago.
create function public.repasse_fechar_mes(p_mes date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid := public.bb_rp_admin(); v_mes date := date_trunc('month', p_mes)::date;
  v_ultimo date; cfg public.assinatura_config; a record; r record; v_parcelas int := 0;
  v_devido bigint; v_pagar bigint; v_saldo bigint; v_status text; v_igrejas int := 0; v_total bigint := 0;
begin
  if v_mes > public.bb_mes_atual() then raise exception 'Este mês ainda não começou.'; end if;
  perform pg_advisory_xact_lock(hashtext('bb_repasse_fechar_mes'));
  select * into cfg from public.assinatura_config;
  select max(competencia) into v_ultimo from public.fechamentos;
  if v_ultimo is not null and v_mes < v_ultimo then
    raise exception 'Este mês já foi fechado. Só o último fechamento pode ser refeito.';
  end if;
  if v_mes = v_ultimo then
    if exists (select 1 from public.repasses where competencia = v_mes and status = 'pago') then
      raise exception 'Este mês já tem repasse pago e não pode ser refeito.';
    end if;
    update public.pagamentos set fechado_na = null where fechado_na = v_mes;
    update public.pagamentos set estorno_descontado_na = null where estorno_descontado_na = v_mes;
    delete from public.fechamentos where competencia = v_mes;
  end if;

  -- Trocas de igreja que já valem neste mês.
  update public.assinaturas set igreja_id = igreja_proxima, igreja_proxima = null, troca_pendente = false
  where status = 'simulada' and troca_pendente and troca_vale_em <= v_mes;

  -- Simulação: a parcela do mês das assinaturas em 12x que ainda não a têm.
  for a in
    select s.id from public.assinaturas s
    where s.status = 'simulada' and s.plano = 'anual_12x'
      and date_trunc('month', s.iniciada_em at time zone 'America/Sao_Paulo')::date < v_mes
      and not exists (select 1 from public.pagamentos p where p.assinatura_id = s.id and p.competencia = v_mes)
      and (select count(*) from public.pagamentos p where p.assinatura_id = s.id) < cfg.parcelas
  loop
    perform public.bb_registrar_pagamento(a.id, v_mes);
    v_parcelas := v_parcelas + 1;
  end loop;

  -- Entram os pagamentos confirmados até este mês que ainda não entraram em nenhum fechamento.
  update public.pagamentos set fechado_na = v_mes
  where status = 'confirmado' and fechado_na is null and competencia <= v_mes;

  insert into public.fechamentos (competencia, pagamentos, bruto_centavos, taxa_centavos, impostos_centavos,
    liquido_centavos, igrejas_centavos, sem_igreja_centavos, parcelas_simuladas, fechado_por)
  select v_mes, count(*), coalesce(sum(bruto_centavos), 0), coalesce(sum(taxa_centavos), 0),
    coalesce(sum(impostos_centavos), 0), coalesce(sum(liquido_centavos), 0),
    coalesce(sum(igreja_centavos) filter (where igreja_id is not null), 0),
    coalesce(sum(igreja_centavos) filter (where igreja_id is null), 0), v_parcelas, v_admin
  from public.pagamentos where fechado_na = v_mes and status = 'confirmado';

  for r in
    select ig.id, ig.repasse, ig.listagem,
      coalesce(m.assinantes, 0) as assinantes, coalesce(m.bruto, 0) as bruto, coalesce(m.taxa, 0) as taxa,
      coalesce(m.impostos, 0) as impostos, coalesce(m.liquido, 0) as liquido, coalesce(m.parte, 0) as parte,
      coalesce(e.estornos, 0) as estornos, coalesce(s.saldo, 0) as saldo
    from public.igrejas ig
    left join lateral (
      select count(distinct p.user_id) as assinantes, sum(p.bruto_centavos) as bruto, sum(p.taxa_centavos) as taxa,
        sum(p.impostos_centavos) as impostos, sum(p.liquido_centavos) as liquido, sum(p.igreja_centavos) as parte
      from public.pagamentos p where p.igreja_id = ig.id and p.fechado_na = v_mes and p.status = 'confirmado') m on true
    left join lateral (
      -- Estornos de pagamentos que já tinham entrado num fechamento anterior: descontam agora.
      select sum(p.igreja_centavos) as estornos from public.pagamentos p
      where p.igreja_id = ig.id and p.status = 'estornado' and p.fechado_na < v_mes
        and p.estorno_descontado_na is null) e on true
    left join lateral (
      select x.saldo_final_centavos as saldo from public.repasses x
      where x.igreja_id = ig.id and x.competencia < v_mes order by x.competencia desc limit 1) s on true
    where coalesce(m.assinantes, 0) > 0 or coalesce(e.estornos, 0) <> 0 or coalesce(s.saldo, 0) <> 0
  loop
    v_status := case when r.listagem = 'suspensa' then 'bloqueado' else r.repasse end;
    v_devido := r.saldo + r.parte - r.estornos;
    if v_status <> 'liberado' then
      v_pagar := 0; v_saldo := v_devido;
    elsif v_devido > 0 and v_devido >= cfg.minimo_repasse_centavos then
      v_pagar := v_devido; v_saldo := 0; v_status := 'a_pagar';
    else
      v_pagar := 0; v_saldo := v_devido; v_status := 'acumulado';
    end if;
    insert into public.repasses (igreja_id, competencia, assinantes, bruto_centavos, taxa_centavos,
      impostos_centavos, liquido_centavos, parte_centavos, estornos_centavos, saldo_anterior_centavos,
      devido_centavos, a_pagar_centavos, saldo_final_centavos, status)
    values (r.id, v_mes, r.assinantes, r.bruto, r.taxa, r.impostos, r.liquido, r.parte, r.estornos, r.saldo,
      v_devido, v_pagar, v_saldo, v_status);
    v_igrejas := v_igrejas + 1; v_total := v_total + v_pagar;
  end loop;

  update public.pagamentos set estorno_descontado_na = v_mes
  where status = 'estornado' and fechado_na < v_mes and estorno_descontado_na is null;

  return jsonb_build_object('competencia', v_mes, 'parcelas_simuladas', v_parcelas, 'igrejas', v_igrejas,
    'a_pagar_centavos', v_total,
    'pagamentos', (select pagamentos from public.fechamentos where competencia = v_mes));
end $$;

-- Registra que o repasse do mês foi transferido (com a referência do comprovante).
create function public.repasse_marcar_pago(p_id uuid, p_comprovante text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid := public.bb_rp_admin(); r public.repasses; v_ig public.igrejas;
begin
  select * into r from public.repasses where id = p_id for update;
  if r.id is null then raise exception 'Repasse não encontrado.'; end if;
  if r.status <> 'a_pagar' then raise exception 'Este repasse não está aguardando pagamento.'; end if;
  select * into v_ig from public.igrejas where id = r.igreja_id;
  if v_ig.repasse <> 'liberado' or v_ig.listagem = 'suspensa' then
    raise exception 'O repasse desta igreja não está liberado agora.';
  end if;
  if char_length(trim(coalesce(p_comprovante, ''))) < 3 then
    raise exception 'Informe a referência do comprovante da transferência.';
  end if;
  update public.repasses set status = 'pago', pago_em = now(), pago_por = v_admin,
    comprovante = left(trim(p_comprovante), 300) where id = p_id;
  perform public.bb_rp_historico(r.igreja_id, 'administrador', 'repasse_pago',
    jsonb_build_object('competencia', r.competencia, 'centavos', r.a_pagar_centavos));
  insert into public.avisos_assinatura (user_id, texto, link)
  select m.user_id, 'O repasse de ' || to_char(r.competencia, 'MM/YYYY') || ' foi registrado como pago.',
    '/igreja/repasse'
  from public.membros_igreja m where m.igreja_id = r.igreja_id and m.papel = 'titular';
end $$;

-- Estorno de um pagamento: se o mês dele já foi fechado, desconta no fechamento seguinte.
create function public.admin_pagamento_estornar(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.bb_rp_admin();
  update public.pagamentos set status = 'estornado', estornado_em = now()
  where id = p_id and status = 'confirmado';
  if not found then raise exception 'Pagamento não encontrado ou já estornado.'; end if;
end $$;

-- Pagamentos de um mês para o administrador. Sem nome nem e-mail de quem pagou.
create function public.admin_pagamentos(p_mes date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.bb_rp_admin();
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.pago_em desc) from (
    select p.id, p.competencia, p.meio, p.parcela, p.bruto_centavos, p.taxa_centavos, p.impostos_centavos,
      p.liquido_centavos, p.igreja_centavos, p.status, p.simulado, p.pago_em, p.estornado_em, p.fechado_na,
      p.estorno_descontado_na,
      (select coalesce(c.nome_fantasia, i.nome) from public.igrejas i
        left join public.igrejas_cadastro c on c.igreja_id = i.id where i.id = p.igreja_id) as igreja
    from public.pagamentos p where p.competencia = date_trunc('month', p_mes)::date
    order by p.pago_em desc limit 500) x), '[]'::jsonb);
end $$;

-- Painel do administrador: totais por igreja, extratos de todos os meses e o que está em aberto.
create function public.admin_repasses() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_mes date := public.bb_mes_atual();
begin
  perform public.bb_rp_admin();
  return jsonb_build_object(
    'mes_atual', v_mes,
    'ultimo_fechado', (select max(competencia) from public.fechamentos),
    'config', (select to_jsonb(c) - 'id' - 'atualizado_por' from public.assinatura_config c),
    'fechamentos', coalesce((select jsonb_agg(to_jsonb(f) - 'fechado_por' order by f.competencia desc)
      from public.fechamentos f), '[]'::jsonb),
    'repasses', coalesce((select jsonb_agg(to_jsonb(x) order by x.competencia desc, x.igreja) from (
      select r.id, r.competencia, r.igreja_id, coalesce(c.nome_fantasia, i.nome) as igreja, c.razao_social,
        c.cnpj, r.assinantes, r.bruto_centavos, r.taxa_centavos, r.impostos_centavos, r.liquido_centavos,
        r.parte_centavos, r.estornos_centavos, r.saldo_anterior_centavos, r.devido_centavos,
        r.a_pagar_centavos, r.saldo_final_centavos, r.status, r.comprovante, r.pago_em
      from public.repasses r join public.igrejas i on i.id = r.igreja_id
      left join public.igrejas_cadastro c on c.igreja_id = i.id) x), '[]'::jsonb),
    'por_igreja', coalesce((select jsonb_agg(to_jsonb(x) order by x.igreja) from (
      select i.id as igreja_id, coalesce(c.nome_fantasia, i.nome) as igreja, c.cnpj, i.listagem, i.repasse,
        (select count(*) from public.assinaturas a where a.status = 'simulada'
          and (case when a.troca_pendente and a.troca_vale_em <= v_mes then a.igreja_proxima else a.igreja_id end) = i.id) as assinantes,
        coalesce((select sum(r.parte_centavos) from public.repasses r where r.igreja_id = i.id), 0) as parte_centavos,
        coalesce((select sum(r.estornos_centavos) from public.repasses r where r.igreja_id = i.id), 0) as estornos_centavos,
        coalesce((select sum(r.a_pagar_centavos) from public.repasses r where r.igreja_id = i.id and r.status = 'pago'), 0) as pago_centavos,
        coalesce((select sum(r.a_pagar_centavos) from public.repasses r where r.igreja_id = i.id and r.status = 'a_pagar'), 0) as pendente_centavos,
        coalesce((select r.saldo_final_centavos from public.repasses r where r.igreja_id = i.id
          order by r.competencia desc limit 1), 0) as saldo_centavos,
        coalesce((select sum(p.igreja_centavos) from public.pagamentos p where p.igreja_id = i.id
          and p.status = 'confirmado' and p.fechado_na is null), 0) as aberto_centavos
      from public.igrejas i join public.igrejas_cadastro c on c.igreja_id = i.id
      where i.listagem <> 'rascunho') x), '[]'::jsonb),
    'em_aberto', (select jsonb_build_object('pagamentos', count(*),
        'bruto_centavos', coalesce(sum(bruto_centavos), 0), 'liquido_centavos', coalesce(sum(liquido_centavos), 0),
        'igrejas_centavos', coalesce(sum(igreja_centavos) filter (where igreja_id is not null), 0),
        'sem_igreja_centavos', coalesce(sum(igreja_centavos) filter (where igreja_id is null), 0))
      from public.pagamentos where status = 'confirmado' and fechado_na is null),
    'assinaturas', (select jsonb_build_object('ativas', count(*),
        'com_igreja', count(*) filter (where igreja_id is not null),
        'fiel_individual', count(*) filter (where igreja_id is null))
      from public.assinaturas where status = 'simulada'));
end $$;

-- ============================================================ configuração (administrador)
create function public.admin_assinatura_config_salvar(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid := public.bb_rp_admin();
begin
  update public.assinatura_config set
    parcela_centavos = coalesce((p ->> 'parcela_centavos')::int, parcela_centavos),
    avista_centavos = coalesce((p ->> 'avista_centavos')::int, avista_centavos),
    pct_impostos = coalesce((p ->> 'pct_impostos')::numeric, pct_impostos),
    pct_igreja = coalesce((p ->> 'pct_igreja')::numeric, pct_igreja),
    minimo_repasse_centavos = coalesce((p ->> 'minimo_repasse_centavos')::int, minimo_repasse_centavos),
    taxa_recorrente_pct = coalesce((p ->> 'taxa_recorrente_pct')::numeric, taxa_recorrente_pct),
    taxa_recorrente_fixa = coalesce((p ->> 'taxa_recorrente_fixa')::int, taxa_recorrente_fixa),
    taxa_cartao_pct = coalesce((p ->> 'taxa_cartao_pct')::numeric, taxa_cartao_pct),
    taxa_cartao_fixa = coalesce((p ->> 'taxa_cartao_fixa')::int, taxa_cartao_fixa),
    taxa_pix_pct = coalesce((p ->> 'taxa_pix_pct')::numeric, taxa_pix_pct),
    taxa_pix_fixa = coalesce((p ->> 'taxa_pix_fixa')::int, taxa_pix_fixa),
    cnpj_simulado = coalesce((p ->> 'cnpj_simulado')::boolean, cnpj_simulado),
    atualizado_em = now(), atualizado_por = v_admin;
  return (select to_jsonb(c) - 'id' - 'atualizado_por' from public.assinatura_config c);
exception when check_violation or numeric_value_out_of_range or invalid_text_representation then
  raise exception 'Confira os valores: percentuais de 0 a 100 e valores em reais maiores que zero.';
end $$;

-- ============================================================ igrejas (administrador)
-- Fila de conferência: primeiro as listadas com repasse ainda não liberado, pelas que têm mais assinantes.
create function public.admin_igrejas_fila() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_mes date := public.bb_mes_atual();
begin
  perform public.bb_rp_admin();
  return jsonb_build_object(
    'cnpj_simulado', (select cnpj_simulado from public.assinatura_config),
    'igrejas', coalesce((select jsonb_agg(to_jsonb(x) order by x.ordem, x.assinantes desc, x.listada_em nulls last)
    from (
      select i.id, coalesce(c.nome_fantasia, i.nome) as nome, c.razao_social, c.cnpj, c.cidade, c.uf,
        c.denominacao, i.listagem, i.repasse, c.listada_em, c.enviado_em, c.motivo,
        c.receita ->> 'razao_social' as razao_receita,
        coalesce((c.receita ->> 'simulada')::boolean, false) as cnpj_simulado,
        c.docs_conferidos_em is not null as docs_conferidos,
        c.conta_conferida_em is not null as conta_conferida,
        (select count(*) from public.assinaturas a where a.status = 'simulada'
          and (case when a.troca_pendente and a.troca_vale_em <= v_mes then a.igreja_proxima else a.igreja_id end) = i.id) as assinantes,
        coalesce((select r.saldo_final_centavos from public.repasses r where r.igreja_id = i.id
          order by r.competencia desc limit 1), 0) as saldo_centavos,
        case when i.listagem = 'listada' and i.repasse <> 'liberado' then 0
             when i.listagem = 'listada' then 1 when i.listagem = 'pendencia' then 2
             when i.listagem = 'suspensa' then 3 else 4 end as ordem
      from public.igrejas i join public.igrejas_cadastro c on c.igreja_id = i.id) x), '[]'::jsonb));
end $$;

-- Tudo de uma igreja para a conferência humana, inclusive conta, PIX e a lista de anexos.
create function public.admin_igreja_detalhe(p_igreja uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.bb_rp_admin();
  return public.bb_cadastro_json(p_igreja, true);
end $$;

create function public.bb_rp_avisar_titulares(p_igreja uuid, p_texto text, p_link text) returns void
language sql security definer set search_path = '' as $$
  insert into public.avisos_assinatura (user_id, texto, link)
  select m.user_id, p_texto, p_link from public.membros_igreja m
  where m.igreja_id = p_igreja and m.papel = 'titular';
$$;

-- Libera o repasse depois das duas conferências humanas (documentos e titularidade da conta).
create function public.admin_igreja_liberar(p_igreja uuid, p_docs_ok boolean, p_conta_ok boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_admin uuid := public.bb_rp_admin(); i public.igrejas;
begin
  select * into i from public.igrejas where id = p_igreja for update;
  if i.id is null or i.listagem <> 'listada' then
    raise exception 'Só igrejas que estão na lista podem ter o repasse liberado.';
  end if;
  if not coalesce(p_docs_ok, false) or not coalesce(p_conta_ok, false) then
    raise exception 'Confirme as duas conferências: documentos e titularidade da conta e da chave PIX.';
  end if;
  update public.igrejas_cadastro set docs_conferidos_em = now(), docs_conferidos_por = v_admin,
    conta_conferida_em = now(), conta_conferida_por = v_admin, motivo = null
  where igreja_id = p_igreja;
  update public.igrejas set repasse = 'liberado' where id = p_igreja;
  perform public.bb_rp_historico(p_igreja, 'administrador', 'repasse', jsonb_build_object('de', i.repasse,
    'para', 'liberado', 'cnpj_simulado', (select coalesce((receita ->> 'simulada')::boolean, false)
      from public.igrejas_cadastro where igreja_id = p_igreja)));
  perform public.bb_rp_avisar_titulares(p_igreja,
    'O repasse da sua igreja foi liberado. O valor acumulado entra no próximo fechamento.', '/igreja/repasse');
end $$;

create function public.admin_igreja_bloquear(p_igreja uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare i public.igrejas;
begin
  perform public.bb_rp_admin();
  if char_length(trim(coalesce(p_motivo, ''))) < 3 then raise exception 'Escreva o motivo do bloqueio.'; end if;
  select * into i from public.igrejas where id = p_igreja for update;
  if i.id is null or i.listagem = 'rascunho' then raise exception 'Igreja não encontrada.'; end if;
  update public.igrejas set repasse = 'bloqueado' where id = p_igreja;
  update public.igrejas_cadastro set motivo = left(trim(p_motivo), 500) where igreja_id = p_igreja;
  perform public.bb_rp_historico(p_igreja, 'administrador', 'repasse',
    jsonb_build_object('de', i.repasse, 'para', 'bloqueado', 'motivo', trim(p_motivo)));
  perform public.bb_rp_avisar_titulares(p_igreja,
    'O repasse da sua igreja foi bloqueado: ' || left(trim(p_motivo), 250), '/igreja/repasse');
end $$;

-- Suspende: a igreja some da lista e os assinantes vinculados são avisados.
create function public.admin_igreja_suspender(p_igreja uuid, p_motivo text) returns int
language plpgsql security definer set search_path = '' as $$
declare i public.igrejas; v_nome text; v_n int;
begin
  perform public.bb_rp_admin();
  if char_length(trim(coalesce(p_motivo, ''))) < 3 then raise exception 'Escreva o motivo da suspensão.'; end if;
  select * into i from public.igrejas where id = p_igreja for update;
  if i.id is null or i.listagem not in ('listada', 'pendencia') then
    raise exception 'Só igrejas listadas ou com pendência podem ser suspensas.';
  end if;
  update public.igrejas set listagem = 'suspensa' where id = p_igreja;
  update public.igrejas_cadastro set motivo = left(trim(p_motivo), 500) where igreja_id = p_igreja
  returning coalesce(nome_fantasia, razao_social) into v_nome;
  perform public.bb_rp_historico(p_igreja, 'administrador', 'listagem',
    jsonb_build_object('de', i.listagem, 'para', 'suspensa', 'motivo', trim(p_motivo)));
  perform public.bb_rp_avisar_titulares(p_igreja,
    'Sua igreja foi suspensa da lista: ' || left(trim(p_motivo), 250), '/igreja/repasse');
  insert into public.avisos_assinatura (user_id, texto, link)
  select distinct a.user_id, 'A igreja ' || coalesce(v_nome, i.nome)
    || ' saiu da lista. Escolha outra igreja ou siga como Fiel individual.', '/assinatura'
  from public.assinaturas a
  where a.status = 'simulada' and (a.igreja_id = p_igreja or a.igreja_proxima = p_igreja);
  get diagnostics v_n = row_count;
  -- Troca pendente para a igreja suspensa deixa de valer.
  update public.assinaturas set igreja_proxima = null, troca_pendente = false
  where status = 'simulada' and troca_pendente and igreja_proxima = p_igreja;
  return v_n;
end $$;

create function public.admin_igreja_reativar(p_igreja uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare i public.igrejas;
begin
  perform public.bb_rp_admin();
  select * into i from public.igrejas where id = p_igreja for update;
  if i.id is null or i.listagem <> 'suspensa' then raise exception 'Esta igreja não está suspensa.'; end if;
  update public.igrejas set listagem = 'listada' where id = p_igreja;
  update public.igrejas_cadastro set motivo = null where igreja_id = p_igreja;
  perform public.bb_rp_historico(p_igreja, 'administrador', 'listagem',
    jsonb_build_object('de', 'suspensa', 'para', 'listada'));
  perform public.bb_rp_avisar_titulares(p_igreja, 'Sua igreja voltou para a lista.', '/igreja/repasse');
end $$;

-- Devolve o cadastro ao pastor com o motivo (sai da lista até ele corrigir e enviar de novo).
create function public.admin_igreja_devolver(p_igreja uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare i public.igrejas;
begin
  perform public.bb_rp_admin();
  if char_length(trim(coalesce(p_motivo, ''))) < 3 then raise exception 'Escreva o que precisa ser corrigido.'; end if;
  select * into i from public.igrejas where id = p_igreja for update;
  if i.id is null or i.listagem <> 'listada' then raise exception 'Só igrejas que estão na lista podem ser devolvidas.'; end if;
  update public.igrejas set listagem = 'pendencia' where id = p_igreja;
  update public.igrejas_cadastro set motivo = left(trim(p_motivo), 500),
    checagens = jsonb_build_array(jsonb_build_object('item', 'administracao', 'ok', false, 'motivo', trim(p_motivo)))
  where igreja_id = p_igreja;
  perform public.bb_rp_historico(p_igreja, 'administrador', 'listagem',
    jsonb_build_object('de', 'listada', 'para', 'pendencia', 'motivo', trim(p_motivo)));
  perform public.bb_rp_avisar_titulares(p_igreja,
    'O cadastro da sua igreja voltou com pendência: ' || left(trim(p_motivo), 250), '/igreja/cadastro');
end $$;

-- ============================================================ permissões
do $$
declare f text;
begin
  foreach f in array array[
    'bb_parte(bigint, integer)', 'bb_calcular_pagamento(bigint, numeric, integer, numeric, numeric)',
    'bb_mes_atual()', 'bb_igreja_resumo(uuid)', 'bb_registrar_pagamento(uuid, date)',
    'bb_rp_avisar_titulares(uuid, text, text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
  -- Abertas a quem ainda não tem conta: preços e a lista pública de igrejas.
  foreach f in array array['assinatura_config_publica()', 'igrejas_listadas(text, text, text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
  foreach f in array array[
    'assinatura_minha()', 'assinatura_simular(text, text, uuid)', 'assinatura_trocar_igreja(uuid)',
    'assinatura_cancelar()', 'assinatura_avisos()', 'assinatura_avisos_lidos()', 'igreja_repasse_painel()',
    'repasse_fechar_mes(date)', 'repasse_marcar_pago(uuid, text)', 'admin_pagamento_estornar(uuid)',
    'admin_pagamentos(date)', 'admin_repasses()', 'admin_assinatura_config_salvar(jsonb)',
    'admin_igrejas_fila()', 'admin_igreja_detalhe(uuid)', 'admin_igreja_liberar(uuid, boolean, boolean)',
    'admin_igreja_bloquear(uuid, text)', 'admin_igreja_suspender(uuid, text)', 'admin_igreja_reativar(uuid)',
    'admin_igreja_devolver(uuid, text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
