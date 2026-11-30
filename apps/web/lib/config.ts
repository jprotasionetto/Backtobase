/** Estudos escritos por IA (Edge Function gerar-estudo + chave da Anthropic). Desligado: só mostra estudos já guardados. */
export const ESTUDOS_IA = process.env.NEXT_PUBLIC_ESTUDOS_IA === 'true';

/** Botão "Continuar com Google": ligar só depois de configurar o provedor Google no Supabase. */
export const LOGIN_GOOGLE = process.env.NEXT_PUBLIC_LOGIN_GOOGLE === 'true';
