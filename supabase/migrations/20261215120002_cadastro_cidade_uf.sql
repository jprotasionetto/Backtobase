-- Cadastro: cidade e estado (UF) no perfil, exigidos para concluir o cadastro.
--
--   * Aditiva: as colunas nascem nulas; quem já tem perfil não perde nada.
--   * cidade e uf são dados da própria pessoa: ela lê e edita na Conta (gravação direta, como as
--     outras preferências). Não aparecem para igreja, pastor nem painéis individuais.
--   * Os CHECKs novos não chamam função nenhuma, então a gravação direta de preferências
--     não depende de permissão extra (foi o que faltou na primeira migração do cadastro).
--   * perfil_concluir_cadastro passa a receber cidade e uf. A versão de 3 parâmetros sai:
--     o app publicado não a chamava.

alter table public.perfis
  add column cidade text check (
    char_length(cidade) between 2 and 80 and cidade = btrim(cidade) and cidade !~ '[0-9@_<>/\\|{}=+*^%$#;:"]'
  ),
  add column uf text check (uf in (
    'AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI',
    'RJ','RN','RS','RO','RR','SC','SP','SE','TO'
  ));

comment on column public.perfis.cidade is
  'Cidade informada no cadastro. Só a própria pessoa lê; fora isso, apenas estatística agregada.';

grant insert (cidade, uf) on public.perfis to authenticated;
grant update (cidade, uf) on public.perfis to authenticated;

drop function public.perfil_concluir_cadastro(text, text, boolean);

-- Conclui o cadastro de quem chama: nome completo, CPF, cidade, estado e aceite.
create function public.perfil_concluir_cadastro(
  p_nome text, p_cpf text, p_cidade text, p_uf text, p_aceite boolean
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_nome text;
  v_cpf text := regexp_replace(coalesce(p_cpf, ''), '[.\-\s]', '', 'g');
  v_cidade text := regexp_replace(btrim(coalesce(p_cidade, '')), '\s+', ' ', 'g');
  v_uf text := upper(btrim(coalesce(p_uf, '')));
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
  if v_uf not in ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR',
                  'PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO') then
    raise exception 'Escolha o seu estado.';
  end if;
  if char_length(v_cidade) not between 2 and 80 or v_cidade ~ '[0-9@_<>/\\|{}=+*^%$#;:"]' then
    raise exception 'Digite o nome da sua cidade.';
  end if;
  if not coalesce(p_aceite, false) then
    raise exception 'Para continuar, aceite a Política de Privacidade e os Termos de uso.';
  end if;
  select cpf into v_atual from public.perfis where id = v_user;
  if v_atual is not null and v_atual <> v_cpf then
    raise exception 'Esta conta já tem um CPF cadastrado. Para corrigir, fale com o suporte.';
  end if;
  begin
    insert into public.perfis as p
      (id, nome, nome_completo, cpf, cidade, uf, cadastro_concluido_em, aceite_privacidade_em)
    values (v_user, left(split_part(v_nome, ' ', 1), 80), v_nome, v_cpf, v_cidade, v_uf, now(), now())
    on conflict (id) do update set
      nome_completo = excluded.nome_completo,
      cpf = excluded.cpf,
      cidade = excluded.cidade,
      uf = excluded.uf,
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
    'cidade', v.cidade,
    'uf', v.uf,
    'cadastro_concluido_em', v.cadastro_concluido_em,
    'aceite_privacidade_em', v.aceite_privacidade_em);
end $$;

revoke all on function public.perfil_concluir_cadastro(text, text, text, text, boolean)
  from public, anon, authenticated;
grant execute on function public.perfil_concluir_cadastro(text, text, text, text, boolean)
  to authenticated;
