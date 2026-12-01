-- Cadastro obrigatório: nome completo, CPF e aceite da Política de Privacidade no perfil.
--
-- Regras:
--   * Aditiva: quem já tem perfil continua com tudo; as colunas novas nascem nulas.
--   * O CPF só é gravado pela função perfil_concluir_cadastro (confere dígitos e conta repetida).
--   * A pessoa não consegue gravar CPF, data do cadastro ou aceite direto na tabela: a escrita
--     direta passa a valer só para as colunas de preferência (as mesmas que o app já usava).
--   * Nenhuma outra função, lista ou painel lê o CPF. A leitura da tabela continua restrita
--     à própria pessoa (política "perfis: ler o próprio"), que é o que o "exportar meus dados" usa.

alter table public.perfis
  add column nome_completo text check (char_length(nome_completo) between 3 and 120),
  add column cpf text,
  add column cadastro_concluido_em timestamptz,
  add column aceite_privacidade_em timestamptz,
  add column exclusao_pedida_em timestamptz;

comment on column public.perfis.cpf is
  'CPF com 11 dígitos, sem pontuação. Dado pessoal: nunca devolver em funções, listas ou painéis.';
comment on column public.perfis.exclusao_pedida_em is
  'A pessoa pediu a exclusão da conta e dos dados (LGPD). A exclusão em si é feita pela equipe.';

-- Dois dígitos verificadores (módulo 11) e recusa de sequências repetidas. Aceita com ou sem pontuação.
create function public.cpf_valido(p_cpf text) returns boolean
language plpgsql immutable strict parallel safe set search_path = '' as $$
declare
  d text := regexp_replace(p_cpf, '[.\-\s]', '', 'g');
  s1 int := 0;
  s2 int := 0;
  n int;
  d1 int;
  d2 int;
begin
  if d !~ '^[0-9]{11}$' then return false; end if;
  if d ~ '^(.)\1{10}$' then return false; end if;
  for i in 1..9 loop
    n := substr(d, i, 1)::int;
    s1 := s1 + n * (11 - i);
    s2 := s2 + n * (12 - i);
  end loop;
  d1 := (s1 * 10) % 11;
  if d1 = 10 then d1 := 0; end if;
  s2 := s2 + d1 * 2;
  d2 := (s2 * 10) % 11;
  if d2 = 10 then d2 := 0; end if;
  return substr(d, 10, 2) = d1::text || d2::text;
end $$;

alter table public.perfis
  add constraint perfis_cpf_valido check (cpf is null or (cpf ~ '^[0-9]{11}$' and public.cpf_valido(cpf)));

-- Um CPF, uma conta.
create unique index perfis_cpf_unico on public.perfis (cpf) where cpf is not null;

-- Nome e sobrenome: tira espaços sobrando e confere. Devolve o nome pronto ou avisa em português.
create function public.bb_nome_completo(p_nome text) returns text
language plpgsql immutable set search_path = '' as $$
declare v text := regexp_replace(btrim(coalesce(p_nome, '')), '\s+', ' ', 'g');
begin
  if char_length(v) > 120 then raise exception 'O nome completo pode ter até 120 letras.'; end if;
  if v ~ '[0-9@_<>/\\|{}()=+*&^%$#!?;:",\[\]]' then
    raise exception 'Use só letras no nome completo.';
  end if;
  if (select count(*) from regexp_split_to_table(v, ' ') p where char_length(p) >= 2) < 2 then
    raise exception 'Digite o nome completo: nome e sobrenome.';
  end if;
  return v;
end $$;

-- Conclui o cadastro de quem chama. p_aceite: a pessoa marcou a Política de Privacidade e os Termos.
create function public.perfil_concluir_cadastro(p_nome text, p_cpf text, p_aceite boolean)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_nome text;
  v_cpf text := regexp_replace(coalesce(p_cpf, ''), '[.\-\s]', '', 'g');
  v_atual text;
  v public.perfis;
