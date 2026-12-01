/**
 * pnpm import:fontes
 *
 * Gera supabase/migrations/20261211120000_fontes.sql a partir de
 * apps/web/public/dados/fontes.json (que cada script de importação atualiza).
 * A migração cria a tabela `fontes` (leitura pública por função) e grava as fontes.
 * É idempotente: pode ser aplicada de novo depois de uma nova importação.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DADOS, RAIZ, type Fonte } from './_comum.ts';

const fontes = JSON.parse(readFileSync(join(DADOS, 'fontes.json'), 'utf8')) as Fonte[];
const q = (s: string) => `'${s.replace(/'/g, "''")}'`;

const linhas = fontes
  .map(
    (f) =>
      `  (${[f.id, f.nome, f.url, f.licenca, f.atribuicao, f.commit, f.uso].map(q).join(', ')}, ${q(f.importado_em)}::date, ${f.ordem})`,
  )
  .join(',\n');

const sql = `-- Etapa 7 (Busca, Dicionário e Enciclopédia): fontes de dados e licenças.
-- GERADO por scripts/import/fontes-migracao.ts a partir de apps/web/public/dados/fontes.json.
-- Os conjuntos grandes e só de leitura (referências cruzadas, léxico, pessoas, lugares) ficam em
-- arquivos estáticos em apps/web/public/dados/ (o app funciona sem internet); aqui fica só o
-- registro de onde cada um veio, com a atribuição exigida, para a página Créditos e licenças.

create table if not exists public.fontes (
  id text primary key,
  nome text not null,
  url text not null,
  licenca text not null,
  atribuicao text not null,
  "commit" text not null,
  uso text not null default '',
  importado_em date not null default current_date,
  ordem integer not null default 100
);

comment on table public.fontes is
  'Fontes de dados externos do app (nome, url, licença, atribuição, commit fixo e data de importação). Leitura pública pela função fontes_listar.';

alter table public.fontes enable row level security;
revoke all on table public.fontes from anon, authenticated;

create or replace function public.fontes_listar()
returns table (
  id text,
  nome text,
  url text,
  licenca text,
  atribuicao text,
  "commit" text,
  uso text,
  importado_em date,
  ordem integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select f.id, f.nome, f.url, f.licenca, f.atribuicao, f."commit", f.uso, f.importado_em, f.ordem
  from public.fontes f
  order by f.ordem, f.nome;
$$;

revoke all on function public.fontes_listar() from public;
grant execute on function public.fontes_listar() to anon, authenticated;

insert into public.fontes (id, nome, url, licenca, atribuicao, "commit", uso, importado_em, ordem) values
${linhas}
on conflict (id) do update set
  nome = excluded.nome,
  url = excluded.url,
  licenca = excluded.licenca,
  atribuicao = excluded.atribuicao,
  "commit" = excluded."commit",
  uso = excluded.uso,
  importado_em = excluded.importado_em,
  ordem = excluded.ordem;
`;

const destino = join(RAIZ, 'supabase', 'migrations', '20261211120000_fontes.sql');
writeFileSync(destino, sql);
console.log(`Migração gerada com ${fontes.length} fontes: ${destino}`);
