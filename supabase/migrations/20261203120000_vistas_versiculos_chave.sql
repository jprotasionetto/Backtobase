-- Passagem aleatória com a Bíblia inteira: além das passagens (p-12), os versículos-chave
-- dos estudos do plano (d24-1 = dia 24, primeiro versículo-chave) podem ser marcados como vistos.
alter table public.passagens_vistas drop constraint if exists passagens_vistas_passagem_id_check;
alter table public.passagens_vistas
  add constraint passagens_vistas_passagem_id_check
  check (passagem_id ~ '^(p-[0-9]+|d[0-9]{1,3}-[0-9]{1,2})$');
