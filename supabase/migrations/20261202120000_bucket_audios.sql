-- Etapa 6: bucket público para os MP3 de cada dia (gerados com dados/gerar_audios.py).
-- Leitura pública pela URL; só a service role (script na máquina do responsável) envia arquivos.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('audios', 'audios', true, 52428800, array['audio/mpeg'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
