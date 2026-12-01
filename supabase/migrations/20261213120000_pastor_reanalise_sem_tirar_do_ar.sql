-- Decisão do dono: quando um pastor verificado corrige o nome ou a igreja, o conteúdo dele
-- continua no ar durante a reanálise. A mudança entra na fila do administrador.
create or replace function public.pastor_atualizar(p jsonb) returns text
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
    -- O perfil continua verificado e o conteúdo continua no ar; a mudança só entra na fila
    -- do administrador para reanálise (se ele recusar, o perfil volta para "pendente").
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