begin
  if v_user is null then
    raise exception 'Entre na sua conta para concluir o cadastro.' using errcode = '28000';
  end if;
  v_nome := public.bb_nome_completo(p_nome);
  if not coalesce(public.cpf_valido(v_cpf), false) then
    raise exception 'CPF inválido. Confira os números.';
  end if;
  if not coalesce(p_aceite, false) then
    raise exception 'Para continuar, aceite a Política de Privacidade e os Termos de uso.';
  end if;
  select cpf into v_atual from public.perfis where id = v_user;
  if v_atual is not null and v_atual <> v_cpf then
    raise exception 'Esta conta já tem um CPF cadastrado. Para corrigir, fale com o suporte.';
  end if;
  begin
    insert into public.perfis as p (id, nome, nome_completo, cpf, cadastro_concluido_em, aceite_privacidade_em)
    values (v_user, left(split_part(v_nome, ' ', 1), 80), v_nome, v_cpf, now(), now())
    on conflict (id) do update set
      nome_completo = excluded.nome_completo,
      cpf = excluded.cpf,
      nome = coalesce(nullif(btrim(p.nome), ''), excluded.nome),
      cadastro_concluido_em = coalesce(p.cadastro_concluido_em, excluded.cadastro_concluido_em),
      aceite_privacidade_em = coalesce(p.aceite_privacidade_em, excluded.aceite_privacidade_em)
    returning * into v;
  exception when unique_violation then
    raise exception 'Este CPF já está cadastrado. Entre com o e-mail usado no cadastro.';
  end;
  return jsonb_build_object(
    'nome', v.nome,
    'nome_completo', v.nome_completo,
    'cadastro_concluido_em', v.cadastro_concluido_em,
    'aceite_privacidade_em', v.aceite_privacidade_em);
end $$;

-- Corrigir o nome completo depois do cadastro (o CPF não muda por aqui).
create function public.perfil_alterar_nome_completo(p_nome text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := (select auth.uid()); v_nome text;
begin
  if v_user is null then
    raise exception 'Entre na sua conta para continuar.' using errcode = '28000';
  end if;
  v_nome := public.bb_nome_completo(p_nome);
  update public.perfis set nome_completo = v_nome where id = v_user;
  if not found then raise exception 'Conclua o cadastro antes de mudar o nome.'; end if;
  return v_nome;
end $$;

-- O CPF de quem chama, mascarado (***.***.***-12). É o único jeito de a tela da Conta mostrar o CPF.
create function public.perfil_cpf_mascarado() returns text
language sql stable security definer set search_path = '' as $$
  select '***.***.***-' || right(cpf, 2) from public.perfis
  where id = (select auth.uid()) and cpf is not null
$$;

-- Pedir (ou desistir de pedir) a exclusão da conta e dos dados.
create function public.perfil_pedir_exclusao(p_pedir boolean) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := (select auth.uid()); v timestamptz;
begin
  if v_user is null then
    raise exception 'Entre na sua conta para continuar.' using errcode = '28000';
  end if;
  update public.perfis
    set exclusao_pedida_em = case when coalesce(p_pedir, true) then coalesce(exclusao_pedida_em, now()) end
    where id = v_user
    returning exclusao_pedida_em into v;
  return v;
end $$;

revoke all on function public.cpf_valido(text), public.bb_nome_completo(text),
  public.perfil_concluir_cadastro(text, text, boolean), public.perfil_alterar_nome_completo(text),
  public.perfil_cpf_mascarado(), public.perfil_pedir_exclusao(boolean) from public, anon, authenticated;
grant execute on function public.perfil_concluir_cadastro(text, text, boolean),
  public.perfil_alterar_nome_completo(text), public.perfil_cpf_mascarado(),
  public.perfil_pedir_exclusao(boolean) to authenticated;

-- Escrita direta na tabela: só as colunas de preferência. CPF, nome completo, data do cadastro,
-- aceite e pedido de exclusão passam sempre pelas funções acima.
revoke insert, update on public.perfis from authenticated;
grant insert (id, nome, data_inicio, fuso, hora_lembrete, lembrete_ativo, tema, fonte_leitura, origem)
  on public.perfis to authenticated;
grant update (id, nome, data_inicio, fuso, hora_lembrete, lembrete_ativo, tema, fonte_leitura, origem)
  on public.perfis to authenticated;
