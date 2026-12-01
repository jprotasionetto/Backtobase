-- Etapas 4 e 5 · correções achadas no teste com papéis simulados.
-- 1) Para visitante (sem conta), "autor = auth.uid()" vale NULL e a negação deixava passar:
--    publicacao_ver devolvia publicação só para seguidores e publicação agendada.
--    As funções de visibilidade passam a devolver sempre true ou false, nunca NULL.
-- 2) A busca de Explorar passa a aceitar várias palavras em qualquer ordem ("batista palmas").

create or replace function public.bb_pode_ver(p_visibilidade text, p_autor uuid, p_igreja uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(p_visibilidade = 'publico'
    or p_autor = (select auth.uid())
    or (p_visibilidade = 'seguidores' and exists (select 1 from public.seguidores s
          where s.pastor_id = p_autor and s.usuario_id = (select auth.uid())))
    or (p_visibilidade = 'igreja' and exists (select 1 from public.membros_igreja m
          where m.igreja_id = p_igreja and m.user_id = (select auth.uid()))), false);
$$;

create or replace function public.bb_plano_visivel(p public.planos) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(p.autor_id = (select auth.uid()), false)
    or coalesce((select public.eh_admin()), false)
    or coalesce(p.status = 'publicado' and not p.oculto
        and exists (select 1 from public.perfis_pastor a where a.usuario_id = p.autor_id and a.status = 'verificado')
        and public.bb_pode_ver(p.visibilidade, p.autor_id, p.igreja_id), false);
$$;

create or replace function public.publicacao_ver(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := (select auth.uid()); b public.publicacoes; a public.perfis_pastor; v_pode boolean;
begin
  select * into b from public.publicacoes where id = p_id;
  if b.id is null then return null; end if;
  select * into a from public.perfis_pastor where usuario_id = b.autor_id;
  v_pode := coalesce(b.autor_id = v_user, false)
    or coalesce((select public.eh_admin()), false)
    or coalesce(a.status = 'verificado' and b.status = 'publicado' and b.publicar_em <= now() and not b.oculto
        and public.bb_pode_ver(b.visibilidade, b.autor_id, null), false);
  if v_pode is not true then return null; end if;
  if v_user is not null and v_user <> b.autor_id then
    insert into public.publicacoes_lidas (publicacao_id, usuario_id) values (p_id, v_user) on conflict do nothing;
  end if;
  return public.bb_publicacao_json(b, a, true);
end $$;

create or replace function public.plano_entrar(p_id uuid, p_data_inicio date default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.bb_exigir_conta(); v public.planos; v_trocou int;
begin
  select * into v from public.planos where id = p_id;
  if v.id is null or v.status <> 'publicado' or v.oculto or public.bb_plano_visivel(v) is not true
     or not exists (select 1 from public.perfis_pastor a where a.usuario_id = v.autor_id and a.status = 'verificado') then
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

create or replace function public.pastores_explorar(p_busca text default '') returns jsonb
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
      -- Todas as palavras da busca precisam aparecer (nome, cidade, UF, denominação ou igreja).
      and not exists (
        select 1 from unnest(string_to_array(
          replace(replace(public.bb_sem_acento(left(trim(coalesce(p_busca, '')), 80)), '%', ''), '_', ''), ' ')) w(palavra)
        where w.palavra <> '' and public.bb_sem_acento(
            p.nome_publico || ' ' || p.cidade || ' ' || p.estado || ' ' || coalesce(p.denominacao, '') || ' ' || p.igreja)
          not like '%' || w.palavra || '%')
    limit 60
  ) x;
$$;
