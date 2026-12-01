/** Estudos escritos por IA (Edge Function gerar-estudo + chave da Anthropic). Desligado: só mostra estudos já guardados. */
export const ESTUDOS_IA = process.env.NEXT_PUBLIC_ESTUDOS_IA === 'true';

/** Botão "Continuar com Google": ligar só depois de configurar o provedor Google no Supabase. */
export const LOGIN_GOOGLE = process.env.NEXT_PUBLIC_LOGIN_GOOGLE === 'true';

/** Botão "Continuar com a Apple": ligar só depois de configurar o provedor Apple no Supabase. */
export const LOGIN_APPLE = process.env.NEXT_PUBLIC_LOGIN_APPLE === 'true';

/**
 * Cadastro obrigatório (conta + nome completo + CPF) para usar o app. Ligado por padrão;
 * NEXT_PUBLIC_EXIGIR_CADASTRO=false volta ao app que funciona sem conta, com o progresso no aparelho.
 */
export const EXIGIR_CADASTRO = process.env.NEXT_PUBLIC_EXIGIR_CADASTRO !== 'false';
