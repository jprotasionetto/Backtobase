-- Etapa 7 (Busca, Dicionário e Enciclopédia): fontes de dados e licenças.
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
  ('blivre', 'Bíblia Livre (BLIVRE)', 'https://sites.google.com/site/biblialivre/', 'Creative Commons Atribuição 3.0 Brasil (CC BY 3.0 BR)', 'Texto bíblico: Bíblia Livre (BLIVRE), Copyright Diego Santos, Mario Sérgio e Marco Teles, licença Creative Commons Atribuição 3.0 Brasil.', 'texto do kit do projeto (packages/data/raw/blivre.json)', 'Todo o texto bíblico do app: 66 livros, 1189 capítulos, 31102 versículos e 695624 palavras (contagem feita por script).', '2026-12-01'::date, 10),
  ('openbible-cruzadas', 'OpenBible.info · Referências cruzadas', 'https://www.openbible.info/labs/cross-references/', 'CC BY 4.0', 'Referências cruzadas: OpenBible.info, CC BY', 'arquivo de 2026-11-30, sha256 bae14b4b409c00551173115e44c0376611739849a74f3837517a7792ec7141d9', 'Passagens relacionadas: 225047 referências (as 10 mais votadas de 29320 versículos), em 66 arquivos por livro.', '2026-12-01'::date, 20),
  ('openbible-geocoding', 'OpenBible.info · Bible Geocoding Data', 'https://github.com/openbibleinfo/Bible-Geocoding-Data', 'CC BY 4.0', 'Coordenadas dos lugares: OpenBible.info (Bible Geocoding Data), CC BY 4.0', '7eb18a5ee62f27b9b93bd6689ea272d76dd23b8f', 'Enciclopédia: coordenadas e grau de confiança de 963 lugares (611 como local provável, 352 como local incerto).', '2026-12-01'::date, 21),
  ('stepbible-lexico', 'STEPBible Data · Léxico TBESH e TBESG', 'https://github.com/STEPBible/STEPBible-Data', 'CC BY 4.0', 'STEPBible.org, com base em trabalho da Tyndale House, Cambridge, CC BY 4.0', '5de0a47f35f0fc13dfe1430d104e5db8a4285f9c', 'Dicionário (léxico original): 11682 entradas de hebraico e aramaico (TBESH) e 11035 de grego (TBESG), definições em inglês aguardando tradução revisada.', '2026-12-01'::date, 30),
  ('stepbible-tipnr', 'STEPBible Data · TIPNR (pessoas e lugares)', 'https://github.com/STEPBible/STEPBible-Data', 'CC BY 4.0', 'STEPBible.org, com base em trabalho da Tyndale House, Cambridge, CC BY 4.0', '5de0a47f35f0fc13dfe1430d104e5db8a4285f9c', 'Enciclopédia: 3119 pessoas e grupos (21482 referências, 9414 ligações de parentesco) e 1006 lugares (8404 referências).', '2026-12-01'::date, 31),
  ('easton', 'Easton''s Bible Dictionary (M. G. Easton, 1897)', 'https://github.com/neuu-org/bible-dictionary-dataset', 'Domínio público (edição digital: CCEL; arquivo: NEUU bible-dictionary-dataset, CC BY 4.0)', 'Textos de verbetes: Easton''s Bible Dictionary, de M. G. Easton (1897), domínio público. Edição digital da Christian Classics Ethereal Library (CCEL).', 'b8e82aa7ca847f4d97fb432cd965e398a111333c', 'Enciclopédia: 239 verbetes principais (114 pessoas, 78 lugares, 47 temas) no original em inglês, aguardando tradução revisada. O dicionário completo tem 3962 verbetes.', '2026-12-01'::date, 40),
  ('openstreetmap', 'OpenStreetMap', 'https://www.openstreetmap.org/copyright', 'Open Database License (ODbL) 1.0', '© colaboradores do OpenStreetMap', 'não se aplica (nenhum dado do mapa é copiado para o app)', 'Enciclopédia: o botão "Ver no mapa" de cada lugar abre o OpenStreetMap na coordenada. Parte das geometrias do Bible Geocoding Data também vem do OpenStreetMap.', '2026-12-01'::date, 50)
on conflict (id) do update set
  nome = excluded.nome,
  url = excluded.url,
  licenca = excluded.licenca,
  atribuicao = excluded.atribuicao,
  "commit" = excluded."commit",
  uso = excluded.uso,
  importado_em = excluded.importado_em,
  ordem = excluded.ordem;
