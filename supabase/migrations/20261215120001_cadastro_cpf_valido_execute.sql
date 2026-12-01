-- O CHECK perfis_cpf_valido roda com o papel de quem grava a linha: sem este grant, qualquer
-- gravação direta em perfis (preferências do app) falhava com "permission denied for function cpf_valido".
-- A função só confere dígitos (não lê tabela nenhuma), então pode ser executada por quem tem conta.
grant execute on function public.cpf_valido(text) to authenticated;
