-- Testes de RLS e regras do banco. Rodar com: psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls.sql
-- Tudo roda numa transação e é desfeito no fim.
begin;

insert into auth.users (id, email, raw_user_meta_data, aud, role)
values ('00000000-0000-0000-0000-00000000000a', 'a@teste.local', '{"full_name":"Ana"}', 'authenticated', 'authenticated'),
       ('00000000-0000-0000-0000-00000000000b', 'b@teste.local', '{}', 'authenticated', 'authenticated');

do $$ begin
  assert (select nome from public.perfis where id = '00000000-0000-0000-0000-00000000000a') = 'Ana', 'perfil criado com nome';
  assert (select data_inicio from public.perfis where id = '00000000-0000-0000-0000-00000000000b') is null, 'data_inicio nula até o primeiro acesso';
end $$;

-- Estudo pronto (via service role / postgres) e reserva concorrente
insert into public.estudos_plano (dia, leitura, texto, status, modelo, origem, criado_em) values (1, 'Gn 1-2 · Mt 1', 'texto', 'pronto', 'm', 'app', now());
do $$ begin
  begin
    insert into public.estudos_plano (dia, leitura) values (1, 'x');
    raise exception 'deveria falhar: reserva duplicada';
  exception when unique_violation then null; end;
  begin
    update public.estudos_plano set texto = 'outro' where dia = 1;
    raise exception 'deveria falhar: estudo pronto é imutável';
  exception when insufficient_privilege then null; end;
end $$;

-- Limite de gerações
do $$ begin
  assert public.consumir_geracao('00000000-0000-0000-0000-00000000000a', '2026-11-30', 2);
  assert public.consumir_geracao('00000000-0000-0000-0000-00000000000a', '2026-11-30', 2);
  assert not public.consumir_geracao('00000000-0000-0000-0000-00000000000a', '2026-11-30', 2), 'terceira geração bloqueada';
end $$;

-- ===== como usuário A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);

insert into public.capitulos_lidos (livro, capitulo) values ('Gn', 1), ('Gn', 2), ('Mt', 1), ('Ob', 1);
insert into public.grifos (livro, capitulo, versiculo, cor) values ('Jo', 3, 16, 'laranja');
insert into public.anotacoes (dia, texto) values (1, 'nota');
update public.perfis set data_inicio = '2026-10-15', fonte_leitura = 20 where id = auth.uid();

do $$ declare r jsonb; begin
  r := public.resumo_progresso();
  assert (r ->> 'total')::int = 4, 'total 4';
  assert (r ->> 'at')::int = 3 and (r ->> 'nt')::int = 1, 'AT 3, NT 1';
  assert (r ->> 'livros_concluidos')::int = 1, 'Obadias concluído';
  assert (r -> 'por_livro' -> 'Gn' ->> 'lidos')::int = 2;
  assert (select count(*) from public.estudos_plano) = 1, 'lê estudos';
  begin
    insert into public.capitulos_lidos (livro, capitulo) values ('Ob', 2);
    raise exception 'deveria falhar: Ob 2 não existe';
  exception when invalid_parameter_value then null; end;
  begin
    insert into public.capitulos_lidos (user_id, livro, capitulo) values ('00000000-0000-0000-0000-00000000000b', 'Gn', 1);
    raise exception 'deveria falhar: gravar para outro usuário';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.estudos_plano (dia, leitura) values (2, 'x');
    raise exception 'deveria falhar: cliente não grava estudo';
  exception when insufficient_privilege then null; end;
  begin
    perform public.consumir_geracao(auth.uid(), '2026-12-01', 99);
    raise exception 'deveria falhar: cliente não consome geração';
  exception when insufficient_privilege then null; end;
  begin
    update public.perfis set fonte_leitura = 30 where id = auth.uid();
    raise exception 'deveria falhar: fonte fora de 16..24';
  exception when check_violation then null; end;
end $$;

-- ===== como usuário B: não vê nada de A
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
do $$ begin
  assert (select count(*) from public.capitulos_lidos) = 0, 'B não vê lidos de A';
  assert (select count(*) from public.grifos) = 0, 'B não vê grifos de A';
  assert (select count(*) from public.anotacoes) = 0, 'B não vê anotações de A';
  assert (select count(*) from public.perfis) = 1, 'B só vê o próprio perfil';
  assert (public.resumo_progresso() ->> 'total')::int = 0, 'resumo de B é zero';
  delete from public.capitulos_lidos where user_id = '00000000-0000-0000-0000-00000000000a';
end $$;

-- ===== anônimo
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
do $$ begin
  assert (select count(*) from public.livros) = 66, 'livros públicos';
  begin
    perform 1 from public.estudos_plano;
    raise exception 'deveria falhar: anônimo lê estudo';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
do $$ begin
  assert (select count(*) from public.capitulos_lidos) = 4, 'B não conseguiu apagar os de A';
end $$;
select 'RLS OK' as resultado;
rollback;
