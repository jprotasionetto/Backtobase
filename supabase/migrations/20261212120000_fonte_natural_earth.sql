-- Mapa da Enciclopédia: registra a fonte Natural Earth (domínio público) na tabela `fontes`.
-- A linha é a mesma de apps/web/public/dados/fontes.json (gravada por scripts/import/mapa.ts).
-- Idempotente. A página /creditos já mostra a fonte pela cópia que vai com o app, mesmo
-- antes de esta migração ser aplicada.

insert into public.fontes (id, nome, url, licenca, atribuicao, "commit", uso, importado_em, ordem) values
  ('natural-earth', 'Natural Earth', 'https://www.naturalearthdata.com/', 'Domínio público', 'Made with Natural Earth. Free vector and raster map data @ naturalearthdata.com.', 'f1890d9f152c896d250a77557a5751a93d494776 (nvkelso/natural-earth-vector, v5.1.2)', 'Mapa da Enciclopédia: terra, costa, lagos e rios da região bíblica (longitude 5 a 60 leste, latitude 10 a 48 norte), em dois níveis de detalhe (17200 pontos, 96 KB). Desenho próprio em SVG, sem serviço de mapas.', '2026-12-01'::date, 22)
on conflict (id) do update set
  nome = excluded.nome,
  url = excluded.url,
  licenca = excluded.licenca,
  atribuicao = excluded.atribuicao,
  "commit" = excluded."commit",
  uso = excluded.uso,
  importado_em = excluded.importado_em,
  ordem = excluded.ordem;
